/**
 * smart_exam_grader.js
 * ระบบตรวจคำตอบอัจฉริยะสำหรับข้อสอบเติมคำ (Single & Multi-Blank) และวิชาคณิตศาสตร์
 * รองรับ:
 * 1. คำตอบที่ถูกต้องหลายรูปแบบคั่นด้วย | หรือ || (เช่น "กรุงเทพมหานคร|กรุงเทพฯ|กทม.")
 * 2. การเทียบค่าทางคณิตศาสตร์ที่เท่ากัน (เช่น 0.5 == 1/2 == 2/4 == 50% == 0.500 == -0.5 == -1/2 == sqrt(4) == 2 == 1 1/2 == 3/2 == 1.5)
 * 3. โจทย์เติมคำหลายช่องว่างในข้อเดียว (Multi-Blank: [[คำตอบ1|สำรอง1]] ... [[คำตอบ2|สำรอง2]])
 * 4. คิดคะแนนบางส่วน (Partial Credit) ตามจำนวนช่องว่างที่ตอบถูก หรือคะแนนเฉพาะของแต่ละช่อง
 */

(function (global) {
    'use strict';

    const THAI_DIGITS = { '๐': '0', '๑': '1', '๒': '2', '๓': '3', '๔': '4', '๕': '5', '๖': '6', '๗': '7', '๘': '8', '๙': '9' };

    function toArabicDigits(str) {
        return String(str || '').replace(/[๐-๙]/g, ch => THAI_DIGITS[ch] ?? ch);
    }

    function normalizeTextBasic(raw, { caseSensitive = false, ignoreSpaces = true } = {}) {
        let s = toArabicDigits(String(raw ?? '')).trim();
        // Normalize unicode minus and fraction slash
        s = s.replace(/[−–—]/g, '-').replace(/⁄/g, '/').replace(/×/g, '*').replace(/÷/g, '/');
        if (!caseSensitive) s = s.toLowerCase();
        if (ignoreSpaces) s = s.replace(/\s+/g, '');
        else s = s.replace(/\s+/g, ' ');
        return s;
    }

    /**
     * แปลงนิพจน์ทางคณิตศาสตร์/ตัวเลขอย่างปลอดภัยให้เป็นค่าทศนิยม (Number)
     * รองรับ: จำนวนเต็ม, ทศนิยม, เศษส่วน (1/2, -3/4), จำนวนคละ (1 1/2), เปอร์เซ็นต์ (50%),
     * สัญกรณ์วิทยาศาสตร์ (1.5e-3, 1.5*10^-3), รากที่สอง (sqrt(2), √2), ค่าคงที่ (pi, π, e), เลขยกกำลัง (2^3)
     */
    function evaluateMathValue(rawInput) {
        if (rawInput === null || rawInput === undefined) return null;
        let s = toArabicDigits(String(rawInput)).trim();
        if (!s) return null;

        // Clean LaTeX wrappers like $1/2$, \frac{1}{2}, \sqrt{4}, \pi, \times, \div
        s = s.replace(/^\$+|\$+$/g, '').trim();
        s = s.replace(/\\left|\\right/g, '');
        s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
        s = s.replace(/\\dfrac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
        s = s.replace(/\\tfrac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');
        s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'Math.sqrt($1)');
        s = s.replace(/\\pi\b/gi, '(Math.PI)');
        s = s.replace(/\\times/g, '*').replace(/\\div/g, '/').replace(/\\cdot/g, '*');
        s = s.replace(/[−–—]/g, '-').replace(/⁄/g, '/').replace(/×/g, '*').replace(/÷/g, '/');

        // Remove commas in numbers like 1,000 -> 1000
        s = s.replace(/(?<=\d),(?=\d)/g, '');

        // Handle mixed numbers like "1 1/2" or "-2 3/4"
        const mixedMatch = s.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
        if (mixedMatch) {
            const whole = parseFloat(mixedMatch[1]);
            const num = parseFloat(mixedMatch[2]);
            const den = parseFloat(mixedMatch[3]);
            if (den === 0) return null;
            const sign = whole < 0 || mixedMatch[1].startsWith('-') ? -1 : 1;
            return sign * (Math.abs(whole) + num / den);
        }

        // Compact whitespace
        s = s.replace(/\s+/g, '');

        // Handle percentage e.g. 50% -> 0.5
        if (/^[+-]?(?:\d+\.?\d*|\.\d+)%$/.test(s)) {
            const num = parseFloat(s.slice(0, -1));
            return Number.isFinite(num) ? num / 100 : null;
        }

        // Convert √x or √(x) -> Math.sqrt(x)
        s = s.replace(/√\(([^()]+)\)/g, 'Math.sqrt($1)');
        s = s.replace(/√(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)');
        s = s.replace(/\bsqrt\(/gi, 'Math.sqrt(');

        // Constants pi / π / e (standalone)
        s = s.replace(/π/g, '(Math.PI)');
        s = s.replace(/\bpi\b/gi, '(Math.PI)');
        s = s.replace(/\be\b/g, '(Math.E)');

        // Power ^ -> **
        s = s.replace(/\^/g, '**');

        // Implicit multiplication: 2(3) -> 2*(3), 2Math.PI -> 2*Math.PI, 2Math.sqrt -> 2*Math.sqrt
        s = s.replace(/(\d)(?=\(|Math\.)/g, '$1*');
        s = s.replace(/(\))(?=\d|\(|Math\.)/g, '$1*');

        // Whitelist check: only allow numbers, math operators, parentheses, Math.sqrt, Math.PI, Math.E, e/E scientific notation
        const stripped = s
            .replace(/Math\.sqrt/g, '')
            .replace(/Math\.PI/g, '')
            .replace(/Math\.E/g, '');

        if (!/^[0-9+\-*/().eE]+$/.test(stripped)) {
            return null;
        }
        // Prevent dangerous or malformed operator chains
        if (/(\*\*\*|\/\/|\+\+|\)\(|[a-df-zA-DF-Z])/.test(stripped)) {
            return null;
        }

        try {
            // eslint-disable-next-line no-new-func
            const val = Function('"use strict"; return (' + s + ');')();
            if (typeof val === 'number' && Number.isFinite(val)) {
                return val;
            }
            return null;
        } catch {
            return null;
        }
    }

    /**
     * เปรียบเทียบคำตอบนักเรียน 1 ช่อง กับ เฉลย 1 ช่อง (รองรับหลายคำตอบคั่นด้วย | และเทียบค่าทางคณิตศาสตร์)
     */
    function isSingleBlankMatch(studentAns, acceptedKeySpec, options = {}) {
        const {
            isMathMode = true,
            tolerance = 1e-6,
            caseSensitive = false
        } = options;

        const rawStudent = String(studentAns ?? '').trim();
        if (!rawStudent) return false;

        // Split accepted answers by | or || (e.g., "0.5|1/2|ครึ่งหนึ่ง")
        const acceptedList = Array.isArray(acceptedKeySpec)
            ? acceptedKeySpec.map(x => String(x).trim()).filter(Boolean)
            : String(acceptedKeySpec ?? '').split(/\|\|?/).map(x => x.trim()).filter(Boolean);

        if (acceptedList.length === 0) return false;

        const normStudentText = normalizeTextBasic(rawStudent, { caseSensitive, ignoreSpaces: true });
        const studentMathVal = isMathMode ? evaluateMathValue(rawStudent) : null;

        for (const candidate of acceptedList) {
            // 1. Exact / Normalized String Match
            const normCandidateText = normalizeTextBasic(candidate, { caseSensitive, ignoreSpaces: true });
            if (normStudentText === normCandidateText) {
                return true;
            }

            // 2. Numeric / Math Equivalence Match (e.g. 0.5 == 1/2 == 2/4 == 50%)
            if (isMathMode && studentMathVal !== null) {
                const candidateMathVal = evaluateMathValue(candidate);
                if (candidateMathVal !== null) {
                    const diff = Math.abs(studentMathVal - candidateMathVal);
                    const scale = Math.max(1, Math.abs(candidateMathVal));
                    if (diff <= tolerance * scale) {
                        return true;
                    }
                }
            }
        }

        return false;
    }

    /**
     * แยกโครงสร้างช่องว่างออกจากข้อความโจทย์ Multi-Blank
     * รูปแบบในโจทย์: "ข้อความ [[คำตอบ1|สำรอง1]] ข้อความ [[คำตอบ2|สำรอง2]]"
     * หรือระบุคะแนนรายช่องได้ เช่น "[[0.5|1/2::2]]" (ให้ 2 คะแนนสำหรับช่องนี้)
     */
    function parseMultiBlankPrompt(promptText) {
        const text = String(promptText ?? '');
        const blanks = [];
        const regex = /\[\[([\s\S]*?)\]\]/g;
        let match;
        let index = 0;

        while ((match = regex.exec(text)) !== null) {
            const rawInner = match[1].trim();
            let answersPart = rawInner;
            let weight = null;

            if (rawInner.includes('::')) {
                const splitParts = rawInner.split('::');
                answersPart = splitParts[0].trim();
                const parsedWeight = parseFloat(splitParts[1]);
                if (Number.isFinite(parsedWeight) && parsedWeight >= 0) {
                    weight = parsedWeight;
                }
            }

            const acceptedAnswers = answersPart
                .split(/\|\|?/)
                .map(s => s.trim())
                .filter(Boolean);

            blanks.push({
                index,
                placeholder: match[0],
                acceptedAnswers,
                weight
            });
            index++;
        }

        return blanks;
    }

    /**
     * ตรวจข้อสอบแบบเติมคำหลายช่องว่าง (Multi-Blank)
     * @param {string[]} studentAnswersArray - อาเรย์คำตอบของนักเรียนตามลำดับช่องว่าง [ans0, ans1, ...]
     * @param {object} questionConfig - { question_text, max_score, blanks, is_math, tolerance, case_sensitive }
     */
    function gradeMultiBlankQuestion(studentAnswersArray, questionConfig = {}) {
        const maxScore = Number(questionConfig.max_score ?? questionConfig.points ?? 1);
        const isMathMode = questionConfig.is_math !== false;
        const tolerance = Number(questionConfig.tolerance ?? 1e-6);
        const caseSensitive = Boolean(questionConfig.case_sensitive);

        let blanks = Array.isArray(questionConfig.blanks) && questionConfig.blanks.length > 0
            ? questionConfig.blanks
            : parseMultiBlankPrompt(questionConfig.question_text || questionConfig.prompt || '');

        if (blanks.length === 0 && questionConfig.correct_answer) {
            blanks = [{ index: 0, acceptedAnswers: String(questionConfig.correct_answer).split(/\|\|?/), weight: maxScore }];
        }

        const totalBlanks = blanks.length;
        if (totalBlanks === 0) {
            return { earnedScore: 0, maxScore, correctCount: 0, totalBlanks: 0, blankResults: [] };
        }

        const ansArr = Array.isArray(studentAnswersArray)
            ? studentAnswersArray
            : (studentAnswersArray && typeof studentAnswersArray === 'object'
                ? Object.keys(studentAnswersArray).sort((a, b) => Number(a) - Number(b)).map(k => studentAnswersArray[k])
                : [studentAnswersArray]);

        // Calculate per-blank score weights
        const hasExplicitWeights = blanks.some(b => typeof b.weight === 'number' && b.weight > 0);
        const totalWeight = hasExplicitWeights
            ? blanks.reduce((sum, b) => sum + (typeof b.weight === 'number' ? b.weight : 1), 0)
            : totalBlanks;

        let earnedScore = 0;
        let correctCount = 0;

        const blankResults = blanks.map((b, idx) => {
            const studentAns = ansArr[idx] ?? '';
            const accepted = b.acceptedAnswers || b.answers || [];
            const isCorrect = isSingleBlankMatch(studentAns, accepted, { isMathMode, tolerance, caseSensitive });
            const blankMaxScore = hasExplicitWeights
                ? ((typeof b.weight === 'number' ? b.weight : 1) / totalWeight) * maxScore
                : maxScore / totalBlanks;

            const blankEarned = isCorrect ? blankMaxScore : 0;
            if (isCorrect) {
                correctCount++;
                earnedScore += blankEarned;
            }

            return {
                index: idx,
                studentAnswer: studentAns,
                acceptedAnswers: accepted,
                isCorrect,
                earnedScore: Number(blankEarned.toFixed(4)),
                maxScore: Number(blankMaxScore.toFixed(4))
            };
        });

        return {
            earnedScore: Number(earnedScore.toFixed(2)),
            maxScore,
            correctCount,
            totalBlanks,
            isAllCorrect: correctCount === totalBlanks,
            blankResults
        };
    }

    global.SmartExamGrader = {
        toArabicDigits,
        normalizeTextBasic,
        evaluateMathValue,
        isSingleBlankMatch,
        parseMultiBlankPrompt,
        gradeMultiBlankQuestion
    };
})(typeof window !== 'undefined' ? window : globalThis);

(function(global) {
    'use strict';

    function normalizeText(str) {
        return String(str ?? '')
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase();
    }

    function evaluateMathValue(rawInput) {
        if (rawInput === null || rawInput === undefined) return null;
        let s = String(rawInput).trim();
        if (!s) return null;

        // Strip enclosing LaTeX $...$ or \(...\)
        s = s.replace(/^\$+|\$+$/g, '').replace(/^\\\(|\\\)$/g, '').trim();

        // Handle percentage e.g. 50% -> 0.5
        const pctMatch = s.match(/^([+-]?\d+(?:\.\d+)?)\s*%$/);
        if (pctMatch) {
            const val = parseFloat(pctMatch[1]);
            return Number.isFinite(val) ? val / 100 : null;
        }

        // Convert LaTeX \frac{a}{b} or \dfrac{a}{b} -> (a)/(b)
        s = s.replace(/\\d?frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)');

        // Handle mixed fraction e.g. "1 1/2" or "-2 3/4"
        const mixedMatch = s.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
        if (mixedMatch) {
            const whole = parseFloat(mixedMatch[1]);
            const num = parseFloat(mixedMatch[2]);
            const den = parseFloat(mixedMatch[3]);
            if (den === 0) return null;
            const sign = whole < 0 ? -1 : 1;
            return whole + sign * (num / den);
        }

        // Replace common unicode math symbols
        s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

        // Safe arithmetic evaluation (only digits, operators, parentheses, decimal points)
        if (/^[0-9+\-*/().\s]+$/.test(s)) {
            try {
                // eslint-disable-next-line no-new-func
                const result = Function('"use strict"; return (' + s + ');')();
                if (typeof result === 'number' && Number.isFinite(result)) {
                    return result;
                }
            } catch (_) {
                return null;
            }
        }

        return null;
    }

    function isSingleBlankMatch(studentRaw, acceptedSpec, options = {}) {
        const isMathMode = options.isMathMode !== false;
        const tolerance = typeof options.tolerance === 'number' ? options.tolerance : 1e-6;

        const acceptedList = Array.isArray(acceptedSpec)
            ? acceptedSpec.map(v => String(v ?? '').trim()).filter(Boolean)
            : String(acceptedSpec ?? '').split('|').map(v => v.trim()).filter(Boolean);

        if (acceptedList.length === 0) return false;

        const stuStr = String(studentRaw ?? '').trim();
        if (!stuStr) return false;

        const normStu = normalizeText(stuStr);
        const stuNum = isMathMode ? evaluateMathValue(stuStr) : null;

        for (const ansItem of acceptedList) {
            if (normStu === normalizeText(ansItem)) return true;

            if (isMathMode && stuNum !== null) {
                const ansNum = evaluateMathValue(ansItem);
                if (ansNum !== null && Math.abs(stuNum - ansNum) <= tolerance) {
                    return true;
                }
            }
        }

        return false;
    }

    function parseMultiBlankPrompt(promptText) {
        const text = String(promptText ?? '');
        const regex = /\[\[([^\]]*)\]\]/g;
        const blanks = [];
        let match;
        let idx = 0;

        while ((match = regex.exec(text)) !== null) {
            const inner = String(match[1] || '').trim();
            const acceptedAnswers = inner
                ? inner.split('|').map(s => s.trim()).filter(Boolean)
                : [];
            blanks.push({
                index: idx,
                label: `ช่องที่ ${idx + 1}`,
                acceptedAnswers,
                points: 1,
                isMath: true
            });
            idx++;
        }
        return blanks;
    }

    function gradeMultiBlankQuestion(studentAnswers, config = {}) {
        const isMathMode = config.is_math !== false;
        let blanks = Array.isArray(config.blanks) && config.blanks.length > 0
            ? config.blanks
            : parseMultiBlankPrompt(config.question_text || '');

        if (blanks.length === 0 && config.correct_answer) {
            blanks = [{
                index: 0,
                label: 'ช่องที่ 1',
                acceptedAnswers: String(config.correct_answer).split('|').map(s => s.trim()).filter(Boolean),
                points: Number(config.max_score ?? 1),
                isMath: isMathMode
            }];
        }

        let ansArr = [];
        if (Array.isArray(studentAnswers)) {
            ansArr = studentAnswers;
        } else if (studentAnswers && typeof studentAnswers === 'object') {
            ansArr = blanks.map((_, i) => studentAnswers[i] ?? studentAnswers[String(i)] ?? '');
        } else if (typeof studentAnswers === 'string') {
            ansArr = studentAnswers.includes('||')
                ? studentAnswers.split('||').map(s => s.trim())
                : [studentAnswers];
        }

        let earnedScore = 0;
        let maxPossible = 0;
        let correctCount = 0;

        const blankResults = blanks.map((b, idx) => {
            const pts = Number(b.points ?? 1);
            maxPossible += pts;
            const stuVal = String(ansArr[idx] ?? '').trim();
            const accepted = Array.isArray(b.acceptedAnswers)
                ? b.acceptedAnswers
                : String(b.acceptedAnswers ?? '').split('|').map(s => s.trim()).filter(Boolean);

            const ok = isSingleBlankMatch(stuVal, accepted, {
                isMathMode: b.isMath !== undefined ? b.isMath : isMathMode
            });

            if (ok) {
                earnedScore += pts;
                correctCount++;
            }

            return {
                index: idx,
                label: b.label || `ช่องที่ ${idx + 1}`,
                studentAnswer: stuVal,
                acceptedAnswers: accepted,
                maxScore: pts,
                earnedScore: ok ? pts : 0,
                isCorrect: ok
            };
        });

        return {
            earnedScore: Number(earnedScore.toFixed(2)),
            maxPossible: Number(maxPossible.toFixed(2)),
            correctCount,
            totalBlanks: blanks.length,
            blankResults
        };
    }

    global.SmartExamGrader = {
        evaluateMathValue,
        isSingleBlankMatch,
        parseMultiBlankPrompt,
        gradeMultiBlankQuestion
    };
})(window);

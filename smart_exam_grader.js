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

        // Replace common unicode math symbols & thousands separators (e.g. 1,000 -> 1000)
        s = s.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        while (/(\d),(\d{3})(?!\d)/.test(s)) {
            s = s.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
        }
        // Replace simple power operator ^ with **
        s = s.replace(/\^/g, '**');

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
        const matchMode = options.matchMode || 'exact';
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
            const normAns = normalizeText(ansItem);
            if (matchMode === 'contains') {
                if (normStu.includes(normAns)) return true;
            } else {
                if (normStu === normAns) return true;
            }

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
            const parts = inner
                ? inner.split('|').map(s => s.trim()).filter(Boolean)
                : [];
            blanks.push({
                index: idx,
                label: `ช่องที่ ${idx + 1}`,
                answer: parts[0] || '',
                choices: parts,
                acceptedAnswers: parts,
                points: 1,
                score: 1,
                isMath: true
            });
            idx++;
        }
        return blanks;
    }

    function resolveBlankWeights(blanks, totalMaxScore) {
        const count = blanks.length;
        if (count === 0) return [];

        const rawWeights = blanks.map(b => {
            const v = b.score !== undefined && b.score !== null && b.score !== ''
                ? Number(b.score)
                : (b.points !== undefined && b.points !== null && b.points !== '' ? Number(b.points) : null);
            return (v !== null && Number.isFinite(v) && v >= 0) ? v : null;
        });

        const hasExplicitWeights = rawWeights.some(w => w !== null);
        if (hasExplicitWeights) {
            return rawWeights.map(w => (w !== null ? w : 0));
        }

        const fallbackTotal = Number.isFinite(Number(totalMaxScore)) ? Number(totalMaxScore) : count;
        const equalShare = fallbackTotal / count;
        return blanks.map(() => equalShare);
    }

    function gradeMultiBlankQuestion(studentAnswers, config = {}) {
        const isMathMode = config.is_math !== false;
        const matchMode = config.match_mode || 'exact';
        const scoringMode = config.scoring_mode || 'partial'; // 'partial' | 'all'
        const onlyFirstChoiceIsCorrect = Boolean(config.onlyFirstChoiceIsCorrect);

        let blanks = Array.isArray(config.blanks) && config.blanks.length > 0
            ? config.blanks
            : parseMultiBlankPrompt(config.question_text || '');

        if (blanks.length === 0 && config.correct_answer) {
            const parts = String(config.correct_answer).split('|').map(s => s.trim()).filter(Boolean);
            blanks = [{
                index: 0,
                label: 'ช่องที่ 1',
                answer: parts[0] || '',
                choices: parts,
                acceptedAnswers: parts,
                points: Number(config.max_score ?? 1),
                score: Number(config.max_score ?? 1),
                isMath: isMathMode
            }];
        }

        let ansArr = [];
        if (Array.isArray(studentAnswers)) {
            ansArr = studentAnswers;
        } else if (typeof studentAnswers === 'string') {
            const trimmed = studentAnswers.trim();
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
                try {
                    const parsed = JSON.parse(trimmed);
                    ansArr = Array.isArray(parsed) ? parsed : [studentAnswers];
                } catch (_) {
                    ansArr = [studentAnswers];
                }
            } else if (studentAnswers.includes('||')) {
                ansArr = studentAnswers.split('||').map(s => s.trim());
            } else {
                ansArr = [studentAnswers];
            }
        } else if (studentAnswers && typeof studentAnswers === 'object') {
            ansArr = blanks.map((_, i) => studentAnswers[i] ?? studentAnswers[String(i)] ?? '');
        }

        const weights = resolveBlankWeights(blanks, config.max_score);
        let earnedScore = 0;
        let maxPossible = 0;
        let correctCount = 0;

        const blankResults = blanks.map((b, idx) => {
            const pts = Number(weights[idx] ?? 0);
            maxPossible += pts;
            const stuVal = String(ansArr[idx] ?? '').trim();

            let accepted = [];
            if (onlyFirstChoiceIsCorrect) {
                const firstAns = b.answer || (Array.isArray(b.choices) ? b.choices[0] : '') || (Array.isArray(b.acceptedAnswers) ? b.acceptedAnswers[0] : '');
                accepted = firstAns ? [String(firstAns).trim()] : [];
            } else if (Array.isArray(b.acceptedAnswers) && b.acceptedAnswers.length > 0) {
                accepted = b.acceptedAnswers;
            } else if (Array.isArray(b.choices) && b.choices.length > 0) {
                accepted = b.choices;
            } else if (b.answer) {
                accepted = String(b.answer).split('|').map(s => s.trim()).filter(Boolean);
            }

            const ok = isSingleBlankMatch(stuVal, accepted, {
                isMathMode: b.isMath !== undefined ? b.isMath : isMathMode,
                matchMode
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
                maxScore: Number(pts.toFixed(4)),
                earnedScore: ok ? Number(pts.toFixed(4)) : 0,
                isCorrect: ok
            };
        });

        if (scoringMode === 'all' && correctCount < blanks.length) {
            earnedScore = 0;
            blankResults.forEach(br => {
                br.earnedScore = 0;
            });
        }

        return {
            earnedScore: Number(earnedScore.toFixed(4)),
            maxPossible: Number(maxPossible.toFixed(4)),
            correctCount,
            totalBlanks: blanks.length,
            blankResults
        };
    }

    global.SmartExamGrader = {
        evaluateMathValue,
        isSingleBlankMatch,
        parseMultiBlankPrompt,
        resolveBlankWeights,
        gradeMultiBlankQuestion
    };
})(window);

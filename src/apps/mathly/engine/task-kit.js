// Shared building blocks of all task generators (grade 9 in math-engine.js, grade 5 in grade5.js).

export const randomInt = (minimum, maximum) => Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
export const pick = items => items[randomInt(0, items.length - 1)];
export const MAX_LEVEL = 100;

// Levels 1..100: every ten levels unlock a new tier of task kinds, and within and across tiers the numbers keep growing.
export const tierOf = level => Math.min(10, Math.max(1, Math.ceil(level / 10)));
export const grow = (level, from, to) => Math.round(from + (to - from) * (Math.min(MAX_LEVEL, Math.max(1, level)) - 1) / (MAX_LEVEL - 1));

// Fixed-line tasks carry their lines and distractors precomputed.
// Every task is exactly one micro step, so the whole task is a single choice.
// `extra` adds optional data: `figure` (a picture drawn above the task) and `typed: false` (no keypad, e.g. several answers are right).
export const fixedTask = (type, kinds, lines, wrong, extra = {}) => ({
    type,
    stage: 0,
    data: { kinds, lines, wrong, ...extra }
});

export const uniqueTex = (answerTex, candidates) => {
    const result = [];
    for (const candidate of candidates) {
        if (candidate !== answerTex && !result.includes(candidate)) result.push(candidate);
    }
    return result;
};

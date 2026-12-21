// From level 50 on, an answer is typed instead of picked: its structure stays (x² + □x + □, □/□, □ cm²)
// and every number in it becomes a gap that is filled with the keypad.

export const TYPED_FROM_LEVEL = 50;

const NUMBER = /^\d+(?:\\,\d{3})*(?:\{,\}\d+)?/;
const COMMAND = /^\\[a-zA-Z]+/;

// Reads a braced group starting at `start` (which must be `{`) and returns the index after its closing brace.
const groupEnd = (tex, start) => {
    let depth = 0;
    for (let index = start; index < tex.length; index++) {
        if (tex[index] === '{') depth++;
        if (tex[index] === '}' && --depth === 0) return index + 1;
    }
    return tex.length;
};

/**
 * Splits answer TeX into fixed pieces and numeric gaps. A minus that starts a number (or a fraction) belongs to
 * the gap; a minus between two terms stays fixed. Exponents of letters and units (x², cm²) stay fixed,
 * exponents of numbers (2³) are gaps. Text (`\text{cm}`) is never split.
 * @param {string} tex
 * @returns {Array<{ tex: string } | { gap: string }>}
 */
export const splitAnswer = tex => {
    const parts = [];
    let fixed = '';
    let sign = '';
    let pendingSign = '';
    let previous = '';
    const flush = () => {
        if (fixed) parts.push({ tex: fixed });
        fixed = '';
    };
    for (let index = 0; index < tex.length;) {
        const rest = tex.slice(index);
        const number = NUMBER.exec(rest);
        if (number) {
            flush();
            const value = number[0].replace(/\\,/g, '').replace('{,}', ',');
            parts.push({ gap: `${sign || pendingSign}${value}` });
            sign = '';
            pendingSign = '';
            previous = 'digit';
            index += number[0].length;
            continue;
        }
        const text = /^\\text[a-z]*\{/.exec(rest);
        if (text) {
            const end = groupEnd(tex, index + text[0].length - 1);
            fixed += tex.slice(index, end);
            previous = 'text';
            index = end;
            continue;
        }
        if (rest.startsWith('^{') && previous !== 'digit') {
            const end = groupEnd(tex, index + 1);
            fixed += tex.slice(index, end);
            index = end;
            continue;
        }
        const command = COMMAND.exec(rest);
        if (command) {
            fixed += command[0];
            previous = command[0];
            index += command[0].length;
            continue;
        }
        const char = tex[index];
        if (char === '-' && ['', '{', '(', '='].includes(previous)) {
            if (NUMBER.test(tex.slice(index + 1))) {
                sign = '-';
                index++;
                continue;
            }
            if (tex.startsWith('\\frac{', index + 1)) {
                pendingSign = '-';
                index++;
                continue;
            }
        }
        fixed += char;
        if (char !== ' ') previous = char;
        index++;
    }
    flush();
    return parts;
};

export const gapValues = parts => parts.filter(part => 'gap' in part).map(part => part.gap);

// Typed entries use the comma as decimal separator (the keypad shows the locale's sign but stores a comma).
export const sameEntries = (entries, values) => entries.length === values.length
    && entries.every((entry, index) => entry === values[index]);

/**
 * The gaps to fill for this step, or null when it is answered with tiles: below level 50, for tasks that
 * have several right answers (`typed: false`) and for answers without any number.
 */
export const typedAnswer = (task, answerTex, level) => {
    if (level < TYPED_FROM_LEVEL || task.data?.typed === false) return null;
    const parts = splitAnswer(answerTex);
    return gapValues(parts).length > 0 ? parts : null;
};

// One keypad press on the entries; returns the new entries and active gap.
export const pressKey = ({ entries, active }, key) => {
    const next = [...entries];
    const current = next[active] ?? '';
    if (key === 'next') return { entries: next, active: (active + 1) % next.length };
    if (key === 'back') {
        if (current === '' && active > 0) return { entries: next, active: active - 1 };
        next[active] = current.slice(0, -1);
        return { entries: next, active };
    }
    if (key === '-') {
        next[active] = current.startsWith('-') ? current.slice(1) : `-${current}`;
        return { entries: next, active };
    }
    if (key === ',') {
        if (current.includes(',')) return { entries: next, active };
        next[active] = `${current.replace(/^(-?)$/, '$10')},`;
        return { entries: next, active };
    }
    if (/^\d$/.test(key) && current.replace(/[-,]/g, '').length < 9) {
        next[active] = current === '0' ? key : current === '-0' ? `-${key}` : current + key;
    }
    return { entries: next, active };
};

export const entriesComplete = entries => entries.every(entry => /\d$/.test(entry));

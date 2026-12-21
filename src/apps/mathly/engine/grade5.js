// Grade 5 (Gymnasium Sachsen): whole numbers, divisibility, first fractions, decimals, measures and areas.
// Same contract as the grade 9 families: one step, one answer, distractors, levels 1..100.
// `figure` is the picture shown with the task, `solution` the picture shown after a wrong answer;
// `prompt` names the instruction (the UI translates it), `typed: false` keeps the tiles at every level.
import { fixedTask, grow, pick, randomInt, tierOf, uniqueTex } from './task-kit.js';

export const GRADE5_TYPES = Object.freeze(['naturals', 'divisibility', 'parts', 'decimals', 'measures']);

const gcd = (a, b) => (b === 0 ? Math.abs(a) : gcd(b, a % b));

// Whole numbers from 10 000 up get a thin space between groups of three digits.
export const numTex = value => {
    const digits = String(value);
    return value >= 10000 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') : digits;
};

// Decimals are exact integers of 10^-places; trailing zeros are dropped, the comma is `{,}` (the UI shows the locale's separator).
const decTex = (units, places) => {
    const scale = 10 ** places;
    const whole = Math.floor(units / scale);
    const fraction = String(units % scale).padStart(places, '0').replace(/0+$/, '');
    return fraction ? `${numTex(whole)}{,}${fraction}` : numTex(whole);
};
// A plain number (may be fractional) as TeX, rounded to six places.
const valueTex = value => {
    const units = Math.round(value * 1e6);
    return decTex(units, 6);
};

// The unknown in a question, in the same sans-serif face as the numbers.
const Q = '\\textsf{?}';
const fracTex = (n, d) => `\\frac{${n}}{${d}}`;
const unitName = unit => `\\textsf{${unit.replace('^', '}^{')}}`;
const unitTex = (value, unit) => `${typeof value === 'number' ? numTex(value) : value}\\,${unitName(unit)}`;

// Distractors that are numbers: positive (and whole when formatted as whole numbers), never the answer itself.
const numberChoices = (answer, candidates, format = valueTex) => uniqueTex(format(answer), candidates
    .filter(value => Number.isFinite(value) && value > 0 && value !== answer && (format !== numTex || Number.isInteger(value)))
    .map(format));

const task = (type, kind, question, answer, wrong, extra) => fixedTask(type, [kind], [question, answer], [wrong], extra);

// ---------------------------------------------------------------- whole numbers

const roundPlaces = [[10, 'roundTens'], [100, 'roundHundreds'], [1000, 'roundThousands'], [10000, 'roundTenThousands']];

const generateNaturals = level => {
    const tier = tierOf(level);
    const kinds = tier <= 1 ? ['add', 'subtract']
        : tier <= 2 ? ['add', 'subtract', 'multiply', 'round']
            : tier <= 3 ? ['add', 'subtract', 'multiply', 'divide', 'round', 'square']
                : tier <= 5 ? ['multiply', 'divide', 'round', 'square', 'laws', 'add']
                    : ['divide', 'round', 'square', 'laws', 'powerOfTen', 'multiply'];
    const kind = pick(kinds);
    const max = grow(level, 60, 9000);
    const sum = (answer, question) => task('naturals', kind, question, numTex(answer), numberChoices(answer, [
        answer + 10, answer - 10, answer + 1, answer - 1, answer + 100, answer - 100
    ], numTex));

    if (kind === 'add') {
        const a = randomInt(11, max);
        const b = randomInt(11, max);
        return sum(a + b, `${numTex(a)} + ${numTex(b)}`);
    }
    if (kind === 'subtract') {
        const a = randomInt(20, max + 20);
        const b = randomInt(5, a - 5);
        return sum(a - b, `${numTex(a)} - ${numTex(b)}`);
    }
    if (kind === 'multiply') {
        const a = randomInt(2, 9);
        const b = randomInt(tier <= 2 ? 2 : 11, grow(level, 10, 99));
        const answer = a * b;
        return task('naturals', kind, `${a} \\cdot ${b}`, numTex(answer), numberChoices(answer, [
            answer + a, answer - a, a * (b + 10), answer + 10, answer - 10, a + b
        ], numTex));
    }
    if (kind === 'divide') {
        const divisor = randomInt(2, 9);
        const quotient = randomInt(tier <= 4 ? 2 : 12, tier <= 4 ? grow(level, 12, 30) : grow(level, 30, 120));
        const dividend = divisor * quotient;
        return task('naturals', kind, `${numTex(dividend)} : ${divisor}`, numTex(quotient), numberChoices(quotient, [
            quotient + 1, quotient - 1, quotient + 10, quotient - 10, quotient * 10, dividend - divisor
        ], numTex));
    }
    if (kind === 'round') {
        const n = randomInt(120, grow(level, 999, 99999));
        const options = roundPlaces.filter(([place]) => place * 2 <= n);
        const [place, prompt] = pick(options);
        const lower = Math.floor(n / place) * place;
        if (n === lower) return generateNaturals(level);
        const answer = Math.round(n / place) * place;
        const other = answer === lower ? lower + place : lower;
        const line = { kind: 'numberline', from: lower, to: lower + place, step: place / 10, mark: n, labels: [lower, lower + place / 2, lower + place] };
        return task('naturals', kind, `${numTex(n)} \\approx \\;${Q}`, numTex(answer), numberChoices(answer, [
            other, Math.round(n / (place * 10)) * place * 10, Math.round(n / (place / 10)) * (place / 10), answer + place, answer - place, lower - place
        ].filter(value => value !== n), numTex), { prompt: { id: prompt }, figure: line, solution: { ...line, target: answer } });
    }
    if (kind === 'square') {
        const n = randomInt(tier <= 3 ? 2 : 11, tier <= 3 ? 12 : 20);
        const answer = n * n;
        return task('naturals', kind, `${n}^{2}`, numTex(answer), numberChoices(answer, [
            2 * n, answer + n, answer - n, (n + 1) ** 2, (n - 1) ** 2
        ], numTex));
    }
    if (kind === 'laws') {
        // Swap and group to get round numbers: 25 · 7 · 4 or 38 + 17 + 62.
        if (pick([true, false])) {
            const [a, c] = pick([[25, 4], [4, 25], [5, 2], [2, 5], [20, 5], [50, 2], [125, 8]]);
            const b = randomInt(3, grow(level, 9, 49));
            const answer = a * b * c;
            return task('naturals', kind, `${a} \\cdot ${b} \\cdot ${c}`, numTex(answer), numberChoices(answer, [
                a * b + c, answer / 10, answer * 10, answer + b, a + b + c
            ], numTex));
        }
        const hundred = pick([100, 100, 200, 1000]);
        const a = randomInt(11, hundred - 11);
        const c = hundred - a;
        const b = randomInt(11, grow(level, 49, 899));
        const answer = a + b + c;
        return sum(answer, `${a} + ${b} + ${c}`);
    }
    const a = randomInt(2, tier <= 7 ? 9 : 99);
    const k = randomInt(2, grow(level, 3, 6));
    const answer = a * 10 ** k;
    return task('naturals', kind, `${a} \\cdot 10^{${k}}`, numTex(answer), numberChoices(answer, [
        answer * 10, answer / 10, a * 10 * k, answer * 100
    ], numTex));
};

// ---------------------------------------------------------------- divisibility

const PRIMES = [2, 3, 5, 7, 11, 13];
const divides = (d, n) => n % d === 0;
const smallestPrimeFactor = n => {
    for (let p = 2; p * p <= n; p++) if (divides(p, n)) return p;
    return n;
};

const generateDivisibility = level => {
    const tier = tierOf(level);
    const kinds = tier <= 2 ? ['divisor', 'rule'] : tier <= 4 ? ['divisor', 'rule', 'smallestPrime'] : ['rule', 'smallestPrime', 'factorize', 'divisor'];
    const kind = pick(kinds);

    if (kind === 'divisor') {
        const n = randomInt(2, grow(level, 6, 30)) * randomInt(2, 9);
        const divisors = [];
        for (let d = 2; d < n; d++) if (divides(d, n)) divisors.push(d);
        if (divisors.length === 0) return generateDivisibility(level);
        const answer = pick(divisors);
        const others = [];
        for (let d = 2; d < n && others.length < 40; d++) if (!divides(d, n)) others.push(d);
        others.sort((x, y) => Math.abs(x - answer) - Math.abs(y - answer));
        return task('divisibility', kind, `${n} : \\;${Q}`, String(answer), numberChoices(answer, others.slice(0, 3), numTex),
            { prompt: { id: 'divisor' }, typed: false });
    }
    if (kind === 'rule') {
        const d = pick(tier <= 2 ? [2, 5, 10] : tier <= 5 ? [3, 4, 6, 2, 5] : [3, 4, 6, 9]);
        const max = grow(level, 60, 9999);
        const answer = d * randomInt(Math.ceil(12 / d), Math.floor(max / d));
        const wrong = [];
        for (const offset of [1, -1, 2, -2, 3, 4, -3, 10, -10, 11]) {
            const candidate = answer + offset;
            if (candidate > 1 && !divides(d, candidate)) wrong.push(candidate);
        }
        return task('divisibility', kind, `${Q}\\, : ${d}`, numTex(answer), numberChoices(answer, wrong, numTex),
            { prompt: { id: 'divisibleBy', n: d }, typed: false });
    }
    if (kind === 'smallestPrime') {
        const p = pick(tier <= 5 ? PRIMES.slice(0, 4) : PRIMES);
        let q = randomInt(p, grow(level, 12, 40));
        while (smallestPrimeFactor(q) < p) q++;
        const n = p * q;
        return task('divisibility', kind, numTex(n), String(p), numberChoices(p, [
            1, ...PRIMES.filter(prime => prime !== p && !divides(prime, n)), q
        ], numTex), { prompt: { id: 'smallestPrime' } });
    }
    // Prime factorisation of a number with three to five small prime factors.
    const count = randomInt(3, tier <= 7 ? 4 : 5);
    const factors = Array.from({ length: count }, () => pick(tier <= 6 ? [2, 2, 3, 3, 5] : [2, 3, 5, 7])).sort((x, y) => x - y);
    const n = factors.reduce((product, factor) => product * factor, 1);
    const powers = list => {
        const counts = new Map();
        for (const factor of list) counts.set(factor, (counts.get(factor) ?? 0) + 1);
        return [...counts].map(([base, exponent]) => (exponent === 1 ? String(base) : `${base}^{${exponent}}`)).join(' \\cdot ');
    };
    const answer = powers(factors);
    const merged = [factors[0] * factors[1], ...factors.slice(2)];
    const wrong = uniqueTex(answer, [
        [...new Set(factors)].join(' \\cdot '),
        merged.join(' \\cdot '),
        powers([...factors, factors[0]]),
        powers([...factors.slice(0, -1), factors.at(-1) === 2 ? 3 : 2]),
        `${factors[0]} \\cdot ${n / factors[0]}`
    ]);
    return task('divisibility', 'factorize', `${numTex(n)} =`, answer, wrong, { prompt: { id: 'factorize' } });
};

// ---------------------------------------------------------------- fractions (first steps)

const coprimeFraction = maxDenominator => {
    const d = randomInt(2, maxDenominator);
    const options = [];
    for (let n = 1; n < d; n++) if (gcd(n, d) === 1) options.push(n);
    return { n: pick(options), d };
};
const fractionValue = tex => {
    const match = /^\\frac\{(\d+)\}\{(\d+)\}$/.exec(tex);
    return match ? Number(match[1]) / Number(match[2]) : Number(tex.replace('{,}', '.').replace(/\\,/g, ''));
};
// Fraction distractors: valid TeX, positive, never the same value as the answer.
const fractionChoices = (answer, candidates) => uniqueTex(answer, candidates.filter(([n, d]) => n > 0 && d > 1)
    .map(([n, d]) => fracTex(n, d))
    .filter(tex => Math.abs(fractionValue(tex) - fractionValue(answer)) > 1e-9));

// Denominators that end as a decimal, with their percent.
const DECIMAL_FRACTIONS = [[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [9, 10], [1, 20], [3, 20], [1, 25], [7, 25], [1, 50], [13, 100], [1, 8], [3, 8]];

const generateParts = level => {
    const tier = tierOf(level);
    const kinds = tier <= 1 ? ['shaded'] : tier <= 2 ? ['shaded', 'numberline', 'reduce'] : tier <= 3 ? ['numberline', 'reduce', 'expand', 'shaded']
        : tier <= 5 ? ['reduce', 'expand', 'toDecimal', 'toPercent', 'compare'] : ['toDecimal', 'toPercent', 'toFraction', 'compare', 'reduce'];
    const kind = pick(kinds);

    if (kind === 'shaded' || kind === 'numberline') {
        const { n, d } = coprimeFraction(grow(level, 6, 12));
        const answer = fracTex(n, d);
        const wrong = fractionChoices(answer, [[d - n, d], [n, d - n], [d, n], [n, d + 1], [n + 1, d], [n - 1, d], [n + 1, d + 1], [n, d + 2]]);
        if (kind === 'shaded') {
            const figure = d <= 8 && tier <= 2 ? { kind: 'pie', parts: d, shaded: n } : { kind: 'bars', rows: [{ parts: d, shaded: n }] };
            return task('parts', kind, `\\frac{\\;${Q}\\;}{\\;${Q}\\;}`, answer, wrong, { prompt: { id: 'shaded' }, figure, solution: { ...figure, count: true } });
        }
        const figure = { kind: 'numberline', from: 0, to: 1, step: 1 / d, mark: n / d, labels: [0, 1] };
        return task('parts', kind, `\\frac{\\;${Q}\\;}{\\;${Q}\\;}`, answer, wrong, { prompt: { id: 'marked' }, figure, solution: { ...figure, count: true } });
    }
    if (kind === 'reduce' || kind === 'expand') {
        const { n, d } = coprimeFraction(tier <= 3 ? 6 : 9);
        const factor = randomInt(2, grow(level, 4, 12));
        const big = fracTex(n * factor, d * factor);
        const small = fracTex(n, d);
        const bars = { kind: 'bars', rows: [{ parts: d * factor, shaded: n * factor }, { parts: d, shaded: n }] };
        const solution = d * factor <= 30 ? bars : undefined;
        if (kind === 'reduce') {
            const half = factor % 2 === 0 && factor > 2 ? [[n * factor / 2, d * factor / 2]] : [];
            return task('parts', kind, `${big} =`, small, fractionChoices(small, [...half, [n, d * factor], [n * factor, d], [n + 1, d], [d, n], [n, d + 1]]),
                { prompt: { id: 'reduce' }, solution });
        }
        return task('parts', kind, `${small} = \\frac{\\;${Q}\\;}{${d * factor}}`, big, fractionChoices(big, [
            [n, d * factor], [n + factor, d * factor], [n * factor + 1, d * factor], [n * factor - 1, d * factor], [d * factor - n * factor, d * factor]
        ]), { solution });
    }
    if (kind === 'toDecimal' || kind === 'toPercent' || kind === 'toFraction') {
        const [n, d] = pick(tier <= 5 ? DECIMAL_FRACTIONS.slice(0, 11) : DECIMAL_FRACTIONS);
        const thousandths = Math.round(n * 1000 / d); // exact for every listed fraction
        const decimal = decTex(thousandths, 3);
        const percent = thousandths / 10;
        const line = { kind: 'numberline', from: 0, to: 1, step: 0.1, mark: n / d, labels: [0, 0.5, 1] };
        if (kind === 'toDecimal') {
            return task('parts', kind, `${fracTex(n, d)} =`, decimal, numberChoices(n / d, [
                Number(`${n}.${d}`), Number(`0.${n}${d}`), n / d + 0.1, n / d * 10, d / n
            ].map(value => Math.round(value * 1000) / 1000).filter(value => value < 100)), { solution: line });
        }
        if (kind === 'toPercent') {
            const fromDecimal = pick([true, false]);
            const pct = value => `${valueTex(value)}\\,\\%`;
            return task('parts', kind, `${fromDecimal ? decimal : fracTex(n, d)} =`, pct(percent), uniqueTex(pct(percent), [
                pct(n), pct(d), pct(percent / 10), pct(percent * 10), pct(percent + 5)
            ].filter(tex => !tex.startsWith('0\\'))), { solution: d <= 25 ? { kind: 'bars', rows: [{ parts: d, shaded: n }] } : undefined });
        }
        const answer = fracTex(n, d);
        return task('parts', kind, `${decimal} =`, answer, fractionChoices(answer, [
            [thousandths, 100], [n, d * 10], [d, n], [n + 1, d], [n, d + 1]
        ]), { prompt: { id: 'reduced' }, solution: line });
    }
    // The largest of four fractions with different values.
    const fractions = [];
    const values = new Set();
    while (fractions.length < 4) {
        const { n, d } = coprimeFraction(tier <= 5 ? 8 : 12);
        const value = n / d;
        if (values.has(value)) continue;
        values.add(value);
        fractions.push([n, d]);
    }
    const largest = fractions.reduce((best, entry) => (entry[0] / entry[1] > best[0] / best[1] ? entry : best));
    const answer = fracTex(...largest);
    const question = fractions.map(([n, d]) => fracTex(n, d)).join(';\\ ');
    return task('parts', 'compare', question, answer, fractions.filter(entry => entry !== largest).map(([n, d]) => fracTex(n, d)), {
        prompt: { id: 'largest' },
        typed: false,
        solution: { kind: 'bars', rows: fractions.map(([n, d]) => ({ parts: d, shaded: n })) }
    });
};

// ---------------------------------------------------------------- decimals

const generateDecimals = level => {
    const tier = tierOf(level);
    const kinds = tier <= 1 ? ['add'] : tier <= 2 ? ['add', 'subtract', 'round'] : tier <= 3 ? ['add', 'subtract', 'round', 'multiply']
        : tier <= 4 ? ['subtract', 'round', 'multiply', 'shift'] : tier <= 5 ? ['add', 'multiply', 'shift', 'divide', 'round'] : ['shift', 'divide', 'mean', 'multiply', 'subtract', 'round'];
    const kind = pick(kinds);
    const max = grow(level, 50, 2000); // in hundredths at most twenty and some
    const units = places => randomInt(places === 1 ? 2 : 11, places === 1 ? Math.max(12, Math.round(max / 10)) : max);
    const fromHundredths = value => value / 100;
    const answerChoices = (answer, extra) => numberChoices(answer, [answer + 0.1, answer - 0.1, answer + 1, answer * 10, answer / 10, ...extra]
        .map(value => Math.round(value * 1000) / 1000));

    if (kind === 'add' || kind === 'subtract') {
        const placesA = tier <= 3 ? 1 : pick([1, 2]);
        const placesB = tier <= 3 ? 1 : pick([1, 2]);
        let a = units(placesA) * (placesA === 1 ? 10 : 1);
        let b = units(placesB) * (placesB === 1 ? 10 : 1);
        if (kind === 'subtract' && b > a) [a, b] = [b, a];
        if (kind === 'subtract' && a === b) a += 10;
        const answer = fromHundredths(kind === 'add' ? a + b : a - b);
        // Classic slip: lining up the last digits instead of the commas.
        const shifted = placesA !== placesB ? [fromHundredths(kind === 'add' ? a / (placesA === 1 ? 10 : 1) + b / (placesB === 1 ? 10 : 1) : Math.abs(a / (placesA === 1 ? 10 : 1) - b / (placesB === 1 ? 10 : 1)))] : [];
        return task('decimals', kind, `${decTex(a, 2)} ${kind === 'add' ? '+' : '-'} ${decTex(b, 2)}`, valueTex(answer), answerChoices(answer, shifted));
    }
    if (kind === 'round') {
        const [place, prompt] = pick([[1, 'roundOnes'], [0.1, 'roundTenths'], [0.01, 'roundHundredths']].slice(0, tier <= 3 ? 2 : 3));
        const thousandths = randomInt(1001, grow(level, 9999, 99999));
        const value = thousandths / 1000;
        const step = Math.round(place * 1000);
        const lower = Math.floor(thousandths / step) * step;
        if (lower === thousandths) return generateDecimals(level);
        const answer = Math.round(thousandths / step) * step / 1000;
        const other = (answer * 1000 === lower ? lower + step : lower) / 1000;
        const line = { kind: 'numberline', from: lower / 1000, to: (lower + step) / 1000, step: place / 10, mark: value, labels: [lower / 1000, (lower + step) / 1000] };
        return task('decimals', kind, `${decTex(thousandths, 3)} \\approx \\;${Q}`, valueTex(answer), numberChoices(answer, [
            other, Math.trunc(value / (place * 10)) * place * 10 || value + 1, Math.round(value / (place / 10)) * place / 10, answer + place * 10
        ].map(entry => Math.round(entry * 1000) / 1000).filter(entry => entry !== value)), { prompt: { id: prompt }, figure: line, solution: { ...line, target: answer } });
    }
    if (kind === 'multiply' || kind === 'divide') {
        const digit = randomInt(2, 9);
        const places = tier <= 4 ? 1 : pick([1, 2]);
        const scale = 10 ** places;
        const a = randomInt(2, grow(level, 15, 300));
        const product = a * digit;
        if (kind === 'multiply') {
            const answer = product / scale;
            return task('decimals', kind, `${decTex(a, places)} \\cdot ${digit}`, valueTex(answer), answerChoices(answer, [answer + digit / scale]));
        }
        const answer = a / scale;
        return task('decimals', kind, `${decTex(product, places)} : ${digit}`, valueTex(answer), answerChoices(answer, [answer + 1 / scale]));
    }
    if (kind === 'shift') {
        const places = pick([1, 2]);
        const a = randomInt(11, grow(level, 99, 9999));
        const value = a / 10 ** places;
        const k = randomInt(1, 3);
        const multiply = pick([true, false]);
        const answer = Math.round((multiply ? value * 10 ** k : value / 10 ** k) * 1e6) / 1e6;
        const other = j => Math.round((multiply ? value * 10 ** j : value / 10 ** j) * 1e6) / 1e6;
        return task('decimals', kind, `${decTex(a, places)} ${multiply ? '\\cdot' : ':'} ${numTex(10 ** k)}`, valueTex(answer), numberChoices(answer, [
            other(k + 1), other(k - 1), Math.round((multiply ? value / 10 ** k : value * 10 ** k) * 1e6) / 1e6, other(k + 2)
        ]));
    }
    // Arithmetic mean of three to five whole numbers; the mean is whole or ends in ,5.
    const count = randomInt(3, tier <= 7 ? 4 : 5);
    const values = Array.from({ length: count }, () => randomInt(1, grow(level, 12, 60)));
    const total = values.reduce((sum, value) => sum + value, 0);
    const mean = total / count;
    if (Math.round(mean * 10) !== mean * 10) return generateDecimals(level);
    const sorted = [...values].sort((x, y) => x - y);
    return task('decimals', 'mean', values.join(';\\ '), valueTex(mean), numberChoices(mean, [
        total, total / (count - 1), mean + 1, mean - 1, sorted[Math.floor(count / 2)], (sorted[0] + sorted.at(-1)) / 2 + 1
    ].map(value => Math.round(value * 10) / 10)), { prompt: { id: 'mean' }, solution: { kind: 'columns', values, mean } });
};

// ---------------------------------------------------------------- measures and areas

const CONVERSIONS = {
    length: [['km', 'm', 1000], ['m', 'dm', 10], ['m', 'cm', 100], ['dm', 'cm', 10], ['cm', 'mm', 10], ['m', 'mm', 1000]],
    mass: [['t', 'kg', 1000], ['kg', 'g', 1000], ['g', 'mg', 1000]],
    time: [['h', 'min', 60], ['min', 's', 60], ['d', 'h', 24]],
    areaUnits: [['m^2', 'dm^2', 100], ['dm^2', 'cm^2', 100], ['cm^2', 'mm^2', 100], ['m^2', 'cm^2', 10000]],
    volumeUnits: [['dm^3', 'cm^3', 1000], ['l', 'ml', 1000], ['m^3', 'dm^3', 1000], ['cm^3', 'mm^3', 1000]]
};

const generateMeasures = level => {
    const tier = tierOf(level);
    const kinds = tier <= 1 ? ['length'] : tier <= 2 ? ['length', 'mass', 'time'] : tier <= 3 ? ['length', 'mass', 'time', 'perimeter']
        : tier <= 4 ? ['mass', 'time', 'perimeter', 'area'] : tier <= 5 ? ['perimeter', 'area', 'areaUnits', 'decimalUnits', 'time']
            : tier <= 6 ? ['area', 'areaUnits', 'decimalUnits', 'volume', 'perimeter'] : ['areaUnits', 'decimalUnits', 'volume', 'surface', 'missingSide', 'volumeUnits'];
    const kind = pick(kinds);

    if (kind in CONVERSIONS || kind === 'decimalUnits') {
        const [big, small, factor] = pick(kind === 'decimalUnits' ? [...CONVERSIONS.length, ...CONVERSIONS.mass] : CONVERSIONS[kind]);
        // Upwards (big unit to small) at first, later also back down; decimal units start from a comma number.
        const down = kind !== 'time' && tier >= 4 && pick([true, false]);
        let amount;
        if (kind === 'decimalUnits') {
            const tenths = randomInt(11, grow(level, 49, 199));
            amount = tenths / 10;
            if (Math.round(amount * factor) !== amount * factor || tenths % 10 === 0) return generateMeasures(level);
        } else {
            amount = randomInt(2, grow(level, 9, 90));
        }
        const result = amount * factor;
        const [from, to, given, answer] = down && kind !== 'decimalUnits' ? [small, big, result, amount] : [big, small, amount, result];
        const extra = kind === 'time' ? [amount * 100, amount * 10, result + factor, result - factor] : [answer * 10, answer / 10, answer * 100, answer / 100, answer * 1000];
        const wrong = numberChoices(answer, extra.map(value => Math.round(value * 1000) / 1000)).map(tex => unitTex(tex, to));
        return task('measures', kind, `${unitTex(valueTex(given), from)} = \\;${Q}\\,${unitName(to)}`, unitTex(valueTex(answer), to), wrong);
    }
    const unit = pick(tier <= 6 ? ['cm', 'm'] : ['cm', 'dm', 'm', 'mm']);
    const a = randomInt(2, grow(level, 9, 30));
    let b = randomInt(2, grow(level, 7, 25));
    if (b === a) b++;
    const rect = { kind: 'rect', a, b, unit };
    if (kind === 'perimeter') {
        const answer = 2 * (a + b);
        return task('measures', kind, `u = \\;${Q}`, unitTex(answer, unit), [
            unitTex(a + b, unit), unitTex(a * b, unit), unitTex(2 * a + b, unit), unitTex(a * b, `${unit}^2`)
        ].filter(tex => tex !== unitTex(answer, unit)), { prompt: { id: 'perimeter' }, figure: rect, solution: { ...rect, show: 'perimeter' } });
    }
    if (kind === 'area') {
        const answer = a * b;
        return task('measures', kind, `A = \\;${Q}`, unitTex(answer, `${unit}^2`), uniqueTex(unitTex(answer, `${unit}^2`), [
            unitTex(answer, unit), unitTex(2 * (a + b), `${unit}^2`), unitTex(a + b, `${unit}^2`), unitTex(2 * answer, `${unit}^2`)
        ]), { prompt: { id: 'area' }, figure: rect, solution: { ...rect, show: 'area' } });
    }
    if (kind === 'missingSide') {
        const area = a * b;
        const figure = { ...rect, unknown: 'b' };
        return task('measures', kind, `A = ${unitTex(area, `${unit}^2`)}`, unitTex(b, unit), numberChoices(b, [
            area - a, b + 1, b - 1, 2 * b, area / 2 - a
        ], numTex).map(tex => unitTex(tex, unit)), { prompt: { id: 'missingSide' }, figure, solution: { ...figure, show: 'area' } });
    }
    const c = randomInt(2, grow(level, 6, 15));
    const box = { kind: 'cuboid', a: Math.min(a, 12), b: Math.min(b, 12), c, unit };
    const [x, y, z] = [box.a, box.b, c];
    if (kind === 'volume') {
        const answer = x * y * z;
        return task('measures', kind, `V = \\;${Q}`, unitTex(answer, `${unit}^3`), uniqueTex(unitTex(answer, `${unit}^3`), [
            unitTex(answer, `${unit}^2`), unitTex(x + y + z, `${unit}^3`), unitTex(2 * (x * y + y * z + z * x), `${unit}^3`), unitTex(x * y, `${unit}^3`)
        ]), { prompt: { id: 'volume' }, figure: box, solution: { ...box, show: 'volume' } });
    }
    const answer = 2 * (x * y + y * z + z * x);
    return task('measures', 'surface', `A_{O} = \\;${Q}`, unitTex(answer, `${unit}^2`), uniqueTex(unitTex(answer, `${unit}^2`), [
        unitTex(x * y * z, `${unit}^2`), unitTex(x * y + y * z + z * x, `${unit}^2`), unitTex(answer, `${unit}^3`), unitTex(2 * x * y + y * z, `${unit}^2`)
    ]), { prompt: { id: 'surface' }, figure: box, solution: { ...box, show: 'surface' } });
};

export const GRADE5_GENERATORS = Object.freeze({
    naturals: generateNaturals,
    divisibility: generateDivisibility,
    parts: generateParts,
    decimals: generateDecimals,
    measures: generateMeasures
});

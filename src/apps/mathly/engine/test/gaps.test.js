import { test } from 'vitest';
import assert from 'node:assert/strict';
import { entriesComplete, gapValues, pressKey, sameEntries, splitAnswer, typedAnswer } from '../gaps.js';
import { GRADE_TYPES, generateTask, getNextStep, MAX_LEVEL, TASK_TYPES } from '../math-engine.js';

const template = tex => splitAnswer(tex).map(part => ('gap' in part ? '□' : part.tex)).join('');

test('numbers become gaps, structure stays', () => {
    assert.equal(template('x^{2} + 6x + 9'), 'x^{2} + □x + □');
    assert.deepEqual(gapValues(splitAnswer('x^{2} - 6x + 9')), ['6', '9']);
    assert.equal(template('\\frac{3}{4}'), '\\frac{□}{□}');
    assert.deepEqual(gapValues(splitAnswer('-\\frac{3}{4}')), ['-3', '4']);
    assert.deepEqual(gapValues(splitAnswer('x = -5')), ['-5']);
    assert.deepEqual(gapValues(splitAnswer('3^{-4}')), ['3', '-4']);
    assert.equal(template('2^{2} \\cdot 3 \\cdot 5'), '□^{□} \\cdot □ \\cdot □');
    assert.equal(template('28\\,\\textsf{cm}^{2}'), '□\\,\\textsf{cm}^{2}');
    assert.deepEqual(gapValues(splitAnswer('30\\,000\\,\\textsf{mm}')), ['30000']);
    assert.deepEqual(gapValues(splitAnswer('0{,}75')), ['0,75']);
    assert.deepEqual(gapValues(splitAnswer('12{,}5\\,\\%')), ['12,5']);
    assert.equal(template('-x + 4'), '-x + □');
});

test('the keypad edits the active gap', () => {
    let state = { entries: ['', ''], active: 0 };
    for (const key of ['0', ',', '7', '5', 'next', '-', '3']) state = pressKey(state, key);
    assert.deepEqual(state.entries, ['0,75', '-3']);
    state = pressKey(state, 'back');
    assert.deepEqual(state.entries, ['0,75', '-']);
    assert.equal(entriesComplete(state.entries), false);
    assert.equal(pressKey({ entries: [''], active: 0 }, ',').entries[0], '0,');
    assert.equal(pressKey({ entries: ['0'], active: 0 }, '4').entries[0], '4');
    assert.equal(pressKey({ entries: ['', '5'], active: 1 }, 'next').active, 0);
    assert.ok(sameEntries(['6', '9'], ['6', '9']));
    assert.ok(!sameEntries(['6', '09'], ['6', '9']));
});

test('from level 50 every family types its answer unless several answers are right', () => {
    for (const type of TASK_TYPES) {
        for (let run = 0; run < 60; run++) {
            const task = generateTask(type, MAX_LEVEL);
            const step = getNextStep(task);
            assert.equal(typedAnswer(task, step.answerTex, 49), null);
            const parts = typedAnswer(task, step.answerTex, 50);
            if (task.data.typed === false) assert.equal(parts, null);
            else assert.ok(parts && gapValues(parts).every(value => /^-?\d+(,\d+)?$/.test(value)), `${type}: ${step.answerTex}`);
        }
    }
    assert.ok(GRADE_TYPES[5].every(type => TASK_TYPES.includes(type)));
});

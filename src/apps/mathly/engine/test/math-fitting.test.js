import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fittedMathScale, sharedMathScale } from '../math-layout.js';

const read = file => readFile(resolve(import.meta.dirname, '../..', file), 'utf8');
const [block, fit] = await Promise.all([
    read('components/math-block.tsx'),
    read('hooks/use-math-fit.ts')
]);

test('React formula renderer waits for fonts and applies a shared answer scale', () => {
    assert.match(block, /katex\.render\(`\\\\mathsf\{\$\{localized\}\}`, element, \{\s*displayMode: true,\s*throwOnError: true,/);
    // Only the gaps of typed answers may use an HTML extension, and only \htmlClass.
    assert.match(block, /trust: trust \? \(context\) => context\.command === "\\\\htmlClass" : false/);
    assert.match(fit, /document\.fonts\.ready\s*\.then\(\(\) => \{\s*fontsReady = true\s*fit\(\)/);
    assert.match(fit, /new ResizeObserver\(fit\)/);
    assert.match(fit, /sharedMathScale\(choices\.map/);
    assert.match(fit, /content\.style\.setProperty\(\s*"--math-scale"/);
});

test('formula fitting keeps formulas hidden when measurement cannot be completed', () => {
    assert.match(fit, /measurements\.some\(\(item\) => !item \|\| item\.scale === null\)/);
    assert.match(fit, /new Error\(t\("errFitSpace"\)\)/);
    assert.match(fit, /new Error\(t\("errFitShared"\)\)/);
    assert.match(fit, /if \(disposed \|\| !fontsReady\) return/);
});

test('formula scale math rejects invalid measurements and applies the tightest answer scale', () => {
    const scale = fittedMathScale(300, 32, 600, 100);
    assert.equal(scale, 0.3072);
    assert.equal(fittedMathScale(300, 32, 0, 100), null);
    assert.equal(fittedMathScale(300, 32, 200, 100), 0.3072);
    assert.equal(sharedMathScale([0.8, 0.4, 0.6]), 0.4);
    assert.equal(sharedMathScale([]), null);
});

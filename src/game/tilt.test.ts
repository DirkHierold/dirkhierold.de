import { describe, expect, it } from 'vitest';

import { TiltReference } from './tilt';

function measure(rest: [number, number], now: [number, number]) {
  const reference = new TiltReference();
  reference.tilt(...rest);
  return reference.tilt(...now);
}

describe('TiltReference', () => {
  it('matches the raw angles when the rest position is flat', () => {
    expect(measure([0, 0], [20, 0]).y).toBeCloseTo(20);
    expect(measure([0, 0], [0, -30]).x).toBeCloseTo(-30);
  });

  it('takes the first measurement as rest position', () => {
    const tilt = measure([60, 0], [60, 0]);
    expect(tilt.x).toBeCloseTo(0);
    expect(tilt.y).toBeCloseTo(0);
  });

  it('measures from a phone held at 60° while sitting', () => {
    expect(measure([60, 0], [75, 0]).y).toBeCloseTo(15);
    expect(measure([60, 0], [45, 0]).y).toBeCloseTo(-15);
    const right = measure([60, 0], [60, 15]);
    expect(right.x).toBeGreaterThan(5);
    expect(Math.abs(right.y)).toBeLessThan(2);
  });

  it('stays stable with the phone held upright', () => {
    const tilt = measure([88, 0], [88, 1]);
    expect(Math.abs(tilt.x)).toBeLessThan(1);
    expect(Math.abs(tilt.y)).toBeLessThan(1);
  });

  it('works overhead while lying down, screen facing down', () => {
    expect(measure([150, 0], [165, 0]).y).toBeCloseTo(15);
    expect(measure([150, 0], [150, 10]).x).toBeLessThan(0);
  });

  it('starts over after reset', () => {
    const reference = new TiltReference();
    reference.tilt(0, 0);
    reference.reset();
    reference.tilt(40, 0);
    expect(reference.tilt(40, 0).y).toBeCloseTo(0);
  });
});

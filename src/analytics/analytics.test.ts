import { describe, expect, test } from 'vitest';
import { distance, normalizedError } from './distance';
import { countCorrections, detectOvershoot, detectUndershoot } from './overshoot';
import { iqr, mad, median, outlierIndexes } from './robustStats';
import { pathEfficiency, pathLength } from './trajectory';
const start = { x: 0, y: 0 },
  target = { x: 100, y: 0 };
describe('geometry', () => {
  test('calculates click distance and normalized error', () => {
    expect(distance(start, { x: 3, y: 4 })).toBe(5);
    expect(normalizedError({ x: 110, y: 0 }, target, 20)).toBe(0.5);
  });
  test('calculates path length and efficiency', () => {
    const points = [
      { x: 50, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(pathLength(points, start)).toBe(100);
    expect(pathEfficiency(start, target, points)).toBe(1);
  });
  test('returns zero efficiency without movement', () =>
    expect(pathEfficiency(start, target, [])).toBe(0));
});
describe('trajectory classification', () => {
  test('detects a clear overshoot and pullback', () => {
    const points = [
      { x: 70, y: 0 },
      { x: 110, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(detectOvershoot(points, start, target)).toBe(true);
  });
  test('detects an undershoot then compensation', () => {
    const points = [
      { x: 50, y: 0 },
      { x: 48, y: 0 },
      { x: 90, y: 0 },
      { x: 100, y: 0 },
    ];
    expect(detectUndershoot(points, start, target)).toBe(true);
  });
  test('counts meaningful reversals', () => {
    const points = [
      { x: 20, y: 0 },
      { x: 40, y: 0 },
      { x: 30, y: 0 },
      { x: 50, y: 0 },
    ];
    expect(countCorrections(points, start, target)).toBe(2);
  });
  test('ignores direct movement', () =>
    expect(
      countCorrections(
        [
          { x: 20, y: 0 },
          { x: 50, y: 0 },
          { x: 100, y: 0 },
        ],
        start,
        target,
      ),
    ).toBe(0));
});
describe('robust statistics', () => {
  test('calculates median, IQR and MAD', () => {
    expect(median([1, 9, 3, 2])).toBe(2.5);
    expect(iqr([1, 2, 3, 4])).toBe(1.5);
    expect(mad([1, 2, 3])).toBe(1);
  });
  test('marks extreme values and keeps zero MAD safe', () => {
    expect(outlierIndexes([10, 11, 10, 100]).has(3)).toBe(true);
    expect(outlierIndexes([2, 2, 2, 20]).size).toBe(0);
  });
});

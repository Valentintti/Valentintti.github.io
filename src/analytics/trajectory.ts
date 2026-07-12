import type { Point, PointerSample } from '../types/training';
import { distance } from './distance';
export const smoothSamples = (samples: PointerSample[]) =>
  samples.map((sample, index) => {
    const slice = samples.slice(Math.max(0, index - 1), Math.min(samples.length, index + 2));
    return {
      ...sample,
      x: slice.reduce((sum, item) => sum + item.x, 0) / slice.length,
      y: slice.reduce((sum, item) => sum + item.y, 0) / slice.length,
    };
  });
export const pathLength = (samples: Point[], start?: Point) => {
  if (!samples.length) return 0;
  let total = start ? distance(start, samples[0]) : 0;
  for (let i = 1; i < samples.length; i += 1) total += distance(samples[i - 1], samples[i]);
  return total;
};
export const pathEfficiency = (start: Point, target: Point, samples: Point[]) => {
  const actual = pathLength(samples, start);
  if (actual === 0) return 0;
  return Math.min(1, distance(start, target) / actual);
};
export const projectionProgress = (point: Point, start: Point, target: Point) => {
  const vx = target.x - start.x,
    vy = target.y - start.y;
  const denominator = vx * vx + vy * vy;
  if (!denominator) return 0;
  return ((point.x - start.x) * vx + (point.y - start.y) * vy) / denominator;
};

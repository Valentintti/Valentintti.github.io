import type { Point } from '../types/training';
import { distance } from './distance';
import { projectionProgress } from './trajectory';
const progressSeries = (samples: Point[], start: Point, target: Point) =>
  samples.map((point) => projectionProgress(point, start, target));
export function detectOvershoot(samples: Point[], start: Point, target: Point) {
  const p = progressSeries(samples, start, target);
  const peak = Math.max(0, ...p);
  if (peak <= 1.05) return false;
  const peakIndex = p.indexOf(peak);
  return p.slice(peakIndex + 1).some((value) => peak - value >= 0.04);
}
export function detectUndershoot(samples: Point[], start: Point, target: Point) {
  const p = progressSeries(samples, start, target);
  for (let i = 1; i < p.length - 1; i += 1) {
    if (p[i] < 0.9 && p[i] <= p[i - 1] && p.slice(i + 1).some((value) => value - p[i] >= 0.04))
      return true;
  }
  return false;
}
export function countCorrections(samples: Point[], start: Point, target: Point) {
  if (samples.length < 3) return 0;
  const p = progressSeries(samples, start, target);
  let corrections = 0;
  let direction = 0;
  let anchor = 0;
  for (let i = 1; i < p.length; i += 1) {
    const delta = p[i] - p[i - 1];
    const next = Math.sign(delta);
    if (!next) continue;
    if (direction && next !== direction && distance(samples[anchor], samples[i]) >= 4) {
      corrections += 1;
      anchor = i;
    }
    if (!direction || next !== direction) direction = next;
  }
  return corrections;
}

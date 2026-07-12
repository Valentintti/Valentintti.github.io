import type { Point } from '../types/training';
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const normalizedError = (click: Point, target: Point, radius: number) =>
  distance(click, target) / radius;

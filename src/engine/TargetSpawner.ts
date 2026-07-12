import type { Point, Target, TargetCategory } from '../types/training';

export class SeededRandom {
  constructor(private state: number) {
    if (!state) this.state = 0x6d2b79f5;
  }
  next() {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
export interface SpawnBounds {
  width: number;
  height: number;
  hudTop?: number;
  margin?: number;
  minDistance?: number;
}
export class TargetSpawner {
  private last?: Point;
  constructor(private rng: SeededRandom) {}
  spawn(index: number, bounds: SpawnBounds, now: number, category?: TargetCategory): Target {
    const selected = category ?? (['micro', 'medium', 'wide'] as const)[index % 3];
    const radius = selected === 'micro' ? 22 : selected === 'medium' ? 30 : 38;
    const margin = Math.max(bounds.margin ?? 36, radius + 8);
    const top = Math.max(bounds.hudTop ?? 72, margin);
    let point = { x: bounds.width / 2, y: bounds.height / 2 };
    for (let attempt = 0; attempt < 40; attempt += 1) {
      point = {
        x: margin + this.rng.next() * (bounds.width - margin * 2),
        y: top + this.rng.next() * (bounds.height - top - margin),
      };
      if (
        !this.last ||
        Math.hypot(point.x - this.last.x, point.y - this.last.y) >= (bounds.minDistance ?? 130)
      )
        break;
    }
    this.last = point;
    return {
      id: `target-${index}-${Math.round(now)}`,
      ...point,
      radius,
      spawnedAt: now,
      expiresAt: now + 2500,
      category: selected,
    };
  }
}

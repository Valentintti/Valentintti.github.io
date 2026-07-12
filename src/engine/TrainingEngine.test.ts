import { describe, expect, test, vi } from 'vitest';
import { SeededRandom, TargetSpawner } from './TargetSpawner';
import { TrainingEngine } from './TrainingEngine';

describe('TargetSpawner', () => {
  test('is reproducible and avoids the HUD', () => {
    const a = new TargetSpawner(new SeededRandom(9));
    const b = new TargetSpawner(new SeededRandom(9));
    const first = a.spawn(0, { width: 1000, height: 700, hudTop: 90 }, 0);
    expect(first).toEqual(b.spawn(0, { width: 1000, height: 700, hudTop: 90 }, 0));
    expect(first.y).toBeGreaterThanOrEqual(90);
  });
});
describe('TrainingEngine', () => {
  test('collects movement and marks warmup', () => {
    let now = 0;
    vi.stubGlobal('crypto', { randomUUID: () => `id-${now}` });
    const engine = new TrainingEngine({
      width: 1000,
      height: 700,
      mode: 'challenge',
      targetCount: 1,
      warmupCount: 1,
      now: () => now,
    });
    engine.start();
    now = 10;
    engine.move(5, 0);
    now = 20;
    engine.click();
    expect(engine.finish().trials[0].excludedReason).toBe('warmup');
  });
  test('invalidates an interrupted trial', () => {
    let now = 0;
    vi.stubGlobal('crypto', { randomUUID: () => `id-${now}` });
    const engine = new TrainingEngine({
      width: 1000,
      height: 700,
      mode: 'challenge',
      targetCount: 1,
      now: () => now,
    });
    engine.start();
    now = 20;
    engine.pause('pointer_lock_lost');
    expect(engine.finish().trials[0].excludedReason).toBe('pointer_lock_lost');
    expect(engine.snapshot().target).toBeUndefined();
  });
});

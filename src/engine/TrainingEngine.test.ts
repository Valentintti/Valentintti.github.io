import { describe, expect, test, vi } from 'vitest';
import { SeededRandom, TargetSpawner } from './TargetSpawner';
import { TrainingEngine } from './TrainingEngine';
import { gameProfiles } from '../profiles/gameProfiles';

const input = { gameProfile: gameProfiles.valorant, sensitivity: 0.35 };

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
      ...input,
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
      ...input,
    });
    engine.start();
    now = 20;
    engine.pause('pointer_lock_lost');
    expect(engine.finish().trials[0].excludedReason).toBe('pointer_lock_lost');
    expect(engine.snapshot().target).toBeUndefined();
  });
  test('keeps the crosshair fixed while a rightward move shifts the target left', () => {
    const engine = new TrainingEngine({
      width: 1920,
      height: 1080,
      mode: 'challenge',
      targetCount: 1,
      seed: 12,
      ...input,
    });
    engine.start();
    const before = engine.snapshot().target!;
    engine.move(20, 0);
    const after = engine.snapshot().target!;
    expect(after.x).toBeLessThan(before.x);
    expect(engine.snapshot().cursor.x).toBeGreaterThan(0);
  });
  test('updates projection and session dimensions after fullscreen-style resizing', () => {
    const engine = new TrainingEngine({
      width: 1000,
      height: 700,
      mode: 'challenge',
      targetCount: 1,
      seed: 12,
      ...input,
    });
    engine.start();
    const before = engine.snapshot().target!;

    engine.resize(1600, 900);

    const after = engine.snapshot().target!;
    expect(after.x).not.toBe(before.x);
    expect(engine.finish().environment).toMatchObject({
      viewportWidth: 1600,
      viewportHeight: 900,
    });
  });
  test('stores the same perspective error used by fixed-crosshair hit detection', () => {
    const engine = new TrainingEngine({
      width: 1920,
      height: 1080,
      mode: 'challenge',
      targetCount: 1,
      ...input,
    });
    engine.start();
    const internal = engine as unknown as {
      camera: { yawDeg: number; pitchDeg: number };
      target: { x: number; yawDeg: number; pitchDeg: number; radius: number };
    };
    internal.target.x = 400;
    internal.target.yawDeg = 30;
    internal.target.pitchDeg = 0;
    internal.target.radius = 30;
    internal.camera = { yawDeg: 29, pitchDeg: 0 };

    engine.click(100);

    const trial = engine.finish().trials[0];
    expect(trial.hit).toBe(true);
    expect(trial.click?.normalizedError).toBeLessThanOrEqual(1);
    expect(trial.click?.distanceToCenter).toBeCloseTo(
      Math.hypot(trial.click!.x - trial.target.x, trial.click!.y - trial.target.y),
    );
  });
});

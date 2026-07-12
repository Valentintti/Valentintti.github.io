import { describe, expect, test } from 'vitest';
import { gameProfiles } from '../profiles/gameProfiles';
import {
  horizontalFovDegrees,
  projectAngularTarget,
  projectionViewport,
  screenPointToAngularOffset,
} from './GameProjection';

describe('game FOV projection', () => {
  test('uses fixed VALORANT FOV and CS2 Hor+ widescreen FOV', () => {
    expect(horizontalFovDegrees(gameProfiles.valorant, 'native', 16 / 9)).toBe(103);
    expect(horizontalFovDegrees(gameProfiles.cs2, 'native', 4 / 3)).toBeCloseTo(90, 8);
    expect(horizontalFovDegrees(gameProfiles.cs2, 'native', 16 / 9)).toBeCloseTo(106.26, 2);
  });

  test('keeps both CS2 4:3 modes at a 90 degree logical FOV', () => {
    expect(horizontalFovDegrees(gameProfiles.cs2, 'stretched-4-3', 16 / 9)).toBe(90);
    expect(horizontalFovDegrees(gameProfiles.cs2, 'black-bars-4-3', 16 / 9)).toBe(90);

    expect(projectionViewport(1920, 1080, 'stretched-4-3')).toMatchObject({
      x: 0,
      width: 1920,
      logicalAspectRatio: 4 / 3,
    });
    expect(projectionViewport(1920, 1080, 'black-bars-4-3')).toMatchObject({
      x: 240,
      width: 1440,
      logicalAspectRatio: 4 / 3,
    });
  });

  test('moves a stationary target left when the camera turns right', () => {
    const options = {
      width: 1920,
      height: 1080,
      profile: gameProfiles.valorant,
      displayMode: 'native' as const,
    };
    const before = projectAngularTarget(
      { yawDeg: 10, pitchDeg: 0 },
      { yawDeg: 0, pitchDeg: 0 },
      options,
    );
    const after = projectAngularTarget(
      { yawDeg: 10, pitchDeg: 0 },
      { yawDeg: 5, pitchDeg: 0 },
      options,
    );

    expect(after.x).toBeLessThan(before.x);
    expect(after.x).toBeGreaterThan(960);
  });

  test('round-trips angular offsets through perspective projection', () => {
    const options = {
      width: 2560,
      height: 1440,
      profile: gameProfiles.cs2,
      displayMode: 'native' as const,
    };
    const projected = projectAngularTarget(
      { yawDeg: 18, pitchDeg: -7 },
      { yawDeg: 0, pitchDeg: 0 },
      options,
    );
    const angles = screenPointToAngularOffset(projected, options);

    expect(angles.yawDeg).toBeCloseTo(18, 8);
    expect(angles.pitchDeg).toBeCloseTo(-7, 8);
    expect(projected.visible).toBe(true);
  });
});

import { describe, expect, test } from 'vitest';
import {
  migrateAppSettings,
  migrateUserConfig,
  normalizeGameProfileId,
  parseInputCalibration,
} from './config';

describe('user config migration', () => {
  test('maps legacy tactical profile ids to named games', () => {
    expect(normalizeGameProfileId('tactical-a')).toBe('valorant');
    expect(normalizeGameProfileId('tactical-b')).toBe('cs2');
  });

  test('adds a safe display mode to version 1 settings', () => {
    expect(
      migrateUserConfig({
        gameProfileId: 'tactical-b',
        dpi: 800,
        sensitivity: 1.1,
        resolution: '1920×1080',
        browserZoomConfirmed: true,
        accelerationDisabled: true,
        firstTest: false,
      }),
    ).toMatchObject({ gameProfileId: 'cs2', displayMode: 'native' });
  });

  test('rejects unsafe calibration factors instead of applying them at runtime', () => {
    expect(
      parseInputCalibration({
        calibrationVersion: 2,
        factor: Number.NaN,
        dpi: 800,
        rawInputMode: 'raw',
        userAgent: 'test',
        measuredDistanceCm: 20,
        rotationDegrees: 180,
        samples: [1000, -1000],
        createdAt: '2026-07-13T10:00:00.000Z',
      }),
    ).toBeUndefined();
  });

  test('drops the retired sound setting while preserving reduced motion', () => {
    expect(migrateAppSettings({ reducedMotion: true, soundEnabled: false })).toEqual({
      reducedMotion: true,
    });
  });
});

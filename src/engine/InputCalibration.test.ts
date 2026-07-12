import { describe, expect, test } from 'vitest';
import {
  calculateCalibrationFactor,
  calibrationVariation,
  validCalibrationFactor,
} from './InputCalibration';
import type { UserConfig } from '../types/config';

const config: UserConfig = {
  gameProfileId: 'valorant',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '2560×1440',
  browserZoomConfirmed: true,
  accelerationDisabled: true,
  firstTest: false,
  displayMode: 'native',
  inputCalibration: {
    factor: 0.97,
    dpi: 800,
    rawInputMode: 'raw',
    userAgent: 'test-browser',
    measuredDistanceCm: 23.3,
    rotationDegrees: 180,
    samples: [7350, -7280],
    createdAt: '2026-07-13T00:00:00.000Z',
  },
};

describe('input calibration', () => {
  test('calculates repeatability independent of direction', () => {
    expect(calibrationVariation([1000, -960])).toBeCloseTo(0.0408, 3);
  });

  test('maps an observed sweep to the requested rotation', () => {
    expect(calculateCalibrationFactor([7300, -7300], 0.35, 0.07)).toBeCloseTo(1.0065, 3);
  });

  test('uses a calibration only for the same environment', () => {
    expect(validCalibrationFactor(config, 'raw', 'test-browser')).toBe(0.97);
    expect(validCalibrationFactor(config, 'compatibility', 'test-browser')).toBe(1);
    expect(validCalibrationFactor({ ...config, dpi: 1600 }, 'raw', 'test-browser')).toBe(1);
  });
});

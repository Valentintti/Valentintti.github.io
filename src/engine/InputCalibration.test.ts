import { describe, expect, test } from 'vitest';
import {
  calculateCalibrationFactor,
  calibrationIsValidForInput,
  calibrationVariation,
  observedInputDpi,
  runtimeInputFactor,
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
    calibrationVersion: 2,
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

  test('uses entered DPI and physical distance to match browser movement units', () => {
    expect(calculateCalibrationFactor([7300, -7300], 800, 23.3)).toBeCloseTo(1.005, 3);
    expect(observedInputDpi([7300, -7300], 23.3)).toBeCloseTo(795.79, 2);
  });

  test('uses a calibration only for the same environment', () => {
    expect(validCalibrationFactor(config, 'raw', 'test-browser')).toBe(0.97);
    expect(calibrationIsValidForInput(config, 'raw', 'test-browser')).toBe(true);
    expect(validCalibrationFactor(config, 'compatibility', 'test-browser')).toBe(1);
    expect(validCalibrationFactor({ ...config, dpi: 1600 }, 'raw', 'test-browser')).toBe(2);
  });

  test('uses entered DPI as an eDPI runtime estimate until the device is calibrated', () => {
    const calibratedAt1600 = {
      ...config,
      dpi: 1600,
      inputCalibration: { ...config.inputCalibration!, dpi: 1600 },
    };
    expect(runtimeInputFactor({ ...config, inputCalibration: undefined }, 'raw')).toBe(1);
    expect(runtimeInputFactor({ ...config, dpi: 1600, inputCalibration: undefined }, 'raw')).toBe(
      2,
    );
    expect(runtimeInputFactor(config, 'raw', 'test-browser')).toBe(0.97);
    expect(runtimeInputFactor(calibratedAt1600, 'raw', 'test-browser')).toBe(0.97);
  });

  test('does not reuse calibration data created by the old formula', () => {
    const legacy = {
      ...config,
      inputCalibration: { ...config.inputCalibration!, calibrationVersion: undefined },
    };
    expect(validCalibrationFactor(legacy, 'raw', 'test-browser')).toBe(1);
    expect(calibrationIsValidForInput(legacy, 'raw', 'test-browser')).toBe(false);
  });
});

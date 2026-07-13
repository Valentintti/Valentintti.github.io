import { describe, expect, test } from 'vitest';
import {
  angularGain,
  cmPer360,
  effectiveDpi,
  equivalentSensitivity,
  estimatedEdpiInputFactor,
  gameProfiles,
  pointerScale,
  resolveGameProfile,
} from './gameProfiles';

describe('game sensitivity profiles', () => {
  const valorant = gameProfiles.valorant;
  const cs2 = gameProfiles.cs2;

  test('matches VALORANT and CS2 by physical cm/360', () => {
    const valorantSensitivity = 0.4;
    const cs2Sensitivity = equivalentSensitivity(valorantSensitivity, valorant, cs2);

    expect(cs2Sensitivity).toBeCloseTo(1.272727, 6);
    expect(cmPer360(800, valorantSensitivity, valorant)).toBeCloseTo(40.821, 3);
    expect(cmPer360(800, valorantSensitivity, valorant)).toBeCloseTo(
      cmPer360(800, cs2Sensitivity, cs2),
      8,
    );
  });

  test('resolves schema-v1 profile aliases to canonical profiles', () => {
    expect(resolveGameProfile('tactical-a')).toBe(valorant);
    expect(resolveGameProfile('tactical-b')).toBe(cs2);
    expect(resolveGameProfile('valorant')).toBe(valorant);
    expect(resolveGameProfile('cs2')).toBe(cs2);
  });

  test('calculates eDPI and uses it for the uncalibrated runtime estimate', () => {
    const gain = angularGain(0.4, valorant);
    const sameEdpiGain = angularGain(0.2, valorant, estimatedEdpiInputFactor(1600));

    expect(effectiveDpi(800, 0.4)).toBe(320);
    expect(estimatedEdpiInputFactor(800)).toBe(1);
    expect(estimatedEdpiInputFactor(1600)).toBe(2);
    expect(gain).toBeCloseTo(0.028, 10);
    expect(pointerScale(400, 0.4, valorant)).toBeCloseTo(gain / 2, 10);
    expect(pointerScale(1600, 0.4, valorant)).toBeCloseTo(gain * 2, 10);
    expect(sameEdpiGain).toBeCloseTo(gain, 10);
    expect(angularGain(equivalentSensitivity(0.4, valorant, cs2), cs2)).toBeCloseTo(gain, 10);
  });

  test('applies calibration and blind candidate multipliers after game sensitivity', () => {
    expect(angularGain(0.4, valorant, 1.1, 0.9)).toBeCloseTo(0.02772, 10);
  });
});

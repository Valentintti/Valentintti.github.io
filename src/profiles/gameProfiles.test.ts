import { describe, expect, test } from 'vitest';
import { cmPer360, equivalentSensitivity, gameProfiles, pointerScale } from './gameProfiles';

describe('game sensitivity profiles', () => {
  const valorant = gameProfiles['tactical-a'];
  const cs2 = gameProfiles['tactical-b'];

  test('matches VALORANT and CS2 by physical cm/360', () => {
    const valorantSensitivity = 0.35;
    const cs2Sensitivity = equivalentSensitivity(valorantSensitivity, valorant, cs2);
    expect(cs2Sensitivity).toBeCloseTo(1.113636, 6);
    expect(cmPer360(800, valorantSensitivity, valorant)).toBeCloseTo(
      cmPer360(800, cs2Sensitivity, cs2),
      8,
    );
  });

  test('gives equivalent profiles the same browser pointer scale', () => {
    const cs2Sensitivity = equivalentSensitivity(0.35, valorant, cs2);
    expect(pointerScale(800, 0.35, valorant)).toBeCloseTo(1, 8);
    expect(pointerScale(800, cs2Sensitivity, cs2)).toBeCloseTo(1, 8);
  });
});

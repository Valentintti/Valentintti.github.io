import { describe, expect, test } from 'vitest';
import { gameProfiles } from '../profiles/gameProfiles';
import type { CandidateMetrics } from '../types/analytics';
import {
  abPass,
  buildRecommendation,
  detectFatigue,
  localCandidates,
  scoreCandidates,
} from './scoring';
const raw = (multiplier: number, hitRate: number, totalTimeMs: number, overshootRate: number) => ({
  multiplier,
  validTrials: 20,
  hitRate,
  centerHitRate: hitRate - 0.1,
  normalizedError: 1 - hitRate,
  totalTimeMs,
  aimDurationMs: totalTimeMs - 100,
  overshootRate,
  undershootRate: 0.1,
  avgCorrections: overshootRate * 4,
  pathEfficiency: hitRate,
});
describe('sensitivity scoring', () => {
  test('ranks a balanced candidate first', () => {
    const result = scoreCandidates(
      [raw(0.9, 0.9, 520, 0.1), raw(1, 0.8, 500, 0.3), raw(1.1, 0.7, 470, 0.5)],
      gameProfiles['tactical-a'],
    );
    expect(result[0].multiplier).toBe(0.9);
  });
  test('builds bounded local candidates', () => {
    expect(localCandidates(0.8)).toEqual([0.75, 0.8, 0.85]);
    expect(localCandidates(1.25)).toEqual([1.2, 1.25]);
  });
  test('passes and fails AB deterministically', () => {
    const base = {
      ...raw(1, 0.8, 520, 0.2),
      accuracy: 60,
      speed: 60,
      control: 60,
      stability: 60,
      score: 60,
    } satisfies CandidateMetrics;
    const better = {
      ...base,
      multiplier: 0.9,
      accuracy: 70,
      speed: 70,
      control: 70,
      stability: 70,
      score: 70,
    };
    expect(abPass(base, better, [0.9, 0.9], 0.9)).toBe(true);
    expect(abPass(base, better, [0.9, 1], 0.9)).toBe(false);
  });
  test('refuses adjustment when AB fails', () => {
    const candidates = scoreCandidates(
      [raw(0.9, 0.9, 500, 0.1), raw(0.95, 0.89, 505, 0.12)],
      gameProfiles['tactical-a'],
    );
    expect(buildRecommendation(candidates, 0.35, false, false).decision).toBe('keep');
  });
  test('detects fatigue trend', () => {
    const make = (time: number, error: number) => ({
      ...raw(1, 0.8, time, 0.2),
      normalizedError: error,
      accuracy: 50,
      speed: 50,
      control: 50,
      stability: 50,
      score: 50,
    });
    expect(detectFatigue([make(400, 0.4), make(410, 0.41), make(600, 0.7)])).toBe(true);
  });
});

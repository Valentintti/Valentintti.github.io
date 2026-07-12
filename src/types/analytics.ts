import type { Trial } from './training';
export interface TrialMetrics {
  trialId: string;
  hit: boolean;
  normalizedError: number;
  reactionTimeMs?: number;
  aimDurationMs?: number;
  totalTimeMs?: number;
  pathEfficiency: number;
  overshoot: boolean;
  undershoot: boolean;
  corrections: number;
  source: Trial;
}
export interface CandidateMetrics {
  multiplier: number;
  validTrials: number;
  hitRate: number;
  centerHitRate: number;
  normalizedError: number;
  totalTimeMs: number;
  aimDurationMs: number;
  overshootRate: number;
  undershootRate: number;
  avgCorrections: number;
  pathEfficiency: number;
  accuracy: number;
  speed: number;
  control: number;
  stability: number;
  score: number;
}

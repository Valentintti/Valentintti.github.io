import type { CandidateMetrics, TrialMetrics } from '../types/analytics';
import type { Trial } from '../types/training';
import { coefficientOfVariation, median, outlierIndexes } from './robustStats';
import { countCorrections, detectOvershoot, detectUndershoot } from './overshoot';
import { pathEfficiency, smoothSamples } from './trajectory';

export function analyzeTrial(trial: Trial): TrialMetrics {
  const samples = smoothSamples(trial.samples);
  return {
    trialId: trial.id,
    hit: trial.hit,
    normalizedError: trial.click?.normalizedError ?? 2,
    reactionTimeMs:
      trial.firstMovementAt === undefined ? undefined : trial.firstMovementAt - trial.startedAt,
    aimDurationMs:
      trial.clickedAt === undefined || trial.firstMovementAt === undefined
        ? undefined
        : trial.clickedAt - trial.firstMovementAt,
    totalTimeMs: trial.clickedAt === undefined ? undefined : trial.clickedAt - trial.startedAt,
    pathEfficiency: pathEfficiency(trial.target.startCursor, trial.target, samples),
    overshoot: detectOvershoot(samples, trial.target.startCursor, trial.target),
    undershoot: detectUndershoot(samples, trial.target.startCursor, trial.target),
    corrections: countCorrections(samples, trial.target.startCursor, trial.target),
    source: trial,
  };
}
const avg = (values: number[]) =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
export function aggregateCandidate(
  trials: Trial[],
  multiplier: number,
): Omit<CandidateMetrics, 'accuracy' | 'speed' | 'control' | 'stability' | 'score'> {
  const clean = trials.filter((trial) => !trial.excludedReason);
  const metrics = clean.map(analyzeTrial);
  const times = metrics.map((m) => m.totalTimeMs ?? 0).filter(Boolean);
  const excluded = outlierIndexes(times);
  const valid = metrics.filter((m, index) => !excluded.has(index));
  return {
    multiplier,
    validTrials: valid.length,
    hitRate: avg(valid.map((m) => Number(m.hit))),
    centerHitRate: avg(valid.map((m) => Number(m.normalizedError <= 0.5))),
    normalizedError: median(valid.map((m) => m.normalizedError)),
    totalTimeMs: median(valid.map((m) => m.totalTimeMs ?? 0).filter(Boolean)),
    aimDurationMs: median(valid.map((m) => m.aimDurationMs ?? 0).filter(Boolean)),
    overshootRate: avg(valid.map((m) => Number(m.overshoot))),
    undershootRate: avg(valid.map((m) => Number(m.undershoot))),
    avgCorrections: avg(valid.map((m) => m.corrections)),
    pathEfficiency: avg(valid.map((m) => m.pathEfficiency)),
  };
}
export function sessionSummary(trials: Trial[]) {
  const metrics = trials.filter((trial) => !trial.excludedReason).map(analyzeTrial);
  return {
    validTrials: metrics.length,
    hitRate: avg(metrics.map((m) => Number(m.hit))),
    normalizedError: median(metrics.map((m) => m.normalizedError)),
    reactionTimeMs: median(metrics.map((m) => m.reactionTimeMs ?? 0).filter(Boolean)),
    totalTimeMs: median(metrics.map((m) => m.totalTimeMs ?? 0).filter(Boolean)),
    pathEfficiency: avg(metrics.map((m) => m.pathEfficiency)),
    overshootRate: avg(metrics.map((m) => Number(m.overshoot))),
    undershootRate: avg(metrics.map((m) => Number(m.undershoot))),
    avgCorrections: avg(metrics.map((m) => m.corrections)),
    timeVariation: coefficientOfVariation(metrics.map((m) => m.totalTimeMs ?? 0).filter(Boolean)),
  };
}

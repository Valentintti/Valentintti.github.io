import type { CandidateMetrics } from '../types/analytics';
import type { GameProfile } from '../profiles/gameProfiles';
import type { SensitivityRecommendation } from '../types/report';

type RawCandidate = Omit<
  CandidateMetrics,
  'accuracy' | 'speed' | 'control' | 'stability' | 'score'
>;
const clamp = (value: number) => Math.max(0, Math.min(100, value));
const scale = (value: number, values: number[], higher = true) => {
  const min = Math.min(...values),
    max = Math.max(...values);
  if (max === min) return 50;
  const score = ((value - min) / (max - min)) * 100;
  return clamp(higher ? score : 100 - score);
};
export function scoreCandidates(raw: RawCandidate[], profile: GameProfile): CandidateMetrics[] {
  return raw
    .map((candidate) => {
      const accuracy = average([
        scale(
          candidate.hitRate,
          raw.map((x) => x.hitRate),
        ),
        scale(
          candidate.centerHitRate,
          raw.map((x) => x.centerHitRate),
        ),
        scale(
          candidate.normalizedError,
          raw.map((x) => x.normalizedError),
          false,
        ),
      ]);
      const speed = average([
        scale(
          candidate.totalTimeMs,
          raw.map((x) => x.totalTimeMs),
          false,
        ),
        scale(
          candidate.aimDurationMs,
          raw.map((x) => x.aimDurationMs),
          false,
        ),
      ]);
      const control = average([
        scale(
          candidate.overshootRate,
          raw.map((x) => x.overshootRate),
          false,
        ),
        scale(
          candidate.undershootRate,
          raw.map((x) => x.undershootRate),
          false,
        ),
        scale(
          candidate.avgCorrections,
          raw.map((x) => x.avgCorrections),
          false,
        ),
        scale(
          candidate.pathEfficiency,
          raw.map((x) => x.pathEfficiency),
        ),
      ]);
      const stability = average([
        scale(
          Math.abs(candidate.overshootRate - candidate.undershootRate),
          raw.map((x) => Math.abs(x.overshootRate - x.undershootRate)),
          false,
        ),
        scale(
          candidate.normalizedError,
          raw.map((x) => x.normalizedError),
          false,
        ),
      ]);
      const w = profile.scoringWeights;
      return {
        ...candidate,
        accuracy,
        speed,
        control,
        stability,
        score:
          accuracy * w.accuracy + speed * w.speed + control * w.control + stability * w.stability,
      };
    })
    .sort((a, b) => b.score - a.score);
}
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
export const localCandidates = (best: number) =>
  [best - 0.05, best, best + 0.05]
    .map((value) => Math.max(0.75, Math.min(1.25, Number(value.toFixed(2)))))
    .filter((value, index, array) => array.indexOf(value) === index);
export function abPass(
  current: CandidateMetrics,
  recommended: CandidateMetrics,
  roundWinners: number[],
  recommendedMultiplier: number,
) {
  const improvement = current.score === 0 ? 0 : (recommended.score - current.score) / current.score;
  const nonWorse = [
    recommended.accuracy >= current.accuracy - 2,
    recommended.speed >= current.speed - 2,
    recommended.control >= current.control - 2,
    recommended.stability >= current.stability - 2,
  ].filter(Boolean).length;
  return (
    improvement >= 0.05 &&
    nonWorse >= 3 &&
    recommended.accuracy >= current.accuracy - 2 &&
    roundWinners.length === 2 &&
    roundWinners.every((winner) => winner === recommendedMultiplier) &&
    current.validTrials >= 10 &&
    recommended.validTrials >= 10
  );
}
export function buildRecommendation(
  candidates: CandidateMetrics[],
  currentSensitivity: number,
  abPassed: boolean,
  fatigueDetected: boolean,
): SensitivityRecommendation {
  const sorted = [...candidates].sort((a, b) => b.score - a.score);
  const best = sorted[0];
  if (!best || best.validTrials < 8)
    return {
      decision: 'insufficient',
      recommendedMultiplierRange: [1, 1],
      recommendedMultiplier: 1,
      recommendedGameSensitivity: currentSensitivity,
      confidence: 'low',
      signals: ['有效样本不足，无法生成正式推荐。'],
      abPassed: false,
      fatigueDetected,
    };
  const neighbors = candidates.filter(
    (item) =>
      Math.abs(item.multiplier - best.multiplier) <= 0.051 &&
      best.score - item.score <= 3 &&
      item.accuracy >= best.accuracy - 2,
  );
  const min = Math.min(...neighbors.map((item) => item.multiplier)),
    max = Math.max(...neighbors.map((item) => item.multiplier));
  const weightBase = Math.min(...neighbors.map((item) => item.score)) - 1;
  const weighted =
    neighbors.reduce((sum, item) => sum + item.multiplier * (item.score - weightBase), 0) /
    neighbors.reduce((sum, item) => sum + (item.score - weightBase), 0);
  const center = Number(weighted.toFixed(2));
  const adjust = abPassed && !fatigueDetected && Math.abs(center - 1) >= 0.03;
  const confidence =
    abPassed && !fatigueDetected
      ? best.score - sorted[1].score >= 10
        ? 'high'
        : 'medium_high'
      : 'medium';
  return {
    decision: fatigueDetected ? 'insufficient' : adjust ? 'adjust' : 'keep',
    recommendedMultiplierRange: [min, max],
    recommendedMultiplier: center,
    recommendedGameSensitivity: Number((currentSensitivity * center).toFixed(3)),
    confidence: fatigueDetected ? 'low' : confidence,
    signals: [
      best.overshootRate > best.undershootRate
        ? '当前表现包含较明显过冲信号。'
        : '当前表现包含较明显欠冲信号。',
      `${best.multiplier.toFixed(2)} 倍率的综合分最高。`,
      abPassed ? '推荐值通过两轮 A/B 盲测。' : 'A/B 证据不足，建议保持当前设置。',
    ],
    abPassed,
    fatigueDetected,
  };
}
export function detectFatigue(ordered: CandidateMetrics[]) {
  if (ordered.length < 3) return false;
  const third = Math.max(1, Math.floor(ordered.length / 3));
  const first = ordered.slice(0, third),
    last = ordered.slice(-third);
  const ratio = (key: 'totalTimeMs' | 'normalizedError') =>
    average(last.map((x) => x[key])) / Math.max(0.001, average(first.map((x) => x[key])));
  return ratio('totalTimeMs') > 1.15 || ratio('normalizedError') > 1.15;
}

import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aggregateCandidate } from '../../analytics/pipeline';
import {
  abPass,
  buildRecommendation,
  detectFatigue,
  localCandidates,
  scoreCandidates,
} from '../../analytics/scoring';
import { gameProfiles } from '../../profiles/gameProfiles';
import { useAppStore } from '../../store/appStore';
import type { LabReport } from '../../types/report';
import type { Session } from '../../types/training';
import { SeededRandom } from '../../engine/TargetSpawner';
import { TrainingCanvas } from './TrainingCanvas';
import { TrainingBackButton } from './TrainingBackButton';

type Stage = 'baseline' | 'broad' | 'local' | 'ab' | 'done';
interface Block {
  stage: Stage;
  multiplier: number;
  round?: number;
}
const shuffle = (values: number[], seed: number) => {
  const rng = new SeededRandom(seed);
  const result = [...values];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};
const combine = (sessions: Session[], multiplier: number) =>
  aggregateCandidate(
    sessions
      .filter((session) => session.candidateMultiplier === multiplier)
      .flatMap((session) => session.trials),
    multiplier,
  );
export function SensitivityLab() {
  const config = useAppStore((s) => s.userConfig)!;
  const addSession = useAppStore((s) => s.addSession);
  const addReport = useAppStore((s) => s.addReport);
  const navigate = useNavigate();
  const [blocks, setBlocks] = useState<Block[]>(() => [
    { stage: 'baseline', multiplier: 1 },
    ...shuffle([0.8, 0.9, 1, 1.1, 1.2], 2026).map((multiplier) => ({
      stage: 'broad' as const,
      multiplier,
    })),
  ]);
  const [index, setIndex] = useState(0);
  const [resting, setResting] = useState(true);
  const sessionsRef = useRef<Session[]>([]);
  const profile = gameProfiles[config.gameProfileId];
  const block = blocks[index];
  const progress = Math.round((index / 13) * 100);
  const label = useMemo(
    () =>
      block?.stage === 'baseline'
        ? '当前值基线'
        : block?.stage === 'broad'
          ? '广域候选'
          : block?.stage === 'local'
            ? '局部候选'
            : block?.stage === 'ab'
              ? 'A/B 盲测'
              : '生成报告',
    [block],
  );
  const complete = (session: Session) => {
    addSession(session);
    sessionsRef.current.push(session);
    let nextBlocks = blocks;
    if (index === 5) {
      const broad = scoreCandidates(
        [0.8, 0.9, 1, 1.1, 1.2].map((m) =>
          combine(
            sessionsRef.current.filter((s) => s.mode === 'sensitivity'),
            m,
          ),
        ),
        profile,
      );
      const local = shuffle(localCandidates(broad[0].multiplier), 303).map((multiplier) => ({
        stage: 'local' as const,
        multiplier,
      }));
      nextBlocks = [...blocks, ...local];
      setBlocks(nextBlocks);
    }
    if (index === 8) {
      const multipliers = [
        ...new Set(
          nextBlocks.filter((item) => item.stage === 'local').map((item) => item.multiplier),
        ),
      ];
      const localScored = scoreCandidates(
        multipliers.map((m) => combine(sessionsRef.current, m)),
        profile,
      );
      const recommended = buildRecommendation(
        localScored,
        config.sensitivity,
        false,
        false,
      ).recommendedMultiplier;
      const abBlocks = [
        ...shuffle([1, recommended], 404).map((multiplier) => ({
          stage: 'ab' as const,
          multiplier,
          round: 1,
        })),
        ...shuffle([1, recommended], 405).map((multiplier) => ({
          stage: 'ab' as const,
          multiplier,
          round: 2,
        })),
      ];
      nextBlocks = [...nextBlocks, ...abBlocks];
      setBlocks(nextBlocks);
    }
    if (index === 12) {
      finalize(nextBlocks);
      return;
    }
    setIndex((value) => value + 1);
    setResting(true);
  };
  const finalize = (allBlocks: Block[]) => {
    const localMultipliers = [
      ...new Set(allBlocks.filter((item) => item.stage === 'local').map((item) => item.multiplier)),
    ];
    const localScores = scoreCandidates(
      localMultipliers.map((m) => combine(sessionsRef.current, m)),
      profile,
    );
    const center = buildRecommendation(
      localScores,
      config.sensitivity,
      false,
      false,
    ).recommendedMultiplier;
    const abSessions = sessionsRef.current.slice(-4);
    const abScores = scoreCandidates(
      [1, center].map((m) => combine(abSessions, m)),
      profile,
    );
    const current = abScores.find((item) => item.multiplier === 1)!;
    const recommended = abScores.find((item) => item.multiplier === center)!;
    const winners = [1, 2].map((round) => {
      const pair = abSessions.slice((round - 1) * 2, round * 2);
      const scored = scoreCandidates(
        [1, center].map((m) => combine(pair, m)),
        profile,
      );
      return scored[0].multiplier;
    });
    const passed = abPass(current, recommended, winners, center);
    const allScored = scoreCandidates(
      [...new Set(sessionsRef.current.map((s) => s.candidateMultiplier))].map((m) =>
        combine(sessionsRef.current, m),
      ),
      profile,
    );
    const fatigue = detectFatigue(
      sessionsRef.current.map(
        (s) => scoreCandidates([combine([s], s.candidateMultiplier)], profile)[0],
      ),
    );
    const report: LabReport = {
      schemaVersion: 1,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      gameProfileId: config.gameProfileId,
      userConfig: config,
      candidates: allScored,
      recommendation: buildRecommendation(localScores, config.sensitivity, passed, fatigue),
      sessionIds: sessionsRef.current.map((s) => s.id),
    };
    addReport(report);
    navigate(`/report/${report.id}`);
  };
  if (!block) return null;
  return (
    <>
      {resting ? (
        <section className="lab-break">
          <TrainingBackButton />
          <div>
            <p className="eyebrow">SENSITIVITY LAB · {progress}%</p>
            <h1>{label}</h1>
            <p>第 {index + 1} / 13 组 · 每组 12 球（前 2 球热身）</p>
            <p className="muted">倍率已隐藏。保持自然动作；如感到疲劳，请先休息。</p>
            <button className="button primary" onClick={() => setResting(false)}>
              开始这一组 →
            </button>
          </div>
        </section>
      ) : (
        <TrainingCanvas
          key={`${index}-${block.multiplier}`}
          mode="sensitivity"
          candidateMultiplier={block.multiplier}
          targetCount={10}
          warmupCount={2}
          seed={800 + index}
          onComplete={complete}
        />
      )}
    </>
  );
}

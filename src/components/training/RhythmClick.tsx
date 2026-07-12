import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  playMusicStep,
  RHYTHM_TRACKS,
  RhythmEngine,
  type RhythmGrade,
  type RhythmTrackId,
} from '../../engine/RhythmEngine';
import { useAppStore } from '../../store/appStore';
import { TrainingBackButton } from './TrainingBackButton';

interface RhythmTarget {
  id: number;
  x: number;
  y: number;
  size: number;
  hue: number;
}

const makeTarget = (id: number, random: () => number): RhythmTarget => ({
  id,
  x: 7 + random() * 86,
  y: 15 + random() * 70,
  size: 34 + random() * 28,
  hue: 180 + random() * 95,
});
const makeTargets = (seed: number) => {
  let state = seed >>> 0;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
  return Array.from({ length: 16 }, (_, id) => makeTarget(id, random));
};

export function RhythmClick() {
  const soundEnabled = useAppStore((state) => state.settings.soundEnabled);
  const [bpm, setBpm] = useState(100);
  const [track, setTrack] = useState<RhythmTrackId>('neon-pulse');
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const [grade, setGrade] = useState<RhythmGrade>();
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [scores, setScores] = useState<RhythmGrade[]>([]);
  const randomState = useRef(20260713);
  const random = () => {
    randomState.current = (randomState.current * 1664525 + 1013904223) >>> 0;
    return randomState.current / 4294967296;
  };
  const [targets, setTargets] = useState<RhythmTarget[]>(() => makeTargets(20260713));
  const engine = useRef<RhythmEngine | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number>(0);
  const stepRef = useRef(0);

  const stop = () => {
    clearTimeout(timer.current);
    setRunning(false);
    void audio.current?.close();
    audio.current = null;
  };

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      void audio.current?.close();
    },
    [],
  );

  const scheduleStep = (delay: number) => {
    timer.current = window.setTimeout(() => {
      const step = stepRef.current;
      if (audio.current) playMusicStep(audio.current, track, step, bpm);
      if (step % 2 === 0) setBeat((value) => value + 1);
      stepRef.current += 1;
      scheduleStep(30000 / bpm);
    }, delay);
  };

  const start = async () => {
    stop();
    const context = soundEnabled ? new AudioContext() : null;
    audio.current = context;
    if (context?.state === 'suspended') await context.resume();
    engine.current = new RhythmEngine(bpm);
    randomState.current = (randomState.current + 2654435761) >>> 0;
    setTargets(Array.from({ length: 16 }, (_, id) => makeTarget(id, random)));
    setScores([]);
    setCombo(0);
    setBestCombo(0);
    setBeat(0);
    setGrade(undefined);
    setRunning(true);
    stepRef.current = 0;
    engine.current.start();
    scheduleStep(60000 / bpm);
  };

  const hit = (id: number) => {
    if (!running || !engine.current) return;
    const next = engine.current.click().grade;
    setGrade(next);
    setScores((values) => [...values, next]);
    setCombo((value) => {
      const updated = next === 'miss' ? 0 : value + 1;
      setBestCombo((best) => Math.max(best, updated));
      return updated;
    });
    setTargets((items) => items.map((item) => (item.id === id ? makeTarget(id, random) : item)));
  };

  const perfect = scores.filter((item) => item === 'perfect').length;
  const good = scores.filter((item) => item === 'good').length;
  const accuracy = scores.length ? Math.round(((perfect + good) / scores.length) * 100) : 0;

  return (
    <section className={`rhythm-page track-${track}`}>
      <TrainingBackButton />
      <div className="rhythm-hud">
        <b>RHYTHM CLICK</b>
        <span>节拍 {beat}</span>
        <span>命中 {scores.length}</span>
        <span>Combo {combo}</span>
        <span>最佳 {bestCombo}</span>
        <span>节拍命中率 {accuracy}%</span>
        {grade && <strong className={`rhythm-grade ${grade}`}>{grade.toUpperCase()}</strong>}
      </div>

      <div className="rhythm-field" aria-label="自由节拍目标区">
        {targets.map((target) => (
          <button
            key={target.id}
            className="rhythm-orb"
            style={
              {
                '--x': `${target.x}%`,
                '--y': `${target.y}%`,
                '--size': `${target.size}px`,
                '--hue': target.hue,
              } as CSSProperties
            }
            disabled={!running}
            onClick={() => hit(target.id)}
            aria-label={`节拍目标 ${target.id + 1}`}
          />
        ))}
      </div>

      <div className="rhythm-controls">
        <div className="rhythm-options">
          <label>
            原创音乐
            <select
              value={track}
              disabled={running}
              onChange={(event) => setTrack(event.target.value as RhythmTrackId)}
            >
              {RHYTHM_TRACKS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            BPM
            <select
              value={bpm}
              disabled={running}
              onChange={(event) => setBpm(Number(event.target.value))}
            >
              {[80, 100, 120, 140].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>
        {running ? (
          <button className="button secondary" onClick={stop}>
            结束本轮
          </button>
        ) : (
          <button className="button primary" onClick={() => void start()}>
            {scores.length ? '再来一轮' : '播放音乐并开始'}
          </button>
        )}
        <p>页面上的球可按任意顺序自由点击 · ±50ms Perfect · ±120ms Good</p>
      </div>
    </section>
  );
}

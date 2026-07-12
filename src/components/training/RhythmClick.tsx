import { useEffect, useRef, useState } from 'react';
import {
  gradeRhythm,
  playOriginalBeat,
  RhythmEngine,
  type RhythmGrade,
} from '../../engine/RhythmEngine';
import { useAppStore } from '../../store/appStore';

export function RhythmClick() {
  const soundEnabled = useAppStore((state) => state.settings.soundEnabled);
  const [bpm, setBpm] = useState(100);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(0);
  const [grade, setGrade] = useState<RhythmGrade>();
  const [combo, setCombo] = useState(0);
  const [scores, setScores] = useState<RhythmGrade[]>([]);
  const engine = useRef<RhythmEngine | null>(null);
  const audio = useRef<AudioContext | null>(null);
  const timer = useRef<number>(0);
  const beatRef = useRef(0);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      void audio.current?.close();
    },
    [],
  );
  const schedule = () => {
    timer.current = window.setTimeout(() => {
      beatRef.current += 1;
      setBeat(beatRef.current);
      if (audio.current) playOriginalBeat(audio.current, beatRef.current % 4 === 1);
      if (beatRef.current >= 30) {
        setRunning(false);
        return;
      }
      engine.current!.beat();
      schedule();
    }, 60000 / bpm);
  };
  const start = () => {
    audio.current = soundEnabled ? new AudioContext() : null;
    engine.current = new RhythmEngine(bpm);
    beatRef.current = 0;
    setScores([]);
    setCombo(0);
    setBeat(0);
    setGrade(undefined);
    setRunning(true);
    engine.current.start();
    schedule();
  };
  const click = () => {
    if (!running || !engine.current) return;
    const next = gradeRhythm(engine.current.click().errorMs);
    setGrade(next);
    setScores((values) => [...values, next]);
    setCombo((value) => (next === 'miss' ? 0 : value + 1));
  };
  const perfect = scores.filter((item) => item === 'perfect').length;
  return (
    <section className="rhythm-page">
      <div className="rhythm-hud">
        <b>RHYTHM CLICK</b>
        <label>
          BPM{' '}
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
        <span>节拍 {beat}/30</span>
        <span>Combo {combo}</span>
        <span>Perfect {perfect}</span>
      </div>
      <button
        className={`rhythm-target ${grade ?? ''}`}
        onClick={click}
        disabled={!running}
        aria-label="节拍目标"
      >
        <i />
        <span>{grade?.toUpperCase() ?? 'READY'}</span>
      </button>
      <div className="rhythm-controls">
        {!running && (
          <button className="button primary" onClick={start}>
            {scores.length ? '再来一组' : '开始节拍训练'}
          </button>
        )}
        <p>原创合成节拍 · ±50ms Perfect · ±120ms Good</p>
      </div>
    </section>
  );
}

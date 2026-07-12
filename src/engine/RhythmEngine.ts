export type RhythmGrade = 'perfect' | 'good' | 'miss';
export const gradeRhythm = (errorMs: number): RhythmGrade =>
  Math.abs(errorMs) <= 50 ? 'perfect' : Math.abs(errorMs) <= 120 ? 'good' : 'miss';
export class RhythmEngine {
  private nextBeat = 0;
  private firstBeat = 0;
  private interval = 600;
  constructor(
    bpm: number,
    private now: () => number = () => performance.now(),
  ) {
    this.interval = 60000 / bpm;
  }
  start() {
    this.nextBeat = this.now() + this.interval;
    this.firstBeat = this.nextBeat;
    return this.nextBeat;
  }
  beat() {
    this.nextBeat += this.interval;
    return this.nextBeat;
  }
  click(at = this.now()) {
    const beatIndex = Math.max(0, Math.round((at - this.firstBeat) / this.interval));
    const errorMs = at - (this.firstBeat + beatIndex * this.interval);
    return { errorMs, grade: gradeRhythm(errorMs) };
  }
}

export type RhythmTrackId = 'neon-pulse' | 'lofi-circuit' | 'synthwave' | 'hyper-drive';
export const RHYTHM_TRACKS: { id: RhythmTrackId; name: string }[] = [
  { id: 'neon-pulse', name: 'Neon Pulse' },
  { id: 'lofi-circuit', name: 'Lo-fi Circuit' },
  { id: 'synthwave', name: 'Midnight Synthwave' },
  { id: 'hyper-drive', name: 'Hyper Drive' },
];

function tone(
  context: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration + 0.01);
}

export function playOriginalBeat(context: AudioContext, accent = false) {
  tone(context, accent ? 660 : 440, 0.06, 'sine', 0.08);
}

export function playMusicStep(
  context: AudioContext,
  track: RhythmTrackId,
  step: number,
  bpm: number,
) {
  const eighth = 30 / bpm;
  const bass = [110, 110, 146.83, 98][Math.floor(step / 2) % 4];
  if (track === 'neon-pulse') {
    if (step % 2 === 0) tone(context, bass, eighth * 0.8, 'square', 0.035);
    tone(context, step % 4 === 0 ? 880 : 440, 0.035, 'sine', step % 4 === 0 ? 0.08 : 0.035);
  } else if (track === 'lofi-circuit') {
    if (step % 2 === 0) tone(context, bass / 2, eighth * 1.4, 'triangle', 0.055);
    if (step % 4 === 2) tone(context, 293.66, eighth * 0.7, 'sine', 0.025);
  } else if (track === 'synthwave') {
    tone(context, [220, 277.18, 329.63, 415.3][step % 4], eighth * 0.85, 'sawtooth', 0.025);
    if (step % 2 === 0) tone(context, bass / 2, eighth * 1.2, 'square', 0.04);
  } else {
    tone(
      context,
      step % 2 === 0 ? 90 : 1200,
      step % 2 === 0 ? 0.09 : 0.025,
      'sine',
      step % 2 === 0 ? 0.1 : 0.025,
    );
    if (step % 4 === 3) tone(context, 740, 0.04, 'square', 0.035);
  }
}

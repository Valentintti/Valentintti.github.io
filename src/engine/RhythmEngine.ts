export type RhythmGrade = 'perfect' | 'good' | 'miss';
export const gradeRhythm = (errorMs: number): RhythmGrade =>
  Math.abs(errorMs) <= 50 ? 'perfect' : Math.abs(errorMs) <= 120 ? 'good' : 'miss';
export class RhythmEngine {
  private nextBeat = 0;
  private interval = 600;
  constructor(
    bpm: number,
    private now: () => number = () => performance.now(),
  ) {
    this.interval = 60000 / bpm;
  }
  start() {
    this.nextBeat = this.now() + this.interval;
    return this.nextBeat;
  }
  beat() {
    this.nextBeat += this.interval;
    return this.nextBeat;
  }
  click(at = this.now()) {
    return { errorMs: at - this.nextBeat, grade: gradeRhythm(at - this.nextBeat) };
  }
}
export function playOriginalBeat(context: AudioContext, accent = false) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = accent ? 660 : 440;
  gain.gain.setValueAtTime(0.08, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.06);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.065);
}

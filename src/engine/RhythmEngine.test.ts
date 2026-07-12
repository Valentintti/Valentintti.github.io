import { describe, expect, test } from 'vitest';
import { gradeRhythm, RhythmEngine } from './RhythmEngine';
describe('RhythmEngine', () => {
  test('grades timing windows', () => {
    expect(gradeRhythm(50)).toBe('perfect');
    expect(gradeRhythm(-120)).toBe('good');
    expect(gradeRhythm(121)).toBe('miss');
  });
  test('uses the selected BPM interval', () => {
    let now = 1000;
    const engine = new RhythmEngine(120, () => now);
    expect(engine.start()).toBe(1500);
    now = 1540;
    expect(engine.click()).toEqual({ errorMs: 40, grade: 'perfect' });
  });
});

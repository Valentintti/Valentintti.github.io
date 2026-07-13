import { describe, expect, test } from 'vitest';
import { SessionClock } from './SessionClock';

describe('SessionClock', () => {
  test('excludes time spent paused from elapsed training time', () => {
    let now = 1_000;
    const clock = new SessionClock(() => now);
    clock.pause();
    now = 6_000;
    expect(clock.time()).toBe(0);
    clock.resume();
    now = 8_000;
    expect(clock.time()).toBe(2_000);
    clock.pause();
    now = 13_000;
    clock.resume();
    now = 14_000;
    expect(clock.time()).toBe(3_000);
  });
});

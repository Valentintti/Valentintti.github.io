import { describe, expect, test } from 'vitest';
import { quickAimTemplates } from './quickAimPresets';

describe('quick aim presets', () => {
  test('defines three fixed 60-second templates without target-count endings', () => {
    expect(Object.keys(quickAimTemplates)).toEqual(['warmup', 'micro', 'wide']);
    for (const template of Object.values(quickAimTemplates)) {
      expect(template.preset.durationSec).toBe(60);
      expect(template.preset.targetCountLimit).toBeUndefined();
      expect(template.preset.showStats).toBe(true);
    }
  });

  test('uses a smaller micro target and wider spacing for transfer practice', () => {
    expect(quickAimTemplates.micro.preset.targetRadius).toBe(18);
    expect(quickAimTemplates.wide.minTargetDistance).toBeGreaterThan(
      quickAimTemplates.warmup.minTargetDistance,
    );
  });
});

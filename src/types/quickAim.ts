export type QuickAimMode = 'warmup' | 'micro' | 'wide';

export interface QuickAimPreset {
  mode: QuickAimMode;
  durationSec: 60;
  targetRadius: number;
  targetCountLimit?: number;
  crosshairProfileId?: string;
  showStats: boolean;
}

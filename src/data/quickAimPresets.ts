import type { QuickAimMode, QuickAimPreset } from '../types/quickAim';

export interface QuickAimTemplate {
  id: QuickAimMode;
  title: string;
  label: string;
  description: string;
  seed: number;
  minTargetDistance: number;
  preset: QuickAimPreset;
}

export const quickAimTemplates: Record<QuickAimMode, QuickAimTemplate> = {
  warmup: {
    id: 'warmup',
    title: '快速热手',
    label: 'WARMUP',
    description: '标准目标与均衡距离，在开局前唤醒手眼配合。',
    seed: 77,
    minTargetDistance: 130,
    preset: {
      mode: 'warmup',
      durationSec: 60,
      targetRadius: 30,
      crosshairProfileId: 'cross',
      showStats: true,
    },
  },
  micro: {
    id: 'micro',
    title: '小目标微调',
    label: 'MICRO',
    description: '更小目标，集中练习落点控制和最后一段微调。',
    seed: 117,
    minTargetDistance: 120,
    preset: {
      mode: 'micro',
      durationSec: 60,
      targetRadius: 18,
      crosshairProfileId: 'cross',
      showStats: true,
    },
  },
  wide: {
    id: 'wide',
    title: '大角度转火',
    label: 'WIDE',
    description: '拉大连续目标间距，练习快速转移与重新制动。',
    seed: 207,
    minTargetDistance: 300,
    preset: {
      mode: 'wide',
      durationSec: 60,
      targetRadius: 30,
      crosshairProfileId: 'cross',
      showStats: true,
    },
  },
};

export const isQuickAimMode = (value: string | null): value is QuickAimMode =>
  value === 'warmup' || value === 'micro' || value === 'wide';

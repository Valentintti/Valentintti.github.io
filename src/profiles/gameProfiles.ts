import type { GameProfileId } from '../types/config';

export interface GameProfile {
  id: GameProfileId;
  name: string;
  category: 'tactical' | 'generic';
  conversionFactor: number;
  conversionSource: string;
  scoringWeights: { accuracy: number; speed: number; control: number; stability: number };
}

export const gameProfiles: Record<GameProfileId, GameProfile> = {
  'tactical-a': {
    id: 'tactical-a',
    name: 'Tactical FPS A',
    category: 'tactical',
    conversionFactor: 1,
    conversionSource: 'MVP 占位值；仅用于同游戏相对倍率，不用于跨游戏换算。',
    scoringWeights: { accuracy: 0.35, speed: 0.25, control: 0.25, stability: 0.15 },
  },
  'tactical-b': {
    id: 'tactical-b',
    name: 'Tactical FPS B',
    category: 'tactical',
    conversionFactor: 1,
    conversionSource: 'MVP 占位值；仅用于同游戏相对倍率，不用于跨游戏换算。',
    scoringWeights: { accuracy: 0.35, speed: 0.25, control: 0.25, stability: 0.15 },
  },
  generic: {
    id: 'generic',
    name: 'Generic FPS',
    category: 'generic',
    conversionFactor: 1,
    conversionSource: '通用相对倍率基准。',
    scoringWeights: { accuracy: 0.3, speed: 0.3, control: 0.25, stability: 0.15 },
  },
};

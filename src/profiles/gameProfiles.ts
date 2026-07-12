import type { GameProfileId } from '../types/config';

export interface GameProfile {
  id: GameProfileId;
  name: string;
  category: 'tactical' | 'generic';
  conversionFactor: number;
  conversionSource: string;
  yawDegreesPerCount: number;
  scoringWeights: { accuracy: number; speed: number; control: number; stability: number };
}

export const gameProfiles: Record<GameProfileId, GameProfile> = {
  'tactical-a': {
    id: 'tactical-a',
    name: 'VALORANT',
    category: 'tactical',
    conversionFactor: 1,
    yawDegreesPerCount: 0.07,
    conversionSource: 'Hip-fire yaw 0.07°/count；按 cm/360 与 CS2 对齐。',
    scoringWeights: { accuracy: 0.35, speed: 0.25, control: 0.25, stability: 0.15 },
  },
  'tactical-b': {
    id: 'tactical-b',
    name: 'Counter-Strike 2',
    category: 'tactical',
    conversionFactor: 0.022 / 0.07,
    yawDegreesPerCount: 0.022,
    conversionSource: '默认 m_yaw 0.022°/count；按 cm/360 与 VALORANT 对齐。',
    scoringWeights: { accuracy: 0.35, speed: 0.25, control: 0.25, stability: 0.15 },
  },
  generic: {
    id: 'generic',
    name: 'Generic FPS',
    category: 'generic',
    conversionFactor: 1,
    yawDegreesPerCount: 0.022,
    conversionSource: '通用相对倍率基准。',
    scoringWeights: { accuracy: 0.3, speed: 0.3, control: 0.25, stability: 0.15 },
  },
};

export const cmPer360 = (dpi: number, sensitivity: number, profile: GameProfile) =>
  914.4 / (dpi * sensitivity * profile.yawDegreesPerCount);

export const equivalentSensitivity = (
  sensitivity: number,
  source: GameProfile,
  target: GameProfile,
) => sensitivity * (source.yawDegreesPerCount / target.yawDegreesPerCount);

export const pointerScale = (dpi: number, sensitivity: number, profile: GameProfile) =>
  (dpi * sensitivity * profile.yawDegreesPerCount) / (800 * 0.35 * 0.07);

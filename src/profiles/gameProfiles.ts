import type { DisplayMode, GameProfileId, LegacyGameProfileId } from '../types/config';

export type FovModel =
  | {
      kind: 'fixed-horizontal';
      horizontalDegrees: number;
    }
  | {
      kind: 'hor-plus';
      baseHorizontalDegrees: number;
      referenceAspectRatio: number;
    };

export interface GameProfile {
  id: GameProfileId;
  name: string;
  category: 'tactical' | 'generic';
  conversionFactor: number;
  conversionSource: string;
  yawDegreesPerCount: number;
  fovModel: FovModel;
  sensitivityPrecision: number;
  supportedDisplayModes: readonly DisplayMode[];
  scoringWeights: { accuracy: number; speed: number; control: number; stability: number };
}

const tacticalWeights = {
  accuracy: 0.35,
  speed: 0.25,
  control: 0.25,
  stability: 0.15,
} as const;

export const gameProfiles: Record<GameProfileId, GameProfile> = {
  valorant: {
    id: 'valorant',
    name: 'VALORANT',
    category: 'tactical',
    conversionFactor: 1,
    yawDegreesPerCount: 0.07,
    fovModel: { kind: 'fixed-horizontal', horizontalDegrees: 103 },
    sensitivityPrecision: 3,
    supportedDisplayModes: ['native'],
    conversionSource: 'Hip-fire yaw 0.07°/count；按 cm/360 与 CS2 对齐。',
    scoringWeights: tacticalWeights,
  },
  cs2: {
    id: 'cs2',
    name: 'Counter-Strike 2',
    category: 'tactical',
    conversionFactor: 0.022 / 0.07,
    yawDegreesPerCount: 0.022,
    fovModel: {
      kind: 'hor-plus',
      baseHorizontalDegrees: 90,
      referenceAspectRatio: 4 / 3,
    },
    sensitivityPrecision: 6,
    supportedDisplayModes: ['native', 'stretched-4-3', 'black-bars-4-3'],
    conversionSource: '默认 m_yaw 0.022°/count；按 cm/360 与 VALORANT 对齐。',
    scoringWeights: tacticalWeights,
  },
  generic: {
    id: 'generic',
    name: 'Generic FPS',
    category: 'generic',
    conversionFactor: 1,
    yawDegreesPerCount: 0.022,
    fovModel: { kind: 'fixed-horizontal', horizontalDegrees: 90 },
    sensitivityPrecision: 4,
    supportedDisplayModes: ['native'],
    conversionSource: '通用相对倍率基准。',
    scoringWeights: { accuracy: 0.3, speed: 0.3, control: 0.25, stability: 0.15 },
  },
};

/** Resolve both schema-v2 IDs and the two legacy schema-v1 aliases. */
export const resolveGameProfile = (
  id: GameProfileId | LegacyGameProfileId | string | null | undefined,
): GameProfile => {
  if (id === 'tactical-b' || id === 'cs2') return gameProfiles.cs2;
  if (id === 'generic') return gameProfiles.generic;
  return gameProfiles.valorant;
};

export const cmPer360 = (dpi: number, sensitivity: number, profile: GameProfile) =>
  914.4 / (dpi * sensitivity * profile.yawDegreesPerCount);

export const equivalentSensitivity = (
  sensitivity: number,
  source: GameProfile,
  target: GameProfile,
) => sensitivity * (source.yawDegreesPerCount / target.yawDegreesPerCount);

/**
 * Degrees of virtual-camera rotation per Pointer Lock movement unit.
 * DPI deliberately does not participate here: it is already reflected in the
 * movement reported by the browser and is used only for physical cm/360 output.
 */
export const angularGain = (
  sensitivity: number,
  profile: GameProfile,
  calibrationFactor = 1,
  candidateMultiplier = 1,
) => sensitivity * profile.yawDegreesPerCount * calibrationFactor * candidateMultiplier;

/**
 * @deprecated Use angularGain. Kept while call sites migrate from the old
 * pixel-scale API; the dpi argument is intentionally ignored.
 */
export const pointerScale = (
  _dpi: number,
  sensitivity: number,
  profile: GameProfile,
  calibrationFactor = 1,
  candidateMultiplier = 1,
) => angularGain(sensitivity, profile, calibrationFactor, candidateMultiplier);

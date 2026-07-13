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

export const EDPI_REFERENCE_DPI = 800;

export const effectiveDpi = (dpi: number, sensitivity: number) => dpi * sensitivity;

/**
 * Browser input has no cross-browser hardware-DPI contract. Before the user
 * completes physical calibration, normalize the entered eDPI around the
 * app's 800-DPI reference so changing DPI changes the runtime aim speed.
 */
export const estimatedEdpiInputFactor = (dpi: number) => dpi / EDPI_REFERENCE_DPI;

export const equivalentSensitivity = (
  sensitivity: number,
  source: GameProfile,
  target: GameProfile,
) => sensitivity * (source.yawDegreesPerCount / target.yawDegreesPerCount);

/**
 * Degrees of virtual-camera rotation per Pointer Lock movement unit. The
 * inputFactor is either the eDPI estimate above or a physical calibration that
 * maps the browser's reported units back to mouse device counts.
 */
export const angularGain = (
  sensitivity: number,
  profile: GameProfile,
  calibrationFactor = 1,
  candidateMultiplier = 1,
) => sensitivity * profile.yawDegreesPerCount * calibrationFactor * candidateMultiplier;

/**
 * @deprecated Use angularGain with a runtime input factor. Kept for callers
 * that need the uncalibrated eDPI estimate.
 */
export const pointerScale = (
  dpi: number,
  sensitivity: number,
  profile: GameProfile,
  inputFactor = estimatedEdpiInputFactor(dpi),
  candidateMultiplier = 1,
) => angularGain(sensitivity, profile, inputFactor, candidateMultiplier);

export type GameProfileId = 'valorant' | 'cs2' | 'generic';
export type LegacyGameProfileId = 'tactical-a' | 'tactical-b';
export type DisplayMode = 'native' | 'stretched-4-3' | 'black-bars-4-3';
export type RawInputMode = 'unknown' | 'raw' | 'compatibility';
export interface InputCalibration {
  calibrationVersion?: 2;
  factor: number;
  dpi: number;
  rawInputMode: Exclude<RawInputMode, 'unknown'>;
  userAgent: string;
  measuredDistanceCm: number;
  rotationDegrees: 180;
  samples: [number, number];
  createdAt: string;
}
export interface UserConfig {
  gameProfileId: GameProfileId;
  dpi: number;
  sensitivity: number;
  resolution: string;
  browserZoomConfirmed: boolean;
  refreshRate?: number;
  mousePollingRate?: number;
  accelerationDisabled: boolean;
  firstTest: boolean;
  displayMode: DisplayMode;
  inputCalibration?: InputCalibration;
}
export interface AppSettings {
  reducedMotion: boolean;
}

export function migrateAppSettings(value: unknown): AppSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return { reducedMotion: false };
  return { reducedMotion: (value as Partial<AppSettings>).reducedMotion === true };
}

const finiteInRange = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export function parseInputCalibration(value: unknown): InputCalibration | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const calibration = value as Partial<InputCalibration>;
  if (
    !finiteInRange(calibration.factor, 0.1, 10) ||
    (calibration.calibrationVersion !== undefined && calibration.calibrationVersion !== 2) ||
    !finiteInRange(calibration.dpi, 100, 6400) ||
    (calibration.rawInputMode !== 'raw' && calibration.rawInputMode !== 'compatibility') ||
    typeof calibration.userAgent !== 'string' ||
    !finiteInRange(calibration.measuredDistanceCm, 1, 200) ||
    calibration.rotationDegrees !== 180 ||
    !Array.isArray(calibration.samples) ||
    calibration.samples.length !== 2 ||
    !calibration.samples.every((sample) => finiteInRange(sample, -1_000_000, 1_000_000)) ||
    typeof calibration.createdAt !== 'string' ||
    Number.isNaN(Date.parse(calibration.createdAt))
  )
    return undefined;
  return calibration as InputCalibration;
}

export const normalizeGameProfileId = (value: unknown): GameProfileId => {
  if (value === 'tactical-a') return 'valorant';
  if (value === 'tactical-b') return 'cs2';
  if (value === 'cs2' || value === 'generic') return value;
  return 'valorant';
};

export function migrateUserConfig(value: unknown): UserConfig | null {
  if (!value || typeof value !== 'object') return null;
  const config = value as Partial<UserConfig> & { gameProfileId?: unknown };
  if (
    !finiteInRange(config.dpi, 100, 6400) ||
    !Number.isInteger(config.dpi) ||
    !finiteInRange(config.sensitivity, Number.MIN_VALUE, 20) ||
    typeof config.resolution !== 'string'
  )
    return null;
  const displayMode: DisplayMode =
    config.displayMode === 'stretched-4-3' || config.displayMode === 'black-bars-4-3'
      ? config.displayMode
      : 'native';
  return {
    gameProfileId: normalizeGameProfileId(config.gameProfileId),
    dpi: config.dpi,
    sensitivity: config.sensitivity,
    resolution: config.resolution,
    browserZoomConfirmed: Boolean(config.browserZoomConfirmed),
    refreshRate: config.refreshRate,
    mousePollingRate: config.mousePollingRate,
    accelerationDisabled: Boolean(config.accelerationDisabled),
    firstTest: config.firstTest !== false,
    displayMode,
    inputCalibration: parseInputCalibration(config.inputCalibration),
  };
}

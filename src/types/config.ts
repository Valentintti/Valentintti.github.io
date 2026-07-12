export type GameProfileId = 'tactical-a' | 'tactical-b' | 'generic';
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
}
export interface AppSettings {
  reducedMotion: boolean;
  soundEnabled: boolean;
}

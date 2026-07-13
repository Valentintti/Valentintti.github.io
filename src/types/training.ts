export type TrainingMode = 'free' | 'challenge' | 'sensitivity' | 'rhythm';
export type TargetCategory = 'micro' | 'medium' | 'wide';
export type ExclusionReason =
  | 'warmup'
  | 'focus_lost'
  | 'pointer_lock_lost'
  | 'extreme_outlier'
  | 'insufficient_data'
  | 'user_aborted'
  | 'low_quality';
export interface Point {
  x: number;
  y: number;
}
export interface Target extends Point {
  id: string;
  radius: number;
  spawnedAt: number;
  expiresAt?: number;
  category: TargetCategory;
  yawDeg?: number;
  pitchDeg?: number;
  angularRadiusDeg?: number;
}
export interface TargetSnapshot extends Target {
  startCursor: Point;
}
export interface PointerSample extends Point {
  t: number;
  movementX: number;
  movementY: number;
  yawDeg?: number;
  pitchDeg?: number;
}
export interface ClickResult extends Point {
  distanceToCenter: number;
  normalizedError: number;
  hit: boolean;
  angularErrorDeg?: number;
}
export interface Trial {
  id: string;
  sessionId: string;
  mode: TrainingMode;
  candidateMultiplier: number;
  target: TargetSnapshot;
  startedAt: number;
  firstMovementAt?: number;
  clickedAt?: number;
  completedAt: number;
  hit: boolean;
  timedOut: boolean;
  samples: PointerSample[];
  click?: ClickResult;
  excludedReason?: ExclusionReason;
}
export interface EnvironmentInfo {
  userAgent: string;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  browserZoomConfirmed: boolean;
  fullscreenUsed: boolean;
  pointerLockUsed: boolean;
  refreshRate?: number;
  mousePollingRate?: number;
  rawInputMode?: 'unknown' | 'raw' | 'compatibility';
  calibrationFactor?: number;
  inputScalingMode?: 'edpi_estimate' | 'calibrated';
  horizontalFovDeg?: number;
  displayMode?: 'native' | 'stretched-4-3' | 'black-bars-4-3';
}
export interface Session {
  schemaVersion: 1 | 2;
  id: string;
  mode: TrainingMode;
  createdAt: string;
  completedAt?: string;
  candidateMultiplier: number;
  trials: Trial[];
  environment: EnvironmentInfo;
  aborted?: boolean;
}

import type {
  ExclusionReason,
  Point,
  PointerSample,
  Session,
  Target,
  TrainingMode,
  Trial,
} from '../types/training';
import type { DisplayMode, RawInputMode } from '../types/config';
import type { GameProfile } from '../profiles/gameProfiles';
import { angularGain } from '../profiles/gameProfiles';
import {
  horizontalFovDegrees,
  projectAngularTarget,
  projectionViewport,
  screenPointToAngularOffset,
  type CameraAngles,
  type ProjectionOptions,
} from './GameProjection';
import { SeededRandom, TargetSpawner } from './TargetSpawner';

export interface EngineOptions {
  width: number;
  height: number;
  mode: TrainingMode;
  candidateMultiplier?: number;
  targetCount: number;
  finishOnTargetCount?: boolean;
  minTargetDistance?: number;
  warmupCount?: number;
  seed?: number;
  now?: () => number;
  browserZoomConfirmed?: boolean;
  targetRadius?: number;
  gameProfile: GameProfile;
  sensitivity: number;
  calibrationFactor?: number;
  inputScalingMode?: 'edpi_estimate' | 'calibrated';
  displayMode?: DisplayMode;
  rawInputMode?: RawInputMode;
  refreshRate?: number;
  mousePollingRate?: number;
  resolutionAspectRatio?: number;
}
export interface EngineSnapshot {
  cursor: Point;
  target?: Target;
  completed: number;
  total: number;
  hits: number;
  paused: boolean;
  finished: boolean;
}
export class TrainingEngine {
  private now: () => number;
  private spawner: TargetSpawner;
  private target?: Target;
  private targetStart: Point = { x: 0, y: 0 };
  private samples: PointerSample[] = [];
  private firstMovementAt?: number;
  private movement = 0;
  private camera: CameraAngles = { yawDeg: 0, pitchDeg: 0 };
  private trialCameraStart: CameraAngles = { yawDeg: 0, pitchDeg: 0 };
  private paused = true;
  private finished = false;
  private trials: Trial[] = [];
  private listeners = new Set<(state: EngineSnapshot) => void>();
  readonly sessionId = crypto.randomUUID();
  cursor: Point;
  constructor(private options: EngineOptions) {
    this.now = options.now ?? (() => performance.now());
    this.spawner = new TargetSpawner(new SeededRandom(options.seed ?? 42));
    this.cursor = { x: 0, y: 0 };
  }
  setInputMode(
    rawInputMode: Exclude<RawInputMode, 'unknown'>,
    calibrationFactor = 1,
    inputScalingMode: 'edpi_estimate' | 'calibrated' = 'edpi_estimate',
  ) {
    this.options.rawInputMode = rawInputMode;
    this.options.calibrationFactor = calibrationFactor;
    this.options.inputScalingMode = inputScalingMode;
  }
  resize(width: number, height: number) {
    if (width > 0) this.options.width = width;
    if (height > 0) this.options.height = height;
    if (this.target) this.syncCursorProjection();
  }
  subscribe(listener: (state: EngineSnapshot) => void) {
    this.listeners.add(listener);
    listener(this.snapshot());
    return () => this.listeners.delete(listener);
  }
  start() {
    this.paused = false;
    this.spawn();
    this.emit();
  }
  pause(reason?: ExclusionReason) {
    if (this.paused || this.finished) return;
    this.paused = true;
    if (reason && this.target) this.complete(false, false, reason);
    this.emit();
  }
  resume() {
    if (this.finished) return;
    this.paused = false;
    if (!this.target) this.spawn();
    this.emit();
  }
  abort() {
    this.pause('user_aborted');
    this.finished = true;
    this.emit();
    return this.toSession(true);
  }
  move(dx: number, dy: number, at = this.now()) {
    if (this.paused || !this.target) return;
    const gain = angularGain(
      this.options.sensitivity,
      this.options.gameProfile,
      this.options.calibrationFactor ?? 1,
      this.options.candidateMultiplier ?? 1,
    );
    const previousCursor = this.cursor;
    const projectionOptions = this.projectionOptions();
    const viewport = projectionViewport(
      this.options.width,
      this.options.height,
      this.options.displayMode ?? 'native',
    );
    const center = this.projectionCenter();
    const yawLimit = Math.abs(
      screenPointToAngularOffset({ x: viewport.x + viewport.width, y: center.y }, projectionOptions)
        .yawDeg,
    );
    const pitchLimit = Math.abs(
      screenPointToAngularOffset({ x: center.x, y: viewport.y }, projectionOptions).pitchDeg,
    );
    const yawOffset = Math.max(
      -yawLimit,
      Math.min(yawLimit, this.camera.yawDeg + dx * gain - this.trialCameraStart.yawDeg),
    );
    const pitchOffset = Math.max(
      -pitchLimit,
      Math.min(pitchLimit, this.camera.pitchDeg - dy * gain - this.trialCameraStart.pitchDeg),
    );
    this.camera = {
      yawDeg: this.trialCameraStart.yawDeg + yawOffset,
      pitchDeg: this.trialCameraStart.pitchDeg + pitchOffset,
    };
    const projectedAim = projectAngularTarget(
      this.camera,
      this.trialCameraStart,
      this.projectionOptions(),
    );
    this.cursor = { x: projectedAim.x - center.x, y: projectedAim.y - center.y };
    this.movement += Math.hypot(this.cursor.x - previousCursor.x, this.cursor.y - previousCursor.y);
    if (this.firstMovementAt === undefined && this.movement >= 4) this.firstMovementAt = at;
    this.samples.push({
      t: at,
      movementX: dx,
      movementY: dy,
      ...this.cursor,
      yawDeg: this.camera.yawDeg,
      pitchDeg: this.camera.pitchDeg,
    });
    this.emit();
  }
  click(at = this.now()) {
    if (this.paused || !this.target) return;
    const target = this.projectedTarget();
    const cursor = this.projectedCursor();
    const distance = Math.hypot(cursor.x - target.x, cursor.y - target.y);
    this.complete(distance <= target.radius, false, undefined, at);
  }
  tick(at = this.now()) {
    if (!this.paused && this.target?.expiresAt && at >= this.target.expiresAt)
      this.complete(false, true, undefined, at);
  }
  finish() {
    this.finished = true;
    this.paused = true;
    // A timed session may end between clicks. The active target is intentionally
    // discarded instead of becoming a synthetic Trial.
    this.target = undefined;
    this.emit();
    return this.toSession(false);
  }
  snapshot(): EngineSnapshot {
    return {
      cursor: { ...this.cursor },
      target: this.target ? this.projectedTarget() : undefined,
      completed: this.trials.length,
      total: this.options.targetCount + (this.options.warmupCount ?? 0),
      hits: this.trials.filter((trial) => trial.hit && !trial.excludedReason).length,
      paused: this.paused,
      finished: this.finished,
    };
  }
  private spawn() {
    const index = this.trials.length;
    const viewport = projectionViewport(
      this.options.width,
      this.options.height,
      this.options.displayMode ?? 'native',
    );
    const screenTarget = this.spawner.spawn(
      index,
      {
        width: viewport.width,
        height: viewport.height,
        hudTop: Math.max(84 - viewport.y, 0),
        minDistance: this.options.minTargetDistance,
      },
      this.now(),
    );
    screenTarget.x += viewport.x;
    screenTarget.y += viewport.y;
    if (this.options.targetRadius) screenTarget.radius = this.options.targetRadius;
    const center = this.projectionCenter();
    const angularOffset = screenPointToAngularOffset(screenTarget, this.projectionOptions());
    const angularRadius = Math.abs(
      screenPointToAngularOffset(
        { x: center.x + screenTarget.radius, y: center.y },
        this.projectionOptions(),
      ).yawDeg,
    );
    this.target = {
      ...screenTarget,
      x: screenTarget.x - center.x,
      y: screenTarget.y - center.y,
      yawDeg: this.trialCameraStart.yawDeg + angularOffset.yawDeg,
      pitchDeg: this.trialCameraStart.pitchDeg + angularOffset.pitchDeg,
      angularRadiusDeg: angularRadius,
    };
    this.targetStart = { ...this.cursor };
    this.samples = [];
    this.firstMovementAt = undefined;
    this.movement = 0;
  }
  private complete(
    hit: boolean,
    timedOut: boolean,
    excludedReason?: ExclusionReason,
    at = this.now(),
  ) {
    if (!this.target) return;
    const total = this.options.targetCount + (this.options.warmupCount ?? 0);
    const warmup = this.trials.length < (this.options.warmupCount ?? 0);
    const projected = this.projectedTarget();
    const cursor = this.projectedCursor();
    const error = { x: cursor.x - projected.x, y: cursor.y - projected.y };
    const distance = Math.hypot(error.x, error.y);
    const angularError = projectAngularTarget(
      { yawDeg: this.target.yawDeg ?? 0, pitchDeg: this.target.pitchDeg ?? 0 },
      this.camera,
      this.projectionOptions(),
    );
    const clicked = !timedOut && !excludedReason;
    this.trials.push({
      id: crypto.randomUUID(),
      sessionId: this.sessionId,
      mode: this.options.mode,
      candidateMultiplier: this.options.candidateMultiplier ?? 1,
      target: { ...this.target, startCursor: this.targetStart },
      startedAt: this.target.spawnedAt,
      firstMovementAt: this.firstMovementAt,
      clickedAt: clicked ? at : undefined,
      completedAt: at,
      hit,
      timedOut,
      samples: [...this.samples],
      click: clicked
        ? {
            x: this.target.x + error.x,
            y: this.target.y + error.y,
            distanceToCenter: distance,
            normalizedError: distance / this.target.radius,
            hit,
            angularErrorDeg: Math.hypot(angularError.yawDeltaDeg, angularError.pitchDeltaDeg),
          }
        : undefined,
      excludedReason: excludedReason ?? (warmup ? 'warmup' : undefined),
    });
    this.target = undefined;
    if (this.options.finishOnTargetCount !== false && this.trials.length >= total) {
      this.finished = true;
      this.paused = true;
    } else if (!this.paused) this.spawn();
    this.emit();
  }
  private emit() {
    const state = this.snapshot();
    this.listeners.forEach((listener) => listener(state));
  }
  private toSession(aborted: boolean): Session {
    return {
      schemaVersion: 2,
      id: this.sessionId,
      mode: this.options.mode,
      createdAt: new Date().toISOString(),
      completedAt: aborted ? undefined : new Date().toISOString(),
      candidateMultiplier: this.options.candidateMultiplier ?? 1,
      trials: [...this.trials],
      aborted,
      environment: {
        userAgent: navigator.userAgent,
        viewportWidth: this.options.width,
        viewportHeight: this.options.height,
        devicePixelRatio: window.devicePixelRatio,
        browserZoomConfirmed: this.options.browserZoomConfirmed ?? false,
        fullscreenUsed: Boolean(document.fullscreenElement),
        pointerLockUsed: true,
        rawInputMode: this.options.rawInputMode ?? 'unknown',
        calibrationFactor: this.options.calibrationFactor ?? 1,
        inputScalingMode: this.options.inputScalingMode ?? 'edpi_estimate',
        horizontalFovDeg: horizontalFovDegrees(
          this.options.gameProfile,
          this.options.displayMode ?? 'native',
          this.options.displayMode === 'native' && this.options.resolutionAspectRatio
            ? this.options.resolutionAspectRatio
            : projectionViewport(
                this.options.width,
                this.options.height,
                this.options.displayMode ?? 'native',
              ).logicalAspectRatio,
        ),
        displayMode: this.options.displayMode ?? 'native',
        refreshRate: this.options.refreshRate,
        mousePollingRate: this.options.mousePollingRate,
      },
    };
  }

  private projectionOptions(): ProjectionOptions {
    return {
      width: this.options.width,
      height: this.options.height,
      profile: this.options.gameProfile,
      displayMode: this.options.displayMode ?? 'native',
      logicalAspectRatio: this.options.resolutionAspectRatio,
    };
  }

  private projectionCenter() {
    const viewport = projectionViewport(
      this.options.width,
      this.options.height,
      this.options.displayMode ?? 'native',
    );
    return { x: viewport.x + viewport.width / 2, y: viewport.y + viewport.height / 2 };
  }

  private projectedTarget() {
    if (!this.target) throw new Error('No active target');
    const projected = projectAngularTarget(
      { yawDeg: this.target.yawDeg ?? 0, pitchDeg: this.target.pitchDeg ?? 0 },
      this.trialCameraStart,
      this.projectionOptions(),
    );
    return { ...this.target, ...projected };
  }

  private projectedCursor() {
    return projectAngularTarget(this.camera, this.trialCameraStart, this.projectionOptions());
  }

  private syncCursorProjection() {
    const projected = this.projectedCursor();
    const center = this.projectionCenter();
    this.cursor = { x: projected.x - center.x, y: projected.y - center.y };
  }
}

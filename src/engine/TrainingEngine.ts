import type {
  ExclusionReason,
  Point,
  PointerSample,
  Session,
  Target,
  TrainingMode,
  Trial,
} from '../types/training';
import { SeededRandom, TargetSpawner } from './TargetSpawner';

export interface EngineOptions {
  width: number;
  height: number;
  mode: TrainingMode;
  candidateMultiplier?: number;
  targetCount: number;
  warmupCount?: number;
  seed?: number;
  now?: () => number;
  browserZoomConfirmed?: boolean;
  targetRadius?: number;
  inputScale?: number;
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
  private paused = true;
  private finished = false;
  private trials: Trial[] = [];
  private listeners = new Set<(state: EngineSnapshot) => void>();
  readonly sessionId = crypto.randomUUID();
  cursor: Point;
  constructor(private options: EngineOptions) {
    this.now = options.now ?? (() => performance.now());
    this.spawner = new TargetSpawner(new SeededRandom(options.seed ?? 42));
    this.cursor = { x: options.width / 2, y: options.height / 2 };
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
    const scale = (this.options.inputScale ?? 1) * (this.options.candidateMultiplier ?? 1);
    const sx = dx * scale;
    const sy = dy * scale;
    this.cursor = {
      x: Math.min(this.options.width, Math.max(0, this.cursor.x + sx)),
      y: Math.min(this.options.height, Math.max(0, this.cursor.y + sy)),
    };
    this.movement += Math.hypot(sx, sy);
    if (this.firstMovementAt === undefined && this.movement >= 4) this.firstMovementAt = at;
    this.samples.push({ t: at, movementX: dx, movementY: dy, ...this.cursor });
    this.emit();
  }
  click(at = this.now()) {
    if (this.paused || !this.target) return;
    const distance = Math.hypot(this.cursor.x - this.target.x, this.cursor.y - this.target.y);
    this.complete(distance <= this.target.radius, false, undefined, at);
  }
  tick(at = this.now()) {
    if (!this.paused && this.target?.expiresAt && at >= this.target.expiresAt)
      this.complete(false, true, undefined, at);
  }
  finish() {
    this.finished = true;
    this.paused = true;
    this.emit();
    return this.toSession(false);
  }
  snapshot(): EngineSnapshot {
    return {
      cursor: { ...this.cursor },
      target: this.target ? { ...this.target } : undefined,
      completed: this.trials.length,
      total: this.options.targetCount + (this.options.warmupCount ?? 0),
      hits: this.trials.filter((trial) => trial.hit && !trial.excludedReason).length,
      paused: this.paused,
      finished: this.finished,
    };
  }
  private spawn() {
    const index = this.trials.length;
    this.target = this.spawner.spawn(
      index,
      { width: this.options.width, height: this.options.height, hudTop: 84 },
      this.now(),
    );
    if (this.options.targetRadius) this.target.radius = this.options.targetRadius;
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
    const distance = Math.hypot(this.cursor.x - this.target.x, this.cursor.y - this.target.y);
    this.trials.push({
      id: crypto.randomUUID(),
      sessionId: this.sessionId,
      mode: this.options.mode,
      candidateMultiplier: this.options.candidateMultiplier ?? 1,
      target: { ...this.target, startCursor: this.targetStart },
      startedAt: this.target.spawnedAt,
      firstMovementAt: this.firstMovementAt,
      clickedAt: timedOut ? undefined : at,
      completedAt: at,
      hit,
      timedOut,
      samples: [...this.samples],
      click: timedOut
        ? undefined
        : {
            x: this.cursor.x,
            y: this.cursor.y,
            distanceToCenter: distance,
            normalizedError: distance / this.target.radius,
            hit,
          },
      excludedReason: excludedReason ?? (warmup ? 'warmup' : undefined),
    });
    this.target = undefined;
    if (this.trials.length >= total) {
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
      schemaVersion: 1,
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
      },
    };
  }
}

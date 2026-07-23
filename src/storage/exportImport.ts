import { z } from 'zod';
import {
  migrateUserConfig,
  normalizeGameProfileId,
  parseInputCalibration,
  type AppSettings,
  type UserConfig,
} from '../types/config';
import type { LabReport } from '../types/report';
import type { Session } from '../types/training';
import { getReports, getSessions, putReport, putSession } from './indexedDb';

export const CURRENT_BACKUP_VERSION = 2 as const;

export interface BackupEnvelope {
  schemaVersion: 1 | 2;
  appVersion: string;
  exportedAt: string;
  settings: AppSettings;
  userConfig: UserConfig | null;
  sessions: Session[];
  reports: LabReport[];
}

export type BackupErrorCode = 'not_backup' | 'incomplete' | 'newer_version';

const backupErrorMessages: Record<BackupErrorCode, string> = {
  not_backup: '这不是 TT Aiming 的备份文件。',
  incomplete: '备份文件内容不完整。',
  newer_version: '该备份来自更新版本，请先更新 TT Aiming。',
};

export class BackupFileError extends Error {
  constructor(public readonly code: BackupErrorCode) {
    super(backupErrorMessages[code]);
    this.name = 'BackupFileError';
  }
}

export interface BackupPreview {
  exportedAt: string;
  sessionsTotal: number;
  reportsTotal: number;
  sessionsToRestore: number;
  reportsToRestore: number;
  duplicateSessions: number;
  duplicateReports: number;
  duplicatesTotal: number;
}

export interface RestoreBackupOptions {
  restoreSettings?: boolean;
}

export interface RestoreBackupResult {
  sessionsAdded: number;
  reportsAdded: number;
  duplicateSessions: number;
  duplicateReports: number;
  duplicatesSkipped: number;
  settingsToRestore?: AppSettings;
  userConfigToRestore?: UserConfig | null;
}

const finiteNumber = z.number().finite();
const pointSchema = z.object({ x: finiteNumber, y: finiteNumber }).passthrough();
const targetSchema = pointSchema.extend({
  id: z.string().min(1),
  radius: finiteNumber.positive(),
  spawnedAt: finiteNumber,
  expiresAt: finiteNumber.optional(),
  category: z.enum(['micro', 'medium', 'wide']),
  startCursor: pointSchema,
});
const pointerSampleSchema = pointSchema.extend({
  t: finiteNumber,
  movementX: finiteNumber,
  movementY: finiteNumber,
  yawDeg: finiteNumber.optional(),
  pitchDeg: finiteNumber.optional(),
});
const clickSchema = pointSchema.extend({
  distanceToCenter: finiteNumber.nonnegative(),
  normalizedError: finiteNumber.nonnegative(),
  hit: z.boolean(),
  angularErrorDeg: finiteNumber.nonnegative().optional(),
});
const trialSchema = z
  .object({
    id: z.string().min(1),
    sessionId: z.string().min(1),
    mode: z.enum(['free', 'challenge', 'sensitivity', 'rhythm']),
    candidateMultiplier: finiteNumber.positive(),
    target: targetSchema,
    startedAt: finiteNumber,
    firstMovementAt: finiteNumber.optional(),
    clickedAt: finiteNumber.optional(),
    completedAt: finiteNumber,
    hit: z.boolean(),
    timedOut: z.boolean(),
    samples: z.array(pointerSampleSchema),
    click: clickSchema.optional(),
    excludedReason: z
      .enum([
        'warmup',
        'focus_lost',
        'pointer_lock_lost',
        'extreme_outlier',
        'insufficient_data',
        'user_aborted',
        'low_quality',
      ])
      .optional(),
  })
  .passthrough();
const environmentSchema = z
  .object({
    userAgent: z.string(),
    viewportWidth: finiteNumber.positive(),
    viewportHeight: finiteNumber.positive(),
    devicePixelRatio: finiteNumber.positive(),
    browserZoomConfirmed: z.boolean(),
    fullscreenUsed: z.boolean(),
    pointerLockUsed: z.boolean(),
    refreshRate: finiteNumber.positive().optional(),
    mousePollingRate: finiteNumber.positive().optional(),
    rawInputMode: z.enum(['unknown', 'raw', 'compatibility']).optional(),
    calibrationFactor: finiteNumber.positive().optional(),
    inputScalingMode: z.enum(['edpi_estimate', 'calibrated']).optional(),
    horizontalFovDeg: finiteNumber.positive().optional(),
    displayMode: z.enum(['native', 'stretched-4-3', 'black-bars-4-3']).optional(),
  })
  .passthrough();
const sessionSchema = z
  .object({
    schemaVersion: z.union([z.literal(1), z.literal(2)]),
    id: z.string().min(1),
    mode: z.enum(['free', 'challenge', 'sensitivity', 'rhythm']),
    createdAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
    completedAt: z
      .string()
      .refine((value) => !Number.isNaN(Date.parse(value)))
      .optional(),
    candidateMultiplier: finiteNumber.positive(),
    trials: z.array(trialSchema),
    environment: environmentSchema,
    aborted: z.boolean().optional(),
  })
  .passthrough()
  .transform((value) => value as unknown as Session);

const candidateSchema = z.object({
  multiplier: finiteNumber.positive(),
  validTrials: finiteNumber.int().nonnegative(),
  hitRate: finiteNumber,
  centerHitRate: finiteNumber,
  normalizedError: finiteNumber.nonnegative(),
  totalTimeMs: finiteNumber.nonnegative(),
  aimDurationMs: finiteNumber.nonnegative(),
  overshootRate: finiteNumber,
  undershootRate: finiteNumber,
  avgCorrections: finiteNumber.nonnegative(),
  pathEfficiency: finiteNumber,
  accuracy: finiteNumber,
  speed: finiteNumber,
  control: finiteNumber,
  stability: finiteNumber,
  score: finiteNumber,
});
const recommendationSchema = z.object({
  decision: z.enum(['adjust', 'keep', 'insufficient']),
  recommendedMultiplierRange: z.tuple([finiteNumber, finiteNumber]),
  recommendedMultiplier: finiteNumber.positive(),
  recommendedGameSensitivity: finiteNumber.positive(),
  confidence: z.enum(['low', 'medium', 'medium_high', 'high']),
  signals: z.array(z.string()),
  abPassed: z.boolean(),
  fatigueDetected: z.boolean(),
});
const reportSchema = z
  .object({
    schemaVersion: z.union([z.literal(1), z.literal(2)]),
    id: z.string().min(1),
    createdAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
    gameProfileId: z.string().min(1),
    userConfig: z.unknown(),
    candidates: z.array(candidateSchema).min(1),
    recommendation: recommendationSchema,
    sessionIds: z.array(z.string().min(1)),
  })
  .passthrough()
  .transform((value) => value as unknown as LabReport);

const rawEnvelopeSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  appVersion: z.string().min(1),
  exportedAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  settings: z
    .object({
      reducedMotion: z.boolean(),
      // Accepted only so backups made by the retired music experience remain readable.
      soundEnabled: z.boolean().optional(),
    })
    .transform(({ reducedMotion }) => ({ reducedMotion })),
  userConfig: z
    .unknown()
    .refine((value) => value === null || (typeof value === 'object' && !Array.isArray(value))),
  sessions: z.array(sessionSchema),
  reports: z.array(reportSchema),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));

const knownGameProfileIds = new Set(['valorant', 'cs2', 'generic', 'tactical-a', 'tactical-b']);

const migrateBackupUserConfig = (value: unknown) => {
  if (!isRecord(value) || !knownGameProfileIds.has(String(value.gameProfileId))) return null;
  if ('inputCalibration' in value && parseInputCalibration(value.inputCalibration) === undefined)
    return null;
  return migrateUserConfig(value);
};

/** Reads and validates a backup without changing any local data. */
export function parseBackup(text: string): BackupEnvelope {
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch {
    throw new BackupFileError('not_backup');
  }

  if (!isRecord(raw) || typeof raw.schemaVersion !== 'number') {
    throw new BackupFileError('not_backup');
  }
  if (raw.schemaVersion > CURRENT_BACKUP_VERSION) {
    throw new BackupFileError('newer_version');
  }
  if (raw.schemaVersion !== 1 && raw.schemaVersion !== 2) {
    throw new BackupFileError('not_backup');
  }

  const parsed = rawEnvelopeSchema.safeParse(raw);
  if (!parsed.success) {
    throw new BackupFileError('incomplete');
  }

  const userConfig =
    parsed.data.userConfig === null ? null : migrateBackupUserConfig(parsed.data.userConfig);
  if (parsed.data.userConfig !== null && !userConfig) {
    throw new BackupFileError('incomplete');
  }

  const reports = parsed.data.reports.map((report) => {
    const legacyReport = report as LabReport & {
      gameProfileId?: unknown;
      userConfig?: unknown;
    };
    const migratedReportConfig = migrateBackupUserConfig(legacyReport.userConfig);
    if (
      !migratedReportConfig ||
      typeof legacyReport.gameProfileId !== 'string' ||
      !knownGameProfileIds.has(legacyReport.gameProfileId)
    ) {
      throw new BackupFileError('incomplete');
    }
    return {
      ...report,
      gameProfileId: normalizeGameProfileId(legacyReport.gameProfileId),
      userConfig: migratedReportConfig,
    };
  });

  return {
    ...parsed.data,
    userConfig,
    reports,
  };
}

function countNewAndDuplicateIds(items: { id: string }[], existingIds: Set<string>) {
  let newItems = 0;
  let duplicates = 0;
  const seen = new Set(existingIds);
  for (const item of items) {
    if (seen.has(item.id)) {
      duplicates += 1;
    } else {
      seen.add(item.id);
      newItems += 1;
    }
  }
  return { newItems, duplicates };
}

/** Describes the effect of a restore without writing anything. */
export async function previewBackup(backup: BackupEnvelope): Promise<BackupPreview> {
  const [existingSessions, existingReports] = await Promise.all([getSessions(), getReports()]);
  const sessionCounts = countNewAndDuplicateIds(
    backup.sessions,
    new Set(existingSessions.map((item) => item.id)),
  );
  const reportCounts = countNewAndDuplicateIds(
    backup.reports,
    new Set(existingReports.map((item) => item.id)),
  );

  return {
    exportedAt: backup.exportedAt,
    sessionsTotal: backup.sessions.length,
    reportsTotal: backup.reports.length,
    sessionsToRestore: sessionCounts.newItems,
    reportsToRestore: reportCounts.newItems,
    duplicateSessions: sessionCounts.duplicates,
    duplicateReports: reportCounts.duplicates,
    duplicatesTotal: sessionCounts.duplicates + reportCounts.duplicates,
  };
}

/** Restores only records that do not already exist. Device settings are opt-in. */
export async function restoreBackup(
  backup: BackupEnvelope,
  options: RestoreBackupOptions = {},
): Promise<RestoreBackupResult> {
  const [existingSessions, existingReports] = await Promise.all([getSessions(), getReports()]);
  const sessionIds = new Set(existingSessions.map((item) => item.id));
  const reportIds = new Set(existingReports.map((item) => item.id));
  let sessionsAdded = 0;
  let reportsAdded = 0;
  let duplicateSessions = 0;
  let duplicateReports = 0;

  for (const session of backup.sessions) {
    if (sessionIds.has(session.id)) {
      duplicateSessions += 1;
      continue;
    }
    await putSession(session);
    sessionIds.add(session.id);
    sessionsAdded += 1;
  }

  for (const report of backup.reports) {
    if (reportIds.has(report.id)) {
      duplicateReports += 1;
      continue;
    }
    await putReport(report);
    reportIds.add(report.id);
    reportsAdded += 1;
  }

  return {
    sessionsAdded,
    reportsAdded,
    duplicateSessions,
    duplicateReports,
    duplicatesSkipped: duplicateSessions + duplicateReports,
    ...(options.restoreSettings
      ? {
          settingsToRestore: backup.settings,
          userConfigToRestore: backup.userConfig,
        }
      : {}),
  };
}

export async function createBackup(
  settings: AppSettings,
  userConfig: UserConfig | null,
): Promise<BackupEnvelope> {
  const [sessions, reports] = await Promise.all([getSessions(), getReports()]);
  return {
    schemaVersion: CURRENT_BACKUP_VERSION,
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    userConfig,
    sessions,
    reports,
  };
}

export function downloadBackup(data: BackupEnvelope) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TT-Aiming-备份-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function backupErrorMessage(error: unknown): string {
  return error instanceof BackupFileError
    ? error.message
    : '恢复未完成，请稍后再试。原有数据没有被删除。';
}

// Keep the download API compatible with older callers while the UI uses backup language.
export type ExportEnvelope = BackupEnvelope;
export const createExport = createBackup;
export const downloadExport = downloadBackup;

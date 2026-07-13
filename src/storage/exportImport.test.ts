import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppSettings, UserConfig } from '../types/config';
import type { LabReport } from '../types/report';
import type { Session } from '../types/training';
import {
  BackupFileError,
  createBackup,
  parseBackup,
  previewBackup,
  restoreBackup,
} from './exportImport';
import { getReports, getSessions, putReport, putSession } from './indexedDb';

vi.mock('./indexedDb', () => ({
  getReports: vi.fn(),
  getSessions: vi.fn(),
  putReport: vi.fn(),
  putSession: vi.fn(),
}));

const settings: AppSettings = { reducedMotion: false };
const userConfig: UserConfig = {
  gameProfileId: 'valorant',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '2560x1440',
  browserZoomConfirmed: true,
  accelerationDisabled: true,
  firstTest: false,
  displayMode: 'native',
};

const session = (id: string): Session => ({
  schemaVersion: 2,
  id,
  mode: 'challenge',
  createdAt: '2026-07-13T10:00:00.000Z',
  candidateMultiplier: 1,
  trials: [],
  environment: {
    userAgent: 'test',
    viewportWidth: 1920,
    viewportHeight: 1080,
    devicePixelRatio: 1,
    browserZoomConfirmed: true,
    fullscreenUsed: true,
    pointerLockUsed: true,
  },
});
const report = (id: string): LabReport => ({
  schemaVersion: 2,
  id,
  createdAt: '2026-07-13T10:00:00.000Z',
  gameProfileId: 'valorant',
  userConfig,
  candidates: [
    {
      multiplier: 1,
      validTrials: 10,
      hitRate: 1,
      centerHitRate: 0.8,
      normalizedError: 0.2,
      totalTimeMs: 300,
      aimDurationMs: 200,
      overshootRate: 0.1,
      undershootRate: 0.1,
      avgCorrections: 1,
      pathEfficiency: 0.9,
      accuracy: 90,
      speed: 80,
      control: 85,
      stability: 88,
      score: 86,
    },
  ],
  recommendation: {
    decision: 'keep',
    recommendedMultiplierRange: [1, 1],
    recommendedMultiplier: 1,
    recommendedGameSensitivity: userConfig.sensitivity,
    confidence: 'medium',
    signals: ['测试数据'],
    abPassed: false,
    fatigueDetected: false,
  },
  sessionIds: [],
});

const backupText = (overrides: Record<string, unknown> = {}) =>
  JSON.stringify({
    schemaVersion: 2,
    appVersion: '1.0.0',
    exportedAt: '2026-07-13T10:00:00.000Z',
    settings,
    userConfig,
    sessions: [session('session-new')],
    reports: [report('report-new')],
    ...overrides,
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSessions).mockResolvedValue([]);
  vi.mocked(getReports).mockResolvedValue([]);
  vi.mocked(putSession).mockResolvedValue('session-key');
  vi.mocked(putReport).mockResolvedValue('report-key');
});

describe('TT Aiming backups', () => {
  it('creates a version 2 backup from local records', async () => {
    vi.mocked(getSessions).mockResolvedValue([session('session-1')]);
    vi.mocked(getReports).mockResolvedValue([report('report-1')]);

    const backup = await createBackup(settings, userConfig);

    expect(backup.schemaVersion).toBe(2);
    expect(backup.sessions).toHaveLength(1);
    expect(backup.reports).toHaveLength(1);
    expect(backup.userConfig).toEqual(userConfig);
    expect(backup.settings).toEqual({ reducedMotion: false });
    expect(backup.settings).not.toHaveProperty('soundEnabled');
  });

  it('accepts legacy music settings and rhythm sessions without writing music preferences', () => {
    const legacyRhythm = { ...session('legacy-rhythm'), mode: 'rhythm' as const };
    const parsed = parseBackup(
      backupText({
        settings: { reducedMotion: true, soundEnabled: false },
        sessions: [legacyRhythm],
      }),
    );

    expect(parsed.settings).toEqual({ reducedMotion: true });
    expect(parsed.sessions[0].mode).toBe('rhythm');
  });

  it('reads version 1 backups and migrates legacy game profile settings', () => {
    const parsed = parseBackup(
      backupText({
        schemaVersion: 1,
        userConfig: {
          ...userConfig,
          gameProfileId: 'tactical-b',
          displayMode: undefined,
        },
        reports: [
          {
            ...report('legacy-report'),
            gameProfileId: 'tactical-a',
            userConfig: {
              ...userConfig,
              gameProfileId: 'tactical-b',
              displayMode: undefined,
            },
          },
        ],
      }),
    );

    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.userConfig?.gameProfileId).toBe('cs2');
    expect(parsed.userConfig?.displayMode).toBe('native');
    expect(parsed.reports[0].gameProfileId).toBe('valorant');
    expect(parsed.reports[0].userConfig.gameProfileId).toBe('cs2');
  });

  it('returns clear errors for unrelated, incomplete, and newer files', () => {
    expect(() => parseBackup('not valid')).toThrow('这不是 TT Aiming 的备份文件。');
    expect(() => parseBackup(JSON.stringify({ hello: 'world' }))).toThrow(
      '这不是 TT Aiming 的备份文件。',
    );
    expect(() => parseBackup(JSON.stringify({ schemaVersion: 2 }))).toThrow('备份文件内容不完整。');

    try {
      parseBackup(JSON.stringify({ schemaVersion: 3 }));
      throw new Error('Expected parsing to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(BackupFileError);
      expect((error as BackupFileError).code).toBe('newer_version');
      expect((error as Error).message).toBe('该备份来自更新版本，请先更新 TT Aiming。');
    }
  });

  it('rejects records whose nested training data is incomplete', () => {
    expect(() =>
      parseBackup(
        backupText({
          sessions: [{ id: 'broken-session', trials: [null] }],
        }),
      ),
    ).toThrow('备份文件内容不完整。');
  });

  it('rejects an unsafe device calibration before restoring any data', () => {
    expect(() =>
      parseBackup(
        backupText({
          userConfig: {
            ...userConfig,
            inputCalibration: { factor: 999 },
          },
        }),
      ),
    ).toThrow('备份文件内容不完整。');
  });

  it('previews existing and repeated records without writing data', async () => {
    vi.mocked(getSessions).mockResolvedValue([session('session-old')]);
    vi.mocked(getReports).mockResolvedValue([report('report-old')]);
    const backup = parseBackup(
      backupText({
        sessions: [session('session-old'), session('session-new'), session('session-new')],
        reports: [report('report-old'), report('report-new')],
      }),
    );

    const preview = await previewBackup(backup);

    expect(preview).toMatchObject({
      sessionsTotal: 3,
      reportsTotal: 2,
      sessionsToRestore: 1,
      reportsToRestore: 1,
      duplicateSessions: 2,
      duplicateReports: 1,
      duplicatesTotal: 3,
    });
    expect(putSession).not.toHaveBeenCalled();
    expect(putReport).not.toHaveBeenCalled();
  });

  it('skips duplicate records and keeps device settings by default', async () => {
    vi.mocked(getSessions).mockResolvedValue([session('session-old')]);
    vi.mocked(getReports).mockResolvedValue([report('report-old')]);
    const backup = parseBackup(
      backupText({
        sessions: [session('session-old'), session('session-new')],
        reports: [report('report-old'), report('report-new')],
      }),
    );

    const result = await restoreBackup(backup);

    expect(putSession).toHaveBeenCalledTimes(1);
    expect(putSession).toHaveBeenCalledWith(expect.objectContaining({ id: 'session-new' }));
    expect(putReport).toHaveBeenCalledTimes(1);
    expect(putReport).toHaveBeenCalledWith(expect.objectContaining({ id: 'report-new' }));
    expect(result).toMatchObject({
      sessionsAdded: 1,
      reportsAdded: 1,
      duplicatesSkipped: 2,
    });
    expect(result.settingsToRestore).toBeUndefined();
    expect(result.userConfigToRestore).toBeUndefined();
  });

  it('returns settings only when the user explicitly chooses to restore them', async () => {
    const backup = parseBackup(backupText());

    const result = await restoreBackup(backup, { restoreSettings: true });

    expect(result.settingsToRestore).toEqual(settings);
    expect(result.userConfigToRestore).toEqual(userConfig);
  });
});

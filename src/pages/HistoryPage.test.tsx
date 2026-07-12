import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BackupEnvelope, BackupPreview } from '../storage/exportImport';
import { useAppStore } from '../store/appStore';
import { HistoryPage } from './HistoryPage';

const backupMocks = vi.hoisted(() => ({
  createBackup: vi.fn(),
  downloadBackup: vi.fn(),
  parseBackup: vi.fn(),
  previewBackup: vi.fn(),
  restoreBackup: vi.fn(),
}));

vi.mock('../storage/exportImport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../storage/exportImport')>();
  return { ...actual, ...backupMocks };
});

const backup = {
  schemaVersion: 2,
  appVersion: '1.0.0',
  exportedAt: '2026-07-13T10:00:00.000Z',
  settings: { reducedMotion: false, soundEnabled: true },
  userConfig: null,
  sessions: [],
  reports: [],
} satisfies BackupEnvelope;

const preview: BackupPreview = {
  exportedAt: backup.exportedAt,
  sessionsTotal: 12,
  reportsTotal: 2,
  sessionsToRestore: 10,
  reportsToRestore: 1,
  duplicateSessions: 2,
  duplicateReports: 1,
  duplicatesTotal: 3,
};

beforeEach(() => {
  vi.clearAllMocks();
  useAppStore.setState({
    sessions: [],
    reports: [],
    settings: { reducedMotion: false, soundEnabled: true },
    userConfig: null,
    hydrate: vi.fn().mockResolvedValue(undefined),
  });
  backupMocks.parseBackup.mockReturnValue(backup);
  backupMocks.previewBackup.mockResolvedValue(preview);
  backupMocks.restoreBackup.mockResolvedValue({
    sessionsAdded: 10,
    reportsAdded: 1,
    duplicateSessions: 2,
    duplicateReports: 1,
    duplicatesSkipped: 3,
  });
});

describe('HistoryPage backup experience', () => {
  it('uses plain-language backup actions without technical format terms', () => {
    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: '下载数据备份' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '从备份恢复' })).toBeInTheDocument();
    expect(screen.getByText('文件只在当前设备处理，不会上传服务器。')).toBeInTheDocument();
    expect(screen.queryByText(/JSON|schema/i)).not.toBeInTheDocument();
  });

  it('previews records and keeps device settings off until explicitly selected', async () => {
    render(
      <MemoryRouter>
        <HistoryPage />
      </MemoryRouter>,
    );
    const file = new File(['backup'], 'backup-file', { type: 'application/octet-stream' });
    Object.defineProperty(file, 'text', { value: vi.fn().mockResolvedValue('backup') });

    fireEvent.change(screen.getByLabelText('选择 TT Aiming 备份文件'), {
      target: { files: [file] },
    });

    expect(await screen.findByRole('heading', { name: '请确认备份内容' })).toBeInTheDocument();
    expect(screen.getByText('12 次训练、2 份报告')).toBeInTheDocument();
    expect(screen.getByText('3 条，将自动跳过')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /同时恢复游戏和设备设置/ })).not.toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: '确认恢复' }));

    await waitFor(() =>
      expect(backupMocks.restoreBackup).toHaveBeenCalledWith(backup, {
        restoreSettings: false,
      }),
    );
    expect(
      await screen.findByText(
        '已恢复 10 次训练和 1 份报告，3 条重复记录已跳过，当前设备设置没有改变。',
      ),
    ).toBeInTheDocument();
  });
});

import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { sessionSummary } from '../analytics/pipeline';
import {
  backupErrorMessage,
  createBackup,
  downloadBackup,
  parseBackup,
  previewBackup,
  restoreBackup,
  type BackupEnvelope,
  type BackupPreview,
} from '../storage/exportImport';
import { useAppStore } from '../store/appStore';
import { resolveGameProfile } from '../profiles/gameProfiles';

interface PendingRestore {
  backup: BackupEnvelope;
  preview: BackupPreview;
}

export function HistoryPage() {
  const sessions = useAppStore((s) => s.sessions);
  const reports = useAppStore((s) => s.reports);
  const settings = useAppStore((s) => s.settings);
  const config = useAppStore((s) => s.userConfig);
  const hydrate = useAppStore((s) => s.hydrate);
  const clearAll = useAppStore((s) => s.clearAll);
  const removeSession = useAppStore((s) => s.removeSession);
  const setSettings = useAppStore((s) => s.setSettings);
  const setUserConfig = useAppStore((s) => s.setUserConfig);
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState('');
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null);
  const [restoreSettings, setRestoreSettings] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const chart = sessions
    .filter((s) => s.completedAt)
    .map((session) => {
      const summary = sessionSummary(session.trials);
      return {
        date: new Date(session.createdAt).toLocaleDateString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
        }),
        hitRate: Math.round(summary.hitRate * 100),
        error: Number(summary.normalizedError.toFixed(2)),
        time: Math.round(summary.totalTimeMs),
      };
    });

  const downloadDataBackup = async () => {
    try {
      downloadBackup(await createBackup(settings, config));
      setStatus('数据备份已下载。请把文件保存在容易找到的安全位置。');
    } catch {
      setStatus('暂时无法下载备份，请稍后再试。');
    }
  };

  const selectBackup = async (file?: File) => {
    if (!file) return;
    setStatus('');
    setPendingRestore(null);
    setRestoreSettings(false);
    try {
      const backup = parseBackup(await file.text());
      const preview = await previewBackup(backup);
      setPendingRestore({ backup, preview });
    } catch (error) {
      setStatus(backupErrorMessage(error));
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  const confirmRestore = async () => {
    if (!pendingRestore || restoring) return;
    setRestoring(true);
    setStatus('');
    try {
      const result = await restoreBackup(pendingRestore.backup, { restoreSettings });
      if (result.settingsToRestore) setSettings(result.settingsToRestore);
      if (result.userConfigToRestore) setUserConfig(result.userConfigToRestore);
      await hydrate();
      setStatus(
        `已恢复 ${result.sessionsAdded} 次训练和 ${result.reportsAdded} 份报告，` +
          `${result.duplicatesSkipped} 条重复记录已跳过，` +
          (restoreSettings ? '游戏和设备设置已恢复。' : '当前设备设置没有改变。'),
      );
      setPendingRestore(null);
      setRestoreSettings(false);
    } catch (error) {
      setStatus(backupErrorMessage(error));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <section className="page page-width">
      <p className="eyebrow">HISTORY / 本地记录</p>
      <div className="history-head">
        <h1>训练历史</h1>
      </div>

      <section className="backup-card" aria-labelledby="backup-title">
        <div className="backup-heading">
          <div>
            <p className="eyebrow">SAVE &amp; RESTORE</p>
            <h2 id="backup-title">保存与恢复</h2>
          </div>
          <p className="backup-privacy">文件只在当前设备处理，不会上传服务器。</p>
        </div>
        <div className="backup-options">
          <article>
            <h3>保存训练记录</h3>
            <p>把训练记录下载成一个备份文件，换电脑或清理浏览器前使用。</p>
            <button className="button ghost" onClick={() => void downloadDataBackup()}>
              下载数据备份
            </button>
          </article>
          <article>
            <h3>恢复以前的记录</h3>
            <p>选择以前下载的 TT Aiming 备份文件，确认内容后再恢复。</p>
            <button className="button ghost" onClick={() => input.current?.click()}>
              从备份恢复
            </button>
            <input
              ref={input}
              hidden
              type="file"
              accept=".json,application/json"
              aria-label="选择 TT Aiming 备份文件"
              onChange={(event) => void selectBackup(event.target.files?.[0])}
            />
          </article>
        </div>

        {pendingRestore && (
          <div className="backup-preview" role="region" aria-labelledby="backup-preview-title">
            <div>
              <p className="eyebrow">准备恢复</p>
              <h3 id="backup-preview-title">请确认备份内容</h3>
              <dl className="backup-facts">
                <div>
                  <dt>备份日期</dt>
                  <dd>{new Date(pendingRestore.preview.exportedAt).toLocaleString('zh-CN')}</dd>
                </div>
                <div>
                  <dt>备份内容</dt>
                  <dd>
                    {pendingRestore.preview.sessionsTotal} 次训练、
                    {pendingRestore.preview.reportsTotal} 份报告
                  </dd>
                </div>
                <div>
                  <dt>将恢复</dt>
                  <dd>
                    {pendingRestore.preview.sessionsToRestore} 次训练、
                    {pendingRestore.preview.reportsToRestore} 份报告
                  </dd>
                </div>
                <div>
                  <dt>已有记录</dt>
                  <dd>{pendingRestore.preview.duplicatesTotal} 条，将自动跳过</dd>
                </div>
              </dl>
            </div>
            <label className="backup-checkbox">
              <input
                type="checkbox"
                checked={restoreSettings}
                onChange={(event) => setRestoreSettings(event.target.checked)}
              />
              <span>
                <strong>同时恢复游戏和设备设置</strong>
                <small>默认关闭，避免覆盖这台设备当前的 DPI、分辨率和校准。</small>
              </span>
            </label>
            <div className="backup-confirm-actions">
              <button
                className="button primary"
                disabled={restoring}
                onClick={() => void confirmRestore()}
              >
                {restoring ? '正在恢复…' : '确认恢复'}
              </button>
              <button
                className="button ghost"
                disabled={restoring}
                onClick={() => {
                  setPendingRestore(null);
                  setRestoreSettings(false);
                }}
              >
                取消
              </button>
            </div>
          </div>
        )}
      </section>

      {status && (
        <p className="status-message" role="status" aria-live="polite">
          {status}
        </p>
      )}
      {chart.length > 0 && (
        <div className="chart-card history-chart">
          <h2>表现趋势</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chart}>
              <CartesianGrid stroke="#252e3b" />
              <XAxis dataKey="date" stroke="#8b97a7" />
              <YAxis stroke="#8b97a7" />
              <Tooltip />
              <Legend />
              <Line dataKey="hitRate" name="命中率 %" stroke="#5de4ff" />
              <Line dataKey="error" name="标准化误差" stroke="#8f7cff" />
              <Line dataKey="time" name="总时间 ms" stroke="#ffb454" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <div className="history-list">
        {[...reports].reverse().map((report) => (
          <article key={report.id}>
            <div>
              <small>{new Date(report.createdAt).toLocaleString('zh-CN')}</small>
              <h2>Sensitivity Lab 报告</h2>
              <p>
                当前{' '}
                {report.userConfig.sensitivity.toFixed(
                  resolveGameProfile(report.gameProfileId).sensitivityPrecision,
                )}{' '}
                · 推荐{' '}
                {report.recommendation.recommendedGameSensitivity.toFixed(
                  resolveGameProfile(report.gameProfileId).sensitivityPrecision,
                )}{' '}
                · A/B {report.recommendation.abPassed ? '通过' : '未通过'}
              </p>
            </div>
            <div>
              <Link className="button ghost" to={`/report/${report.id}`}>
                查看报告
              </Link>
            </div>
          </article>
        ))}
        {[...sessions].reverse().map((session) => {
          const summary = sessionSummary(session.trials);
          return (
            <article key={session.id}>
              <div>
                <small>{new Date(session.createdAt).toLocaleString('zh-CN')}</small>
                <h2>
                  {session.mode === 'sensitivity'
                    ? 'Sensitivity Lab 分组'
                    : session.mode === 'challenge'
                      ? '30 球挑战'
                      : session.mode === 'rhythm'
                        ? '旧版音乐训练'
                        : '60 秒练枪'}
                </h2>
                <p>
                  命中率 {Math.round(summary.hitRate * 100)}% · 误差{' '}
                  {summary.normalizedError.toFixed(2)} · {Math.round(summary.totalTimeMs)} ms
                </p>
              </div>
              <div>
                <Link className="button ghost" to={`/result/${session.id}`}>
                  详情
                </Link>
                <button
                  className="delete-button"
                  onClick={() => {
                    if (confirm('删除这条本地记录？')) void removeSession(session.id);
                  }}
                >
                  删除
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {sessions.length === 0 && reports.length === 0 && (
        <div className="empty-state">
          <h2>还没有训练记录</h2>
          <p>完成一次 60 秒练枪后，表现与轨迹会出现在这里。</p>
          <Link className="button primary" to="/aim">
            开始 60 秒练枪
          </Link>
        </div>
      )}
      {(sessions.length > 0 || reports.length > 0) && (
        <button
          className="danger-button"
          onClick={() => {
            if (confirm('清空所有 TT Aiming 本地数据？此操作不可撤销。')) void clearAll();
          }}
        >
          清空全部数据
        </button>
      )}
    </section>
  );
}

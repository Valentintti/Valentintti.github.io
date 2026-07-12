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
import { createExport, downloadExport, importExport } from '../storage/exportImport';
import { useAppStore } from '../store/appStore';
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
  const exportData = async () => downloadExport(await createExport(settings, config));
  const importData = async (file?: File) => {
    if (!file) return;
    try {
      const result = await importExport(await file.text());
      setSettings(result.settings);
      if (result.userConfig) setUserConfig(result.userConfig);
      await hydrate();
      setStatus(`已导入 ${result.sessionsAdded} 个会话和 ${result.reportsAdded} 份报告。`);
    } catch {
      setStatus('导入失败：文件损坏或版本不受支持。');
    }
  };
  return (
    <section className="page page-width">
      <p className="eyebrow">HISTORY / 本地记录</p>
      <div className="history-head">
        <h1>训练历史</h1>
        <div className="actions">
          <button className="button ghost" onClick={() => void exportData()}>
            导出 JSON
          </button>
          <button className="button ghost" onClick={() => input.current?.click()}>
            导入 JSON
          </button>
          <input
            ref={input}
            hidden
            type="file"
            accept="application/json"
            onChange={(e) => void importData(e.target.files?.[0])}
          />
        </div>
      </div>
      {status && (
        <p className="status-message" role="status">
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
                当前 {report.userConfig.sensitivity.toFixed(3)} · 推荐{' '}
                {report.recommendation.recommendedGameSensitivity.toFixed(3)} · A/B{' '}
                {report.recommendation.abPassed ? '通过' : '未通过'}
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
                      : session.mode}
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
          <p>完成一次 30 球挑战或灵敏度实验后，趋势会出现在这里。</p>
          <Link className="button primary" to="/modes">
            选择训练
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

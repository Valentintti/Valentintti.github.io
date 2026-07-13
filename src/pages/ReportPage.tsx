import { Link, useParams } from 'react-router-dom';
import {
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { RuleBasedCoachProvider } from '../coach/RuleBasedCoachProvider';
import { demoReport } from '../data/demoReport';
import { useAppStore } from '../store/appStore';
import { resolveGameProfile } from '../profiles/gameProfiles';
const confidenceLabels = { low: '低', medium: '中', medium_high: '中高', high: '高' };
const percent = (value: number) => `${Math.round(value * 100)}%`;
export function ReportPage() {
  const { labId } = useParams();
  const stored = useAppStore((s) => s.reports.find((item) => item.id === labId));
  const sessions = useAppStore((s) => s.sessions);
  const report = labId === 'demo' ? demoReport : stored;
  if (!report)
    return (
      <section className="page page-width">
        <p className="eyebrow">LAB REPORT</p>
        <h1>报告不存在</h1>
        <Link className="button primary" to="/modes">
          开始实验
        </Link>
      </section>
    );
  const best = [...report.candidates].sort((a, b) => b.score - a.score)[0];
  const gameProfile = resolveGameProfile(report.gameProfileId);
  const radar = [
    { metric: 'Accuracy', value: best.accuracy },
    { metric: 'Speed', value: best.speed },
    { metric: 'Control', value: best.control },
    { metric: 'Stability', value: best.stability },
  ];
  const clickPoints = sessions
    .filter((s) => report.sessionIds.includes(s.id))
    .flatMap((s) => s.trials)
    .filter((t) => t.click)
    .map((t) => ({
      x: (t.click!.x - t.target.x) / t.target.radius,
      y: (t.click!.y - t.target.y) / t.target.radius,
      multiplier: t.candidateMultiplier,
    }));
  const fallback = [
    { x: -0.4, y: 0.1 },
    { x: 0.2, y: -0.3 },
    { x: 0.55, y: 0.2 },
    { x: -0.1, y: 0.35 },
    { x: 0.05, y: -0.05 },
  ];
  const compatibilityInput = sessions
    .filter((session) => report.sessionIds.includes(session.id))
    .some((session) => session.environment.rawInputMode === 'compatibility');
  const estimatedInput = sessions
    .filter((session) => report.sessionIds.includes(session.id))
    .some((session) => session.environment.inputScalingMode === 'edpi_estimate');
  const coach = new RuleBasedCoachProvider();
  void coach.generateSummary({ candidate: best });
  return (
    <section className="page report page-width">
      <p className="eyebrow">LAB REPORT / 灵敏度实验室</p>
      <div className="report-title">
        <div>
          <h1>{report.recommendation.decision === 'adjust' ? '建议调整' : '建议保持'}</h1>
          <p>{report.recommendation.signals[0]}</p>
        </div>
        <div className="confidence">
          <small>推荐可信度</small>
          <strong>{confidenceLabels[report.recommendation.confidence]}</strong>
        </div>
      </div>
      <div className="summary-cards">
        <article>
          <small>当前灵敏度</small>
          <strong>{report.userConfig.sensitivity.toFixed(gameProfile.sensitivityPrecision)}</strong>
        </article>
        <article>
          <small>推荐灵敏度</small>
          <strong className="accent">
            {report.recommendation.recommendedGameSensitivity.toFixed(
              gameProfile.sensitivityPrecision,
            )}
          </strong>
        </article>
        <article>
          <small>推荐倍率</small>
          <strong>{report.recommendation.recommendedMultiplier.toFixed(2)}×</strong>
          <span>
            {report.recommendation.recommendedMultiplierRange[0].toFixed(2)}–
            {report.recommendation.recommendedMultiplierRange[1].toFixed(2)}
          </span>
        </article>
        <article>
          <small>A/B 验证</small>
          <strong>{report.recommendation.abPassed ? '通过' : '未通过'}</strong>
        </article>
      </div>
      {compatibilityInput && (
        <div className="notice input-warning" role="note">
          <b>报告包含兼容输入数据</b>
          <p>当前浏览器未能提供原始鼠标增量，推荐倍率可用于相对比较，跨应用手感可能存在偏差。</p>
        </div>
      )}
      {estimatedInput && (
        <div className="notice input-warning" role="note">
          <b>报告包含 eDPI 估算输入</b>
          <p>推荐值仍使用游戏内灵敏度；完成设备匹配后复测，可进一步减少浏览器输入单位偏差。</p>
        </div>
      )}
      <section className="report-section">
        <div className="section-label">
          <span>01</span>
          <h2>候选值对比</h2>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>倍率</th>
                <th>命中率</th>
                <th>误差</th>
                <th>总时间</th>
                <th>过冲率</th>
                <th>修正</th>
                <th>综合分</th>
              </tr>
            </thead>
            <tbody>
              {report.candidates.map((item) => (
                <tr
                  key={item.multiplier}
                  className={item.multiplier === best.multiplier ? 'selected' : ''}
                >
                  <td>{item.multiplier.toFixed(2)}×</td>
                  <td>{percent(item.hitRate)}</td>
                  <td>{item.normalizedError.toFixed(2)}</td>
                  <td>{Math.round(item.totalTimeMs)} ms</td>
                  <td>{percent(item.overshootRate)}</td>
                  <td>{item.avgCorrections.toFixed(1)}</td>
                  <td>
                    <b>{Math.round(item.score)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="chart-grid">
        <article className="chart-card">
          <h2>能力结构</h2>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radar}>
              <PolarGrid stroke="#252e3b" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: '#8b97a7', fontSize: 11 }} />
              <Radar dataKey="value" stroke="#5de4ff" fill="#5de4ff" fillOpacity={0.18} />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        </article>
        <article className="chart-card">
          <h2>落点分布</h2>
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart>
              <CartesianGrid stroke="#252e3b" />
              <XAxis type="number" dataKey="x" domain={[-2, 2]} stroke="#8b97a7" />
              <YAxis type="number" dataKey="y" domain={[-2, 2]} stroke="#8b97a7" />
              <Tooltip />
              <Scatter data={clickPoints.length ? clickPoints : fallback} fill="#5de4ff" />
            </ScatterChart>
          </ResponsiveContainer>
        </article>
      </section>
      <section className="report-section">
        <div className="section-label">
          <span>03</span>
          <h2>推荐证据</h2>
        </div>
        <div className="signal-list">
          {report.recommendation.signals.map((signal, i) => (
            <article key={signal}>
              <b>0{i + 1}</b>
              <p>{signal}</p>
            </article>
          ))}
        </div>
      </section>
      <section className="trajectory-card">
        <h2>代表性轨迹</h2>
        <div className="trajectory-grid">
          {['最佳轨迹', '典型过冲', '典型欠冲', '多次修正'].map((label, i) => (
            <div key={label}>
              <span>{label}</span>
              <svg viewBox="0 0 220 100" role="img" aria-label={label}>
                <circle cx="190" cy="50" r="18" />
                <polyline
                  points={
                    i === 0
                      ? '15,70 80,62 130,55 190,50'
                      : i === 1
                        ? '15,70 90,60 215,48 190,50'
                        : i === 2
                          ? '15,70 110,58 105,58 190,50'
                          : '15,70 100,45 80,65 135,40 115,60 190,50'
                  }
                />
              </svg>
            </div>
          ))}
        </div>
      </section>
      <section className="coach-card">
        <p className="eyebrow">RULE-BASED COACH</p>
        <h2>
          {best.overshootRate > 0.25
            ? '先练停止，再追求速度'
            : best.undershootRate > 0.25
              ? '扩大第一次移动幅度'
              : '保持设置，训练稳定性'}
        </h2>
        <p>
          {best.overshootRate > 0.25
            ? '过冲与反向修正偏多。降低节奏，确认第一次停点，再逐步提高速度。'
            : '通过 30 球挑战复测，确认表现趋势，而不是频繁改变灵敏度。'}
        </p>
        <div className="actions">
          <Link className="button primary" to="/train/challenge">
            开始建议训练
          </Link>
          <Link className="button ghost" to="/history">
            查看历史
          </Link>
        </div>
      </section>
    </section>
  );
}

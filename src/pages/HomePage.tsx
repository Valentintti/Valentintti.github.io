import { Link } from 'react-router-dom';
import { cmPer360, effectiveDpi, resolveGameProfile } from '../profiles/gameProfiles';
import { useAppStore } from '../store/appStore';
import type { LabReport } from '../types/report';

const confidenceLabels = { low: '低', medium: '中', medium_high: '中高', high: '高' } as const;

function TargetPreview() {
  return (
    <div className="target-orbit" aria-hidden="true">
      <span className="target-ball" />
      <i className="crosshair" />
    </div>
  );
}

function ScoreBars({ report }: { report: LabReport }) {
  const best = [...report.candidates].sort((a, b) => b.score - a.score)[0];
  const rows = [
    ['Accuracy', best.accuracy],
    ['Control', best.control],
    ['Stability', best.stability],
  ] as const;
  return (
    <div className="score-bars">
      {rows.map(([label, value]) => (
        <p key={label}>
          <span>{label}</span>
          <i>
            <b style={{ width: `${value}%` }} />
          </i>
          <em>{Math.round(value)}</em>
        </p>
      ))}
    </div>
  );
}

function DemoCard() {
  return (
    <div className="hero-demo" aria-label="演示灵敏度报告，不是你的结果">
      <div className="demo-head">
        <span>演示数据 · 不是你的结果</span>
        <b>可信度 · 中高</b>
      </div>
      <TargetPreview />
      <div className="metric-row">
        <div>
          <small>演示当前值</small>
          <strong>0.350</strong>
        </div>
        <span>→</span>
        <div>
          <small>演示建议值</small>
          <strong className="accent">0.322</strong>
        </div>
      </div>
      <div className="home-current-stats">
        <span>这是功能预览，不会覆盖你的设置。</span>
        <Link to="/report/demo">查看演示报告 →</Link>
      </div>
    </div>
  );
}

export function HomePage() {
  const hydrated = useAppStore((state) => state.hydrated);
  const config = useAppStore((state) => state.userConfig);
  const reports = useAppStore((state) => state.reports);
  const profile = config ? resolveGameProfile(config.gameProfileId) : null;
  const latestReport = config
    ? [...reports]
        .filter((report) => report.gameProfileId === config.gameProfileId)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0]
    : undefined;
  const sensitivity =
    config && profile ? config.sensitivity.toFixed(profile.sensitivityPrecision) : '';
  const recommendation =
    latestReport && profile
      ? latestReport.recommendation.recommendedGameSensitivity.toFixed(profile.sensitivityPrecision)
      : '';
  const reportDate = latestReport
    ? new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' }).format(
        new Date(latestReport.createdAt),
      )
    : '';
  return (
    <>
      <section className="hero page-width">
        <div className="hero-copy">
          <p className="eyebrow">CALIBRATE · VALIDATE · IMPROVE</p>
          <h1>
            别再猜
            <br />
            <em>你的灵敏度。</em>
          </h1>
          <p className="lead">
            通过标准化点球、轨迹分析与 A/B 盲测，找到更适合你的鼠标灵敏度区间。
          </p>
          <div className="actions">
            <Link className="button primary" to="/setup">
              开始灵敏度测试 <span>→</span>
            </Link>
            <Link className="button ghost" to="/train/free">
              快速自由练习
            </Link>
          </div>
          <p className="privacy">数据默认只保存在当前浏览器。无需账号，无需下载。</p>
          <Link
            className="demo-link"
            to={latestReport ? `/report/${latestReport.id}` : '/report/demo'}
          >
            {latestReport ? '查看你的最近报告 →' : '查看完整示例报告 →'}
          </Link>
        </div>
        {!hydrated ? (
          <div className="hero-demo home-loading" aria-label="正在读取你的本地报告">
            <div className="demo-head">
              <span>你的数据</span>
              <b>正在读取…</b>
            </div>
            <div className="home-skeleton" />
            <p>正在读取你的本地设置和训练报告。</p>
          </div>
        ) : !config || !profile ? (
          <DemoCard />
        ) : (
          <div className="hero-demo" aria-label="你的真实灵敏度数据">
            <div className="demo-head">
              <span>{latestReport ? '你的最近报告' : '你的当前设置'}</span>
              <b>
                {latestReport
                  ? `可信度 · ${confidenceLabels[latestReport.recommendation.confidence]}`
                  : profile.name}
              </b>
            </div>
            <TargetPreview />
            <div className="metric-row">
              <div>
                <small>当前游戏灵敏度</small>
                <strong>{sensitivity}</strong>
              </div>
              <span>→</span>
              <div>
                <small>{latestReport ? '最近建议' : 'Sensitivity Lab'}</small>
                <strong className={latestReport ? 'accent' : ''}>
                  {latestReport ? recommendation : '待测试'}
                </strong>
              </div>
            </div>
            {latestReport ? (
              <>
                <ScoreBars report={latestReport} />
                <Link className="home-card-link" to={`/report/${latestReport.id}`}>
                  基于 {reportDate} 的测试 · 查看报告 →
                </Link>
              </>
            ) : (
              <div className="home-current-stats">
                <span>
                  eDPI <b>{effectiveDpi(config.dpi, config.sensitivity).toFixed(2)}</b>
                </span>
                <span>
                  cm/360 <b>{cmPer360(config.dpi, config.sensitivity, profile).toFixed(2)} cm</b>
                </span>
                <Link to="/train/sensitivity">开始 Sensitivity Lab →</Link>
              </div>
            )}
          </div>
        )}
      </section>
      <section className="feature-grid page-width">
        {[
          ['01', '无需下载', '训练与计算全部在浏览器前端完成。'],
          ['02', '解释推荐', '看见误差、过冲、欠冲和修正次数。'],
          ['03', 'A/B 盲测', '不展示倍率，用表现验证推荐值。'],
          ['04', '趋势记录', '本地保存历史，持续观察稳定性。'],
        ].map(([n, t, d]) => (
          <article key={n}>
            <b>{n}</b>
            <h2>{t}</h2>
            <p>{d}</p>
          </article>
        ))}
      </section>
    </>
  );
}

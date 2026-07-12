import { Link } from 'react-router-dom';
export function HomePage() {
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
          <Link className="demo-link" to="/report/demo">
            查看完整示例报告 →
          </Link>
        </div>
        <div className="hero-demo" aria-label="示例灵敏度报告">
          <div className="demo-head">
            <span>示例报告</span>
            <b>可信度 · 中高</b>
          </div>
          <div className="target-orbit">
            <span className="target-ball" />
            <i className="crosshair" />
          </div>
          <div className="metric-row">
            <div>
              <small>当前</small>
              <strong>0.350</strong>
            </div>
            <span>→</span>
            <div>
              <small>建议</small>
              <strong className="accent">0.322</strong>
            </div>
          </div>
          <div className="score-bars">
            {[
              ['Accuracy', '86'],
              ['Control', '81'],
              ['Stability', '76'],
            ].map(([label, value]) => (
              <p key={label}>
                <span>{label}</span>
                <i>
                  <b style={{ width: `${value}%` }} />
                </i>
                <em>{value}</em>
              </p>
            ))}
          </div>
        </div>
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

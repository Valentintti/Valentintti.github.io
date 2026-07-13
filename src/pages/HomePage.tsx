import { Link } from 'react-router-dom';

const toolboxCards = [
  {
    code: '60S AIM',
    title: '60 秒练枪',
    description: '三种模板，进入 Canvas 后练满一分钟。',
    status: '可用',
    to: '/aim',
    available: true,
  },
  {
    code: '60S LINEUP',
    title: '60 秒瞄点教学',
    description: '每次只学一个可复现的技能瞄点。',
    status: '即将上线',
    to: '/lineup',
    available: false,
  },
  {
    code: '60S VABTI',
    title: '60 秒瓦 BTI',
    description: '用一分钟检查赛前状态，而不是做长测评。',
    status: '即将上线',
    to: '/vabti',
    available: false,
  },
  {
    code: 'CROSSHAIR LAB',
    title: '准星中心',
    description: '保留基础准星能力，后续集中管理与试用。',
    status: '开发中',
    to: '/crosshairs',
    available: false,
  },
] as const;

export function HomePage() {
  return (
    <>
      <section className="toolbox-hero page-width">
        <div className="toolbox-kicker">
          <span>TT AIMING</span>
          <b>PRE-MATCH / 60 SEC</b>
        </div>
        <h1>下一局开始前，给自己 60 秒。</h1>
        <p className="lead">一分钟热手、学会一个道具、测试你的瓦BTI，或者换一个更适合你的准星。</p>
        <div className="actions">
          <Link className="button primary" to="/aim">
            开始60秒练枪 <span>→</span>
          </Link>
          <Link className="button ghost" to="/lineup">
            学习一个瞄点
          </Link>
        </div>
        <div className="hero-sixty" aria-hidden="true">
          <strong>60</strong>
          <span>SEC</span>
        </div>
      </section>

      <section className="toolbox-grid page-width" aria-label="赛前 60 秒工具">
        {toolboxCards.map((card, index) => (
          <Link
            className={`toolbox-card ${card.available ? 'is-ready' : 'is-planned'}`}
            to={card.to}
            key={card.code}
          >
            <div>
              <small>
                0{index + 1} / {card.code}
              </small>
              <span className="status-chip">{card.status}</span>
            </div>
            <h2>{card.title}</h2>
            <p>{card.description}</p>
            <b>{card.available ? '立即开始 →' : '查看开发状态 →'}</b>
          </Link>
        ))}
      </section>
    </>
  );
}

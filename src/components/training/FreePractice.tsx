import { useState } from 'react';
import { Link } from 'react-router-dom';
import { quickAimTemplates } from '../../data/quickAimPresets';

export function FreePractice() {
  const [crosshair, setCrosshair] = useState<'cross' | 'dot'>('cross');

  return (
    <section className="page page-width quick-aim-page">
      <p className="eyebrow">60S AIM / 赛前热手</p>
      <div className="quick-aim-heading">
        <div>
          <h1>选一个方向，练满 60 秒。</h1>
          <p className="lead">配置和权限请求不计时；真正进入训练后才开始倒计时。</p>
        </div>
        <div className="sixty-seal" aria-label="训练时长 60 秒">
          <strong>60</strong>
          <span>SECONDS</span>
        </div>
      </div>

      <fieldset className="crosshair-choice">
        <legend>本局准星</legend>
        <label>
          <input
            type="radio"
            name="quick-crosshair"
            value="cross"
            checked={crosshair === 'cross'}
            onChange={() => setCrosshair('cross')}
          />
          十字
        </label>
        <label>
          <input
            type="radio"
            name="quick-crosshair"
            value="dot"
            checked={crosshair === 'dot'}
            onChange={() => setCrosshair('dot')}
          />
          中心点
        </label>
      </fieldset>

      <div className="quick-template-grid">
        {Object.values(quickAimTemplates).map((template, index) => (
          <Link
            className="quick-template-card"
            to={`/aim/session?mode=${template.id}&crosshair=${crosshair}`}
            key={template.id}
          >
            <small>
              0{index + 1} / {template.label}
            </small>
            <h2>{template.title}</h2>
            <p>{template.description}</p>
            <dl>
              <div>
                <dt>TIME</dt>
                <dd>60s</dd>
              </div>
              <div>
                <dt>RADIUS</dt>
                <dd>{template.preset.targetRadius}px</dd>
              </div>
            </dl>
            <span>选择模板 →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

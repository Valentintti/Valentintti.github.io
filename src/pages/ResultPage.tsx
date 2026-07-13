import { Link, useParams } from 'react-router-dom';
import { sessionSummary } from '../analytics/pipeline';
import { useAppStore } from '../store/appStore';
const percent = (value: number) => `${Math.round(value * 100)}%`;
export function ResultPage() {
  const { sessionId } = useParams();
  const session = useAppStore((s) => s.sessions.find((item) => item.id === sessionId));
  if (!session)
    return (
      <section className="page page-width">
        <p className="eyebrow">RESULT</p>
        <h1>结果不存在</h1>
        <p className="muted">记录可能尚未保存或已被清除。</p>
        <Link className="button primary" to="/aim">
          返回训练
        </Link>
      </section>
    );
  const summary = sessionSummary(session.trials);
  const quality = summary.validTrials >= Math.min(10, session.trials.length * 0.7);
  return (
    <section className="page page-width">
      <p className="eyebrow">RESULT / 单局结果</p>
      <div className="result-heading">
        <h1>
          {session.mode === 'challenge'
            ? '30 球挑战'
            : session.mode === 'free'
              ? '60 秒练枪'
              : '训练'}
          完成
        </h1>
        <span className={`quality ${quality ? 'good' : 'bad'}`}>
          数据质量 · {quality ? '可用' : '不足'}
        </span>
      </div>
      {session.environment.rawInputMode === 'compatibility' && (
        <div className="notice input-warning" role="note">
          <b>本次使用兼容输入模式</b>
          <p>浏览器未提供原始鼠标增量，跨应用手感可能存在偏差；相对训练结果仍可参考。</p>
        </div>
      )}
      {session.environment.inputScalingMode === 'edpi_estimate' && (
        <div className="notice input-warning" role="note">
          <b>本次按 eDPI 估算鼠标输入</b>
          <p>当前 DPI 已参与准心速度；如仍与游戏手感有偏差，请在设置页完成一次设备匹配。</p>
        </div>
      )}
      <div className="metrics-grid">
        <article>
          <small>命中率</small>
          <strong>{percent(summary.hitRate)}</strong>
        </article>
        <article>
          <small>标准化误差</small>
          <strong>{summary.normalizedError.toFixed(2)}</strong>
        </article>
        <article>
          <small>反应时间</small>
          <strong>
            {Math.round(summary.reactionTimeMs)}
            <em> ms</em>
          </strong>
        </article>
        <article>
          <small>总时间</small>
          <strong>
            {Math.round(summary.totalTimeMs)}
            <em> ms</em>
          </strong>
        </article>
        <article>
          <small>轨迹效率</small>
          <strong>{percent(summary.pathEfficiency)}</strong>
        </article>
        <article>
          <small>过冲 / 欠冲</small>
          <strong>
            {percent(summary.overshootRate)} / {percent(summary.undershootRate)}
          </strong>
        </article>
      </div>
      <div className="insight panel">
        <p className="eyebrow">CONTROL SIGNAL</p>
        <h2>
          {summary.overshootRate > summary.undershootRate ? '过冲信号更明显' : '欠冲信号更明显'}
        </h2>
        <p>
          平均修正 {summary.avgCorrections.toFixed(1)}{' '}
          次。该结论只用于本次会话，不会单独触发灵敏度推荐。
        </p>
      </div>
      <div className="actions">
        <Link className="button primary" to="/aim">
          再练 60 秒
        </Link>
        <Link className="button ghost" to="/history">
          查看历史
        </Link>
      </div>
    </section>
  );
}

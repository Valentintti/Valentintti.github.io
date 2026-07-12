import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/appStore';
export function SettingsPage() {
  const settings = useAppStore((s) => s.settings);
  const setSettings = useAppStore((s) => s.setSettings);
  const supported = useMemo(
    () =>
      /Chrome|Edg/.test(navigator.userAgent) &&
      !/Firefox|Safari\//.test(navigator.userAgent.replace(/Chrome\//, '')),
    [],
  );
  return (
    <section className="page page-width">
      <p className="eyebrow">SETTINGS / 设置与说明</p>
      <h1>使用前须知</h1>
      <div className={`browser-status ${supported ? 'supported' : 'unsupported'}`}>
        <b>{supported ? '当前浏览器可用于正式训练' : '当前浏览器不在正式支持范围'}</b>
        <p>TT Aiming MVP 正式支持桌面 Chrome 与 Edge。Firefox、Safari 仅提供浏览与兼容提示。</p>
      </div>
      <div className="settings-grid">
        <section className="prose-card">
          <h2>本机偏好</h2>
          <label className="setting-row">
            <span>
              <b>减少动画</b>
              <small>降低非必要的过渡和反馈动画。</small>
            </span>
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(e) => setSettings({ ...settings, reducedMotion: e.target.checked })}
            />
          </label>
          <label className="setting-row">
            <span>
              <b>原创节拍声音</b>
              <small>只影响 Rhythm Click 的 Web Audio 合成音。</small>
            </span>
            <input
              type="checkbox"
              checked={settings.soundEnabled}
              onChange={(e) => setSettings({ ...settings, soundEnabled: e.target.checked })}
            />
          </label>
        </section>
        <section className="prose-card">
          <h2>测量限制</h2>
          <ul>
            <li>VALORANT 与 CS2 按 hip-fire cm/360 对齐；FOV 与渲染链路差异仍会影响屏幕手感。</li>
            <li>浏览器、操作系统、显示器和鼠标回报率都会影响结果。</li>
            <li>绝对反应时间仅供本机相对参考。</li>
            <li>推荐是统计建议，不是医学或专业电竞诊断。</li>
            <li>结果需要多轮测试验证；数据不足时不会强行推荐。</li>
            <li>Rhythm Click 不参与正式反应与灵敏度统计。</li>
            <li>当前版本不使用真实玩家大数据或大模型。</li>
            <li>应用不包含任何游戏官方素材。</li>
          </ul>
        </section>
      </div>
      <div className="coach-card">
        <p className="eyebrow">PRIVACY / 安全</p>
        <h2>你的轨迹留在浏览器里</h2>
        <p>
          设置保存在 localStorage，大量会话与轨迹保存在 IndexedDB。除非你主动导出 JSON，TT Aiming
          不会上传这些数据。
        </p>
        <div className="actions">
          <Link className="button primary" to="/setup">
            检查设备设置
          </Link>
          <Link className="button ghost" to="/report/demo">
            查看示例报告
          </Link>
        </div>
      </div>
    </section>
  );
}

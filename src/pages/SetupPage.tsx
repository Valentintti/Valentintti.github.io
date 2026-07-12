import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { cmPer360, equivalentSensitivity, gameProfiles } from '../profiles/gameProfiles';
import { useAppStore } from '../store/appStore';
import type { UserConfig } from '../types/config';

const schema = z.object({
  gameProfileId: z.enum(['tactical-a', 'tactical-b', 'generic']),
  dpi: z.coerce.number().int().min(100).max(6400),
  sensitivity: z.coerce.number().positive().max(20),
  resolution: z.string().min(3),
  browserZoomConfirmed: z.literal(true),
  refreshRate: z.coerce.number().min(30).max(1000).optional(),
  mousePollingRate: z.coerce.number().min(125).max(8000).optional(),
  accelerationDisabled: z.boolean(),
  firstTest: z.boolean(),
});
const defaults: UserConfig = {
  gameProfileId: 'tactical-a',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '1920×1080',
  browserZoomConfirmed: false,
  refreshRate: 144,
  mousePollingRate: 1000,
  accelerationDisabled: false,
  firstTest: true,
};
const resolutions = [
  '3840×2160',
  '2560×1440',
  '1920×1080',
  '1680×1050',
  '1600×900',
  '1440×1080',
  '1440×900',
  '1280×1024',
  '1280×960',
  '1280×720',
  '1024×768',
];
export function SetupPage() {
  const saved = useAppStore((s) => s.userConfig);
  const save = useAppStore((s) => s.setUserConfig);
  const navigate = useNavigate();
  const [form, setForm] = useState<UserConfig>(saved ?? defaults);
  const [errors, setErrors] = useState<string[]>([]);
  const profile = gameProfiles[form.gameProfileId];
  const otherProfile =
    form.gameProfileId === 'tactical-a' ? gameProfiles['tactical-b'] : gameProfiles['tactical-a'];
  const update = (key: keyof UserConfig, value: unknown) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const result = schema.safeParse(form);
    if (!result.success) {
      setErrors(result.error.issues.map((i) => i.message));
      return;
    }
    save(result.data);
    navigate('/modes');
  };
  return (
    <section className="page page-width">
      <p className="eyebrow">SETUP / 设备准备</p>
      <h1>设置当前参数</h1>
      <form className="setup-form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label>
            游戏配置
            <select
              value={form.gameProfileId}
              onChange={(e) => update('gameProfileId', e.target.value)}
            >
              {[gameProfiles['tactical-a'], gameProfiles['tactical-b']].map((profile) => (
                <option value={profile.id} key={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
            <small>{profile.conversionSource}</small>
          </label>
          <label>
            鼠标 DPI
            <input
              type="number"
              min="100"
              max="6400"
              value={form.dpi}
              onChange={(e) => update('dpi', Number(e.target.value))}
            />
          </label>
          <label>
            当前游戏灵敏度
            <input
              type="number"
              min="0.001"
              max="20"
              step="0.001"
              value={form.sensitivity}
              onChange={(e) => update('sensitivity', Number(e.target.value))}
            />
          </label>
          <label>
            屏幕分辨率
            <select value={form.resolution} onChange={(e) => update('resolution', e.target.value)}>
              {!resolutions.includes(form.resolution) && <option>{form.resolution}</option>}
              {resolutions.map((resolution) => (
                <option key={resolution}>{resolution}</option>
              ))}
            </select>
          </label>
          <label>
            显示器刷新率（可选）
            <input
              type="number"
              value={form.refreshRate ?? ''}
              onChange={(e) =>
                update('refreshRate', e.target.value ? Number(e.target.value) : undefined)
              }
            />
          </label>
          <label>
            鼠标回报率（可选）
            <input
              type="number"
              value={form.mousePollingRate ?? ''}
              onChange={(e) =>
                update('mousePollingRate', e.target.value ? Number(e.target.value) : undefined)
              }
            />
          </label>
        </div>
        <div className="sensitivity-match" aria-live="polite">
          <div>
            <small>HIP-FIRE CM/360</small>
            <strong>{cmPer360(form.dpi, form.sensitivity, profile).toFixed(2)} cm</strong>
          </div>
          <div>
            <small>等效 {otherProfile.name}</small>
            <strong>
              {equivalentSensitivity(form.sensitivity, profile, otherProfile).toFixed(4)}
            </strong>
          </div>
          <p>
            按相同 DPI 与水平 360° 转身距离匹配；两款游戏 FOV 不同，因此屏幕像素位移不会完全相同。
          </p>
        </div>
        <div className="checks">
          <label>
            <input
              type="checkbox"
              checked={form.browserZoomConfirmed}
              onChange={(e) => update('browserZoomConfirmed', e.target.checked)}
            />{' '}
            我确认浏览器缩放为 100%
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.accelerationDisabled}
              onChange={(e) => update('accelerationDisabled', e.target.checked)}
            />{' '}
            我已关闭系统鼠标加速度
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.firstTest}
              onChange={(e) => update('firstTest', e.target.checked)}
            />{' '}
            这是我第一次使用 TT Aiming
          </label>
        </div>
        {errors.length > 0 && (
          <div className="error-box" role="alert">
            请检查输入：{errors.join('；')}
          </div>
        )}
        <div className="notice">
          <b>开始前</b>
          <p>建议全屏、保持相同设备和浏览器。测试只做本机相对比较，如手腕不适请立即停止。</p>
        </div>
        <button className="button primary" type="submit">
          保存并选择模式 →
        </button>
      </form>
    </section>
  );
}

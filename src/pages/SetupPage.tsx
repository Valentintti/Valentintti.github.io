import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import {
  cmPer360,
  effectiveDpi,
  equivalentSensitivity,
  gameProfiles,
} from '../profiles/gameProfiles';
import { useAppStore } from '../store/appStore';
import type { UserConfig } from '../types/config';
import { calibrationMatchesConfig } from '../engine/InputCalibration';

const resolutionAspect = (resolution: string) => {
  const match = resolution.match(/^(\d+)[×x](\d+)$/i);
  return match ? Number(match[1]) / Number(match[2]) : 0;
};
const closeTo = (value: number, target: number) => Math.abs(value - target) < 0.01;
const schema = z
  .object({
    gameProfileId: z.enum(['valorant', 'cs2', 'generic']),
    dpi: z.coerce.number().int().min(100).max(6400),
    sensitivity: z.coerce.number().positive().max(20),
    resolution: z.string().min(3),
    browserZoomConfirmed: z.literal(true),
    refreshRate: z.coerce.number().min(30).max(1000).optional(),
    mousePollingRate: z.coerce.number().min(125).max(8000).optional(),
    accelerationDisabled: z.boolean(),
    firstTest: z.boolean(),
    displayMode: z.enum(['native', 'stretched-4-3', 'black-bars-4-3']),
  })
  .superRefine((config, context) => {
    const expectedAspect =
      config.gameProfileId === 'cs2' && config.displayMode !== 'native' ? 4 / 3 : 16 / 9;
    if (!closeTo(resolutionAspect(config.resolution), expectedAspect)) {
      context.addIssue({
        code: 'custom',
        path: ['resolution'],
        message:
          expectedAspect === 4 / 3
            ? 'CS2 的 4:3 模式需要选择 4:3 分辨率'
            : '原生宽屏模式需要选择 16:9 分辨率',
      });
    }
  });
const defaults: UserConfig = {
  gameProfileId: 'valorant',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '1920×1080',
  browserZoomConfirmed: false,
  refreshRate: 144,
  mousePollingRate: 1000,
  accelerationDisabled: false,
  firstTest: true,
  displayMode: 'native',
};
const resolutions = [
  '3840×2160',
  '2560×1440',
  '1920×1080',
  '1600×900',
  '1440×1080',
  '1280×960',
  '1280×720',
  '1024×768',
];
const wideResolutions = resolutions.filter((resolution) =>
  closeTo(resolutionAspect(resolution), 16 / 9),
);
const fourThreeResolutions = resolutions.filter((resolution) =>
  closeTo(resolutionAspect(resolution), 4 / 3),
);
export function SetupPage() {
  const saved = useAppStore((s) => s.userConfig);
  const save = useAppStore((s) => s.setUserConfig);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState<UserConfig>(saved ?? defaults);
  const [errors, setErrors] = useState<string[]>([]);
  const profile = gameProfiles[form.gameProfileId];
  const otherProfile = form.gameProfileId === 'valorant' ? gameProfiles.cs2 : gameProfiles.valorant;
  const calibrationIsCurrent = calibrationMatchesConfig(form.inputCalibration, form);
  const availableResolutions =
    form.gameProfileId === 'cs2' && form.displayMode !== 'native'
      ? fourThreeResolutions
      : wideResolutions;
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
    const requestedReturn = searchParams.get('returnTo');
    const returnTo =
      requestedReturn === '/train/sensitivity' || requestedReturn === '/train/challenge'
        ? requestedReturn
        : '/aim';
    navigate(returnTo);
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
              aria-label="游戏配置"
              value={form.gameProfileId}
              onChange={(e) => {
                const gameProfileId = e.target.value as UserConfig['gameProfileId'];
                setForm((current) => ({
                  ...current,
                  gameProfileId,
                  displayMode: gameProfileId === 'cs2' ? current.displayMode : 'native',
                  resolution:
                    gameProfileId === 'cs2' && current.displayMode !== 'native'
                      ? fourThreeResolutions[0]
                      : closeTo(resolutionAspect(current.resolution), 16 / 9)
                        ? current.resolution
                        : '1920×1080',
                }));
              }}
            >
              {[gameProfiles.valorant, gameProfiles.cs2].map((profile) => (
                <option value={profile.id} key={profile.id}>
                  {profile.name}
                </option>
              ))}
            </select>
            <small>{profile.conversionSource}</small>
          </label>
          <label>
            鼠标 DPI（照抄鼠标软件）
            <input
              aria-label="鼠标 DPI"
              type="number"
              min="100"
              max="6400"
              value={form.dpi}
              onChange={(e) => update('dpi', Number(e.target.value))}
            />
          </label>
          <label>
            游戏内灵敏度（直接照抄）
            <input
              type="number"
              min="0.001"
              max="20"
              step={10 ** -profile.sensitivityPrecision}
              value={form.sensitivity}
              onChange={(e) => update('sensitivity', Number(e.target.value))}
            />
          </label>
          {form.gameProfileId === 'cs2' && (
            <label>
              CS2 画面模式
              <select
                aria-label="CS2 画面模式"
                value={form.displayMode}
                onChange={(e) => {
                  const displayMode = e.target.value as UserConfig['displayMode'];
                  setForm((current) => ({
                    ...current,
                    displayMode,
                    resolution:
                      displayMode === 'native'
                        ? '1920×1080'
                        : closeTo(resolutionAspect(current.resolution), 4 / 3)
                          ? current.resolution
                          : fourThreeResolutions[0],
                  }));
                }}
              >
                <option value="native">原生宽屏</option>
                <option value="stretched-4-3">4:3 拉伸</option>
                <option value="black-bars-4-3">4:3 黑边</option>
              </select>
              <small>只改变画面投影，不改变 cm/360 或推荐灵敏度。</small>
            </label>
          )}
          <label>
            屏幕分辨率
            <select value={form.resolution} onChange={(e) => update('resolution', e.target.value)}>
              {!availableResolutions.includes(form.resolution) && (
                <option>{form.resolution}</option>
              )}
              {availableResolutions.map((resolution) => (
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
            <small>eDPI · DPI × 游戏灵敏度</small>
            <strong>
              {Number.isInteger(effectiveDpi(form.dpi, form.sensitivity))
                ? effectiveDpi(form.dpi, form.sensitivity)
                : effectiveDpi(form.dpi, form.sensitivity).toFixed(2)}
            </strong>
          </div>
          <div>
            <small>HIP-FIRE CM/360</small>
            <strong>{cmPer360(form.dpi, form.sensitivity, profile).toFixed(2)} cm</strong>
          </div>
          <div>
            <small>等效 {otherProfile.name}</small>
            <strong>
              {equivalentSensitivity(form.sensitivity, profile, otherProfile).toFixed(
                otherProfile.sensitivityPrecision,
              )}
            </strong>
          </div>
          <p>
            训练速度会随 eDPI 直接变化。未完成设备匹配时，网页以 800 DPI
            为基准估算；游戏灵敏度不变时，1600 DPI 的估算速度是 800 DPI 的 2
            倍。匹配后改用实测设备计数，避免浏览器输入单位造成偏差。
          </p>
        </div>
        <div className="calibration-card">
          <div>
            <small>设备手感校准</small>
            <strong>
              {!form.inputCalibration
                ? '尚未匹配这支鼠标的浏览器输入单位'
                : calibrationIsCurrent
                  ? `已使用 ${form.dpi} DPI 匹配，训练开始时验证输入模式`
                  : '校准方式或设备参数已变化，请重新匹配'}
            </strong>
            <p>
              用实际移动距离把浏览器单位换算成这支鼠标的设备计数。这是减少跨浏览器偏差、最接近游戏手感的推荐步骤。
            </p>
          </div>
          <button
            className="button ghost"
            type="button"
            onClick={() => {
              save(form);
              navigate('/calibrate');
            }}
          >
            {form.inputCalibration ? '重新匹配' : '匹配这支鼠标（推荐）'}
          </button>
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
          保存并继续 →
        </button>
      </form>
    </section>
  );
}

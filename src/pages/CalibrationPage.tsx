import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  calculateCalibrationFactor,
  calibrationVariation,
  observedInputDpi,
} from '../engine/InputCalibration';
import { requestTrainingPointerLock, type PointerLockTarget } from '../engine/PointerLockAdapter';
import { cmPer360, resolveGameProfile } from '../profiles/gameProfiles';
import { useAppStore } from '../store/appStore';
import type { RawInputMode } from '../types/config';

export function CalibrationPage() {
  const config = useAppStore((state) => state.userConfig);
  const saveConfig = useAppStore((state) => state.setUserConfig);
  const navigate = useNavigate();
  const targetRef = useRef<HTMLElement>(null);
  const totalRef = useRef(0);
  const visualFrameRef = useRef(0);
  const cleanupRef = useRef<() => void>(() => undefined);
  const defaultDistanceCm = config
    ? cmPer360(config.dpi, config.sensitivity, resolveGameProfile(config.gameProfileId)) / 2
    : 20;
  const [distanceCm, setDistanceCm] = useState(
    config?.inputCalibration?.measuredDistanceCm ?? Number(defaultDistanceCm.toFixed(2)),
  );
  const [samples, setSamples] = useState<number[]>([]);
  const [recording, setRecording] = useState(false);
  const [liveUnits, setLiveUnits] = useState(0);
  const [rawInputMode, setRawInputMode] = useState<Exclude<RawInputMode, 'unknown'>>('raw');
  const [factor, setFactor] = useState<number>();
  const [status, setStatus] = useState('');

  useEffect(
    () => () => {
      cleanupRef.current();
      cancelAnimationFrame(visualFrameRef.current);
      if (document.pointerLockElement) document.exitPointerLock();
    },
    [],
  );

  if (!config) return <Navigate to="/setup" replace />;
  const profile = resolveGameProfile(config.gameProfileId);
  const expectedDistanceCm = cmPer360(config.dpi, config.sensitivity, profile) / 2;
  const expectedDeviceCounts = (config.dpi * distanceCm) / 2.54;
  const visualProgress = Math.min(Math.abs(liveUnits) / Math.max(expectedDeviceCounts, 1), 1);
  const currentPass = samples.length + 1;
  const cursorPercent = currentPass === 1 ? 8 + visualProgress * 84 : 92 - visualProgress * 84;

  const stopRecording = () => {
    cleanupRef.current();
    cancelAnimationFrame(visualFrameRef.current);
    visualFrameRef.current = 0;
    if (document.pointerLockElement) document.exitPointerLock();
    setRecording(false);
  };

  const cancelSweep = (message: string) => {
    stopRecording();
    totalRef.current = 0;
    setLiveUnits(0);
    setStatus(message);
  };

  const finishSweep = (mode: Exclude<RawInputMode, 'unknown'>) => {
    stopRecording();
    const observed = totalRef.current;
    setLiveUnits(0);
    if (Math.abs(observed) < 10) {
      setStatus('没有检测到足够的横向移动，请重新测量这一遍。');
      return;
    }
    if (samples.length === 0 && observed < 0) {
      setStatus('第一遍请从鼠标垫左侧标记向右移动，然后重新测量。');
      return;
    }
    if (samples.length === 1 && observed > 0) {
      setFactor(undefined);
      setStatus('第二遍请从右侧标记向左返回，然后重新测量。');
      return;
    }
    const next = [...samples, observed].slice(0, 2);
    if (next.length === 1) {
      setSamples(next);
      setStatus('第一遍已记录。把鼠标放在右侧标记，点击开始后向左返回。');
      return;
    }
    const pair: [number, number] = [next[0], next[1]];
    if (Math.sign(pair[0]) === Math.sign(pair[1])) {
      setFactor(undefined);
      setStatus('两遍方向必须相反，请重新完成左右两次测量。');
      setSamples([]);
      return;
    }
    if (calibrationVariation(pair) > 0.05) {
      setFactor(undefined);
      setStatus('两次移动差异超过 5%，请重新测量，保持相同起点和终点。');
      setSamples([]);
      return;
    }
    const nextFactor = calculateCalibrationFactor(pair, config.dpi, distanceCm);
    if (!Number.isFinite(nextFactor) || nextFactor < 0.1 || nextFactor > 10) {
      setFactor(undefined);
      setStatus('测量结果超出合理范围，请检查游戏灵敏度和物理距离后重试。');
      setSamples([]);
      return;
    }
    setSamples(next);
    setRawInputMode(mode);
    setFactor(nextFactor);
    setStatus(`两次测量一致，已将 ${config.dpi} DPI 与浏览器移动单位对齐。`);
  };

  const startSweep = async () => {
    const target = targetRef.current;
    if (!target || distanceCm <= 0) {
      setStatus('请先填写你在游戏中测得的 180° 鼠标距离。');
      return;
    }
    try {
      const mode = await requestTrainingPointerLock(target as PointerLockTarget);
      totalRef.current = 0;
      setLiveUnits(0);
      setRawInputMode(mode);
      setRecording(true);
      setStatus(
        samples.length
          ? '第 2 遍：从右侧标记向左返回；到达终点后按空格或单击。'
          : '第 1 遍：从左侧标记向右移动；到达终点后按空格或单击。',
      );
      const move = (event: MouseEvent) => {
        totalRef.current += event.movementX;
        if (!visualFrameRef.current) {
          visualFrameRef.current = requestAnimationFrame(() => {
            visualFrameRef.current = 0;
            setLiveUnits(totalRef.current);
          });
        }
      };
      const key = (event: KeyboardEvent) => {
        if (event.code === 'Space') {
          event.preventDefault();
          finishSweep(mode);
        } else if (event.code === 'Escape') {
          cancelSweep('本次测量已取消，没有保存。');
        }
      };
      const click = (event: MouseEvent) => {
        event.preventDefault();
        finishSweep(mode);
      };
      const interrupt = () => {
        if (document.pointerLockElement === target && !document.hidden) return;
        cancelSweep('Pointer Lock 已退出，本次测量没有保存；请重新开始这一遍。');
      };
      document.addEventListener('mousemove', move);
      document.addEventListener('keydown', key);
      document.addEventListener('mousedown', click);
      document.addEventListener('pointerlockchange', interrupt);
      document.addEventListener('visibilitychange', interrupt);
      cleanupRef.current = () => {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('keydown', key);
        document.removeEventListener('mousedown', click);
        document.removeEventListener('pointerlockchange', interrupt);
        document.removeEventListener('visibilitychange', interrupt);
      };
    } catch {
      cleanupRef.current();
      setRecording(false);
      setStatus('浏览器没有允许原始鼠标输入，请确认页面权限后重试。');
    }
  };

  const save = () => {
    if (!factor || samples.length !== 2) return;
    saveConfig({
      ...config,
      inputCalibration: {
        calibrationVersion: 2,
        factor,
        dpi: config.dpi,
        rawInputMode,
        userAgent: navigator.userAgent,
        measuredDistanceCm: distanceCm,
        rotationDegrees: 180,
        samples: [samples[0], samples[1]],
        createdAt: new Date().toISOString(),
      },
    });
    navigate('/setup');
  };

  const reset = () => {
    const { inputCalibration: _removed, ...rest } = config;
    void _removed;
    saveConfig(rest);
    navigate('/setup');
  };

  return (
    <section className="page page-width calibration-page" ref={targetRef}>
      <p className="eyebrow">INPUT CALIBRATION / 设备校准</p>
      <h1>让网页更贴近游戏手感</h1>
      {recording && (
        <div className="calibration-overlay" role="dialog" aria-modal="true">
          <div className="calibration-overlay-card">
            <p className="eyebrow">PASS {currentPass} / 2 · 原始鼠标输入</p>
            <h2>系统光标已隐藏，这是正常现象</h2>
            <p>
              {currentPass === 1
                ? '把鼠标从鼠标垫左侧标记向右移动到另一端。'
                : '把鼠标从右侧标记向左移动回起点。'}
              请以鼠标垫上的物理标记为准，不必追逐屏幕准心。
            </p>
            <div className="calibration-live-track" aria-label="校准移动进度">
              <span>左侧标记</span>
              <i
                className="calibration-live-cursor"
                data-testid="calibration-cursor"
                style={{ left: `${cursorPercent}%` }}
              />
              <span>右侧标记</span>
            </div>
            <div className="calibration-live-stats">
              <span>
                目标距离 <b>{distanceCm.toFixed(2)} cm</b>
              </span>
              <span>
                已读取 <b>{Math.abs(Math.round(liveUnits))}</b> 个输入单位
              </span>
              <span>
                输入模式 <b>{rawInputMode === 'raw' ? '原始输入' : '兼容输入'}</b>
              </span>
            </div>
            <strong className="calibration-finish-hint">到达物理终点后，按空格或单击完成</strong>
            <small>按 Esc 取消本遍；取消后不会保存任何不完整数据。</small>
          </div>
        </div>
      )}
      <div className="calibration-steps">
        <article>
          <span>01</span>
          <h2>先在游戏中测量</h2>
          <p>
            在 {profile.name} 中测量鼠标完成一次 180°
            转身实际移动了多少厘米，并在鼠标垫上标记起点和终点。
          </p>
          <p className="muted">
            按当前 {config.dpi} DPI 和游戏灵敏度计算，应约为 {expectedDistanceCm.toFixed(2)} cm。
          </p>
          <label>
            实际 180° 距离
            <span className="calibration-distance">
              <input
                type="number"
                min="1"
                max="200"
                step="0.1"
                value={distanceCm}
                disabled={recording}
                onChange={(event) => setDistanceCm(Number(event.target.value))}
              />
              cm
            </span>
          </label>
        </article>
        <article>
          <span>02</span>
          <h2>按相同距离移动两遍</h2>
          <p>第一遍从左向右，第二遍从右向左。锁定后会显示自定义准心，按空格或单击完成。</p>
          <button
            className="button primary"
            disabled={recording || Boolean(factor)}
            onClick={() => void startSweep()}
          >
            {recording
              ? '正在记录…到达终点后按空格'
              : samples.length
                ? '开始第 2 遍'
                : '开始第 1 遍'}
          </button>
          <small>已记录 {samples.length} / 2 遍</small>
        </article>
      </div>
      {status && (
        <p className="status-message" role="status">
          {status}
        </p>
      )}
      {factor && (
        <div className="calibration-result">
          <div>
            <small>设备补偿系数</small>
            <strong>{factor.toFixed(4)}</strong>
          </div>
          <div>
            <small>浏览器观测输入</small>
            <strong>
              {observedInputDpi([samples[0], samples[1]], distanceCm).toFixed(0)} counts/in
            </strong>
          </div>
          <div>
            <small>输入模式</small>
            <strong>{rawInputMode === 'raw' ? '原始输入' : '兼容输入'}</strong>
          </div>
          <button className="button primary" onClick={save}>
            保存校准
          </button>
        </div>
      )}
      <div className="actions">
        <Link className="button ghost" to="/setup">
          返回设置
        </Link>
        {config.inputCalibration && (
          <button className="delete-button" onClick={reset}>
            恢复自动匹配
          </button>
        )}
      </div>
    </section>
  );
}

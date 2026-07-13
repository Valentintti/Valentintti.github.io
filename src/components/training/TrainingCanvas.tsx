import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrainingEngine, type EngineSnapshot } from '../../engine/TrainingEngine';
import { useAppStore } from '../../store/appStore';
import { effectiveDpi, resolveGameProfile } from '../../profiles/gameProfiles';
import { projectionViewport } from '../../engine/GameProjection';
import { calibrationIsValidForInput, runtimeInputFactor } from '../../engine/InputCalibration';
import { requestTrainingPointerLock } from '../../engine/PointerLockAdapter';
import { SessionClock } from '../../engine/SessionClock';
import { TrainingBackButton } from './TrainingBackButton';
import type { RawInputMode } from '../../types/config';
import type { TrainingMode } from '../../types/training';

export function TrainingCanvas({
  mode,
  candidateMultiplier = 1,
  targetCount,
  warmupCount = 0,
  seed = 42,
  onComplete,
  targetRadius,
  lightBackground = false,
  crosshair = 'cross',
  showStats = true,
  durationSec,
  finishOnTargetCount = true,
  minTargetDistance,
  backTo = '/aim',
}: {
  mode: TrainingMode;
  candidateMultiplier?: number;
  targetCount: number;
  warmupCount?: number;
  seed?: number;
  onComplete?: (session: import('../../types/training').Session) => void;
  targetRadius?: number;
  lightBackground?: boolean;
  crosshair?: 'cross' | 'dot';
  showStats?: boolean;
  durationSec?: number;
  finishOnTargetCount?: boolean;
  minTargetDistance?: number;
  backTo?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<TrainingEngine | null>(null);
  const rafRef = useRef<number>(0);
  const clockRef = useRef<SessionClock | null>(null);
  const navigate = useNavigate();
  const addSession = useAppStore((s) => s.addSession);
  const config = useAppStore((s) => s.userConfig);
  const browserZoomConfirmed = config?.browserZoomConfirmed;
  const profile = resolveGameProfile(config?.gameProfileId);
  const sensitivity = config?.sensitivity ?? 0.35;
  const edpi = effectiveDpi(config?.dpi ?? 800, sensitivity);
  const displayMode = config?.displayMode ?? 'native';
  const resolutionParts = config?.resolution.match(/^(\d+)[×x](\d+)$/i);
  const resolutionAspectRatio = resolutionParts
    ? Number(resolutionParts[1]) / Number(resolutionParts[2])
    : undefined;
  const [state, setState] = useState<EngineSnapshot>({
    cursor: { x: 0, y: 0 },
    completed: 0,
    total: targetCount + warmupCount,
    hits: 0,
    paused: true,
    finished: false,
  });
  const [started, setStarted] = useState(false);
  const [remainingSec, setRemainingSec] = useState(durationSec ?? 0);
  const startedRef = useRef(false);
  const [message, setMessage] = useState('点击开始，进入全屏训练');
  const [rawInputMode, setRawInputMode] = useState<RawInputMode>('unknown');
  const [calibrationApplied, setCalibrationApplied] = useState(false);
  const completedRef = useRef(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const engine = new TrainingEngine({
      width: rect.width,
      height: rect.height,
      mode,
      candidateMultiplier,
      targetCount,
      finishOnTargetCount,
      minTargetDistance,
      warmupCount,
      seed,
      browserZoomConfirmed,
      targetRadius,
      gameProfile: profile,
      sensitivity,
      displayMode,
      rawInputMode: 'unknown',
      refreshRate: config?.refreshRate,
      mousePollingRate: config?.mousePollingRate,
      resolutionAspectRatio,
    });
    engineRef.current = engine;
    const clock = new SessionClock();
    clock.pause();
    clockRef.current = clock;
    let displayedRemaining = durationSec ?? 0;
    const unsubscribe = engine.subscribe((next) =>
      setState((current) =>
        current.completed === next.completed &&
        current.hits === next.hits &&
        current.paused === next.paused &&
        current.finished === next.finished
          ? current
          : next,
      ),
    );
    const context = canvas.getContext('2d')!;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const bounds = canvas.getBoundingClientRect();
      engine.resize(bounds.width, bounds.height);
      if (canvas.width !== bounds.width * dpr || canvas.height !== bounds.height * dpr) {
        canvas.width = bounds.width * dpr;
        canvas.height = bounds.height * dpr;
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      context.clearRect(0, 0, bounds.width, bounds.height);
      context.fillStyle = '#080807';
      context.fillRect(0, 0, bounds.width, bounds.height);
      const viewport = projectionViewport(bounds.width, bounds.height, displayMode);
      context.fillStyle = lightBackground ? '#f2ede3' : '#11100e';
      context.fillRect(viewport.x, viewport.y, viewport.width, viewport.height);
      const snapshot = engine.snapshot();
      if (durationSec !== undefined && startedRef.current && !snapshot.finished) {
        const nextRemaining = Math.max(0, Math.ceil(durationSec - clock.time() / 1000));
        if (nextRemaining !== displayedRemaining) {
          displayedRemaining = nextRemaining;
          setRemainingSec(nextRemaining);
        }
        if (nextRemaining === 0) engine.finish();
      }
      if (snapshot.target) {
        const t = snapshot.target;
        context.shadowBlur = 24;
        context.shadowColor = '#ff5a4f66';
        context.strokeStyle = '#ff5a4f';
        context.lineWidth = 2;
        context.beginPath();
        context.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        context.stroke();
        context.shadowBlur = 0;
        context.fillStyle = '#ff5a4f22';
        context.beginPath();
        context.arc(t.x, t.y, t.radius * 0.58, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#ff5a4f';
        context.beginPath();
        context.arc(t.x, t.y, 3, 0, Math.PI * 2);
        context.fill();
      }
      const c = {
        x: viewport.x + viewport.width / 2 + snapshot.cursor.x,
        y: viewport.y + viewport.height / 2 + snapshot.cursor.y,
      };
      context.strokeStyle = lightBackground ? '#080807' : '#f2ede3';
      context.fillStyle = context.strokeStyle;
      context.lineWidth = 1;
      context.beginPath();
      if (crosshair === 'dot') context.arc(c.x, c.y, 3, 0, Math.PI * 2);
      else {
        context.moveTo(c.x - 13, c.y);
        context.lineTo(c.x + 13, c.y);
        context.moveTo(c.x, c.y - 13);
        context.lineTo(c.x, c.y + 13);
      }
      if (crosshair === 'dot') context.fill();
      else context.stroke();
      engine.tick();
      rafRef.current = requestAnimationFrame(draw);
    };
    draw();
    const move = (e: MouseEvent) => engine.move(e.movementX, e.movementY);
    const click = () => engine.click();
    const visibility = () => {
      if (document.hidden) {
        engine.pause('focus_lost');
        clock.pause();
        setMessage('窗口失焦，本次目标已作废。点击继续。');
      }
    };
    const lock = () => {
      if (document.pointerLockElement !== canvas && startedRef.current) {
        engine.pause('pointer_lock_lost');
        clock.pause();
        setMessage('Pointer Lock 已退出。点击继续。');
      }
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && startedRef.current) {
        engine.pause('user_aborted');
        clock.pause();
        setMessage('训练已暂停。点击继续，或返回训练选择。');
      }
    };
    canvas.addEventListener('mousemove', move);
    canvas.addEventListener('mousedown', click);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('pointerlockchange', lock);
    document.addEventListener('keydown', keydown);
    return () => {
      unsubscribe();
      cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener('mousemove', move);
      canvas.removeEventListener('mousedown', click);
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('pointerlockchange', lock);
      document.removeEventListener('keydown', keydown);
      clock.pause();
    };
  }, [
    mode,
    candidateMultiplier,
    targetCount,
    warmupCount,
    seed,
    browserZoomConfirmed,
    profile,
    sensitivity,
    displayMode,
    targetRadius,
    lightBackground,
    crosshair,
    config?.refreshRate,
    config?.mousePollingRate,
    resolutionAspectRatio,
    durationSec,
    finishOnTargetCount,
    minTargetDistance,
  ]);
  useEffect(() => {
    if (state.finished && engineRef.current && !completedRef.current) {
      completedRef.current = true;
      const session = engineRef.current.finish();
      addSession(session);
      if (document.pointerLockElement) document.exitPointerLock();
      if (document.fullscreenElement) void document.exitFullscreen();
      if (onComplete) onComplete(session);
      else navigate(`/result/${session.id}`);
    }
  }, [state.finished, addSession, navigate, onComplete]);
  const begin = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const mode = await requestTrainingPointerLock(canvas);
      if (!document.fullscreenElement) await canvas.parentElement?.requestFullscreen();
      const bounds = canvas.getBoundingClientRect();
      engineRef.current?.resize(bounds.width, bounds.height);
      const calibrated = config ? calibrationIsValidForInput(config, mode) : false;
      setRawInputMode(mode);
      setCalibrationApplied(calibrated);
      engineRef.current?.setInputMode(
        mode,
        config ? runtimeInputFactor(config, mode) : 1,
        calibrated ? 'calibrated' : 'edpi_estimate',
      );
      if (!startedRef.current) {
        startedRef.current = true;
        engineRef.current?.start();
        setStarted(true);
      } else engineRef.current?.resume();
      clockRef.current?.resume();
      setMessage('');
    } catch {
      if (document.pointerLockElement) document.exitPointerLock();
      if (document.fullscreenElement) void document.exitFullscreen();
      setMessage('浏览器拒绝了全屏或 Pointer Lock，请允许后重试。');
    }
  };
  return (
    <div className="trainer">
      <TrainingBackButton to={backTo} />
      <canvas ref={canvasRef} aria-label="TT Aiming 训练画布" />
      {showStats && (
        <div className="training-hud">
          <b>{mode === 'sensitivity' ? '盲测中' : mode.toUpperCase()}</b>
          {durationSec === undefined ? (
            <span>
              {state.completed} / {state.total}
            </span>
          ) : (
            <strong className="quick-aim-timer" aria-label={`剩余 ${remainingSec} 秒`}>
              {String(remainingSec).padStart(2, '0')}
            </strong>
          )}
          {durationSec !== undefined && <span>完成 {state.completed}</span>}
          <span>命中 {state.hits}</span>
          <span className={rawInputMode === 'compatibility' ? 'input-mode warning' : 'input-mode'}>
            {rawInputMode === 'raw'
              ? '原始输入已启用'
              : rawInputMode === 'compatibility'
                ? '兼容输入模式'
                : '输入待检测'}
          </span>
          <span className={calibrationApplied ? 'input-mode' : 'input-mode warning'}>
            eDPI {Number.isInteger(edpi) ? edpi : edpi.toFixed(2)} ·{' '}
            {rawInputMode === 'unknown' ? '待应用' : calibrationApplied ? '设备已匹配' : '估算模式'}
          </span>
          <span>Esc 退出</span>
        </div>
      )}
      {(state.paused || !started) && !state.finished && (
        <div className="training-overlay">
          <p>{message}</p>
          <button className="button primary" onClick={begin}>
            {started ? '继续训练' : '开始训练'}
          </button>
        </div>
      )}
    </div>
  );
}

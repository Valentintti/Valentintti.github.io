import { useState } from 'react';
import { TrainingCanvas } from './TrainingCanvas';
import { TrainingBackButton } from './TrainingBackButton';
export function FreePractice() {
  const [started, setStarted] = useState(false);
  const [count, setCount] = useState(30);
  const [radius, setRadius] = useState(30);
  const [duration, setDuration] = useState(60);
  const [respawn, setRespawn] = useState(true);
  const [light, setLight] = useState(false);
  const [crosshair, setCrosshair] = useState<'cross' | 'dot'>('cross');
  const [stats, setStats] = useState(true);
  if (started)
    return (
      <TrainingCanvas
        mode="free"
        targetCount={respawn ? count : 1}
        seed={77}
        targetRadius={radius}
        lightBackground={light}
        crosshair={crosshair}
        showStats={stats}
      />
    );
  return (
    <section className="page page-width">
      <TrainingBackButton />
      <p className="eyebrow">FREE PRACTICE / 自由练习</p>
      <h1>配置热身</h1>
      <div className="free-grid">
        <label>
          目标数量{' '}
          <input
            type="number"
            min="1"
            max="200"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </label>
        <label>
          目标半径{' '}
          <input
            type="range"
            min="16"
            max="60"
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
          />
          <span>{radius}px</span>
        </label>
        <label>
          训练时长{' '}
          <select value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
            <option value="30">30 秒</option>
            <option value="60">60 秒</option>
            <option value="120">120 秒</option>
          </select>
        </label>
        <label>
          准星样式{' '}
          <select
            value={crosshair}
            onChange={(e) => setCrosshair(e.target.value as 'cross' | 'dot')}
          >
            <option value="cross">十字</option>
            <option value="dot">中心点</option>
          </select>
        </label>
      </div>
      <div className="checks">
        <label>
          <input type="checkbox" checked={respawn} onChange={(e) => setRespawn(e.target.checked)} />{' '}
          命中后目标重生
        </label>
        <label>
          <input type="checkbox" checked={light} onChange={(e) => setLight(e.target.checked)} />{' '}
          浅色训练背景
        </label>
        <label>
          <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} />{' '}
          显示实时统计
        </label>
      </div>
      <p className="muted">计划时长 {duration} 秒；自由练习不参与灵敏度推荐。</p>
      <button className="button primary" onClick={() => setStarted(true)}>
        进入自由练习 →
      </button>
    </section>
  );
}

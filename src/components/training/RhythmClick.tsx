import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  LocalMusicPlayer,
  parseYouTubeSource,
  YouTubeMusicPlayer,
  type MusicPlayerAdapter,
} from '../../media/MusicPlayerAdapter';
import { useAppStore } from '../../store/appStore';
import { TrainingBackButton } from './TrainingBackButton';

interface RhythmTarget {
  id: number;
  x: number;
  y: number;
  size: number;
  hue: number;
}

type MusicSourceTab = 'youtube' | 'local';
type SourceStatus = 'idle' | 'loading' | 'ready' | 'error';

const makeTarget = (id: number, random: () => number): RhythmTarget => ({
  id,
  x: 7 + random() * 86,
  y: 12 + random() * 76,
  size: 34 + random() * 28,
  hue: 180 + random() * 95,
});

const makeRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const initialTargets = () => {
  const random = makeRandom(20260713);
  return Array.from({ length: 16 }, (_, id) => makeTarget(id, random));
};

export function RhythmClick() {
  const soundEnabled = useAppStore((state) => state.settings.soundEnabled);
  const [sourceTab, setSourceTab] = useState<MusicSourceTab>('youtube');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [sourceStatus, setSourceStatus] = useState<SourceStatus>('idle');
  const [sourceLabel, setSourceLabel] = useState('尚未选择歌曲');
  const [message, setMessage] = useState('粘贴 YouTube 链接，或选择当前设备上的音乐文件。');
  const [volume, setVolume] = useState(soundEnabled ? 70 : 0);
  const [running, setRunning] = useState(false);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [feedback, setFeedback] = useState<'HIT' | 'MISS'>();
  const randomState = useRef(20260713);
  const random = () => {
    randomState.current = (randomState.current * 1664525 + 1013904223) >>> 0;
    return randomState.current / 4294967296;
  };
  const [targets, setTargets] = useState<RhythmTarget[]>(initialTargets);
  const playerRef = useRef<MusicPlayerAdapter | null>(null);
  const youtubeHostRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const destroyPlayer = () => {
    playerRef.current?.destroy();
    playerRef.current = null;
    youtubeHostRef.current?.replaceChildren();
  };

  useEffect(
    () => () => {
      playerRef.current?.destroy();
      playerRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setElapsedMs((value) => value + 250), 250);
    return () => window.clearInterval(timer);
  }, [running]);

  const resetTraining = () => {
    randomState.current = (randomState.current + 2654435761) >>> 0;
    setTargets(Array.from({ length: 16 }, (_, id) => makeTarget(id, random)));
    setHits(0);
    setAttempts(0);
    setCombo(0);
    setBestCombo(0);
    setElapsedMs(0);
    setFeedback(undefined);
  };

  const switchSource = (next: MusicSourceTab) => {
    playerRef.current?.pause();
    destroyPlayer();
    setRunning(false);
    setSourceTab(next);
    setSourceStatus('idle');
    setSourceLabel('尚未选择歌曲');
    setMessage(
      next === 'youtube'
        ? '粘贴 YouTube 视频、YouTube Music 或歌单链接。'
        : '音乐文件只在当前设备播放，不会上传或保存。',
    );
  };

  const loadYouTube = async () => {
    const host = youtubeHostRef.current;
    if (!host) return;
    let source;
    try {
      source = parseYouTubeSource(youtubeUrl);
    } catch {
      setSourceStatus('error');
      setMessage('无法识别这个链接。请粘贴 YouTube 视频或歌单的完整链接。');
      return;
    }
    destroyPlayer();
    setSourceStatus('loading');
    setMessage('正在连接 YouTube 播放器…');
    const mount = document.createElement('div');
    host.appendChild(mount);
    const player = new YouTubeMusicPlayer(
      mount,
      source,
      () => setMessage('浏览器阻止了自动播放，请先在右侧播放器中点击播放。'),
      () => {
        setSourceStatus('error');
        setMessage('这首歌曲无法在网页中播放，可能已禁止嵌入；请换一个链接。');
      },
    );
    playerRef.current = player;
    player.setVolume(volume);
    try {
      await player.load();
      player.setVolume(volume);
      setSourceStatus('ready');
      setSourceLabel(source.kind === 'playlist' ? 'YouTube 歌单已加载' : 'YouTube 歌曲已加载');
      setMessage('歌曲已准备好。播放器会保持可见，你可以直接使用其中的控制按钮。');
    } catch {
      player.destroy();
      if (playerRef.current === player) playerRef.current = null;
      host.replaceChildren();
      setSourceStatus('error');
      setMessage('YouTube 播放器加载失败，请检查网络、链接或改用本地音乐。');
    }
  };

  const loadLocalFile = async (file?: File) => {
    if (!file || !audioRef.current) return;
    const accepted = file.type.startsWith('audio/') || /\.(mp3|m4a|aac|ogg|wav)$/i.test(file.name);
    if (!accepted) {
      setSourceStatus('error');
      setMessage('请选择 MP3、M4A、AAC、OGG、WAV 等音乐文件。');
      return;
    }
    destroyPlayer();
    const player = new LocalMusicPlayer(audioRef.current, file);
    playerRef.current = player;
    player.setVolume(volume);
    try {
      await player.load();
      player.setVolume(volume);
      setSourceStatus('ready');
      setSourceLabel(file.name);
      setMessage('本地歌曲已准备好；文件只在当前设备处理。');
    } catch {
      player.destroy();
      playerRef.current = null;
      setSourceStatus('error');
      setMessage('浏览器无法读取这个音乐文件，请换一种格式。');
    }
  };

  const start = async () => {
    if (!playerRef.current || sourceStatus !== 'ready') return;
    try {
      await playerRef.current.play();
      resetTraining();
      setRunning(true);
      setMessage('音乐训练进行中；点击空白区域会记为 Miss。');
    } catch {
      setMessage('浏览器没有开始播放音乐，请在播放器中点击播放后重试。');
    }
  };

  const stop = () => {
    playerRef.current?.pause();
    setRunning(false);
    setMessage('本轮已结束。你可以继续控制歌曲，或重新开始统计。');
  };

  const hit = (id: number) => {
    if (!running) return;
    setFeedback('HIT');
    setHits((value) => value + 1);
    setAttempts((value) => value + 1);
    setCombo((value) => {
      const next = value + 1;
      setBestCombo((best) => Math.max(best, next));
      return next;
    });
    setTargets((items) => items.map((item) => (item.id === id ? makeTarget(id, random) : item)));
  };

  const miss = () => {
    if (!running) return;
    setFeedback('MISS');
    setAttempts((value) => value + 1);
    setCombo(0);
  };

  const hitRate = attempts ? Math.round((hits / attempts) * 100) : 0;
  const elapsedSeconds = elapsedMs / 1000;
  const hitsPerMinute = elapsedMs ? Math.round((hits * 60000) / elapsedMs) : 0;

  return (
    <section className="rhythm-page">
      <TrainingBackButton />
      <div className="rhythm-layout">
        <main className="rhythm-arena">
          <div className="rhythm-hud">
            <b>FREE MUSIC AIM</b>
            <span>命中 {hits}</span>
            <span>总点击 {attempts}</span>
            <span>命中率 {hitRate}%</span>
            <span>Combo {combo}</span>
            <span>最佳 {bestCombo}</span>
            <span>{hitsPerMinute} 命中/分钟</span>
            <span>{elapsedSeconds.toFixed(1)} 秒</span>
            {feedback && (
              <strong className={`rhythm-feedback ${feedback.toLowerCase()}`}>{feedback}</strong>
            )}
          </div>
          <div className="rhythm-field" aria-label="自由音乐目标区" onClick={miss}>
            {targets.map((target) => (
              <button
                key={target.id}
                className="rhythm-orb"
                style={
                  {
                    '--x': `${target.x}%`,
                    '--y': `${target.y}%`,
                    '--size': `${target.size}px`,
                    '--hue': target.hue,
                  } as CSSProperties
                }
                disabled={!running}
                onClick={(event) => {
                  event.stopPropagation();
                  hit(target.id);
                }}
                aria-label={`音乐目标 ${target.id + 1}`}
              />
            ))}
          </div>
          {!running && (
            <div className="rhythm-ready-message">
              <strong>{sourceStatus === 'ready' ? '歌曲已准备好' : '先在右侧选择歌曲'}</strong>
              <span>开始后可按任意顺序点击页面上的 16 个球。</span>
            </div>
          )}
        </main>

        <aside className="music-dock" aria-label="音乐选择与播放">
          <p className="eyebrow">MUSIC / 自由选歌</p>
          <h2>选择背景音乐</h2>
          <div className="music-tabs" role="tablist" aria-label="音乐来源">
            <button
              role="tab"
              aria-selected={sourceTab === 'youtube'}
              disabled={running}
              onClick={() => switchSource('youtube')}
            >
              YouTube
            </button>
            <button
              role="tab"
              aria-selected={sourceTab === 'local'}
              disabled={running}
              onClick={() => switchSource('local')}
            >
              本地音乐
            </button>
          </div>

          {sourceTab === 'youtube' ? (
            <div className="music-source-form">
              <label>
                YouTube 视频或歌单链接
                <input
                  type="url"
                  value={youtubeUrl}
                  disabled={running || sourceStatus === 'loading'}
                  placeholder="https://www.youtube.com/watch?v=..."
                  onChange={(event) => setYoutubeUrl(event.target.value)}
                />
              </label>
              <button
                className="button secondary"
                disabled={running || sourceStatus === 'loading' || !youtubeUrl.trim()}
                onClick={() => void loadYouTube()}
              >
                {sourceStatus === 'loading' ? '正在加载…' : '加载歌曲'}
              </button>
              <p>只有主动加载后才会连接 YouTube；部分歌曲可能禁止网页嵌入。</p>
            </div>
          ) : (
            <div className="music-source-form">
              <label className="local-file-label">
                选择本地音乐文件
                <input
                  type="file"
                  accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav"
                  disabled={running}
                  onChange={(event) => void loadLocalFile(event.target.files?.[0])}
                />
              </label>
              <p>文件不会上传，也不会在退出页面后保留。</p>
            </div>
          )}

          <div className={`music-player-frame ${sourceTab}`}>
            <div ref={youtubeHostRef} hidden={sourceTab !== 'youtube'} />
            <audio ref={audioRef} controls hidden={sourceTab !== 'local'} />
            {sourceStatus === 'idle' && <span>播放器将在这里显示</span>}
          </div>

          <div className="music-now-playing">
            <small>当前歌曲</small>
            <strong>{sourceLabel}</strong>
          </div>
          <label className="music-volume">
            音量 {volume}%
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(event) => {
                const next = Number(event.target.value);
                setVolume(next);
                playerRef.current?.setVolume(next);
              }}
            />
          </label>
          <p className={`music-status ${sourceStatus === 'error' ? 'error' : ''}`} role="status">
            {message}
          </p>
          {running ? (
            <button className="button secondary music-start" onClick={stop}>
              结束本轮
            </button>
          ) : (
            <button
              className="button primary music-start"
              disabled={sourceStatus !== 'ready'}
              onClick={() => void start()}
            >
              播放音乐并开始点球
            </button>
          )}
        </aside>
      </div>
    </section>
  );
}

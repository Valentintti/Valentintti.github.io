export type YouTubeSource =
  { kind: 'video'; videoId: string } | { kind: 'playlist'; playlistId: string; videoId?: string };

const validYouTubeId = (value: string | null) =>
  value && /^[A-Za-z0-9_-]{6,128}$/.test(value) ? value : undefined;

export function parseYouTubeSource(value: string): YouTubeSource {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Error('invalid_youtube_url');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('invalid_youtube_url');
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const youtubeHosts = new Set(['youtube.com', 'm.youtube.com', 'music.youtube.com']);
  const playlistId = validYouTubeId(url.searchParams.get('list'));
  let videoId: string | undefined;
  if (host === 'youtu.be')
    videoId = validYouTubeId(url.pathname.split('/').filter(Boolean)[0] ?? null);
  else if (youtubeHosts.has(host)) {
    if (url.pathname === '/watch') videoId = validYouTubeId(url.searchParams.get('v'));
    else {
      const match = url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/);
      videoId = validYouTubeId(match?.[1] ?? null);
    }
  } else throw new Error('invalid_youtube_url');
  if (playlistId) return { kind: 'playlist', playlistId, ...(videoId ? { videoId } : {}) };
  if (videoId) return { kind: 'video', videoId };
  throw new Error('invalid_youtube_url');
}

export interface MusicPlayerAdapter {
  load(): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  setVolume(volume: number): void;
  destroy(): void;
}

interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  setVolume(volume: number): void;
  destroy(): void;
}

interface YouTubePlayerEvent {
  target: YouTubePlayer;
  data?: number;
}

interface YouTubeApi {
  Player: new (
    target: HTMLElement,
    options: {
      host: string;
      width: string;
      height: string;
      videoId?: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady(event: YouTubePlayerEvent): void;
        onError(event: YouTubePlayerEvent): void;
        onAutoplayBlocked(): void;
      };
    },
  ) => YouTubePlayer;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YouTubeApi> | undefined;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (youtubeApiPromise) return youtubeApiPromise;
  youtubeApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
      else reject(new Error('youtube_api_unavailable'));
    };
    const existing = document.querySelector<HTMLScriptElement>('script[data-tt-youtube-api]');
    if (existing) return;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.dataset.ttYoutubeApi = 'true';
    script.onerror = () => reject(new Error('youtube_api_unavailable'));
    document.head.appendChild(script);
  });
  return youtubeApiPromise;
}

export class YouTubeMusicPlayer implements MusicPlayerAdapter {
  private player?: YouTubePlayer;
  private volume = 70;

  constructor(
    private mount: HTMLElement,
    private source: YouTubeSource,
    private onPlaybackBlocked: () => void,
    private onPlayerError: () => void,
  ) {}

  async load() {
    const api = await loadYouTubeApi();
    await new Promise<void>((resolve, reject) => {
      let ready = false;
      const playerVars: Record<string, string | number> = {
        controls: 1,
        playsinline: 1,
        origin: window.location.origin,
      };
      if (this.source.kind === 'playlist') {
        playerVars.listType = 'playlist';
        playerVars.list = this.source.playlistId;
      }
      this.player = new api.Player(this.mount, {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        ...(this.source.kind === 'video' || this.source.videoId
          ? { videoId: this.source.kind === 'video' ? this.source.videoId : this.source.videoId }
          : {}),
        playerVars,
        events: {
          onReady: (event) => {
            ready = true;
            this.player = event.target;
            this.setVolume(this.volume);
            resolve();
          },
          onError: () => {
            this.onPlayerError();
            if (!ready) reject(new Error('youtube_video_unavailable'));
          },
          onAutoplayBlocked: this.onPlaybackBlocked,
        },
      });
    });
  }

  async play() {
    if (!this.player) throw new Error('music_not_loaded');
    this.player.playVideo();
  }

  pause() {
    this.player?.pauseVideo();
  }

  setVolume(volume: number) {
    this.volume = Math.max(0, Math.min(100, volume));
    this.player?.setVolume(this.volume);
  }

  destroy() {
    this.player?.destroy();
    this.player = undefined;
  }
}

export class LocalMusicPlayer implements MusicPlayerAdapter {
  private objectUrl?: string;

  constructor(
    private audio: HTMLAudioElement,
    private file: File,
  ) {}

  async load() {
    this.objectUrl = URL.createObjectURL(this.file);
    this.audio.src = this.objectUrl;
    this.audio.load();
  }

  async play() {
    await this.audio.play();
  }

  pause() {
    this.audio.pause();
  }

  setVolume(volume: number) {
    this.audio.volume = Math.max(0, Math.min(100, volume)) / 100;
  }

  destroy() {
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
  }
}

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { LocalMusicPlayer, parseYouTubeSource, YouTubeMusicPlayer } from './MusicPlayerAdapter';

describe('parseYouTubeSource', () => {
  test.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', { kind: 'video', videoId: 'dQw4w9WgXcQ' }],
    ['https://music.youtube.com/watch?v=dQw4w9WgXcQ', { kind: 'video', videoId: 'dQw4w9WgXcQ' }],
    ['https://youtu.be/dQw4w9WgXcQ?t=10', { kind: 'video', videoId: 'dQw4w9WgXcQ' }],
    ['https://youtube.com/embed/dQw4w9WgXcQ', { kind: 'video', videoId: 'dQw4w9WgXcQ' }],
    [
      'https://www.youtube.com/playlist?list=PL1234567890',
      { kind: 'playlist', playlistId: 'PL1234567890' },
    ],
    [
      'https://youtube.com/watch?v=dQw4w9WgXcQ&list=PL1234567890',
      { kind: 'playlist', playlistId: 'PL1234567890', videoId: 'dQw4w9WgXcQ' },
    ],
  ])('parses %s', (url, expected) => {
    expect(parseYouTubeSource(url)).toEqual(expected);
  });

  test.each([
    '',
    'javascript:alert(1)',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch',
  ])('rejects unsafe or incomplete link %s', (url) =>
    expect(() => parseYouTubeSource(url)).toThrow('invalid_youtube_url'),
  );
});

describe('music player adapters', () => {
  const createObjectURL = vi.fn(() => 'blob:track');
  const revokeObjectURL = vi.fn();
  const play = vi.fn(async () => undefined);
  const pause = vi.fn();
  const load = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, value: play });
    Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
      configurable: true,
      value: pause,
    });
    Object.defineProperty(HTMLMediaElement.prototype, 'load', { configurable: true, value: load });
  });

  test('plays a local file and revokes its temporary URL on destroy', async () => {
    const audio = document.createElement('audio');
    const file = new File(['music'], 'song.mp3', { type: 'audio/mpeg' });
    const player = new LocalMusicPlayer(audio, file);
    await player.load();
    player.setVolume(55);
    await player.play();
    expect(audio.src).toContain('blob:track');
    expect(audio.volume).toBe(0.55);
    expect(play).toHaveBeenCalled();
    player.destroy();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:track');
  });

  test('controls the official YouTube iframe player through the common adapter', async () => {
    const fake = {
      playVideo: vi.fn(),
      pauseVideo: vi.fn(),
      setVolume: vi.fn(),
      destroy: vi.fn(),
    };
    class FakePlayer {
      constructor(
        _target: HTMLElement,
        options: { events: { onReady(event: { target: typeof fake }): void } },
      ) {
        options.events.onReady({ target: fake });
        return fake;
      }
    }
    Object.assign(window, { YT: { Player: FakePlayer } });
    const adapter = new YouTubeMusicPlayer(
      document.createElement('div'),
      { kind: 'video', videoId: 'dQw4w9WgXcQ' },
      vi.fn(),
      vi.fn(),
    );
    await adapter.load();
    adapter.setVolume(45);
    await adapter.play();
    adapter.pause();
    adapter.destroy();
    expect(fake.setVolume).toHaveBeenLastCalledWith(45);
    expect(fake.playVideo).toHaveBeenCalled();
    expect(fake.pauseVideo).toHaveBeenCalled();
    expect(fake.destroy).toHaveBeenCalled();
  });
});

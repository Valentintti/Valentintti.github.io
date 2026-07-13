import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import { useAppStore } from '../../store/appStore';
import { RhythmClick } from './RhythmClick';

const createObjectURL = vi.fn(() => 'blob:test-song');
const revokeObjectURL = vi.fn();

beforeEach(() => {
  useAppStore.setState({ settings: { reducedMotion: false, soundEnabled: true } });
  vi.clearAllMocks();
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
  Object.defineProperty(HTMLMediaElement.prototype, 'play', {
    configurable: true,
    value: vi.fn(async () => undefined),
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(HTMLMediaElement.prototype, 'load', {
    configurable: true,
    value: vi.fn(),
  });
});

test('rejects an invalid YouTube link without contacting the player API', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <RhythmClick />
    </MemoryRouter>,
  );
  await user.type(screen.getByLabelText('YouTube 视频或歌单链接'), 'https://example.com/song');
  await user.click(screen.getByRole('button', { name: '加载歌曲' }));
  expect(screen.getByRole('status')).toHaveTextContent('无法识别这个链接');
});

test('plays a local file and tracks hits, misses and combo without beat grades', async () => {
  const user = userEvent.setup();
  const { unmount } = render(
    <MemoryRouter>
      <RhythmClick />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('tab', { name: '本地音乐' }));
  const file = new File(['music'], 'popular-song.mp3', { type: 'audio/mpeg' });
  await user.upload(screen.getByLabelText('选择本地音乐文件'), file);
  expect(screen.getByText('popular-song.mp3')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '播放音乐并开始点球' }));

  await user.click(screen.getByRole('button', { name: '音乐目标 1' }));
  expect(screen.getByText('命中 1')).toBeInTheDocument();
  expect(screen.getByText('Combo 1')).toBeInTheDocument();
  fireEvent.click(screen.getByLabelText('自由音乐目标区'));
  expect(screen.getByText('总点击 2')).toBeInTheDocument();
  expect(screen.getByText('命中率 50%')).toBeInTheDocument();
  expect(screen.getByText('Combo 0')).toBeInTheDocument();
  expect(screen.queryByText(/PERFECT|GOOD/)).not.toBeInTheDocument();

  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:test-song');
});

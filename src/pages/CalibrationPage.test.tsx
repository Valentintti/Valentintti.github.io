import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import { useAppStore } from '../store/appStore';
import type { UserConfig } from '../types/config';
import { CalibrationPage } from './CalibrationPage';

const config: UserConfig = {
  gameProfileId: 'valorant',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '2560×1440',
  browserZoomConfirmed: true,
  accelerationDisabled: true,
  firstTest: false,
  displayMode: 'native',
};

beforeEach(() => {
  useAppStore.setState({ userConfig: config });
  Object.defineProperty(HTMLElement.prototype, 'requestPointerLock', {
    configurable: true,
    value: vi.fn(async () => undefined),
  });
});

const moveMouse = (movementX: number) => {
  const event = new MouseEvent('mousemove', { bubbles: true });
  Object.defineProperty(event, 'movementX', { value: movementX });
  document.dispatchEvent(event);
};

test('explains the two-pass physical calibration in plain language', () => {
  render(
    <MemoryRouter>
      <CalibrationPage />
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: '让网页更贴近游戏手感' })).toBeInTheDocument();
  expect(screen.getByText(/在 VALORANT 中测量鼠标完成一次 180°/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '开始第 1 遍' })).toBeInTheDocument();
});

test('keeps a visible custom cursor while raw pointer input hides the system cursor', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CalibrationPage />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: '开始第 1 遍' }));
  expect(screen.getByRole('dialog')).toHaveTextContent('系统光标已隐藏，这是正常现象');
  moveMouse(4000);
  await waitFor(() => expect(screen.getByText(/已读取/)).toHaveTextContent('4000'));
  expect(screen.getByTestId('calibration-cursor')).not.toHaveStyle({ left: '8%' });
});

test('completes two opposite passes with space or a click', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CalibrationPage />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: '开始第 1 遍' }));
  moveMouse(7350);
  fireEvent.keyDown(document, { code: 'Space' });
  expect(await screen.findByText(/第一遍已记录/)).toBeInTheDocument();

  await user.click(screen.getByRole('button', { name: '开始第 2 遍' }));
  moveMouse(-7350);
  fireEvent.mouseDown(document);
  expect(await screen.findByText(/两次测量一致/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '保存校准' })).toBeInTheDocument();
});

test('rejects a pass moving in the wrong direction', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CalibrationPage />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: '开始第 1 遍' }));
  moveMouse(-7350);
  fireEvent.keyDown(document, { code: 'Space' });
  expect(await screen.findByText(/第一遍请从鼠标垫左侧标记向右移动/)).toBeInTheDocument();
  expect(screen.getByText('已记录 0 / 2 遍')).toBeInTheDocument();
});

test('can return to automatic matching', async () => {
  useAppStore.setState({
    userConfig: {
      ...config,
      inputCalibration: {
        calibrationVersion: 2,
        factor: 1.02,
        dpi: 800,
        rawInputMode: 'raw',
        userAgent: navigator.userAgent,
        measuredDistanceCm: 23,
        rotationDegrees: 180,
        samples: [7300, -7290],
        createdAt: '2026-07-13T00:00:00.000Z',
      },
    },
  });
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <CalibrationPage />
    </MemoryRouter>,
  );
  await user.click(screen.getByRole('button', { name: '恢复自动匹配' }));
  expect(useAppStore.getState().userConfig?.inputCalibration).toBeUndefined();
});

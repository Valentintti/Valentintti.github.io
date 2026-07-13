import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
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

beforeEach(() => useAppStore.setState({ userConfig: config }));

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

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { useAppStore } from '../store/appStore';
import { SetupPage } from './SetupPage';
beforeEach(() => {
  localStorage.clear();
  useAppStore.setState({ userConfig: null });
});
test('rejects an invalid DPI and requires zoom confirmation', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SetupPage />
    </MemoryRouter>,
  );
  const dpi = screen.getByLabelText('鼠标 DPI');
  await user.clear(dpi);
  await user.type(dpi, '20');
  await user.click(screen.getByRole('button', { name: /保存并选择模式/ }));
  expect(screen.getByRole('alert')).toHaveTextContent('请检查输入');
});

test('uses direct game values and reveals CS2 display modes', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <SetupPage />
    </MemoryRouter>,
  );
  expect(screen.getByLabelText('游戏内灵敏度（直接照抄）')).toHaveValue(0.35);
  expect(screen.getByText('eDPI · DPI × 游戏灵敏度')).toBeInTheDocument();
  expect(screen.getByText('280')).toBeInTheDocument();
  expect(screen.getByText('46.65 cm')).toBeInTheDocument();
  const dpi = screen.getByLabelText('鼠标 DPI');
  await user.clear(dpi);
  await user.type(dpi, '1600');
  expect(screen.getByText('560')).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('游戏配置'), 'cs2');
  expect(screen.getByLabelText('CS2 画面模式')).toHaveValue('native');
  expect(screen.getByText(/只改变画面投影/)).toBeInTheDocument();
});

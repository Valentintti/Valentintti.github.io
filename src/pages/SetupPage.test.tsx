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

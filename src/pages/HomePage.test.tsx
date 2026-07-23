import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { HomePage } from './HomePage';

test('presents the four honest 60-second toolbox states', () => {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );

  expect(screen.getByRole('heading', { name: '下一局开始前，给自己 60 秒。' })).toBeVisible();
  expect(screen.getByRole('link', { name: /开始60秒练枪/ })).toHaveAttribute('href', '/aim');
  expect(screen.getByText(/60S AIM/)).toBeVisible();
  expect(screen.getAllByText('即将上线')).toHaveLength(2);
  expect(screen.getByText('开发中')).toBeVisible();
});

test('does not expose retired music or advanced sensitivity from the home page', () => {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.queryByText(/音乐|YouTube|Sensitivity Lab/i)).not.toBeInTheDocument();
});

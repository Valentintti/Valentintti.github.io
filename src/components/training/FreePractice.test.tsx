import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { FreePractice } from './FreePractice';

test('offers all three fixed templates and carries the selected crosshair', async () => {
  const user = userEvent.setup();
  render(
    <MemoryRouter>
      <FreePractice />
    </MemoryRouter>,
  );

  expect(screen.getByRole('link', { name: /快速热手/ })).toHaveAttribute(
    'href',
    '/aim/session?mode=warmup&crosshair=cross',
  );
  expect(screen.getByRole('link', { name: /小目标微调/ })).toBeVisible();
  expect(screen.getByRole('link', { name: /大角度转火/ })).toBeVisible();

  await user.click(screen.getByRole('radio', { name: '中心点' }));
  expect(screen.getByRole('link', { name: /快速热手/ })).toHaveAttribute(
    'href',
    '/aim/session?mode=warmup&crosshair=dot',
  );
});

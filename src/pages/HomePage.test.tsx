import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, test } from 'vitest';
import { HomePage } from './HomePage';

test('shows the TT Aiming primary action', () => {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /开始灵敏度测试/ })).toHaveAttribute('href', '/setup');
});

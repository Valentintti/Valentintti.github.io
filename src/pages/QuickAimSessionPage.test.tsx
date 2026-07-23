import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { QuickAimSessionPage } from './QuickAimSessionPage';

vi.mock('../components/training/TrainingCanvas', () => ({
  TrainingCanvas: (props: Record<string, unknown>) => (
    <div data-testid="training-props">{JSON.stringify(props)}</div>
  ),
}));

test('redirects invalid quick aim modes to the template page', () => {
  render(
    <MemoryRouter initialEntries={['/aim/session?mode=invalid']}>
      <Routes>
        <Route path="/aim/session" element={<QuickAimSessionPage />} />
        <Route path="/aim" element={<h1>选择模板</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole('heading', { name: '选择模板' })).toBeVisible();
});

test('passes the fixed timed-mode contract into the training canvas', () => {
  render(
    <MemoryRouter initialEntries={['/aim/session?mode=micro&crosshair=dot']}>
      <QuickAimSessionPage />
    </MemoryRouter>,
  );
  expect(screen.getByTestId('training-props')).toHaveTextContent('"durationSec":60');
  expect(screen.getByTestId('training-props')).toHaveTextContent('"finishOnTargetCount":false');
  expect(screen.getByTestId('training-props')).toHaveTextContent('"targetRadius":18');
  expect(screen.getByTestId('training-props')).toHaveTextContent('"crosshair":"dot"');
});

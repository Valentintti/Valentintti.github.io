import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test } from 'vitest';
import { useAppStore } from '../store/appStore';
import { demoReport } from '../data/demoReport';
import { HomePage } from './HomePage';

beforeEach(() => {
  useAppStore.setState({ hydrated: true, userConfig: null, reports: [], sessions: [] });
});

test('shows the TT Aiming primary action', () => {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByRole('link', { name: /开始灵敏度测试/ })).toHaveAttribute('href', '/setup');
  expect(screen.getByText('演示数据 · 不是你的结果')).toBeInTheDocument();
});

test('waits for local report hydration before choosing a card', () => {
  useAppStore.setState({ hydrated: false });
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByLabelText('正在读取你的本地报告')).toBeInTheDocument();
});

test('shows saved sensitivity and no fabricated recommendation before a lab report exists', () => {
  useAppStore.setState({ userConfig: demoReport.userConfig });
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByLabelText('你的真实灵敏度数据')).toHaveTextContent('0.350');
  expect(screen.getByLabelText('你的真实灵敏度数据')).toHaveTextContent('eDPI 280.00');
  expect(screen.getByText('待测试')).toBeInTheDocument();
});

test('shows the latest real report for the configured game', () => {
  const older = { ...demoReport, id: 'older', createdAt: '2026-01-01T00:00:00.000Z' };
  const latest = {
    ...demoReport,
    id: 'latest-real',
    createdAt: '2026-07-13T00:00:00.000Z',
    recommendation: { ...demoReport.recommendation, recommendedGameSensitivity: 0.333 },
  };
  useAppStore.setState({ userConfig: demoReport.userConfig, reports: [older, latest] });
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByText('你的最近报告')).toBeInTheDocument();
  expect(screen.getByText('0.333')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /查看报告/ })).toHaveAttribute(
    'href',
    '/report/latest-real',
  );
});

test('does not reuse a recommendation from another game', () => {
  useAppStore.setState({
    userConfig: demoReport.userConfig,
    reports: [{ ...demoReport, id: 'cs-report', gameProfileId: 'cs2' }],
  });
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
  expect(screen.getByText('待测试')).toBeInTheDocument();
  expect(screen.queryByText('你的最近报告')).not.toBeInTheDocument();
});

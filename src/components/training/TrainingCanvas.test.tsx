import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, test, vi } from 'vitest';
import type { EngineSnapshot } from '../../engine/TrainingEngine';
import type { Session } from '../../types/training';
import { useAppStore } from '../../store/appStore';
import { TrainingCanvas } from './TrainingCanvas';

const session: Session = {
  schemaVersion: 2,
  id: 'quick-session',
  mode: 'free',
  createdAt: '2026-07-13T00:00:00.000Z',
  completedAt: '2026-07-13T00:01:00.000Z',
  candidateMultiplier: 1,
  trials: [],
  environment: {
    userAgent: 'test',
    viewportWidth: 1280,
    viewportHeight: 720,
    devicePixelRatio: 1,
    browserZoomConfirmed: true,
    fullscreenUsed: true,
    pointerLockUsed: true,
  },
};

vi.mock('../../engine/TrainingEngine', () => ({
  TrainingEngine: class {
    private state: EngineSnapshot = {
      cursor: { x: 0, y: 0 },
      completed: 0,
      total: 0,
      hits: 0,
      paused: true,
      finished: false,
    };
    private listener?: (state: EngineSnapshot) => void;
    subscribe(listener: (state: EngineSnapshot) => void) {
      this.listener = listener;
      listener(this.state);
      return () => undefined;
    }
    snapshot() {
      return this.state;
    }
    start() {
      this.state = { ...this.state, paused: false };
      this.listener?.(this.state);
    }
    resume() {
      this.start();
    }
    pause() {
      this.state = { ...this.state, paused: true };
      this.listener?.(this.state);
    }
    finish() {
      this.state = { ...this.state, paused: true, finished: true };
      this.listener?.(this.state);
      return session;
    }
    resize() {}
    tick() {}
    move() {}
    click() {}
    setInputMode() {}
  },
}));

vi.mock('../../storage/indexedDb', () => ({
  putSession: vi.fn(async () => 'quick-session'),
  putReport: vi.fn(),
  getSessions: vi.fn(async () => []),
  getReports: vi.fn(async () => []),
  deleteSession: vi.fn(),
  deleteReport: vi.fn(),
  clearDatabase: vi.fn(),
}));

beforeEach(() => {
  useAppStore.setState({ sessions: [], userConfig: null });
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => ({
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
    }),
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', {
    configurable: true,
    value: vi.fn(async function (this: HTMLCanvasElement) {
      Object.defineProperty(document, 'pointerLockElement', {
        configurable: true,
        value: this,
      });
    }),
  });
  Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
    configurable: true,
    value: vi.fn(async function (this: HTMLElement) {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: this,
      });
    }),
  });
  Object.defineProperty(document, 'exitPointerLock', {
    configurable: true,
    value: vi.fn(() => {
      Object.defineProperty(document, 'pointerLockElement', {
        configurable: true,
        value: null,
      });
    }),
  });
  Object.defineProperty(document, 'exitFullscreen', {
    configurable: true,
    value: vi.fn(async () => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
    }),
  });
});

test('counts down, stores a session, and releases browser capture at time expiry', async () => {
  const onComplete = vi.fn();
  render(
    <MemoryRouter>
      <TrainingCanvas
        mode="free"
        targetCount={0}
        finishOnTargetCount={false}
        durationSec={0.05}
        onComplete={onComplete}
      />
    </MemoryRouter>,
  );

  fireEvent.click(screen.getByRole('button', { name: '开始训练' }));
  await waitFor(() => expect(onComplete).toHaveBeenCalledWith(session), { timeout: 2_000 });
  expect(useAppStore.getState().sessions).toContainEqual(session);
  expect(document.exitPointerLock).toHaveBeenCalled();
  expect(document.exitFullscreen).toHaveBeenCalled();
  expect(screen.getByLabelText('剩余 0 秒')).toHaveTextContent('00');
});

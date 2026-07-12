import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { AppError } from '../components/layout/AppError';
const HomePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const SetupPage = lazy(() => import('../pages/SetupPage').then((m) => ({ default: m.SetupPage })));
const ModesPage = lazy(() => import('../pages/ModesPage').then((m) => ({ default: m.ModesPage })));
const TrainingPage = lazy(() =>
  import('../pages/TrainingPage').then((m) => ({ default: m.TrainingPage })),
);
const ResultPage = lazy(() =>
  import('../pages/ResultPage').then((m) => ({ default: m.ResultPage })),
);
const ReportPage = lazy(() =>
  import('../pages/ReportPage').then((m) => ({ default: m.ReportPage })),
);
const HistoryPage = lazy(() =>
  import('../pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
const SettingsPage = lazy(() =>
  import('../pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
);
const CalibrationPage = lazy(() =>
  import('../pages/CalibrationPage').then((m) => ({ default: m.CalibrationPage })),
);
const NotFoundPage = lazy(() =>
  import('../pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const page = (component: ReactNode) => (
  <Suspense fallback={<div className="route-loading">正在加载…</div>}>{component}</Suspense>
);
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <AppError />,
    children: [
      { path: '/', element: page(<HomePage />) },
      { path: '/setup', element: page(<SetupPage />) },
      { path: '/modes', element: page(<ModesPage />) },
      { path: '/train/:mode', element: page(<TrainingPage />) },
      { path: '/result/:sessionId', element: page(<ResultPage />) },
      { path: '/report/:labId', element: page(<ReportPage />) },
      { path: '/history', element: page(<HistoryPage />) },
      { path: '/settings', element: page(<SettingsPage />) },
      { path: '/calibrate', element: page(<CalibrationPage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
]);

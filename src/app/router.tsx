import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { AppError } from '../components/layout/AppError';

const HomePage = lazy(() => import('../pages/HomePage').then((m) => ({ default: m.HomePage })));
const SetupPage = lazy(() => import('../pages/SetupPage').then((m) => ({ default: m.SetupPage })));
const FreePractice = lazy(() =>
  import('../components/training/FreePractice').then((m) => ({ default: m.FreePractice })),
);
const QuickAimSessionPage = lazy(() =>
  import('../pages/QuickAimSessionPage').then((m) => ({ default: m.QuickAimSessionPage })),
);
const FeatureStatusPage = lazy(() =>
  import('../pages/FeatureStatusPage').then((m) => ({ default: m.FeatureStatusPage })),
);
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
      { path: '/aim', element: page(<FreePractice />) },
      { path: '/aim/session', element: page(<QuickAimSessionPage />) },
      {
        path: '/lineup',
        element: page(
          <FeatureStatusPage
            code="60S LINEUP"
            title="60 秒技能瞄点教学"
            status="即将上线"
            description="每次只学习一个几何化瞄点；第一阶段尚未提供教学内容。"
          />,
        ),
      },
      {
        path: '/vabti',
        element: page(
          <FeatureStatusPage
            code="60S VABTI"
            title="60 秒瓦 BTI 测试"
            status="即将上线"
            description="用于赛前快速状态检查；第一阶段尚未实现评分与报告。"
          />,
        ),
      },
      {
        path: '/crosshairs',
        element: page(
          <FeatureStatusPage
            code="CROSSHAIR LAB"
            title="准星中心"
            status="开发中"
            description="基础 cross / dot 渲染仍在训练中可用；准星管理中心尚未交付。"
          />,
        ),
      },
      { path: '/modes', element: <Navigate to="/aim" replace /> },
      { path: '/train/free', element: <Navigate to="/aim" replace /> },
      { path: '/train/challenge', element: page(<TrainingPage mode="challenge" />) },
      { path: '/train/sensitivity', element: page(<TrainingPage mode="sensitivity" />) },
      { path: '/setup', element: page(<SetupPage />) },
      { path: '/result/:sessionId', element: page(<ResultPage />) },
      { path: '/report/:labId', element: page(<ReportPage />) },
      { path: '/history', element: page(<HistoryPage />) },
      { path: '/settings', element: page(<SettingsPage />) },
      { path: '/calibrate', element: page(<CalibrationPage />) },
      { path: '*', element: page(<NotFoundPage />) },
    ],
  },
]);

import { Navigate } from 'react-router-dom';
import { TrainingCanvas } from '../components/training/TrainingCanvas';
import { SensitivityLab } from '../components/training/SensitivityLab';
import { useAppStore } from '../store/appStore';

const MobileWarning = () => (
  <div className="mobile-training-warning">
    当前设备不支持训练。请使用宽度至少 1024px 的桌面 Chrome 或 Edge。
  </div>
);

export function TrainingPage({ mode }: { mode: 'challenge' | 'sensitivity' }) {
  const config = useAppStore((s) => s.userConfig);
  if (!config)
    return <Navigate to={`/setup?returnTo=${encodeURIComponent(`/train/${mode}`)}`} replace />;
  if (mode === 'sensitivity')
    return (
      <>
        <MobileWarning />
        <SensitivityLab />
      </>
    );
  return (
    <>
      <MobileWarning />
      <TrainingCanvas mode="challenge" targetCount={30} warmupCount={2} seed={42} />
    </>
  );
}

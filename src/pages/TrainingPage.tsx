import { Navigate, useParams } from 'react-router-dom';
import { TrainingCanvas } from '../components/training/TrainingCanvas';
import { SensitivityLab } from '../components/training/SensitivityLab';
import { FreePractice } from '../components/training/FreePractice';
import { RhythmClick } from '../components/training/RhythmClick';
import { useAppStore } from '../store/appStore';
import type { TrainingMode } from '../types/training';
const modes: TrainingMode[] = ['free', 'challenge', 'sensitivity', 'rhythm'];
const MobileWarning = () => (
  <div className="mobile-training-warning">
    当前设备不支持训练。请使用宽度至少 1024px 的桌面 Chrome 或 Edge。
  </div>
);
export function TrainingPage() {
  const { mode } = useParams();
  const config = useAppStore((s) => s.userConfig);
  if (!mode || !modes.includes(mode as TrainingMode)) return <Navigate to="/modes" replace />;
  if (!config && mode !== 'free') return <Navigate to="/setup" replace />;
  const selected = mode as TrainingMode;
  if (selected === 'free')
    return (
      <>
        <MobileWarning />
        <FreePractice />
      </>
    );
  if (selected === 'rhythm')
    return (
      <>
        <MobileWarning />
        <RhythmClick />
      </>
    );
  if (selected === 'sensitivity')
    return (
      <>
        <MobileWarning />
        <SensitivityLab />
      </>
    );
  return (
    <>
      <MobileWarning />
      <TrainingCanvas
        mode={selected}
        targetCount={30}
        warmupCount={selected === 'challenge' ? 2 : 0}
        seed={42}
      />
    </>
  );
}

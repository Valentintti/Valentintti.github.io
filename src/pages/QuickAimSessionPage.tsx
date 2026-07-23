import { Navigate, useSearchParams } from 'react-router-dom';
import { TrainingCanvas } from '../components/training/TrainingCanvas';
import { isQuickAimMode, quickAimTemplates } from '../data/quickAimPresets';

const MobileWarning = () => (
  <div className="mobile-training-warning">
    当前设备不支持训练。请使用宽度至少 1024px 的桌面 Chrome 或 Edge。
  </div>
);

export function QuickAimSessionPage() {
  const [params] = useSearchParams();
  const mode = params.get('mode');
  if (!isQuickAimMode(mode)) return <Navigate to="/aim" replace />;

  const template = quickAimTemplates[mode];
  const crosshair = params.get('crosshair') === 'dot' ? 'dot' : 'cross';

  return (
    <>
      <MobileWarning />
      <TrainingCanvas
        mode="free"
        targetCount={0}
        durationSec={template.preset.durationSec}
        finishOnTargetCount={false}
        minTargetDistance={template.minTargetDistance}
        seed={template.seed}
        targetRadius={template.preset.targetRadius}
        crosshair={crosshair}
        showStats={template.preset.showStats}
        backTo="/aim"
      />
    </>
  );
}

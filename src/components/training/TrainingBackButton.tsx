import { useNavigate } from 'react-router-dom';

export function TrainingBackButton({ to = '/aim' }: { to?: string }) {
  const navigate = useNavigate();
  const leave = async () => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (document.fullscreenElement) await document.exitFullscreen();
    navigate(to);
  };
  return (
    <button
      className="training-back"
      type="button"
      onClick={() => void leave()}
      aria-label="返回训练选择"
    >
      ← 返回
    </button>
  );
}

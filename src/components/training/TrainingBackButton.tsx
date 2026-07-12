import { useNavigate } from 'react-router-dom';

export function TrainingBackButton() {
  const navigate = useNavigate();
  const leave = async () => {
    if (document.pointerLockElement) document.exitPointerLock();
    if (document.fullscreenElement) await document.exitFullscreen();
    navigate('/modes');
  };
  return (
    <button
      className="training-back"
      type="button"
      onClick={() => void leave()}
      aria-label="返回模式选择"
    >
      ← 返回
    </button>
  );
}

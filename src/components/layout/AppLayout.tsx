import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAppStore } from '../../store/appStore';
export function AppLayout() {
  const hydrate = useAppStore((state) => state.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>
      <header className="topbar">
        <NavLink className="brand" to="/">
          <span className="brand-mark">TT</span>
          <span>
            TT Aiming<small>灵敏度实验室</small>
          </span>
        </NavLink>
        <nav aria-label="主导航">
          <NavLink to="/modes">训练</NavLink>
          <NavLink to="/history">历史</NavLink>
          <NavLink to="/settings">说明</NavLink>
        </nav>
        <span className="local-badge">
          <i /> 本地数据
        </span>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer>
        <span>TT AIMING / LOCAL-FIRST</span>
        <p>相对测量，不替代游戏内调试或专业诊断。</p>
      </footer>
    </div>
  );
}

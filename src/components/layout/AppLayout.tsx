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
            TT Aiming<small>赛前 60 秒工具箱</small>
          </span>
        </NavLink>
        <nav aria-label="主导航">
          <NavLink to="/aim">60 秒练枪</NavLink>
          <NavLink to="/lineup">瞄点</NavLink>
          <NavLink to="/crosshairs">准星</NavLink>
          <NavLink to="/history">历史</NavLink>
          <NavLink to="/settings">设置</NavLink>
        </nav>
        <span className="local-badge">
          <i /> 本地数据
        </span>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer>
        <span>TT AIMING / PRE-MATCH 60</span>
        <p>赛前一分钟，数据仍只保存在当前浏览器。</p>
      </footer>
    </div>
  );
}

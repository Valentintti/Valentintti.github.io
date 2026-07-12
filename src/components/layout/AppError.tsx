import { Link, useRouteError } from 'react-router-dom';
export function AppError() {
  const error = useRouteError();
  return (
    <main className="page page-width">
      <p className="eyebrow">RECOVERY / 错误恢复</p>
      <h1>这次操作没有完成</h1>
      <div className="error-box" role="alert">
        {error instanceof Error ? error.message : '发生了未知错误。你的本地历史不会因此被清除。'}
      </div>
      <div className="actions">
        <Link className="button primary" to="/">
          返回首页
        </Link>
        <button className="button ghost" onClick={() => location.reload()}>
          重新加载
        </button>
      </div>
    </main>
  );
}

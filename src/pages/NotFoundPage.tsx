import { Link } from 'react-router-dom';
export function NotFoundPage() {
  return (
    <section className="page page-width">
      <p className="eyebrow">404</p>
      <h1>没有找到这个页面</h1>
      <Link className="button primary" to="/">
        返回首页
      </Link>
    </section>
  );
}

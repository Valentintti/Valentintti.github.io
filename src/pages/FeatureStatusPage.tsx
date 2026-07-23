import { Link } from 'react-router-dom';

export function FeatureStatusPage({
  code,
  title,
  status,
  description,
}: {
  code: string;
  title: string;
  status: '即将上线' | '开发中';
  description: string;
}) {
  return (
    <section className="page page-width feature-status-page">
      <p className="eyebrow">{code} / PRODUCT STATUS</p>
      <span className="status-chip">{status}</span>
      <h1>{title}</h1>
      <p className="lead">{description}</p>
      <div className="placeholder-notice" role="status">
        <strong>当前不可用</strong>
        <p>这是第一阶段的真实占位页，不会模拟结果，也不会保存伪造数据。</p>
      </div>
      <Link className="button primary" to="/">
        返回工具箱
      </Link>
    </section>
  );
}

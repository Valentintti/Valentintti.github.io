import { Link } from 'react-router-dom';
const modes = [
  ['free', '自由练习', '热身与手感适应'],
  ['challenge', '30 球挑战', '标准化基础测评'],
  ['sensitivity', 'Sensitivity Lab', '灵敏度候选与盲测'],
  ['rhythm', 'Free Music Aim', 'YouTube 或本地音乐自由点球'],
];
export function ModesPage() {
  return (
    <section className="page page-width">
      <p className="eyebrow">TRAIN / 训练模式</p>
      <h1>选择训练</h1>
      <div className="mode-grid">
        {modes.map(([id, name, desc], i) => (
          <Link to={`/train/${id}`} key={id}>
            <small>0{i + 1}</small>
            <h2>{name}</h2>
            <p>{desc}</p>
            <span>开始 →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

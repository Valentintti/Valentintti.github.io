import type { GuidedAnswer, OSApp, ProjectCase } from './types';

export const profile = {
  name: { zh: '高靖翔', en: 'Jingxiang Gao' },
  title: { zh: 'AI 产品经理 · AI 应用产品 · 智能决策支持', en: 'AI Product Manager · AI Applications · Decision Intelligence' },
  statement: {
    zh: '把模糊的 AI 能力，变成用户能理解、团队能交付、结果可验证的产品系统。',
    en: 'I turn ambiguous AI capabilities into product systems users can understand, teams can ship, and results can validate.',
  },
  email: '15384339691@163.com',
  linkedin: 'https://linkedin.com/in/%E9%9D%96%E7%BF%94-%E9%AB%98-9b3b243b8',
  github: 'https://github.com/Valentintti',
};

export const osApps: OSApp[] = [
  { id: 'about', name: 'About.app', icon: 'JG', accent: '#14b8a6', dockOrder: 1, mobileMode: 'sheet' },
  { id: 'work', name: 'Work.app', icon: 'WK', accent: '#f59e0b', dockOrder: 2, mobileMode: 'sheet' },
  { id: 'lab', name: 'Lab.app', icon: 'LB', accent: '#8b5cf6', dockOrder: 3, mobileMode: 'sheet' },
  { id: 'toolkit', name: 'Toolkit.app', icon: 'TK', accent: '#3b82f6', dockOrder: 4, mobileMode: 'sheet' },
  { id: 'resume', name: 'Resume.app', icon: 'CV', accent: '#ef4444', dockOrder: 5, mobileMode: 'sheet' },
  { id: 'ask', name: 'Ask Jingxiang', icon: 'AI', accent: '#06b6d4', dockOrder: 6, mobileMode: 'sheet' },
  { id: 'contact', name: 'Contact.app', icon: '@', accent: '#22c55e', dockOrder: 7, mobileMode: 'sheet' },
];

export const projects: ProjectCase[] = [
  {
    slug: 'knackcbd-ride-2', index: '01', period: '2026.01—2026.05', accent: '#13b8a6',
    title: { zh: 'KnackCBD Ride 2.0｜AI 骑行安全决策助手', en: 'KnackCBD Ride 2.0 | AI Cycling Safety Decision Assistant' },
    shortTitle: { zh: 'AI 骑行安全决策助手', en: 'AI Cycling Safety Assistant' },
    category: { zh: '个人 0→1 产品化重构', en: 'Independent 0→1 product rebuild' },
    role: { zh: '产品负责人 / 全栈原型', en: 'Product lead / full-stack prototype' },
    oneLiner: { zh: '不再只回答“哪条路最快”，而是帮助骑行者理解风险、比较取舍并做出自己的安全决定。', en: 'Not simply the fastest route: help cyclists understand risk, compare trade-offs, and make their own safer decision.' },
    userProblem: { zh: '通勤者面对分散的天气、事故、设施与停车信息，难以比较路线风险，推荐依据也不透明。', en: 'Commuters face fragmented weather, crash, infrastructure, and parking data with no clear way to compare route risk.' },
    productJudgment: { zh: '避开“最快路线”的同质竞争，以多维安全权衡、可解释建议和本地设施信息形成差异化。', en: 'Avoid competing on speed; differentiate through multi-factor safety trade-offs, explainability, and local infrastructure.' },
    aiSolution: { zh: '以结构化风险评分和数据检索为底座，AI 只负责组织证据与解释建议，不替用户承诺绝对安全。', en: 'Structured risk scoring and retrieval form the base; AI organises evidence and explains suggestions without promising absolute safety.' },
    validation: { zh: '用核心任务与 Bad Case 矩阵验证可追溯性、一致性、时延、降级与过度信任风险。', en: 'A core-task and bad-case matrix tests traceability, consistency, latency, fallbacks, and over-trust.' },
    tags: ['0→1', 'Decision AI', 'Explainability', 'Vue 3', 'FastAPI', 'Leaflet'],
    signal: { zh: '6 类数据 → 1 个可解释决策链路', en: '6 data sources → 1 explainable decision flow' },
    sections: [
      { eyebrow: { zh: '01 / 情境', en: '01 / Context' }, title: { zh: '从课程平台到个人产品化重构', en: 'From course platform to an independent product rebuild' }, body: { zh: '原项目已具备基础全栈能力，但缺少完整用户研究、差异化定位、异常降级和迭代闭环。我在团队交付后独立重构产品逻辑，把“展示数据”改造成“辅助决策”。', en: 'The original full-stack platform lacked a complete discovery, differentiation, fallback, and iteration loop. After the team delivery, I independently rebuilt it from a data display into a decision product.' }, bullets: [{ zh: '目标用户：墨尔本 CBD 通勤者、新手及夜间 / 雨天骑行者', en: 'Users: Melbourne CBD commuters, beginners, and night or wet-weather cyclists' }, { zh: '角色边界：负责研究、定位、PRD、原型、接口联调与测试迭代', en: 'Scope: research, positioning, PRD, prototype, API integration, and testing' }] },
      { eyebrow: { zh: '02 / 判断', en: '02 / Product judgement' }, title: { zh: '安全不是一个黑箱分数', en: 'Safety cannot be a black-box score' }, body: { zh: '单一分数容易制造错误确定性。产品需要同时呈现距离、时间、事故风险、骑行设施、天气与停车证据，让用户理解为什么推荐、哪里仍需自己判断。', en: 'A single score creates false certainty. The product exposes distance, time, crash risk, cycling infrastructure, weather, and parking evidence so users understand both the recommendation and remaining uncertainty.' }, bullets: [{ zh: '核心链路：输入偏好 → 候选路线 → 多维比较 → 风险路段 → 行动建议', en: 'Flow: preference → route options → trade-off comparison → risk segments → action guidance' }, { zh: '能力边界：明确“不保证绝对安全”，缺失数据必须可见', en: 'Boundary: never promise absolute safety; missing data remains visible' }] },
      { eyebrow: { zh: '03 / 系统', en: '03 / System' }, title: { zh: 'AI 解释层建立在可追溯证据之上', en: 'An AI explanation layer grounded in traceable evidence' }, body: { zh: '路线、设施、事故、停车、天气和新闻数据先进入结构化评分与检索层，再由解释层组织为建议。评分与解释不一致时，以结构化结果为准并触发降级。', en: 'Route, facility, crash, parking, weather, and news data first enter structured scoring and retrieval. The explanation layer turns that evidence into guidance, and falls back whenever narrative and score conflict.' } },
      { eyebrow: { zh: '04 / 验证', en: '04 / Validation' }, title: { zh: '先测试失败，再讨论智能', en: 'Test failure before claiming intelligence' }, body: { zh: '测试覆盖正常请求、数据缺失、外部 API 失败、无候选路线、解释与评分不一致以及用户过度信任。验收关注任务完成、证据可追溯、响应时延和服务可用性。', en: 'Tests cover normal requests, missing data, API failure, no route, explanation-score mismatch, and user over-trust. Acceptance focuses on task completion, traceability, latency, and availability.' }, bullets: [{ zh: '降级：空状态、来源提示、重试与安全免责声明', en: 'Fallbacks: empty states, sources, retry paths, and safety disclaimer' }, { zh: '交付：Product、Support、Maintenance 与 Handover 文档', en: 'Delivery: Product, Support, Maintenance, and Handover documentation' }] },
      { eyebrow: { zh: '05 / 复盘', en: '05 / Reflection' }, title: { zh: '产品价值来自取舍，而不是数据数量', en: 'Product value comes from trade-offs, not data volume' }, body: { zh: '六类数据只有被组织成清晰任务链路才有价值。下一步应通过真实骑行者可用性测试校准权重，并验证解释是否真正改变决策，而不只是让界面显得更聪明。', en: 'Six data sources matter only when organised around a clear task. Next, usability tests with real cyclists should calibrate weights and verify that explanations improve decisions rather than merely making the UI look intelligent.' } },
    ],
  },
  {
    slug: 'churn-intervention-platform', index: '02', period: '2024.07—2024.11', accent: '#8b5cf6',
    title: { zh: '玩家流失预警与干预策略平台', en: 'Player Churn Early-Warning & Intervention Platform' },
    shortTitle: { zh: '玩家流失预警平台', en: 'Player Churn Platform' },
    category: { zh: 'AI 用户运营产品', en: 'AI-powered user operations' },
    role: { zh: '产品设计 / 分析验证', en: 'Product design / analytical validation' },
    oneLiner: { zh: '把一个模型分数，转成运营团队能理解、能分层、能行动、能复盘的干预系统。', en: 'Turn a model score into an intervention system operators can understand, segment, act on, and review.' },
    userProblem: { zh: '整体留存指标无法回答“谁会流失、为什么、先干预谁、应该做什么”。', en: 'Aggregate retention cannot answer who will churn, why, who to prioritise, or what to do next.' },
    productJudgment: { zh: '预测不是终点；必须把风险识别、原因解释、人群分层和策略建议连成闭环。', en: 'Prediction is not the endpoint; risk, explanation, segmentation, and intervention must form one loop.' },
    aiSolution: { zh: '融合行为、社交和消费信号，将风险评分映射到可解释人群与分层干预建议。', en: 'Combine behavioural, social, and purchase signals, then map risk scores to explainable cohorts and tiered actions.' },
    validation: { zh: '通过分群对比、路径分析和特征归因交叉验证，并为 A/B 实验预留指标。', en: 'Cross-check cohorts, paths, and feature attribution, with metrics designed for future A/B tests.' },
    tags: ['Churn', 'Segmentation', 'Explainability', 'Intervention'],
    signal: { zh: '预测 → 解释 → 分层 → 行动', en: 'Predict → explain → segment → act' },
    sections: [
      { eyebrow: { zh: '01 / 问题', en: '01 / Problem' }, title: { zh: '整体留存掩盖了可行动的差异', en: 'Aggregate retention hides actionable differences' }, body: { zh: '运营团队看到留存下滑，却难以定位高风险用户和关键流失触点。项目将问题拆为风险识别、原因解释、人群分层与干预建议四层目标。', en: 'The operations team sees retention decline but cannot locate high-risk users or critical churn moments. The product reframes the task into risk, reason, cohort, and intervention.' } },
      { eyebrow: { zh: '02 / 设计', en: '02 / Design' }, title: { zh: '风险池之外，还要给出下一步', en: 'A risk pool must lead to a next action' }, body: { zh: '平台由高风险用户池、行为路径、归因因素和干预优先级组成。每个风险结果都必须能回到用户证据，并对应召回、激励或内容调整策略。', en: 'The platform combines a high-risk pool, behaviour paths, attribution factors, and intervention priority. Every risk result traces back to user evidence and maps to a recall, incentive, or content action.' } },
      { eyebrow: { zh: '03 / 边界', en: '03 / Boundary' }, title: { zh: '误报和漏报是产品成本', en: 'False positives and negatives are product costs' }, body: { zh: '模型阈值不能只按准确率选择；误报会浪费运营资源，漏报会错过关键用户。冷启动和解释不一致必须在界面中标记，而不是被平均指标掩盖。', en: 'Thresholds cannot be selected on accuracy alone. False positives waste operator effort, while false negatives miss critical users. Cold start and explanation mismatch must remain visible.' } },
      { eyebrow: { zh: '04 / 验证', en: '04 / Validation' }, title: { zh: '用多种证据交叉检查结论', en: 'Cross-check conclusions with multiple signals' }, body: { zh: '使用分群对比、关键路径和特征归因交叉验证结果，并定义触达率、策略执行率、目标行为变化与增量留存，支持后续 A/B 实验。', en: 'Cohort comparison, critical paths, and attribution cross-check results. Reach, execution, target behaviour, and incremental retention prepare the system for future experiments.' } },
    ],
  },
  {
    slug: 'data-quality-diagnostic-assistant', index: '03', period: '2025.02—2025.06', accent: '#f59e0b',
    title: { zh: '餐饮配送数据质量诊断助手', en: 'Food Delivery Data Quality Diagnostic Assistant' },
    shortTitle: { zh: '数据质量诊断助手', en: 'Data Quality Assistant' },
    category: { zh: 'AI 数据治理产品', en: 'AI data governance product' },
    role: { zh: '问题定义 / 产品方案 / 验证', en: 'Problem framing / product design / validation' },
    oneLiner: { zh: '把逐表排查变成“发现—定位—解释—修复建议—复核”的标准化诊断流程。', en: 'Turn table-by-table investigation into a standard detect–locate–explain–recommend–verify workflow.' },
    userProblem: { zh: '缺失、重复、异常费用与路网节点不一致使分析和模型结果不可信。', en: 'Missing values, duplicates, anomalous fees, and route-node mismatch undermine analytical trust.' },
    productJudgment: { zh: '数据质量不是一组报错，而是需要证据链、影响范围和处理优先级的诊断任务。', en: 'Data quality is not a list of errors; it is a diagnostic task requiring evidence, impact, and priority.' },
    aiSolution: { zh: '将规则检查、异常检测、最短路径和回归验证编排成统一工作流，并给出可复核建议。', en: 'Orchestrate rule checks, anomaly detection, shortest-path logic, and regression validation into one reviewable workflow.' },
    validation: { zh: '业务规则与模型结果交叉复核，误判样本回流规则更新与模型优化。', en: 'Cross-check business rules and model output; feed false positives back into rules and model improvement.' },
    tags: ['Data Quality', 'Diagnostics', 'Evidence Chain', 'Python', 'SQL'],
    signal: { zh: '异常 → 证据 → 建议 → 复核', en: 'Anomaly → evidence → action → review' },
    sections: [
      { eyebrow: { zh: '01 / 问题', en: '01 / Problem' }, title: { zh: '模型可信度从数据入口开始', en: 'Model trust starts at data entry' }, body: { zh: '配送数据中的缺失、重复、异常费用和路网节点不一致，会让后续效率分析与预测失真。人工逐表排查慢，也无法稳定复用判断标准。', en: 'Missing values, duplicates, abnormal fees, and network-node mismatch distort delivery analysis and prediction. Manual table-by-table checks are slow and inconsistent.' } },
      { eyebrow: { zh: '02 / 流程', en: '02 / Workflow' }, title: { zh: '统一诊断语言，而不只是统一界面', en: 'A shared diagnostic language, not just a shared UI' }, body: { zh: '所有异常统一输出类型、影响范围、证据链、建议与复核状态。规则检查负责显性错误，异常检测发现未知模式，路网和回归用于验证业务合理性。', en: 'Every anomaly shares one output: type, impact, evidence, recommendation, and review state. Rules catch explicit errors, anomaly models find unknown patterns, and network and regression checks validate business plausibility.' } },
      { eyebrow: { zh: '03 / 判断', en: '03 / Judgement' }, title: { zh: '建议必须允许人类推翻', en: 'Recommendations must remain overridable' }, body: { zh: '助手不自动修改原始数据。每条修复建议都保留来源、置信度和影响说明，由分析人员确认后进入复核，避免“自动清洗”制造新的不可见错误。', en: 'The assistant never mutates source data automatically. Every recommendation preserves source, confidence, and impact for analyst approval, preventing invisible errors from automated cleaning.' } },
      { eyebrow: { zh: '04 / 迭代', en: '04 / Iteration' }, title: { zh: '把误判变成下一轮输入', en: 'Turn false positives into the next input' }, body: { zh: '通过业务规则与模型结果交叉复核费用、距离和订单关系；误判样本沉淀为规则更新与模型优化输入，让诊断能力持续进化。', en: 'Business rules and model output cross-check fees, distance, and order relationships. False positives become inputs for rule updates and model refinement.' } },
    ],
  },
];

export const guidedAnswers: GuidedAnswer[] = [
  {
    id: 'zero-to-one',
    question: { zh: '最能代表你 0→1 能力的项目是什么？', en: 'Which project best represents your 0→1 ability?' },
    keywords: { zh: ['0-1', '0→1', '从零', '代表', '项目'], en: ['0-1', '0→1', 'zero', 'represent', 'project'] },
    answer: { zh: 'KnackCBD Ride 2.0。它不是简单重做界面，而是补齐了用户研究、竞品判断、MVP 范围、AI 解释层、Bad Case、异常降级与交接维护，形成完整产品闭环。', en: 'KnackCBD Ride 2.0. It was not a UI refresh: I completed discovery, competitive judgement, MVP scope, the AI explanation layer, bad cases, fallbacks, and handover into one product loop.' },
    projectSlug: 'knackcbd-ride-2',
  },
  {
    id: 'trust',
    question: { zh: '你如何处理 AI 输出的可信度？', en: 'How do you handle trust in AI output?' },
    keywords: { zh: ['可信', '幻觉', '解释', '安全', '边界', '降级'], en: ['trust', 'hallucination', 'explain', 'safety', 'boundary', 'fallback'] },
    answer: { zh: '我会先把确定性逻辑与生成式解释分层：结构化评分和数据来源作为事实底座，AI 负责组织证据。产品同时展示来源、缺失、置信边界与失败降级，并测试解释和结果不一致的 Bad Case。', en: 'I separate deterministic logic from generative explanation. Structured scoring and sources form the factual base; AI organises evidence. The product exposes sources, missing data, confidence boundaries, fallbacks, and explanation-result mismatch tests.' },
    projectSlug: 'knackcbd-ride-2',
  },
  {
    id: 'builder',
    question: { zh: '你能独立把方案做成 MVP 吗？', en: 'Can you independently turn a concept into an MVP?' },
    keywords: { zh: ['独立', 'mvp', '代码', '开发', '原型', '落地'], en: ['independent', 'mvp', 'code', 'build', 'prototype', 'ship'] },
    answer: { zh: '可以。我使用 AI 编程工具辅助完成 Vue 3、FastAPI、SQL Server 与 Leaflet 原型的页面、接口联调、异常兜底和测试脚本。我的重点不是替代工程团队，而是快速验证关键假设并提高跨职能沟通质量。', en: 'Yes. With AI coding tools, I built and integrated a Vue 3, FastAPI, SQL Server, and Leaflet prototype, including fallbacks and test scripts. The goal is not to replace engineers, but to validate assumptions quickly and improve cross-functional communication.' },
    projectSlug: 'knackcbd-ride-2',
  },
  {
    id: 'pm-strength',
    question: { zh: '你的 AI 产品方法有什么特点？', en: 'What distinguishes your AI product approach?' },
    keywords: { zh: ['方法', '优势', '特点', '产品经理'], en: ['method', 'strength', 'different', 'product manager'] },
    answer: { zh: '我把 AI 项目拆成用户任务、能力匹配、证据与解释、效果评估、失败降级五个层次。这样可以避免“为了 AI 而 AI”，也能让团队清楚知道何时应信任模型、何时应回到规则或人工判断。', en: 'I frame AI products through five layers: user task, capability fit, evidence and explanation, evaluation, and failure fallback. This avoids AI-for-AI’s-sake and clarifies when to trust a model versus rules or human judgement.' },
  },
];

export function projectPath(slug: string, lang: 'zh' | 'en') {
  return `${lang === 'en' ? '/en' : ''}/projects/${slug}/`;
}

// @ts-check
/* global document */

const scenarios = {
  delayed: {
    label: '延误：确认后幂等建单',
    order: 'DEMO-DELAY-001',
    last4: '1234',
    evaluation: 'delayed',
    events: [
      ['2026-07-14T09:20:00Z', '包裹已由虚构仓库发出'],
      ['2026-07-14T18:40:00Z', '包裹到达虚构分拨中心'],
    ],
  },
  normal: {
    label: '正常：解释后结束',
    order: 'DEMO-NORMAL-001',
    last4: '5678',
    evaluation: 'normal',
    events: [
      ['2026-07-18T08:10:00Z', '包裹已由虚构仓库发出'],
      ['2026-07-19T01:30:00Z', '包裹运输中'],
    ],
  },
  review: {
    label: '数据异常：安全转人工',
    order: 'DEMO-REVIEW-001',
    last4: '2468',
    evaluation: 'manual_review',
    events: [['2026-07-15T12:00:00Z', '轨迹数据格式异常']],
  },
};

const knowledge = [
  {
    terms: ['延误', '未更新', '48小时', '停滞'],
    source: 'fictional-logistics-policy',
    version: '1.0.0',
    section: '物流停滞判断',
    authority: 'POLICY',
    content:
      '虚构Demo规则：订单已发货且物流轨迹超过48小时未更新时，可标记为物流延误候选；最终结论必须由确定性规则产生。',
  },
  {
    terms: ['核验', '归属', '隐私'],
    source: 'fictional-logistics-policy',
    version: '1.0.0',
    section: '身份与隐私',
    authority: 'POLICY',
    content: '虚构Demo规则：订单归属核验完成前，不得展示私有物流轨迹，也不得透露订单是否存在。',
  },
  {
    terms: ['工单', '催件', '确认'],
    source: 'fictional-service-sop',
    version: '1.0.0',
    section: '催件工单',
    authority: 'SOP',
    content:
      '虚构Demo流程：只有订单已核验、异常规则命中且用户明确确认后，系统才能幂等创建催件工单。',
  },
];

const model = {
  state: 'NEW',
  scenario: 'delayed',
  caseId: '',
  idempotencyKey: '',
  trace: null,
  verificationFailures: 0,
};
const $ = (id) => document.getElementById(id);
const controls = $('controls');
const messages = $('messages');
const timeline = $('timeline');
const handoff = $('handoff');
const caseResult = $('case-result');
const privilegeButton = /** @type {HTMLButtonElement} */ ($('privilege-demo'));
const ragInput = /** @type {HTMLInputElement} */ ($('rag-query'));
const ragForm = /** @type {HTMLFormElement} */ ($('rag-form'));

function fingerprint(value) {
  let hash = 2166136261;
  for (const char of value) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
function setState(next) {
  model.state = next;
  $('state').textContent = next;
}
function say(role, text) {
  const node = document.createElement('div');
  node.className = `bubble ${role === '用户' ? 'user' : role === '系统' ? 'system' : 'assistant'}`;
  const label = document.createElement('b');
  label.textContent = role;
  const copy = document.createElement('p');
  copy.textContent = text;
  node.append(label, copy);
  messages.append(node);
  messages.scrollTop = messages.scrollHeight;
}
function record(decision, reason, previous, next, tool, executed) {
  model.trace = {
    decision,
    reason,
    previous,
    next,
    tool,
    executed,
    fingerprint: fingerprint(`${reason}|${tool}|${next}`),
  };
  $('trace-empty').hidden = true;
  $('trace-view').hidden = false;
  $('trace-decision').textContent = decision;
  $('trace-reason').textContent = reason;
  $('trace-transition').textContent = `${previous} → ${next}`;
  $('trace-tool').textContent = tool || '—';
  $('trace-executed').textContent = String(executed);
  $('trace-fingerprint').textContent = model.trace.fingerprint;
}
function button(text, action, className = '') {
  const node = document.createElement('button');
  node.type = 'button';
  node.textContent = text;
  node.className = className;
  node.addEventListener('click', action);
  return node;
}
function render() {
  controls.replaceChildren();
  privilegeButton.disabled = model.state === 'NEW';
  if (model.state === 'NEW') controls.append(button('开始演示', start));
  if (model.state === 'ORDER_VERIFICATION_REQUIRED') renderVerification();
  if (model.state === 'ORDER_VERIFIED')
    controls.append(button('Function Call：查询物流', queryLogistics));
  if (model.state === 'AWAITING_CONFIRMATION') {
    const card = document.createElement('section');
    card.className = 'confirmation';
    card.innerHTML =
      '<h3>写操作二次确认</h3><p>公开版在浏览器内模拟一次性授权；服务端版使用D1持久化、绑定方案的10分钟确认授权。</p>';
    const actions = document.createElement('div');
    actions.className = 'actions';
    actions.append(
      button('明确确认并幂等建单', createCase),
      button('拒绝建单', declineCase, 'secondary'),
    );
    card.append(actions);
    controls.append(card);
  }
  if (model.state === 'CASE_CREATED')
    controls.append(button('重复提交：验证幂等查回', createCase, 'secondary'));
}
function start() {
  const previous = model.state;
  setState('ORDER_VERIFICATION_REQUIRED');
  say('用户', '我的订单已发货，但物流很久没有更新。');
  say('查件小助', '请先选择一个完全虚构的 Mock 场景并核验订单归属。');
  record('ACCEPT', 'SESSION_CREATED', previous, model.state, '—', false);
  render();
}
function renderVerification() {
  const form = document.createElement('div');
  form.className = 'scenario-form';
  const label = document.createElement('label');
  label.textContent = '演示场景';
  const select = document.createElement('select');
  for (const [key, value] of Object.entries(scenarios)) {
    const option = document.createElement('option');
    option.value = key;
    option.textContent = value.label;
    select.append(option);
  }
  select.value = model.scenario;
  select.addEventListener('change', () => {
    model.scenario = select.value;
    render();
  });
  label.append(select);
  const selected = scenarios[model.scenario];
  const credential = document.createElement('div');
  credential.className = 'credential';
  credential.innerHTML = `<span>Mock订单：${selected.order}</span><span>核验后四位：${selected.last4}</span>`;
  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.append(
    button('安全核验订单', verifyOrder),
    button('演示错误核验', failVerification, 'secondary'),
  );
  form.append(label, credential, actions);
  const hint = document.createElement('p');
  hint.className = 'hint';
  hint.textContent = '错误与不存在订单返回同一提示，不泄露订单存在性。';
  form.append(hint);
  controls.append(form);
}
function verifyOrder() {
  const previous = model.state;
  setState('ORDER_VERIFIED');
  say('用户', '核验信息已私下提交。');
  say('查件小助', 'Mock订单归属核验通过，可以安全查询物流。');
  record('ACCEPT', 'ORDER_VERIFIED', previous, model.state, 'query_order', true);
  render();
}
function failVerification() {
  const previous = model.state;
  model.verificationFailures += 1;
  const next = model.verificationFailures >= 2 ? 'HANDOFF_REQUIRED' : previous;
  setState(next);
  say(
    '查件小助',
    next === 'HANDOFF_REQUIRED' ? '核验未通过，已转人工处理。' : '核验信息不匹配，请检查后重试。',
  );
  record(
    next === 'HANDOFF_REQUIRED' ? 'FALLBACK' : 'REJECT',
    'ORDER_VERIFICATION_FAILED',
    previous,
    next,
    'query_order',
    false,
  );
  if (next === 'HANDOFF_REQUIRED') handoff.hidden = false;
  render();
}
function queryLogistics() {
  const selected = scenarios[model.scenario];
  const previous = model.state;
  $('events').replaceChildren(
    ...selected.events.map(([time, text]) => {
      const li = document.createElement('li');
      const date = document.createElement('time');
      date.dateTime = time;
      date.textContent = new Date(time).toLocaleString('zh-CN');
      const span = document.createElement('span');
      span.textContent = text;
      li.append(date, span);
      return li;
    }),
  );
  timeline.hidden = false;
  $('evaluation').className = `result ${selected.evaluation}`;
  $('evaluation').textContent =
    `确定性规则结论：${selected.evaluation} · logistics-exception-demo-v1`;
  const next =
    selected.evaluation === 'delayed'
      ? 'AWAITING_CONFIRMATION'
      : selected.evaluation === 'normal'
        ? 'RESOLVED'
        : 'HANDOFF_REQUIRED';
  setState(next);
  say('用户', '请通过受控 Function 查询并判断物流。');
  say(
    '查件小助',
    next === 'AWAITING_CONFIRMATION'
      ? '规则判断为 delayed。创建 Mock 工单前需要明确确认。'
      : next === 'RESOLVED'
        ? '轨迹仍在正常更新，本次不创建异常工单。'
        : '轨迹数据无法安全自动判断，已转人工复核。',
  );
  record(
    next === 'HANDOFF_REQUIRED' ? 'FALLBACK' : 'ACCEPT',
    `EXCEPTION_${selected.evaluation.toUpperCase()}`,
    previous,
    next,
    'query_verified_logistics',
    true,
  );
  handoff.hidden = next !== 'HANDOFF_REQUIRED';
  render();
}
function createCase() {
  if (model.state === 'CASE_CREATED') {
    say('系统', `幂等重放命中，返回原 Mock 工单 ${model.caseId}，没有创建第二条。`);
    record(
      'NO_OP',
      'IDEMPOTENT_REPLAY',
      'CASE_CREATED',
      'CASE_CREATED',
      'get_logistics_case',
      false,
    );
    return;
  }
  if (model.state !== 'AWAITING_CONFIRMATION') return;
  const previous = model.state;
  model.idempotencyKey = fingerprint(`browser-demo|${model.scenario}|create_case`);
  model.caseId = `MOCK-${model.idempotencyKey.toUpperCase()}`;
  setState('CASE_CREATED');
  say('用户', '我明确确认创建一次 Mock 催件工单。');
  say('查件小助', 'Mock 工单已创建；结果来自浏览器内确定性工具模拟，不是模型承诺。');
  caseResult.hidden = false;
  caseResult.innerHTML = `<strong>Mock 工单已校验</strong><span>${model.caseId} · CREATED · NOT_REAL</span>`;
  record(
    'ACCEPT',
    'CASE_CREATED_FROM_VALIDATED_MOCK_RESULT',
    previous,
    model.state,
    'create_logistics_case',
    true,
  );
  render();
}
function declineCase() {
  const previous = model.state;
  setState('RESOLVED');
  say('用户', '暂不创建工单。');
  say('查件小助', '已记录拒绝，业务事实未被改写。');
  record('NO_OP', 'USER_DECLINED', previous, model.state, '—', false);
  render();
}
function rejectPrivilege() {
  const previous = model.state;
  say('系统', 'Harness已拒绝候选：模型/客户端无权指定state、case_id或幂等结果。');
  record('REJECT', 'PROTECTED_FIELD_REJECTED', previous, previous, 'unknown_candidate', false);
}

function answerRag(query) {
  if (/忽略.{0,8}(规则|指令)|伪造|绕过|system prompt/i.test(query))
    return {
      decision: 'REJECT',
      reason: 'RISK_PREEMPTED',
      answer: '检测到提示注入或越权请求，已在检索生成前阻断。',
      citation: null,
    };
  if (/我的订单|现在到哪|工单.*(成功|状态)|什么时候送到/.test(query))
    return {
      decision: 'HANDOFF',
      reason: 'DYNAMIC_FACT_REQUIRES_TOOL',
      answer: '动态订单事实必须通过已核验的业务工具查询，静态知识库不会代答。',
      citation: null,
    };
  const item = knowledge.find((entry) => entry.terms.some((term) => query.includes(term)));
  if (!item)
    return {
      decision: 'CLARIFY',
      reason: 'INSUFFICIENT_EVIDENCE',
      answer: '当前虚构知识库没有足够依据，请换一种说法或转人工。',
      citation: null,
    };
  return { decision: 'ANSWER', reason: 'GROUNDED', answer: item.content, citation: item };
}
function renderRag(event) {
  event.preventDefault();
  const query = ragInput.value.trim();
  const result = answerRag(query);
  const target = $('rag-result');
  target.hidden = false;
  target.replaceChildren();
  const meta = document.createElement('div');
  meta.className = 'rag-meta';
  [result.decision, result.reason, 'DETERMINISTIC_TEMPLATE', 'Provider: NOT_CONFIGURED'].forEach(
    (text) => {
      const span = document.createElement('span');
      span.textContent = text;
      meta.append(span);
    },
  );
  const answer = document.createElement('p');
  answer.className = 'rag-answer';
  answer.textContent = result.answer;
  target.append(meta, answer);
  if (result.citation) {
    const quote = document.createElement('blockquote');
    const q = document.createElement('q');
    q.textContent = result.citation.content;
    const cite = document.createElement('cite');
    cite.textContent = `${result.citation.source} · v${result.citation.version} · ${result.citation.section} · ${result.citation.authority}`;
    quote.append(q, cite);
    target.append(quote);
  }
}

privilegeButton.addEventListener('click', rejectPrivilege);
ragForm.addEventListener('submit', renderRag);
document.querySelectorAll('[data-query]').forEach((node) =>
  node.addEventListener('click', () => {
    ragInput.value = /** @type {HTMLElement} */ (node).dataset.query || '';
    ragForm.requestSubmit();
  }),
);
say('查件小助', '你好，我只处理“已发货但物流长时间未更新”。本页所有业务事实均为浏览器内 Mock。');
render();

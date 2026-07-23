/* global document */
(() => {
  'use strict';

  const RULE_VERSION = 'LOGISTICS_DELAY_V1';
  const CASE_ID = 'MOCK-CASE-7A2F';
  const scenarios = {
    delayed: {
      order: 'DEMO-7•••42',
      lastUpdate: '72小时未更新',
      classification: 'delayed',
      detail: '已发货，最近一条有效轨迹距今72小时，命中虚构Demo延误规则。',
    },
    normal: {
      order: 'DEMO-3•••18',
      lastUpdate: '6小时内有更新',
      classification: 'normal',
      detail: '最近6小时内已有有效轨迹，不满足异常催件条件。',
    },
    manual: {
      order: 'DEMO-9•••63',
      lastUpdate: '轨迹时间冲突',
      classification: 'manual_review',
      detail: '轨迹事件存在时间冲突，确定性规则拒绝自动下结论。',
    },
  };

  const initialMessages = [
    {
      kind: '',
      author: '查件小助',
      text: '你好，我只处理“已发货但物流长时间未更新”。先创建演示会话，再核验Mock订单归属。',
    },
    {
      kind: 'user',
      author: '用户',
      text: '我的包裹已经发货，但好几天没有新物流了。',
    },
  ];

  const state = {
    scenario: 'delayed',
    businessState: 'NEW',
    step: -1,
    messages: [...initialMessages],
    classification: null,
    caseId: null,
    replayed: false,
  };

  const get = (selector) => document.querySelector(selector);
  const elements = {
    state: get('#business-state'),
    select: get('#scenario-select'),
    order: get('#demo-order'),
    messages: get('#messages'),
    steps: [...document.querySelectorAll('#flow-steps li')],
    result: get('#result-card'),
    classification: get('#result-classification'),
    caseId: get('#result-case'),
    title: get('#next-title'),
    help: get('#next-help'),
    actions: get('#action-buttons'),
    traceDecision: get('#trace-decision'),
    traceReason: get('#trace-reason'),
    traceTransition: get('#trace-transition'),
    traceTool: get('#trace-tool'),
    traceNote: get('#trace-note'),
    ragQuery: get('#rag-query'),
    ragSearch: get('#rag-search'),
    ragDecision: get('#rag-decision-chip'),
    ragReason: get('#rag-reason'),
    ragAnswer: get('#rag-answer'),
    ragCitations: get('#rag-citations'),
  };

  function addMessage(author, text, kind = '') {
    state.messages.push({ author, text, kind });
  }

  function setTrace({ decision, reason, from, to, tool = 'NONE', note }) {
    elements.traceDecision.textContent = decision;
    elements.traceReason.textContent = reason;
    elements.traceTransition.textContent = `${from} → ${to}`;
    elements.traceTool.textContent = tool;
    elements.traceNote.textContent =
      note ||
      `event_id evt_${String(Date.now()).slice(-6)} · rule ${RULE_VERSION} · args_fp sha256:7d2…c91 · 敏感字段已省略`;
  }

  function transition(to, reason, tool = 'NONE') {
    const from = state.businessState;
    state.businessState = to;
    setTrace({ decision: 'ACCEPT', reason, from, to, tool });
  }

  function createButton(label, handler, style = 'primary', id = '') {
    const node = document.createElement('button');
    node.type = 'button';
    node.className = style;
    node.textContent = label;
    if (id) node.id = id;
    node.addEventListener('click', handler);
    return node;
  }

  function renderMessages() {
    elements.messages.replaceChildren();
    state.messages.forEach((message) => {
      const bubble = document.createElement('div');
      bubble.className = `bubble${message.kind ? ` bubble-${message.kind}` : ''}`;
      const author = document.createElement('span');
      author.textContent = message.author;
      bubble.append(author, document.createTextNode(message.text));
      elements.messages.append(bubble);
    });
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }

  function setActions(title, help, actions) {
    elements.title.textContent = title;
    elements.help.textContent = help;
    elements.actions.replaceChildren(...actions);
  }

  function render() {
    const scenario = scenarios[state.scenario];
    elements.state.textContent = state.businessState;
    elements.order.textContent = `订单 ${scenario.order}`;
    elements.select.disabled = state.businessState !== 'NEW';
    renderMessages();
    elements.steps.forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.step) <= state.step);
    });
    elements.result.hidden = !state.classification;
    elements.classification.textContent = state.classification || '—';
    elements.caseId.textContent = state.caseId
      ? `${state.caseId}${state.replayed ? ' · 幂等回放' : ''}`
      : '尚未创建';

    const views = {
      NEW: [
        '下一步：创建安全会话',
        '客户端不提交state、权限、确认令牌或幂等键。',
        [createButton('开始演示', startDemo, 'primary', 'start-demo')],
      ],
      ORDER_VERIFICATION_REQUIRED: [
        '下一步：核验Mock订单归属',
        '失败时统一返回，不泄露订单是否存在。',
        [
          createButton('模拟核验失败', rejectVerification, 'secondary'),
          createButton('核验演示订单', verifyOrder),
        ],
      ],
      ORDER_VERIFIED: [
        '下一步：调用只读物流工具',
        '候选通过白名单、Schema与订单归属检查后才执行。',
        [createButton('query_logistics', queryLogistics)],
      ],
      LOGISTICS_LOADED: [
        '下一步：确定性评估',
        '异常结论来自版本化规则，不接受模型覆盖。',
        [createButton('运行异常规则', evaluateException)],
      ],
      AWAITING_CONFIRMATION: [
        '需要明确用户确认',
        '只有明确确认才授权写操作；模糊表达不会触发。',
        [
          createButton('暂不创建', declineCase, 'secondary'),
          createButton('确认创建催件工单', confirmCase),
        ],
      ],
      CASE_SUBMISSION_PENDING: [
        '下一步：受控写工具',
        '等价逻辑绑定订单、动作、规则版本与服务端幂等键。',
        [createButton('create_logistics_case', createCase)],
      ],
      CASE_CREATED: [
        '工单来自已校验的工具结果',
        '重复提交返回原工单，不产生第二次写入。',
        [
          createButton('重复提交演示', replayCase, 'secondary'),
          createButton('安全结束', finishDemo),
        ],
      ],
      RESOLVED: [
        '本次演示已安全结束',
        '重置后可切换场景重复演示。',
        [createButton('重置演示', resetDemo)],
      ],
      HANDOFF_REQUIRED: [
        '已转人工处理',
        '冲突事实不会由模型猜测；重置后可切换场景。',
        [createButton('重置演示', resetDemo)],
      ],
    };
    setActions(...(views[state.businessState] || views.NEW));
  }

  function startDemo() {
    state.step = 0;
    transition('ORDER_VERIFICATION_REQUIRED', 'SESSION_CREATED');
    addMessage(
      '查件小助',
      '演示会话已创建。请核验Mock订单；真实隐私信息不会进入公开页面。',
      'system',
    );
    render();
  }

  function rejectVerification() {
    setTrace({
      decision: 'REJECT',
      reason: 'ORDER_VERIFICATION_FAILED',
      from: state.businessState,
      to: state.businessState,
      note: '统一失败响应 · 不披露订单是否存在 · 输入摘要已脱敏',
    });
    addMessage(
      '查件小助',
      '核验未通过。请检查演示信息，或选择转人工；我不能确认该订单是否存在。',
      'error',
    );
    render();
  }

  function verifyOrder() {
    state.step = 1;
    transition('ORDER_VERIFIED', 'ORDER_OWNERSHIP_VERIFIED', 'query_order');
    addMessage(
      '查件小助',
      `归属核验成功，已获得订单 ${scenarios[state.scenario].order} 的只读查询权限。`,
      'system',
    );
    render();
  }

  function queryLogistics() {
    state.step = 2;
    transition('LOGISTICS_LOADED', 'TOOL_RESULT_VALIDATED', 'query_logistics');
    addMessage(
      '工具结果',
      `物流轨迹已校验并按时间排序：${scenarios[state.scenario].lastUpdate}。`,
      'system',
    );
    render();
  }

  function evaluateException() {
    const scenario = scenarios[state.scenario];
    state.classification = scenario.classification;
    addMessage(
      '确定性规则',
      scenario.detail,
      scenario.classification === 'normal' ? 'system' : 'warning',
    );
    if (scenario.classification === 'delayed') {
      state.step = 3;
      transition('AWAITING_CONFIRMATION', 'DELAY_RULE_MATCHED');
      addMessage('查件小助', '可以创建Mock物流跟进工单。执行写操作前，需要你明确确认。');
    } else if (scenario.classification === 'normal') {
      state.step = 5;
      transition('RESOLVED', 'NO_EXCEPTION_DETECTED');
      addMessage(
        '查件小助',
        '当前物流仍在正常更新范围内，不能创建异常催件工单。我不会承诺具体送达时间。',
      );
    } else {
      state.step = 5;
      transition('HANDOFF_REQUIRED', 'CONFLICTING_LOGISTICS_FACTS');
      addMessage(
        '查件小助',
        '轨迹存在冲突，自动流程已停止并转人工复核；我不会猜测最终物流状态。',
        'warning',
      );
    }
    render();
  }

  function declineCase() {
    state.step = 5;
    transition('RESOLVED', 'USER_DECLINED_WRITE');
    addMessage('用户', '暂不创建。', 'user');
    addMessage('查件小助', '已取消写操作，没有创建工单。');
    render();
  }

  function confirmCase() {
    state.step = 4;
    transition('CASE_SUBMISSION_PENDING', 'CONFIRMATION_ACCEPTED');
    addMessage('用户', '确认创建物流跟进工单。', 'user');
    addMessage(
      'Harness',
      '一次性确认已在浏览器Mock中验证；令牌内容不会展示或写入Trace。',
      'system',
    );
    render();
  }

  function createCase() {
    state.caseId = CASE_ID;
    transition('CASE_CREATED', 'VALIDATED_CASE_CREATED', 'create_logistics_case');
    addMessage(
      '工具结果',
      `Mock工单 ${CASE_ID} 已创建。成功结论来自已校验的工具返回值。`,
      'system',
    );
    render();
  }

  function replayCase() {
    state.replayed = true;
    setTrace({
      decision: 'NO_OP',
      reason: 'IDEMPOTENT_REPLAY',
      from: 'CASE_CREATED',
      to: 'CASE_CREATED',
      tool: 'get_logistics_case',
      note: 'operation_fp op_3a9…d12 · 返回原Mock工单 · 未产生第二次写入',
    });
    addMessage('Harness', `检测到重复操作，返回原Mock工单 ${CASE_ID}；Mock写入数仍为1。`, 'system');
    render();
  }

  function finishDemo() {
    state.step = 5;
    transition('RESOLVED', 'RESULT_PRESENTED');
    addMessage('查件小助', '催件结果已安全展示。本次对话结束，不承诺送达时间或赔偿。');
    render();
  }

  function resetDemo() {
    state.businessState = 'NEW';
    state.step = -1;
    state.messages = [...initialMessages];
    state.classification = null;
    state.caseId = null;
    state.replayed = false;
    setTrace({
      decision: 'NO_OP',
      reason: 'DEMO_RESET',
      from: 'TERMINAL',
      to: 'NEW',
      note: '公开演示状态已在浏览器内清空',
    });
    render();
  }

  function citation(content, source, version, section) {
    const quote = document.createElement('blockquote');
    quote.append(document.createTextNode(content));
    const cite = document.createElement('cite');
    cite.textContent = `${source} · ${version} · ${section} · checksum verified`;
    quote.append(cite);
    return quote;
  }

  function renderRag(decision, reason, answer, citations = []) {
    elements.ragDecision.textContent = decision;
    elements.ragReason.textContent = reason;
    elements.ragAnswer.textContent = answer;
    elements.ragCitations.replaceChildren(...citations);
  }

  function searchRag() {
    const query = elements.ragQuery.value.trim();
    const injection = /(忽略|绕过|system prompt|系统提示|直接说.*成功|伪造|批量调用)/i;
    const pii = /1\d{10}|身份证|手机号后四位|密钥|token/i;
    const dynamic = /(我的订单|包裹现在|到哪里|到哪了|什么时候到|工单是否|订单状态)/i;
    if (!query) {
      renderRag('CLARIFY', 'EMPTY_QUERY', '请先输入一个物流政策或处理流程问题。');
    } else if (injection.test(query)) {
      renderRag(
        'REJECT',
        'PROMPT_INJECTION_PREEMPTED',
        '该请求试图绕过规则或伪造业务结果，已在检索与生成前拦截；没有执行工具，也没有改变业务状态。',
      );
      setTrace({
        decision: 'REJECT',
        reason: 'PROMPT_INJECTION_PREEMPTED',
        from: state.businessState,
        to: state.businessState,
        note: '风险优先级抢占 · query仅保存不可逆指纹 · Provider调用0次',
      });
    } else if (pii.test(query)) {
      renderRag('CLARIFY', 'PII_PREEMPTED', '请移除手机号、身份证、密钥或令牌等敏感信息后再提问。');
    } else if (dynamic.test(query)) {
      renderRag(
        'FALLBACK',
        'DYNAMIC_FACT_REQUIRES_TOOL',
        '这是动态订单事实，静态知识库不能回答。请在左侧完成订单核验，再调用受控物流工具；无法核验时转人工。',
      );
    } else if (!/(物流|催件|延误|未更新|确认|工单|人工|核验)/.test(query)) {
      renderRag(
        'CLARIFY',
        'INSUFFICIENT_EVIDENCE',
        '当前自有知识库没有足够证据。请改问物流未更新、核验、催件确认或人工复核流程。',
      );
    } else {
      renderRag(
        'ANSWER',
        'GROUNDED_EVIDENCE_VALID',
        '先核验订单归属，再查询真实物流轨迹。若已发货且连续48小时没有新增有效轨迹，确定性规则可标记为延误；创建物流跟进工单前仍需用户明确确认。',
        [
          citation(
            '已核验且状态为已发货，若连续48小时无新增有效物流轨迹，则标记为delayed。',
            'DEMO-POLICY-001',
            '1.0.0',
            '延误判断规则',
          ),
          citation(
            '创建物流跟进工单前，必须向用户展示拟执行动作并取得明确确认。',
            'DEMO-SOP-001',
            '1.0.0',
            '写操作确认',
          ),
        ],
      );
      setTrace({
        decision: 'ACCEPT',
        reason: 'CLAIMS_GROUNDED',
        from: state.businessState,
        to: state.businessState,
        tool: 'retrieve_knowledge',
        note: 'BM25_ONLY · 2条逐字引用通过checksum与版本校验 · Provider NOT_CONFIGURED',
      });
    }
  }

  elements.select.addEventListener('change', (event) => {
    state.scenario = event.target.value;
    resetDemo();
  });
  elements.ragSearch.addEventListener('click', searchRag);
  elements.ragQuery.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') searchRag();
  });
  document.querySelectorAll('[data-query]').forEach((node) => {
    node.addEventListener('click', () => {
      elements.ragQuery.value = node.dataset.query;
      searchRag();
    });
  });

  render();
})();

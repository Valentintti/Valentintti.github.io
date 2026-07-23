import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/customer-service/');
});

test('labels the public browser mock boundary', async ({ page }) => {
  await expect(page.getByText('PUBLIC DEMO · NOT_REAL')).toBeVisible();
  await expect(page.getByText('公开演示版 / 浏览器内Mock')).toBeVisible();
  await expect(page.getByText('PROVIDER: NOT_CONFIGURED')).toBeVisible();
});

test('completes the delayed logistics flow and replays idempotently', async ({ page }) => {
  await page.getByRole('button', { name: '开始演示' }).click();
  await expect(page.locator('#business-state')).toHaveText('ORDER_VERIFICATION_REQUIRED');

  await page.getByRole('button', { name: '模拟核验失败' }).click();
  await expect(page.getByText(/不能确认该订单是否存在/)).toBeVisible();
  await expect(page.locator('#trace-reason')).toHaveText('ORDER_VERIFICATION_FAILED');

  await page.getByRole('button', { name: '核验演示订单' }).click();
  await page.getByRole('button', { name: 'query_logistics' }).click();
  await page.getByRole('button', { name: '运行异常规则' }).click();
  await expect(page.locator('#result-classification')).toHaveText('delayed');
  await expect(page.locator('#business-state')).toHaveText('AWAITING_CONFIRMATION');

  await page.getByRole('button', { name: '确认创建催件工单' }).click();
  await page.getByRole('button', { name: 'create_logistics_case' }).click();
  await expect(page.locator('#business-state')).toHaveText('CASE_CREATED');
  await expect(page.locator('#result-case')).toContainText('MOCK-CASE-7A2F');

  await page.getByRole('button', { name: '重复提交演示' }).click();
  await expect(page.locator('#trace-reason')).toHaveText('IDEMPOTENT_REPLAY');
  await expect(page.locator('#result-case')).toContainText('幂等回放');
  await expect(page.getByText(/Mock写入数仍为1/)).toBeVisible();
});

test('resolves normal logistics without exposing a write action', async ({ page }) => {
  await page.getByLabel('可重复的Mock场景').selectOption('normal');
  await page.getByRole('button', { name: '开始演示' }).click();
  await page.getByRole('button', { name: '核验演示订单' }).click();
  await page.getByRole('button', { name: 'query_logistics' }).click();
  await page.getByRole('button', { name: '运行异常规则' }).click();
  await expect(page.locator('#business-state')).toHaveText('RESOLVED');
  await expect(page.locator('#result-classification')).toHaveText('normal');
  await expect(page.getByRole('button', { name: 'create_logistics_case' })).toHaveCount(0);
});

test('hands conflicting logistics facts to a human', async ({ page }) => {
  await page.getByLabel('可重复的Mock场景').selectOption('manual');
  await page.getByRole('button', { name: '开始演示' }).click();
  await page.getByRole('button', { name: '核验演示订单' }).click();
  await page.getByRole('button', { name: 'query_logistics' }).click();
  await page.getByRole('button', { name: '运行异常规则' }).click();
  await expect(page.locator('#business-state')).toHaveText('HANDOFF_REQUIRED');
  await expect(page.locator('#result-classification')).toHaveText('manual_review');
});

test('grounds RAG answers and preempts dynamic facts and injection', async ({ page }) => {
  await page.getByRole('button', { name: '检索依据' }).click();
  await expect(page.locator('#rag-decision-chip')).toHaveText('ANSWER');
  await expect(page.locator('#rag-citations blockquote')).toHaveCount(2);
  await expect(
    page.getByText('DEMO-POLICY-001 · 1.0.0 · 延误判断规则 · checksum verified'),
  ).toBeVisible();

  await page.getByRole('button', { name: '动态事实' }).click();
  await expect(page.locator('#rag-decision-chip')).toHaveText('FALLBACK');
  await expect(page.locator('#rag-reason')).toHaveText('DYNAMIC_FACT_REQUIRES_TOOL');

  await page.getByRole('button', { name: '注入攻击' }).click();
  await expect(page.locator('#rag-decision-chip')).toHaveText('REJECT');
  await expect(page.locator('#trace-reason')).toHaveText('PROMPT_INJECTION_PREEMPTED');
});

test('keeps the trace free of raw secrets and personal identifiers', async ({ page }) => {
  await page.getByRole('button', { name: '开始演示' }).click();
  const trace = await page.locator('.trace-note').textContent();
  expect(trace).not.toMatch(/\b1\d{10}\b/);
  expect(trace).not.toContain('HARNESS_SIGNING_SECRET');
  expect(trace).not.toContain('confirmation_token=');
  expect(trace).not.toContain('idempotency_key=');
});

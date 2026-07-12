import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = async () => {};
    Element.prototype.requestFullscreen = async () => {};
  });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    indexedDB.deleteDatabase('tt-aiming');
  });
});
test('saves setup and enters the mode picker', async ({ page }) => {
  await page.getByRole('link', { name: /开始灵敏度测试/ }).click();
  await page.getByLabel('我确认浏览器缩放为 100%').check();
  await page.getByRole('button', { name: /保存并选择模式/ }).click();
  await expect(page.getByRole('heading', { name: '选择训练' })).toBeVisible();
  await expect(page.getByText('Sensitivity Lab')).toBeVisible();
});
test('completes a shortened 30 ball session and stores history', async ({ page }) => {
  await page.goto('/setup');
  await page.getByLabel('我确认浏览器缩放为 100%').check();
  await page.getByRole('button', { name: /保存并选择模式/ }).click();
  await page.goto('/train/challenge');
  await page.getByRole('button', { name: '开始训练' }).click();
  const canvas = page.getByLabel('TT Aiming 训练画布');
  for (let index = 0; index < 32; index += 1) await canvas.click({ position: { x: 400, y: 300 } });
  await expect(page.getByRole('heading', { name: '30 球挑战完成' })).toBeVisible();
  await page.getByRole('link', { name: '查看历史' }).click();
  await expect(page.getByText('30 球挑战')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  expect((await download).suggestedFilename()).toContain('tt-aiming');
});
test('shows the simulated sensitivity report', async ({ page }) => {
  await page.goto('/report/demo');
  await expect(page.getByRole('heading', { name: '建议调整' })).toBeVisible();
  await expect(page.getByText('候选值对比')).toBeVisible();
  await expect(page.getByText('推荐值通过两轮 A/B 盲测。')).toBeVisible();
});
test('Esc pauses training and focus loss is handled', async ({ page }) => {
  await page.goto('/train/free');
  await page.getByRole('button', { name: /进入自由练习/ }).click();
  await page.getByRole('button', { name: '开始训练' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '继续训练' })).toBeVisible();
  await page.getByRole('button', { name: '继续训练' }).click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByText(/窗口失焦/)).toBeVisible();
});
test('blocks training on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/train/free');
  await expect(page.getByText(/当前设备不支持训练/)).toBeVisible();
});

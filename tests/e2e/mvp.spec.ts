import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const originalNow = performance.now.bind(performance);
    let clockOffset = 0;
    Object.defineProperty(performance, 'now', {
      configurable: true,
      value: () => originalNow() + clockOffset,
    });
    Object.defineProperty(window, '__advanceTTClock', {
      configurable: true,
      value: (milliseconds: number) => {
        clockOffset += milliseconds;
      },
    });
    HTMLCanvasElement.prototype.requestPointerLock = async function () {
      Object.defineProperty(document, 'pointerLockElement', {
        configurable: true,
        value: this,
      });
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    document.exitPointerLock = () => {
      Object.defineProperty(document, 'pointerLockElement', {
        configurable: true,
        value: null,
      });
      document.dispatchEvent(new Event('pointerlockchange'));
    };
    Element.prototype.requestFullscreen = async function () {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: this,
      });
    };
    document.exitFullscreen = async () => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
    };
  });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    indexedDB.deleteDatabase('tt-aiming');
  });
  await page.reload();
});

const defaultConfig = {
  gameProfileId: 'valorant',
  dpi: 800,
  sensitivity: 0.35,
  resolution: '1920×1080',
  browserZoomConfirmed: true,
  refreshRate: 144,
  mousePollingRate: 1000,
  accelerationDisabled: true,
  firstTest: false,
  displayMode: 'native',
};

test('shows the honest 60-second toolbox without retired music or lab promotion', async ({
  page,
}) => {
  await expect(page.getByRole('heading', { name: '下一局开始前，给自己 60 秒。' })).toBeVisible();
  await expect(page.getByText('60S AIM')).toBeVisible();
  await expect(page.getByText('60S LINEUP')).toBeVisible();
  await expect(page.getByText('60S VABTI')).toBeVisible();
  await expect(page.getByText('CROSSHAIR LAB')).toBeVisible();
  await expect(page.getByText(/YouTube|音乐训练|Sensitivity Lab/i)).toHaveCount(0);
});

test('starts quick aim in three clicks and shows the 60-second HUD', async ({ page }) => {
  await page.getByRole('link', { name: /开始60秒练枪/ }).click();
  await page.getByRole('link', { name: /快速热手/ }).click();
  await page.getByRole('button', { name: '开始训练' }).click();
  await expect(page.getByLabel('剩余 60 秒')).toContainText('60');
  await expect(page).toHaveURL(/\/aim\/session\?mode=warmup/);
});

test('finishes by elapsed time, stores a session, and reaches the result page', async ({
  page,
}) => {
  await page.goto('/aim/session?mode=micro&crosshair=dot');
  await page.getByRole('button', { name: '开始训练' }).click();
  await page.evaluate(() => {
    (window as unknown as { __advanceTTClock(milliseconds: number): void }).__advanceTTClock(
      61_000,
    );
  });
  await expect(page.getByRole('heading', { name: '60 秒练枪完成' })).toBeVisible();
  await expect(page).toHaveURL(/\/result\//);
  await page.getByRole('link', { name: '查看历史' }).click();
  await expect(page.getByRole('heading', { name: '60 秒练枪', exact: true })).toBeVisible();
});

test('pauses a timed session after Esc and can resume it', async ({ page }) => {
  await page.goto('/aim/session?mode=wide');
  await page.getByRole('button', { name: '开始训练' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: '继续训练' })).toBeVisible();
  await page.getByRole('button', { name: '继续训练' }).click();
  await expect(page.getByLabel(/剩余 \d+ 秒/)).toBeVisible();
});

test('shows explicit unavailable states for the three planned modules', async ({ page }) => {
  for (const route of ['/lineup', '/vabti', '/crosshairs']) {
    await page.goto(route);
    await expect(page.getByText('当前不可用')).toBeVisible();
    await expect(page.getByText(/真实占位页/)).toBeVisible();
  }
});

test('redirects legacy free routes and rejects the retired music route', async ({ page }) => {
  await page.goto('/modes');
  await expect(page).toHaveURL(/\/aim$/);
  await page.goto('/train/free');
  await expect(page).toHaveURL(/\/aim$/);
  await page.goto('/train/rhythm');
  await expect(page.getByRole('heading', { name: '没有找到这个页面' })).toBeVisible();
});

test('keeps the advanced sensitivity lab reachable by direct path', async ({ page }) => {
  await page.evaluate((config) => {
    localStorage.setItem('tt-aiming:user-config:v2', JSON.stringify(config));
  }, defaultConfig);
  await page.goto('/train/sensitivity');
  await expect(page.getByRole('heading', { name: '当前值基线' })).toBeVisible();
  await expect(page.getByText(/第 1 \/ 13 组/)).toBeVisible();
});

test('returns to the requested advanced lab after setup', async ({ page }) => {
  await page.goto('/train/sensitivity');
  await expect(page).toHaveURL(/\/setup\?returnTo=/);
  await page.getByLabel('我确认浏览器缩放为 100%').check();
  await page.getByRole('button', { name: /保存并继续/ }).click();
  await expect(page).toHaveURL(/\/train\/sensitivity$/);
});

test('keeps the legacy 30-ball challenge working by direct path', async ({ page }) => {
  await page.evaluate((config) => {
    localStorage.setItem('tt-aiming:user-config:v2', JSON.stringify(config));
  }, defaultConfig);
  await page.goto('/train/challenge');
  await page.getByRole('button', { name: '开始训练' }).click();
  const canvas = page.getByLabel('TT Aiming 训练画布');
  for (let index = 0; index < 32; index += 1) {
    await canvas.click({ position: { x: 400, y: 300 } });
  }
  await expect(page.getByRole('heading', { name: '30 球挑战完成' })).toBeVisible();
});

test('blocks quick aim on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/aim/session?mode=warmup');
  await expect(page.getByText(/当前设备不支持训练/)).toBeVisible();
});

test('keeps visible two-pass device calibration available', async ({ page }) => {
  await page.goto('/setup');
  await page.getByRole('button', { name: /匹配这支鼠标/ }).click();
  await page.getByRole('button', { name: '开始第 1 遍' }).click();
  await expect(page.getByRole('dialog')).toContainText('系统光标已隐藏，这是正常现象');
  await page.evaluate(() => {
    const event = new MouseEvent('mousemove', { bubbles: true });
    Object.defineProperty(event, 'movementX', { value: 7350 });
    document.dispatchEvent(event);
  });
  await page.keyboard.press('Space');
  await expect(page.getByText(/第一遍已记录/)).toBeVisible();
});

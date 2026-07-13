import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.requestPointerLock = async () => {};
    HTMLElement.prototype.requestPointerLock = async function () {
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
    Element.prototype.requestFullscreen = async () => {};
    HTMLMediaElement.prototype.play = async () => {};
    HTMLMediaElement.prototype.pause = () => {};
  });
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.clear();
    indexedDB.deleteDatabase('tt-aiming');
  });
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

test('shows clearly labeled demo data until a real user config exists', async ({ page }) => {
  await expect(page.getByText('演示数据 · 不是你的结果')).toBeVisible();
  await page.evaluate((config) => {
    localStorage.setItem('tt-aiming:user-config:v2', JSON.stringify(config));
  }, defaultConfig);
  await page.reload();
  const realData = page.getByLabel('你的真实灵敏度数据');
  await expect(realData).toContainText('0.350');
  await expect(realData).toContainText('eDPI 280.00');
  await expect(realData).toContainText('待测试');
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
  await page.getByRole('button', { name: '下载数据备份' }).click();
  expect((await download).suggestedFilename()).toContain('TT-Aiming-备份');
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

test('reports raw and compatibility pointer input modes', async ({ page }) => {
  await page.goto('/train/free');
  await page.getByRole('button', { name: /进入自由练习/ }).click();
  await page.getByRole('button', { name: '开始训练' }).click();
  await expect(page.getByText('原始输入已启用')).toBeVisible();

  await page.goto('/train/free');
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.requestPointerLock = async (options?: {
      unadjustedMovement?: boolean;
    }) => {
      if (options?.unadjustedMovement) throw new DOMException('unsupported', 'NotSupportedError');
    };
  });
  await page.getByRole('button', { name: /进入自由练习/ }).click();
  await page.getByRole('button', { name: '开始训练' }).click();
  await expect(page.getByText('兼容输入模式')).toBeVisible();
});

test('offers optional device calibration from setup', async ({ page }) => {
  await page.goto('/setup');
  await page.getByRole('button', { name: /匹配这支鼠标/ }).click();
  await expect(page.getByRole('heading', { name: '让网页更贴近游戏手感' })).toBeVisible();
  await expect(page.getByText(/实际 180° 距离/)).toBeVisible();
  await expect(page.getByRole('button', { name: '开始第 1 遍' })).toBeVisible();
});

test('keeps a visible calibration cursor and completes two passes', async ({ page }) => {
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
  await page.getByRole('button', { name: '开始第 2 遍' }).click();
  await page.evaluate(() => {
    const event = new MouseEvent('mousemove', { bubbles: true });
    Object.defineProperty(event, 'movementX', { value: -7350 });
    document.dispatchEvent(event);
  });
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: '保存校准' })).toBeVisible();
});

test('loads a local song and records free music hits and misses', async ({ page }) => {
  await page.evaluate((config) => {
    localStorage.setItem('tt-aiming:user-config:v2', JSON.stringify(config));
  }, defaultConfig);
  await page.goto('/train/rhythm');
  await page.getByRole('tab', { name: '本地音乐' }).click();
  await page.getByLabel('选择本地音乐文件').setInputFiles({
    name: 'test-song.wav',
    mimeType: 'audio/wav',
    buffer: Buffer.from('TT Aiming local audio fixture'),
  });
  await expect(page.getByText('test-song.wav')).toBeVisible();
  await page.getByRole('button', { name: '播放音乐并开始点球' }).click();
  await page.getByRole('button', { name: '音乐目标 1', exact: true }).click();
  await expect(page.getByText('命中 1')).toBeVisible();
  await page.getByLabel('自由音乐目标区').click({ position: { x: 4, y: 4 } });
  await expect(page.getByText('总点击 2')).toBeVisible();
  await expect(page.getByText('命中率 50%')).toBeVisible();
});

test('loads a YouTube link through a deterministic fake iframe API', async ({ page }) => {
  await page.route('https://www.youtube.com/iframe_api', async (route) => {
    await route.fulfill({
      contentType: 'application/javascript',
      body: `
        window.YT = { Player: function (target, options) {
          const player = {
            playVideo() {}, pauseVideo() {}, setVolume() {},
            destroy() { target.replaceChildren(); }
          };
          setTimeout(() => options.events.onReady({ target: player }), 0);
          return player;
        }};
        window.onYouTubeIframeAPIReady();
      `,
    });
  });
  await page.evaluate((config) => {
    localStorage.setItem('tt-aiming:user-config:v2', JSON.stringify(config));
  }, defaultConfig);
  await page.goto('/train/rhythm');
  await page
    .getByLabel('YouTube 视频或歌单链接')
    .fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await page.getByRole('button', { name: '加载歌曲' }).click();
  await expect(page.getByText('YouTube 歌曲已加载')).toBeVisible();
  await expect(page.getByRole('button', { name: '播放音乐并开始点球' })).toBeEnabled();
});

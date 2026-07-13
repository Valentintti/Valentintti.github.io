# TT Aiming

TT Aiming 是一个本地优先的「VALORANT 赛前 60 秒工具箱」。当前第一阶段完整交付 **60 秒练枪**；瞄点教学、瓦 BTI 与准星中心以明确占位页展示真实开发状态。高级 Sensitivity Lab、旧报告与历史读取仍保留，但不出现在首页和主导航中。

## 项目地址

- GitHub：[Valentintti/Valentintti.github.io](https://github.com/Valentintti/Valentintti.github.io)
- GitHub Pages：[https://valentintti.github.io/](https://valentintti.github.io/)
- 部署分支：`main`

## 当前功能

- `/aim`：快速热手、小目标微调、大角度转火三个固定模板
- `/aim/session`：配置完成后开始 60 秒倒计时；暂停时间不计入训练
- Canvas 2D、HiDPI、全屏、Pointer Lock 与 raw-input 优先请求
- 鼠标轨迹、点击误差、反应时间、轨迹效率、过冲与欠冲分析
- 计时归零后停止生成目标、保存现有 Session、释放浏览器捕获并进入结果页
- IndexedDB 历史，以及兼容 v1/v2 和旧 `rhythm` Session 的备份恢复
- cross / dot 两种基础准星渲染
- `/lineup`、`/vabti`、`/crosshairs`：真实占位状态
- `/train/sensitivity`：设置页内的高级实验入口，底层算法未删除

音乐、YouTube、本地音频上传、音乐点击统计，以及音乐/命中声音设置已从产品和代码中移除。

## 环境与安装

推荐 Node.js 22.12+（22.x LTS）和 pnpm 10。锁文件使用 `lockfileVersion: 9.0`。

```bash
pnpm install
pnpm dev
```

正式训练请使用宽度至少 1024px 的桌面 Chrome 或 Edge，并允许全屏与 Pointer Lock。

## 质量检查

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

E2E 通过浏览器适配器模拟 Pointer Lock、全屏与时间推进；生产代码没有缩短 60 秒训练的公开开关。

## 构建与部署

```bash
pnpm build
pnpm preview
```

构建产物位于 `dist`。构建脚本会复制 `index.html` 为 `404.html`，支持 GitHub Pages SPA 深层链接。推送到 `main` 后，GitHub Actions 执行 lint、typecheck、unit test、build 和 Playwright E2E，再发布 `dist`。

## 环境变量

当前版本不读取任何环境变量，不需要 API Key、Token、账号或后端。不得提交 `.env`、密码、私人音频/图片、浏览器缓存或 `node_modules`。

## 推荐演示流程

1. 首页点击“开始60秒练枪”。
2. 在 `/aim` 选择一个模板，可切换十字或中心点准星。
3. 在 `/aim/session` 点击“开始训练”；此时才开始计时。
4. 计时结束后查看 `/result/:sessionId` 的误差、反应与轨迹指标。
5. 在 `/history` 查看本地记录并演示数据备份/恢复。
6. 打开 `/lineup`、`/vabti`、`/crosshairs` 确认占位状态没有伪装为可用功能。
7. 如需架构审查，从设置页进入高级 Sensitivity Lab 或 `/report/demo`。

## 数据与算法边界

- Quick Aim Session 继续使用现有 `mode: 'free'`，没有修改 Session / Trial schema。
- 计时中的活跃目标在 60 秒归零时直接丢弃，不制造 Trial 或新的排除原因。
- Esc、失焦或 Pointer Lock 丢失会暂停计时，并按原有逻辑作废当前试次；恢复后继续剩余时间。
- 设置保存在 localStorage；完整 Session、轨迹和报告保存在 IndexedDB。
- 点击判定、灵敏度换算、轨迹分析、过冲/欠冲与推荐算法未在本次重构中修改。
- 旧备份的 `soundEnabled` 会被接受但丢弃；旧 `rhythm` Session 可恢复并显示为“旧版音乐训练”。新备份不写入音乐设置。

## 当前限制

- 只有 60 秒练枪已可用；瞄点、瓦 BTI 与准星管理中心尚未实现。
- 训练依赖真实 Pointer Lock 和全屏权限，移动端只能浏览。
- 浏览器和原生游戏的输入调度不同，不宣称延迟或像素级完全相同。
- 高级灵敏度实验耗时超过 60 秒，因此不属于新的赛前主流程。
- 旧 `/train/challenge` 保留直达兼容，但没有首页或主导航入口。
- 报告的代表性轨迹仍包含既有静态示意限制。
- 应用不包含官方角色、Logo、技能、地图、商业音乐、枪声或命中音效。

更多真实状态见 [FEATURE_MATRIX.md](./FEATURE_MATRIX.md)、[ARCHITECTURE.md](./ARCHITECTURE.md) 和 [PROJECT_HANDOFF.md](./PROJECT_HANDOFF.md)。

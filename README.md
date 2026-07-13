# TT Aiming

网页端 FPS 灵敏度校准与原创几何点球训练助手。应用通过 Canvas 2D、Pointer Lock 和本机稳健统计，在候选相对倍率之间进行盲测，并输出可解释的灵敏度建议。

## 项目地址

- GitHub 仓库：[Valentintti/Valentintti.github.io](https://github.com/Valentintti/Valentintti.github.io)
- 部署分支：`main`
- 当前网站：[https://valentintti.github.io/](https://valentintti.github.io/)
- 本次交接审计分支：`codex/publish-edpi-20260713`

## 功能

- 2 个热身目标 + 30 个计分目标的标准挑战
- 鼠标轨迹、点击误差、反应时间、总时间与轨迹效率
- 基础过冲、欠冲、修正次数和异常值识别
- 156 球 Sensitivity Lab：基线、广域、局部、两轮 A/B 盲测
- 候选对比、雷达图、落点图、代表性轨迹与规则教练
- IndexedDB 本地历史、趋势与通俗的数据备份/恢复
- 可配置自由练习，以及支持 YouTube 链接和本地音频的自由音乐点球训练

## 环境与安装

推荐 Node.js 22.12 或更高的 22.x LTS 版本，并使用 pnpm 10。仓库当前锁文件格式为
`lockfileVersion: 9.0`；CI 固定使用 Node.js 22 和 pnpm 10。

```bash
pnpm install
```

## 启动开发环境

```bash
pnpm dev
```

访问终端显示的本地地址。正式训练请使用桌面 Chrome 或 Edge，并允许全屏和 Pointer Lock。

## 质量检查

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

示例报告路径：`/report/demo`。E2E 通过浏览器测试适配器替代全屏与 Pointer Lock 权限弹窗，生产代码不包含缩短训练的公开开关。

## 构建与预览

```bash
pnpm build
pnpm preview
```

`pnpm build` 会先执行 TypeScript 检查，再生成 `dist`，最后复制 `index.html` 为
`404.html`，用于 GitHub Pages 的 SPA 深层链接回退。

## 环境变量

当前版本不读取任何环境变量，也不需要 API Key。YouTube 音乐使用官方 IFrame API，直接加载用户主动提供的视频或歌单链接；项目没有 YouTube Data API 搜索功能。

如果后续引入环境变量，只能把变量名称和示例占位符写入文档或 `.env.example`，不得提交 `.env`、密钥、Token 或密码。

## 推荐演示流程

1. 打开首页，确认无本地设置时只显示“演示数据 · 不是你的结果”。
2. 进入 `/setup`，选择 VALORANT 或 CS2，填写 DPI、游戏灵敏度、分辨率并确认 100% 缩放。
3. 可选进入 `/calibrate` 完成左右两遍设备匹配。
4. 在 `/train/challenge` 完成 30 球挑战并查看单局结果和历史记录。
5. 打开 `/report/demo` 快速验收完整报告图表；真实 Sensitivity Lab 需要完成 13 组、156 个目标。
6. 在 `/train/rhythm` 粘贴可嵌入的 YouTube 链接，或选择本地音频进行自由音乐点球。

更完整的真实状态、功能矩阵与架构说明见 [PROJECT_HANDOFF.md](./PROJECT_HANDOFF.md)、[FEATURE_MATRIX.md](./FEATURE_MATRIX.md) 和 [ARCHITECTURE.md](./ARCHITECTURE.md)。

## 数据与算法

- 设置保存在 localStorage；完整会话、鼠标轨迹和报告保存在 IndexedDB。
- 首次有效移动阈值为累计 4px；轨迹使用三点平滑并忽略微小抖动。
- 过冲采用投影进度超过 1.05 后的反向移动判断；欠冲采用 0.9 前的停顿/反向与继续补偿判断。
- 候选值在用户自己的结果中归一化，不依赖全局玩家数据库。
- 数据备份在恢复前会预览内容；只合并新记录，重复内容会跳过，设备设置默认不覆盖。

## 已知限制

- VALORANT（yaw 0.07）与 CS2 默认 `m_yaw 0.022` 按 hip-fire cm/360 换算，并优先请求 Pointer Lock 原始鼠标增量。
- 未校准时，训练增益按 `eDPI = DPI × 游戏灵敏度`、以 800 DPI 为浏览器参考值缩放；修改 DPI 会直接改变准心速度。
- 完成设备匹配后，实测的浏览器单位到鼠标计数换算会取代 eDPI 估算倍率。cm/360 可以一一对应，但浏览器与原生游戏的输入调度和渲染链路不同，因此不宣称延迟或像素级完全相同。
- 浏览器、操作系统、显示器、鼠标回报率与系统加速度都会影响结果。
- 绝对反应时间只适合同一设备、同一浏览器内的相对比较。
- 灵敏度推荐是统计建议，不是医学或专业电竞诊断，需要多轮复测。
- Free Music Aim 支持粘贴 YouTube 视频/歌单链接或选择本地音频；音乐选择和点击统计不参与正式反应测试或灵敏度推荐。
- YouTube 仅在用户主动加载链接后连接第三方服务；本地音乐通过临时对象地址播放，不上传、不持久化。
- MVP 不使用真实玩家大数据模型或大模型 API。
- 过冲、欠冲与修正次数采用可解释的简化算法，不能替代高频原始输入设备测量。
- Safari 与 Firefox 不在 MVP 正式验收范围；移动端只能浏览，不能训练。
- 应用不包含游戏角色、地图、Logo、音乐、枪声或其他官方游戏素材。
- 自由练习中的“训练时长”目前只显示计划值，不会自动结束训练。
- 推荐报告的“代表性轨迹”目前是静态示意图，不是从真实会话中选择的轨迹。
- 当前没有自然语言 Agent、TrainingPreset、英雄主题、准星代码导入、VALDB 集成或瞄点视频检索。
- 自动化测试会模拟 Pointer Lock、全屏和媒体播放；真实鼠标、Chrome/Edge 权限与 YouTube 可嵌入性仍需人工验证。

## 部署

推送到 `main` 或 `master` 后，GitHub Actions 会依次执行 lint、typecheck、unit test、build 与 Playwright E2E，然后把 `dist` 发布到 GitHub Pages。构建会复制 `index.html` 为 `404.html`，支持 SPA 深层链接。

## 后续方向

动态难度、移动目标、跟踪训练、疲劳控制、更多经过验证的游戏换算配置、可选云同步与自然语言 AI 教练只会在 MVP 稳定后考虑。

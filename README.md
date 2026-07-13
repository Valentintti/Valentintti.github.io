# TT Aiming

网页端 FPS 灵敏度校准与原创几何点球训练助手。应用通过 Canvas 2D、Pointer Lock 和本机稳健统计，在候选相对倍率之间进行盲测，并输出可解释的灵敏度建议。

## 功能

- 2 个热身目标 + 30 个计分目标的标准挑战
- 鼠标轨迹、点击误差、反应时间、总时间与轨迹效率
- 基础过冲、欠冲、修正次数和异常值识别
- 156 球 Sensitivity Lab：基线、广域、局部、两轮 A/B 盲测
- 候选对比、雷达图、落点图、代表性轨迹与规则教练
- IndexedDB 本地历史、趋势与通俗的数据备份/恢复
- 可配置自由练习与原创 Web Audio 节拍训练

## 本地运行

要求 Node.js 22 与 pnpm。

```bash
pnpm install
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
- Rhythm Click 提供多目标自由点击与四种原创 Web Audio 音乐，不参与正式反应测试或灵敏度推荐。
- MVP 不使用真实玩家大数据模型或大模型 API。
- 过冲、欠冲与修正次数采用可解释的简化算法，不能替代高频原始输入设备测量。
- Safari 与 Firefox 不在 MVP 正式验收范围；移动端只能浏览，不能训练。
- 应用不包含游戏角色、地图、Logo、音乐、枪声或其他官方游戏素材。

## 部署

推送到 `main` 或 `master` 后，GitHub Actions 会依次执行 lint、typecheck、unit test、build 与 Playwright E2E，然后把 `dist` 发布到 GitHub Pages。构建会复制 `index.html` 为 `404.html`，支持 SPA 深层链接。

## 后续方向

动态难度、移动目标、跟踪训练、疲劳控制、更多经过验证的游戏换算配置、可选云同步与自然语言 AI 教练只会在 MVP 稳定后考虑。

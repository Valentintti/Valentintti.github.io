# TT Aiming 项目交接审计

审计日期：2026-07-13

审计基线：本地提交 `9b1f701`（`Personalize home calibration and music training`）

审计范围：README、依赖与锁文件、构建/TypeScript/测试配置、`src`、`public`、`tests`、Git 状态与最近提交。

本文件只描述当前仓库中已经存在的代码。没有把规划中的 Agent、英雄主题或其他设想写成已实现功能。

## 仓库、分支与部署地址

| 项目               | 当前值                                                                                    |
| ------------------ | ----------------------------------------------------------------------------------------- |
| GitHub 仓库        | [Valentintti/Valentintti.github.io](https://github.com/Valentintti/Valentintti.github.io) |
| 远程部署分支       | `main`                                                                                    |
| 本次交接审计分支   | `codex/publish-edpi-20260713`                                                             |
| 网站部署地址       | [https://valentintti.github.io/](https://valentintti.github.io/)                          |
| 审计时远端应用提交 | `55c22a74672e6b4828bfc753629177ab1ef414b8`                                                |

截图在 2026-07-13 使用当前已通过 `pnpm build` 的生产预览生成。GitHub Pages 在线连接在截图工具中超时，因此截图来源标注为本地生产预览；页面代码和构建资源与审计时已部署应用一致。

### 首页

![TT Aiming 首页](docs/screenshots/home.png)

### 训练页

训练页截图选用 Free Music Aim，用于同时展示训练目标区域、实时统计和音乐侧栏。

![TT Aiming 训练页](docs/screenshots/training.png)

### 报告页

报告页使用公开演示路径 `/report/demo`，内容是明确标注用途的模拟报告，不是用户真实训练结果。

![TT Aiming 报告页](docs/screenshots/report.png)

## 1. 当前产品定位

TT Aiming 是一个中文优先、桌面浏览器优先的 FPS 点球训练和灵敏度相对评估工具。核心定位是：

- 在浏览器中用 Canvas 2D、Fullscreen 和 Pointer Lock 运行点球训练。
- 接收 VALORANT 或 CS2 的 DPI、游戏内灵敏度、分辨率和显示模式。
- 采集每个目标期间的鼠标增量、投影坐标、时间与点击结果。
- 用本机候选组之间的稳健统计、评分和两轮 A/B 盲测生成可解释建议。
- 默认把设置、完整会话、轨迹和报告留在当前浏览器，不依赖账号或后端。

它不是原生游戏输入模拟器，也不承诺浏览器与 VALORANT、CS2 或 Aimlabs 在延迟、输入调度和像素表现上完全一致。

## 2. 用户完整操作流程

### 标准测评流程

1. 用户进入 `/`。应用先等待 IndexedDB hydration；没有配置时显示明确标注的演示卡，有配置时显示真实游戏、灵敏度、eDPI、cm/360 和同游戏最新报告。
2. 用户进入 `/setup`，选择 VALORANT 或 CS2，填写 DPI、游戏内灵敏度，选择分辨率和 CS2 显示模式，并确认浏览器缩放为 100%。
3. 用户可选进入 `/calibrate`：先在游戏中测量 180° 物理移动距离，再在 Pointer Lock 中完成左右两遍移动，系统计算浏览器输入单位到设备计数的补偿系数。
4. 用户进入 `/modes` 选择训练模式。
5. 30 球挑战在 `/train/challenge` 运行 2 个热身目标和 30 个计分目标。开始时请求原始 Pointer Lock 和全屏。
6. 训练期间鼠标移动控制屏幕准星；目标保持固定。点击、超时、Esc、失焦或 Pointer Lock 丢失会结束或作废当前 trial。
7. 会话结束后写入 Zustand 和 IndexedDB，并跳转 `/result/:sessionId` 显示本局指标。
8. 用户可在 `/history` 查看趋势、会话和报告，删除会话、清空数据，或下载/恢复本地备份。

### Sensitivity Lab 流程

1. `/train/sensitivity` 固定运行 13 组，每组 2 个热身目标和 10 个计分目标，共 156 个目标。
2. 组序为当前值基线、5 个广域候选、3 个局部候选、两轮各 2 组 A/B。
3. 候选倍率在训练 UI 中隐藏；每组结束进入休息页。
4. 完成后聚合 candidate metrics，执行相对归一化评分、A/B 判断和疲劳判断。
5. 生成 `LabReport`，写入 IndexedDB，并跳转 `/report/:labId`。

### 非正式训练流程

- `/train/free`：配置目标数量、半径、背景、十字/点准星和 HUD 后进入 Canvas 点球。
- `/train/rhythm`：加载 YouTube 视频/歌单或本地音频，在 16 个 DOM 目标间自由点击，统计命中、总点击、命中率、连击、每分钟命中和时长。该数据不写入正式 Session 或推荐报告。

## 3. 已实现的页面和路由

| 路由                 | 页面              | 当前职责                                              |
| -------------------- | ----------------- | ----------------------------------------------------- |
| `/`                  | `HomePage`        | 真实本地配置/最近报告、演示数据、主要入口             |
| `/setup`             | `SetupPage`       | 游戏、DPI、灵敏度、分辨率、设备参数与校准入口         |
| `/modes`             | `ModesPage`       | 自由练习、30 球、Sensitivity Lab、Free Music Aim 入口 |
| `/train/:mode`       | `TrainingPage`    | 按 `free/challenge/sensitivity/rhythm` 分发训练组件   |
| `/result/:sessionId` | `ResultPage`      | 单局质量、命中率、误差、时间、效率、过冲/欠冲         |
| `/report/:labId`     | `ReportPage`      | Lab 推荐、候选表、雷达图、落点、证据和建议训练        |
| `/report/demo`       | `ReportPage`      | 使用 `demoReport` 的验收演示路径                      |
| `/history`           | `HistoryPage`     | 趋势、历史列表、删除、清空、备份和恢复                |
| `/settings`          | `SettingsPage`    | 浏览器支持、减少动画、音乐默认音量、隐私和限制        |
| `/calibrate`         | `CalibrationPage` | 两遍物理距离输入校准                                  |
| `*`                  | `NotFoundPage`    | 404 回退                                              |

所有页面通过 `createBrowserRouter` 懒加载，使用 `AppLayout` 统一导航和 hydration，使用 `AppError` 作为路由错误边界。

## 4. 已经完成的功能

- VALORANT、CS2 原始游戏灵敏度输入，eDPI、cm/360 和跨游戏等效值展示。
- 分辨率下拉选择；CS2 原生宽屏、4:3 拉伸和 4:3 黑边投影。
- 原始 Pointer Lock 请求，失败于 `NotSupportedError` 时回退兼容输入。
- 可选双向物理距离校准，校准与 DPI、浏览器 UA、原始/兼容输入模式绑定。
- HiDPI Canvas、全屏、移动准星、目标生成、点击和超时判定。
- seeded RNG、HUD 避让、目标半径和最小目标间距。
- 2 热身 + 30 计分挑战；13 组、156 目标的 Sensitivity Lab。
- 每个 trial 的 `movementX/Y`、投影 `x/y`、`yaw/pitch`、时间和点击结果采集。
- 反应时间、瞄准时间、总时间、标准化误差、路径效率、过冲、欠冲和修正次数。
- median、MAD、IQR、候选内 0–100 归一化、战术/通用评分权重、A/B 和疲劳逻辑。
- 单局结果、Lab 候选表、雷达图、落点图、历史趋势。
- localStorage 设置、IndexedDB 会话/报告、v1/v2 备份读取与 v2 备份写出。
- YouTube IFrame 和本地 Object URL 音乐播放适配器，以及自由音乐点击统计。
- 桌面宽度限制提示、错误恢复、减少动画设置和 GitHub Pages SPA 404 回退。

## 5. 部分完成或占位的功能

- 自由练习的“训练时长”只显示计划值，没有定时结束；“命中后目标重生”实际通过目标总数近似表达。
- `generic` 游戏 profile、类型和评分权重存在，但设置页只允许选择 VALORANT 和 CS2。
- `CoachProvider`/`RuleBasedCoachProvider` 已定义规则教练接口，但 `ReportPage` 只触发 Promise 后丢弃结果，页面文案仍由重复的内联条件生成。
- 报告的“代表性轨迹”是固定 SVG 示例，不从真实 trial 中选取。
- 非演示报告在缺少已加载会话落点时会使用固定 fallback 点，UI 没有标注这些点是示意数据。
- 首页和 `/report/demo` 有明确演示报告，但它不代表真实用户结果。
- 历史页可以删除单条会话，但没有单条报告删除按钮；store 中已有 `removeReport`。
- 准星只支持代码内置的十字和中心点；没有尺寸、颜色、描边或游戏准星代码解析。
- `SessionClock` 类存在但训练引擎没有使用。

## 6. 未实现的功能

- 自然语言 Agent 提问框、提示词快捷标签、TrainingPreset 和训练方案确认卡。
- Agent 驱动的训练参数生成或“本局备战”。
- 跟枪/移动目标训练。
- 英雄技能目标、英雄主题、小球皮肤、连杀系统。
- 开枪声、命中声和其他训练音效。
- VALDB 外部入口或数据集成。
- VALORANT/CS2 准星代码导入。
- 瞄点视频搜索或视频检索。
- 账号、云同步、后端、排行榜和真实玩家大数据模型。

## 7. 技术栈和目录结构

### 技术栈

- React 19.2.7、React DOM 19.2.7。
- React Router DOM 7.18.1。
- TypeScript 5.9.3，`strict: true`，ES2022，Bundler module resolution。
- Vite 8.1.4、`@vitejs/plugin-react` 6.0.3。
- Zustand 5.0.14。
- Recharts 3.9.2。
- Zod 4.4.3。
- ESLint 9、Prettier 3、Vitest 4、Testing Library、Playwright 1.61.1。
- 浏览器原生 Canvas 2D、Pointer Lock、Fullscreen、IndexedDB、localStorage、HTMLMediaElement 和 YouTube IFrame API。

`package.json` 多个依赖使用 `latest`，但 `pnpm-lock.yaml` 当前锁定上述版本。锁文件格式为 9.0。

### 目录结构

```text
src/
  analytics/   轨迹、稳健统计、聚合、候选评分与推荐
  app/         React Router 配置
  coach/       规则教练接口与实现
  components/  布局与训练组件
  data/        演示报告
  engine/      TrainingEngine、投影、目标生成、输入校准、Pointer Lock
  media/       YouTube 与本地音乐播放器适配器
  pages/       页面组件
  profiles/    游戏 yaw、FOV、换算和评分权重
  storage/     IndexedDB 与备份/恢复
  store/       Zustand 全局状态
  styles/      全局视觉样式
  tests/       Vitest 公共 setup
  types/       配置、会话、指标和报告类型
public/        robots.txt 与社交预览图 og.png
tests/e2e/     Playwright MVP 流程
scripts/       GitHub Pages SPA 404 回退脚本
.github/       CI 与 Pages 部署 workflow
```

## 8. 核心组件及职责

- `AppLayout`：全局导航、页脚和首次 IndexedDB hydration。
- `SetupPage`：Zod 表单验证、游戏 profile、分辨率/显示模式和配置保存。
- `CalibrationPage`：采集左右两遍 Pointer Lock 输入，计算并保存校准系数。
- `TrainingPage`：训练模式路由分发和移动端阻止提示。
- `TrainingCanvas`：Canvas 生命周期、RAF 绘制、浏览器事件、全屏/Pointer Lock、引擎桥接和会话保存。
- `TrainingEngine`：目标/trial 状态机、角度增益、准星位置、轨迹采样、命中和 Session 输出。
- `TargetSpawner`：可复现目标类别、位置、半径、超时、HUD 避让和最小距离。
- `GameProjection`：FOV、4:3 viewport、角度与屏幕坐标双向投影。
- `SensitivityLab`：13 组流程、候选生成、A/B 排序、报告创建。
- `analytics/*`：纯函数指标、稳健统计和推荐。
- `HistoryPage`/`storage/*`：浏览器本地持久化、趋势和备份恢复。
- `RhythmClick`/`MusicPlayerAdapter`：自由音乐点球和播放器资源释放。

## 9. 训练引擎的数据流

```text
UserConfig
  -> TrainingCanvas 创建 TrainingEngine
  -> 请求 Pointer Lock / Fullscreen
  -> 选择 calibration factor 或 eDPI estimate
  -> mousemove(movementX, movementY)
  -> TrainingEngine.move
  -> virtual camera yaw/pitch
  -> perspective projection
  -> moving crosshair x/y + PointerSample[]
  -> mousedown / timeout / interruption
  -> Trial
  -> Session
  -> Zustand + IndexedDB
```

高频数据保留在 `TrainingEngine` 实例和 React ref 中；React state 只更新 HUD 的低频摘要。Canvas 每帧直接读取 `engine.snapshot()` 绘制目标和准星。

## 10. 从鼠标输入到结果报告的计算流程

1. `requestTrainingPointerLock` 先请求 `{ unadjustedMovement: true }`，不支持时回退普通 Pointer Lock。
2. `runtimeInputFactor` 使用有效的 v2 校准系数；否则使用 `dpi / 800` 的 eDPI 估算因子。
3. 每个移动单位的角度增益为：`sensitivity × yaw × inputFactor × candidateMultiplier`。
4. 水平输入增加 yaw；垂直输入反向改变 pitch。角度被限制在当前投影视口边界。
5. 角度通过 FOV 透视投影为屏幕上的移动准星坐标；目标在当前 trial 内保持固定。
6. 累计投影位移达到 4px 时记录 `firstMovementAt`。每个样本保存时间、原始增量、投影坐标和 yaw/pitch。
7. 点击时比较准星和目标投影位置；保存距离、目标半径归一化误差和角误差。
8. `analyzeTrial` 对坐标做三点滑动平滑，再计算反应/瞄准/总时间、路径效率、过冲、欠冲和修正次数。
9. `aggregateCandidate` 排除已有 `excludedReason` 的 trial，并用 total time 的 MAD 标记集合过滤候选统计。
10. 单局使用 `sessionSummary`；Lab 使用 `scoreCandidates`、`abPass`、`detectFatigue` 和 `buildRecommendation` 生成报告。

注意：当前分析函数实际使用投影 `x/y`，没有使用已保存的 yaw/pitch 做角度轨迹分析；跨 FOV/分辨率的完全可比性仍有限。

## 11. 当前灵敏度模拟与推荐方法

### 输入和投影

- VALORANT：yaw `0.07°/count`，固定水平 FOV 103°。
- CS2：默认 `m_yaw 0.022°/count`，4:3 基准水平 FOV 90°；原生宽屏使用 Hor+，16:9 约 106.26°。
- `cm/360 = 914.4 / (DPI × sensitivity × yaw)`。
- `eDPI = DPI × sensitivity`，只用于用户展示和未校准时相对 800 DPI 的浏览器输入估算。
- 4:3 拉伸改变显示投影，不改变 yaw、cm/360 或推荐灵敏度。

### Lab 和评分

- 广域倍率：0.80、0.90、1.00、1.10、1.20。
- 局部倍率：围绕广域最优值的 ±0.05，限制在 0.75–1.25。
- 子分：Accuracy、Speed、Control、Stability，各自在本次候选范围中缩放为 0–100。
- Tactical 权重：35/25/25/15；Generic 权重：30/30/25/15。
- 推荐区间包含相邻 0.05、综合分差不超过 3、Accuracy 不低于最佳 2 分的候选。
- A/B 要求推荐综合分提升至少 5%、至少三个子分不劣于当前值 2 分、Accuracy 不下降超过 2 分、两轮赢家一致，且双方有效样本至少 10。
- 疲劳判断比较前后各约三分之一候选的时间和误差，恶化超过 15% 时拒绝正式调整。

当前推荐完全基于用户自己的候选结果，没有全局玩家数据库。`recommendedGameSensitivity` 当前固定舍入到 3 位小数，即使 CS2 profile 显示 6 位精度，这是一项已知不一致。

## 12. 当前 Agent 的输入和输出

仓库没有自然语言 Agent、聊天框、提示词、快捷标签或 `TrainingPreset`。

最接近 Agent 的代码是规则教练：

- 输入：`CoachInput { candidate: CandidateMetrics }`。
- 输出：`Promise<CoachOutput>`，包含 `title`、`summary` 和 `drills: string[]`。
- 实现：`RuleBasedCoachProvider` 根据过冲率、欠冲率和路径效率选择固定文案。
- 实际接入状态：`ReportPage` 调用了 `generateSummary`，但没有 await 或保存结果；返回值被丢弃。页面可见建议由另一套内联条件生成。

因此当前 Agent 到训练方案的真实流程是“未实现”，规则 Coach 也没有生成可执行的训练 preset。

## 13. 准星导入和渲染方式

- 没有准星代码导入、解析或持久化。
- `FreePractice` 只提供 `cross` 和 `dot` 两种内置枚举。
- `TrainingCanvas` 使用 Canvas 2D 在移动准星位置直接绘制 26px 十字线或半径 3px 的点。
- 深色/浅色训练背景只改变准星颜色。
- 校准页的可见准心是 CSS 元素，按采集进度沿轨道移动。
- 首页另有纯装饰 CSS 准星，不参与训练。

## 14. 英雄主题、小球皮肤和音效的实现状态

- 英雄主题：未实现。
- 英雄技能目标：未实现。
- 小球皮肤：未实现资源系统；Canvas 目标是固定青色几何圆，音乐目标使用 CSS hue 随机色。
- 开枪/命中音效：未实现。
- 音乐：已实现 YouTube IFrame 和本地音频；`soundEnabled` 只决定音乐页初始音量是 70 还是 0。
- 资源：`public` 只有 `og.png` 和 `robots.txt`，没有游戏角色、私有图片或打包音频。

## 15. 当前数据存储方式

- localStorage：`tt-aiming:user-config:v2`、兼容读取 `v1`，以及 `tt-aiming:settings:v1`。
- IndexedDB：数据库 `tt-aiming`、版本 1，object store 为 `sessions` 和 `reports`，keyPath 都是 `id`。
- Session/Report schema：当前写入 v2，备份读取 v1/v2。
- 备份：JSON 信封包含版本、应用版本、导出时间、设置、配置、会话和报告；UI 使用“数据备份/恢复”通俗文案。
- 恢复：先 Zod 校验和预览，按 ID 合并，重复跳过，设备设置默认不覆盖。
- 音乐：本地音频只使用临时 Object URL，离开或换歌时 revoke；不写入 IndexedDB。YouTube 选择和音乐点击统计也不持久化。
- 后端/云：不存在。

## 16. 测试覆盖

审计实际运行结果：

| 检查             | 结果 | 说明                                                                          |
| ---------------- | ---- | ----------------------------------------------------------------------------- |
| `pnpm lint`      | 通过 | ESLint + Prettier；首次因终端 PATH 找不到 `node` 失败，加入工作区 Node 后通过 |
| `pnpm typecheck` | 通过 | `tsc --noEmit`                                                                |
| `pnpm test`      | 通过 | 15 个文件、78 项 Vitest/Testing Library 测试                                  |
| `pnpm test:e2e`  | 通过 | Chromium 11 项 Playwright 测试                                                |
| `pnpm build`     | 通过 | TypeScript、Vite build、SPA `404.html` 均成功                                 |

覆盖内容包括几何/轨迹、稳健统计、评分、profile、投影、校准、Pointer Lock、TrainingEngine、备份、首页/设置/历史/校准组件、音乐 URL/适配器与主要 E2E 流程。

未覆盖或仅模拟的部分：

- 没有 coverage 命令、覆盖率报告或阈值。
- E2E 模拟 Pointer Lock、Fullscreen、媒体播放和 YouTube API，不验证真实硬件输入或浏览器权限弹窗。
- 没有 Edge 项目、Firefox/Safari 项目、视觉回归、性能、内存或长会话存储测试。
- 没有完整自动跑完 156 目标真实 Lab 的 E2E。

## 17. 部署方法

`.github/workflows/deploy.yml` 在推送到 `main` 或 `master` 时：

1. 使用 Ubuntu、Node.js 22、pnpm 10。
2. 执行 frozen lockfile install。
3. 执行 lint、typecheck、unit test、build。
4. 安装 Chromium 并执行 Playwright E2E。
5. 上传 `dist` 并部署 GitHub Pages。

`scripts/create-spa-fallback.mjs` 把 `dist/index.html` 复制为 `dist/404.html`。当前配置远程仓库为 `https://github.com/Valentintti/Valentintti.github.io.git`。

审计时本地 `origin/main` 引用停留在 `f61c12f`，而 GitHub API 返回真实远端 `main` 为 `55c22a7`。两者的应用文件树与本地 `9b1f701` 相同，但提交 ID 不同。后续推送前必须先 fetch 并显式处理历史，不得 force push。

## 18. 已知问题

1. 自由练习 duration 状态没有进入引擎，训练不会按 30/60/120 秒自动结束。
2. 代表性轨迹是静态示意；落点数据缺失时会显示未标注的固定 fallback 数据。
3. 规则 Coach 的返回值被丢弃，页面显示的是重复硬编码逻辑。
4. Sensitivity Lab 每组使用 `seed = 800 + index`，候选之间不是相同目标序列。
5. 基线和广域都包含 1.00 倍率，后续 `combine` 会让 1.00 候选比其他候选拥有更多样本；局部候选也可能继续累积不等量样本。
6. 聚合时先过滤没有 total time 的记录，再把 outlier index 应用于原 metrics 数组，缺失时间时可能出现索引错位。
7. MAD 异常值在聚合时被直接从 valid 集合过滤，没有写回 trial 的 `excludedReason`，报告也不展示异常标记。
8. 三点平滑存在，但规格曾描述的“小于 2px 抖动忽略”没有独立实现。
9. 轨迹分析仍基于投影像素 `x/y`，没有使用角度字段统一不同 FOV/分辨率。
10. CS2 推荐值内部固定保留 3 位小数，与 profile 的 6 位显示精度不一致。
11. `Session.createdAt` 在 `finish()` 时生成，和 `completedAt` 几乎相同，不是真实会话开始时间。
12. Sensitivity Lab 的 Session 会被 `TrainingCanvas` 和 `SensitivityLab.complete` 各调用一次 `addSession`；ID 去重可避免列表重复，但会发生重复 IndexedDB put。
13. `package.json` 大量使用 `latest`，且没有 `engines` 或 `packageManager` 字段。
14. `.gitignore` 没有显式列出 `.env*`；当前仓库没有 `.env` 或 secret，但以后容易误提交。

## 19. 技术债

- 把 `ReportPage` 的规则建议统一到 `CoachProvider`，或删除未使用抽象。
- 用真实 session 选择代表轨迹，并明确区分真实/演示数据。
- 统一角度域轨迹分析和异常值标记语义。
- 让 Lab 各候选使用相同目标模板和等量样本。
- 将 Lab orchestration 从 React 组件中抽出为可测试状态机。
- 为 session 增加真实开始时间并消除双重持久化。
- 完成自由练习计时和更清晰的重生语义。
- 固定依赖范围，声明 Node/pnpm 版本，增加依赖升级流程。
- 增加真实浏览器权限/硬件验收说明、性能测试和覆盖率门槛。
- 在引入任何环境变量前补充 `.env*` ignore 与 `.env.example` 约定。

## 20. 最值得保留的代码

- `src/engine/GameProjection.ts`：FOV、Hor+、黑边 viewport 与角度/屏幕双向投影边界清楚，可继续作为输入模拟基座。
- `src/engine/TrainingEngine.ts`：浏览器事件之外的 trial 状态、采样和 Session 输出集中，具备确定性测试入口。
- `src/engine/PointerLockAdapter.ts` 和 `InputCalibration.ts`：原始输入回退与校准有效性判断职责单一。
- `src/analytics/*`：大部分为纯函数，容易用固定轨迹回归。
- `src/storage/exportImport.ts`：解析、预览、确认恢复分层，版本和重复数据行为明确。
- `src/media/MusicPlayerAdapter.ts`：YouTube/本地播放器通过统一接口隔离，并释放 Object URL 和播放器资源。
- `tests/e2e/mvp.spec.ts`：用浏览器适配器稳定覆盖核心流程，不把测试捷径暴露到生产 UI。

## 21. 后续升级风险

- 输入风险：浏览器 `movementX`、系统加速度、DPI、回报率和原始输入权限存在平台差异；修改增益公式前必须保留现有回归样例并做实机 A/B。
- 数据风险：Session/Report/Backup 已有 v1/v2；改字段必须继续读取旧版本并避免部分写入。
- 推荐风险：候选序列、异常值、样本数量或评分权重的微小改动会改变推荐结果，必须版本化算法并保留旧报告解释能力。
- 渲染风险：移动准星是当前明确产品行为；不要在没有产品确认时改回固定中心准星或移动目标模型。
- 权限风险：Pointer Lock 和 Fullscreen 必须由用户手势触发；路由、弹层或异步加载调整可能破坏权限调用链。
- 第三方风险：YouTube 可嵌入性、地区限制和 IFrame API 会变化；不能把商业音乐打包进仓库作为兜底。
- Git 风险：本地跟踪引用和真实远端 main 当前提交 ID 不一致。提交本审计后只能先 fetch/rebase 或创建安全分支/PR，禁止强推覆盖远端。
- 范围风险：Agent、英雄主题、准星库和视频检索都需要新的数据契约和安全边界，不应直接耦合到 `TrainingEngine`。

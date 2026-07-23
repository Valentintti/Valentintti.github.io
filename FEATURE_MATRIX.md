# TT Aiming 功能矩阵

状态仅使用：已完成、部分完成、占位、未实现、存在故障。

| 功能                | 状态     | 页面                       | 代码文件                                                                 | 当前是否可用 | 已知问题                                   |
| ------------------- | -------- | -------------------------- | ------------------------------------------------------------------------ | ------------ | ------------------------------------------ |
| 首页                | 已完成   | `/`                        | `src/pages/HomePage.tsx`                                                 | 是           | 只展示 60 秒工具箱与真实开发状态           |
| 60 秒练枪入口       | 已完成   | `/aim`                     | `FreePractice.tsx`, `quickAimPresets.ts`                                 | 是           | 正式权限仍依赖桌面浏览器                   |
| 快速热手            | 已完成   | `/aim/session?mode=warmup` | `QuickAimSessionPage.tsx`, `TrainingCanvas.tsx`                          | 是           | 固定 60 秒、30px 目标                      |
| 小目标微调          | 已完成   | `/aim/session?mode=micro`  | 同上                                                                     | 是           | 固定 60 秒、18px 目标                      |
| 大角度转火          | 已完成   | `/aim/session?mode=wide`   | 同上                                                                     | 是           | 用更大最小间距近似大角度，不是移动目标     |
| 60 秒倒计时         | 已完成   | `/aim/session`             | `SessionClock.ts`, `TrainingCanvas.tsx`                                  | 是           | Esc/失焦/锁定丢失期间暂停                  |
| 60 秒瞄点教学       | 占位     | `/lineup`                  | `FeatureStatusPage.tsx`                                                  | 否           | 没有地图、技能或教学内容                   |
| 60 秒瓦 BTI         | 占位     | `/vabti`                   | `FeatureStatusPage.tsx`                                                  | 否           | 没有题目、评分或报告                       |
| 准星中心            | 占位     | `/crosshairs`              | `FeatureStatusPage.tsx`                                                  | 否           | 基础 cross/dot 只在练枪入口可选            |
| 准星 cross/dot 渲染 | 已完成   | `/aim`, `/aim/session`     | `FreePractice.tsx`, `TrainingCanvas.tsx`                                 | 是           | 没有准星代码导入或高级参数                 |
| Canvas              | 已完成   | `/aim/session`, 高级训练   | `TrainingCanvas.tsx`                                                     | 是           | Canvas 2D + HiDPI，未做视觉回归            |
| Pointer Lock        | 已完成   | Canvas 与 `/calibrate`     | `PointerLockAdapter.ts`, `TrainingCanvas.tsx`                            | 是           | 原始输入不可用时回退兼容模式               |
| 全屏训练            | 已完成   | Canvas                     | `TrainingCanvas.tsx`                                                     | 是           | 真实权限需要 Chrome/Edge 人工验证          |
| TrainingEngine      | 已完成   | Canvas                     | `TrainingEngine.ts`                                                      | 是           | Quick Aim 只新增结束策略和目标间距参数     |
| TargetSpawner       | 已完成   | Canvas                     | `TargetSpawner.ts`                                                       | 是           | wide 仍是 seeded 几何随机目标              |
| 鼠标轨迹            | 已完成   | Canvas                     | `TrainingEngine.ts`, `training.ts`                                       | 是           | 保存增量、投影坐标与角度                   |
| 反应时间            | 已完成   | `/result/:sessionId`       | `analytics/pipeline.ts`                                                  | 是           | 只适合同设备相对比较                       |
| 点击误差            | 已完成   | 结果与报告                 | `TrainingEngine.ts`, `pipeline.ts`                                       | 是           | 既有判定未修改                             |
| 轨迹效率            | 已完成   | 结果与报告                 | `analytics/trajectory.ts`                                                | 是           | 既有投影坐标算法未修改                     |
| 过冲与欠冲          | 已完成   | 结果与报告                 | `analytics/overshoot.ts`                                                 | 是           | 可解释的简化阈值算法                       |
| 30 球挑战           | 已完成   | `/train/challenge`         | `TrainingPage.tsx`, `TrainingCanvas.tsx`                                 | 是           | 仅保留直达兼容，无主流程入口               |
| 灵敏度实验室        | 已完成   | `/train/sensitivity`       | `SensitivityLab.tsx`                                                     | 是           | 高级隐藏功能，耗时超过 60 秒               |
| A/B 盲测            | 已完成   | `/train/sensitivity`       | `SensitivityLab.tsx`, `scoring.ts`                                       | 是           | 不属于赛前主流程                           |
| 推荐报告            | 部分完成 | `/report/:labId`           | `ReportPage.tsx`, `scoring.ts`                                           | 是           | 代表轨迹仍有静态示意限制                   |
| 历史记录            | 部分完成 | `/history`                 | `HistoryPage.tsx`, `indexedDb.ts`                                        | 是           | 可单删 Session，报告单删 UI 仍不完整       |
| 数据备份与恢复      | 已完成   | `/history`                 | `exportImport.ts`, `HistoryPage.tsx`                                     | 是           | 兼容旧 soundEnabled 与旧 rhythm Session    |
| 旧音乐记录查看      | 已完成   | `/history`                 | `HistoryPage.tsx`, `training.ts`                                         | 是           | 只读兼容，音乐功能本身已删除               |
| 音乐播放            | 未实现   | 无                         | 无                                                                       | 否           | Rhythm、YouTube 与本地音频代码已删除       |
| 开枪与命中音效      | 未实现   | 无                         | 无                                                                       | 否           | 产品规划中明确移除                         |
| Agent 提问框        | 未实现   | 无                         | 无                                                                       | 否           | Agent V1 WIP 已按确认丢弃                  |
| 训练方案确认卡      | 未实现   | 无                         | 无                                                                       | 否           | 当前直接选择确定性模板                     |
| 跟枪模式            | 未实现   | 无                         | 无                                                                       | 否           | 没有持续移动目标                           |
| 英雄技能目标        | 未实现   | 无                         | 无                                                                       | 否           | 不使用官方角色或技能素材                   |
| 准星代码导入        | 未实现   | 无                         | 无                                                                       | 否           | 没有 VALORANT/CS2 准星 parser              |
| VALDB 外部入口      | 未实现   | 无                         | 无                                                                       | 否           | 没有外部数据连接                           |
| 测试和部署          | 已完成   | 不适用                     | `vite.config.ts`, `playwright.config.ts`, `.github/workflows/deploy.yml` | 是           | E2E 模拟浏览器硬件 API，真实权限需人工验证 |

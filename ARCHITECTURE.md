# TT Aiming 当前架构

本文只绘制仓库中真实存在的调用关系。灰色虚线节点表示审计要求中提到、但当前没有实现的能力。

## 1. 页面路由

```mermaid
flowchart TD
    Entry["src/main.tsx<br/>RouterProvider"] --> Router["createBrowserRouter"]
    Router --> Layout["AppLayout<br/>导航 / hydration / Outlet"]
    Router -. errorElement .-> Error["AppError"]
    Layout --> Home["/ · HomePage"]
    Layout --> Setup["/setup · SetupPage"]
    Layout --> Modes["/modes · ModesPage"]
    Layout --> Train["/train/:mode · TrainingPage"]
    Layout --> Result["/result/:sessionId · ResultPage"]
    Layout --> Report["/report/:labId · ReportPage"]
    Layout --> History["/history · HistoryPage"]
    Layout --> Settings["/settings · SettingsPage"]
    Layout --> Calibrate["/calibrate · CalibrationPage"]
    Layout --> NotFound["* · NotFoundPage"]

    Train --> Free["free · FreePractice"]
    Train --> Challenge["challenge · TrainingCanvas"]
    Train --> Lab["sensitivity · SensitivityLab"]
    Train --> Music["rhythm · RhythmClick"]
```

## 2. 主要组件关系

```mermaid
flowchart LR
    Store["Zustand appStore"] --> HomePage
    Store --> SetupPage
    Store --> TrainingPage
    Store --> ResultPage
    Store --> ReportPage
    Store --> HistoryPage
    Store --> SettingsPage
    Store --> CalibrationPage

    TrainingPage --> FreePractice
    TrainingPage --> SensitivityLab
    TrainingPage --> RhythmClick
    TrainingPage --> TrainingCanvas
    FreePractice --> TrainingCanvas
    SensitivityLab --> TrainingCanvas

    TrainingCanvas --> PointerLockAdapter
    TrainingCanvas --> TrainingEngine
    TrainingCanvas --> GameProjection
    TrainingEngine --> TargetSpawner
    TrainingEngine --> GameProjection

    ResultPage --> Analytics["analytics/pipeline"]
    SensitivityLab --> Analytics
    SensitivityLab --> Scoring["analytics/scoring"]
    ReportPage --> Recharts
    HistoryPage --> Recharts
    HistoryPage --> Backup["storage/exportImport"]
```

## 3. 训练数据流

```mermaid
sequenceDiagram
    actor User as 用户
    participant TC as TrainingCanvas
    participant PL as PointerLockAdapter
    participant E as TrainingEngine
    participant A as analytics
    participant S as Zustand
    participant DB as IndexedDB

    User->>TC: 点击开始训练
    TC->>PL: requestPointerLock(unadjustedMovement)
    PL-->>TC: raw 或 compatibility
    TC->>E: setInputMode + start/resume
    loop 每次 mousemove
        User->>TC: movementX / movementY
        TC->>E: move(dx, dy, timestamp)
        E->>E: angle gain -> camera -> projection
        E->>E: 追加 PointerSample
    end
    User->>TC: mousedown
    TC->>E: click()
    E->>E: 命中判定并完成 Trial
    E-->>TC: finished snapshot
    TC->>E: finish()
    E-->>TC: Session v2
    TC->>S: addSession
    S->>DB: putSession
    S-->>A: Session.trials
    A-->>User: Result 或 LabReport
```

失焦、Esc 或 Pointer Lock 丢失会调用 `pause(reason)`，当前目标被写成带 `excludedReason` 的 trial；恢复后生成新目标。

## 4. 鼠标输入到推荐报告

```mermaid
flowchart TD
    Config["UserConfig<br/>DPI / sensitivity / profile / displayMode"] --> Factor{"校准是否匹配<br/>DPI + UA + raw mode"}
    Factor -->|是| Calibrated["inputCalibration.factor"]
    Factor -->|否| Estimate["DPI / 800<br/>eDPI estimate"]
    Calibrated --> Gain["angularGain"]
    Estimate --> Gain
    Gain --> Move["movement × sensitivity × yaw × factor × candidate"]
    Move --> Camera["virtual yaw / pitch"]
    Camera --> Projection["GameProjection<br/>FOV + aspect + viewport"]
    Projection --> Samples["PointerSample[]<br/>x/y + yaw/pitch + time"]
    Samples --> Trial["Trial<br/>click / normalized error / exclusion"]
    Trial --> Analyze["smoothSamples + analyzeTrial"]
    Analyze --> Metrics["reaction / aim / total time<br/>path / overshoot / undershoot / corrections"]
    Metrics --> Aggregate["aggregateCandidate<br/>median + MAD filtering"]
    Aggregate --> Scores["Accuracy / Speed / Control / Stability"]
    Scores --> AB["abPass + detectFatigue"]
    AB --> Recommendation["SensitivityRecommendation"]
    Recommendation --> LabReport["LabReport -> IndexedDB -> ReportPage"]
```

## 5. Agent 到 TrainingPreset 的真实状态

```mermaid
flowchart LR
    Candidate["CandidateMetrics"] --> Provider["RuleBasedCoachProvider.generateSummary"]
    Provider --> Output["Promise&lt;CoachOutput&gt;<br/>title / summary / drills"]
    Output -.->|当前返回值被丢弃| Report["ReportPage 内联规则文案"]

    Prompt["Agent 提问框"]:::missing -.->|未实现| Agent["自然语言 Agent"]:::missing
    Agent -.->|未实现| Preset["TrainingPreset"]:::missing
    Preset -.->|未实现| Confirm["训练方案确认卡"]:::missing
    Confirm -.->|未实现| Training["TrainingPage"]

    classDef missing fill:#242833,stroke:#747b8c,color:#c3c7d1,stroke-dasharray:5 5;
```

当前没有从用户自然语言到训练参数的执行路径，也没有 `TrainingPreset` 类型。规则 Coach 不应被描述为 AI Agent。

## 6. 准星和主题资源加载流程

```mermaid
flowchart TD
    FreeConfig["FreePractice 本地 state"] --> Choice{"crosshair"}
    Choice --> Cross["cross"]
    Choice --> Dot["dot"]
    Cross --> Canvas["TrainingCanvas Canvas 2D"]
    Dot --> Canvas
    Canvas --> Position["virtual camera 投影出的移动准星位置"]
    Position --> Draw["stroke 十字或 fill 圆点"]

    GlobalCSS["src/styles/global.css<br/>固定设计 token"] --> UI["页面和 HUD"]
    Target["TargetSpawner 几何目标"] --> Canvas
    OG["public/og.png"] --> Social["社交预览元数据"]

    Import["准星代码导入"]:::missing -.->|未实现| Choice
    HeroTheme["英雄主题资源"]:::missing -.->|未实现| UI
    BallSkin["小球皮肤资源"]:::missing -.->|未实现| Target

    classDef missing fill:#242833,stroke:#747b8c,color:#c3c7d1,stroke-dasharray:5 5;
```

训练中没有外部准星、英雄或皮肤资源加载。校准页面的可见准心由 CSS 单独绘制，不经过 Canvas 准星选择。

## 7. 音频系统

```mermaid
flowchart TD
    Rhythm["RhythmClick"] --> Source{"音乐来源"}
    Source -->|YouTube URL| Parse["parseYouTubeSource"]
    Parse --> YT["YouTubeMusicPlayer"]
    YT --> API["主动加载 YouTube IFrame API"]
    API --> Frame["youtube-nocookie.com 可见播放器"]

    Source -->|本地 File| Local["LocalMusicPlayer"]
    Local --> URL["URL.createObjectURL"]
    URL --> Audio["HTMLAudioElement controls"]

    YT --> Adapter["MusicPlayerAdapter<br/>load/play/pause/volume/destroy"]
    Local --> Adapter
    Adapter --> Stats["组件内临时统计<br/>hits / attempts / combo / HPM / time"]
    Adapter --> Cleanup["换歌/卸载时 destroy<br/>本地 URL revoke"]

    SFX["开枪/命中音效"]:::missing -.->|未实现| Rhythm
    classDef missing fill:#242833,stroke:#747b8c,color:#c3c7d1,stroke-dasharray:5 5;
```

## 8. 本地存储关系

```mermaid
flowchart LR
    Store["Zustand appStore"] --> LS["localStorage"]
    LS --> Config["tt-aiming:user-config:v2<br/>兼容读取 v1"]
    LS --> Settings["tt-aiming:settings:v1"]

    Store --> IDB["IndexedDB: tt-aiming v1"]
    IDB --> Sessions["sessions store<br/>Session v1/v2"]
    IDB --> Reports["reports store<br/>LabReport v1/v2"]

    History["HistoryPage"] --> Export["createBackup / downloadBackup"]
    Sessions --> Export
    Reports --> Export
    Config --> Export
    Settings --> Export
    Export --> File["用户下载的备份文件"]

    File --> ParseBackup["parseBackup<br/>Zod + schema version"]
    ParseBackup --> Preview["previewBackup<br/>新增/重复数量"]
    Preview --> Restore["restoreBackup<br/>确认后按 ID 合并"]
    Restore --> IDB
    Restore -.->|用户勾选后| LS

    Backend["账号 / 后端 / 云同步"]:::missing -.->|不存在| Store
    classDef missing fill:#242833,stroke:#747b8c,color:#c3c7d1,stroke-dasharray:5 5;
```

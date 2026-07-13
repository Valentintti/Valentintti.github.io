# TT Aiming 当前架构

下图只描述第一阶段仓库中真实存在的结构；虚线为明确占位或高级隐藏功能。

## 页面路由

```mermaid
flowchart TD
    Main["main.tsx / RouterProvider"] --> Router["createBrowserRouter"]
    Router --> Layout["AppLayout / hydration / Outlet"]
    Layout --> Home["/ · 60 秒工具箱首页"]
    Layout --> Aim["/aim · 三个 Quick Aim 模板"]
    Layout --> Session["/aim/session · 60 秒 Canvas"]
    Layout --> Lineup["/lineup · 即将上线"]
    Layout --> Vabti["/vabti · 即将上线"]
    Layout --> Crosshairs["/crosshairs · 开发中"]
    Layout --> History["/history · 本地历史/备份"]
    Layout --> Settings["/settings · 设置/高级入口"]
    Layout --> Result["/result/:sessionId"]
    Layout -.-> Lab["/train/sensitivity · 高级隐藏"]
    Layout -.-> Challenge["/train/challenge · 旧直达"]
    Layout -.-> Report["/report/:labId · 高级报告"]
    Layout --> Setup["/setup · 游戏/设备设置"]
    Layout --> Calibrate["/calibrate · 输入校准"]
    Layout --> NotFound["* · 404"]
    Legacy["/modes, /train/free"] -->|replace| Aim
```

## 主要组件与 60 秒数据流

```mermaid
flowchart LR
    HomePage --> FreePractice["FreePractice / 模板选择"]
    FreePractice --> Preset["QuickAimPreset"]
    Preset --> QuickPage["QuickAimSessionPage"]
    QuickPage --> Canvas["TrainingCanvas"]
    Canvas --> PL["PointerLockAdapter"]
    Canvas --> Clock["SessionClock"]
    Canvas --> Engine["TrainingEngine"]
    Engine --> Spawner["TargetSpawner"]
    Engine --> Projection["GameProjection"]
    Engine --> Trial["Trial[] / PointerSample[]"]
    Clock -->|60 秒归零| Finish["engine.finish()"]
    Finish --> Session["Session v2 / mode free"]
    Session --> Store["Zustand appStore"]
    Store --> IDB["IndexedDB sessions"]
    Session --> ResultPage["ResultPage / analytics pipeline"]
```

```mermaid
sequenceDiagram
    actor User as 用户
    participant Canvas as TrainingCanvas
    participant Lock as PointerLockAdapter
    participant Clock as SessionClock
    participant Engine as TrainingEngine
    participant DB as IndexedDB

    User->>Canvas: 点击开始
    Canvas->>Lock: 请求 raw Pointer Lock + fullscreen
    Lock-->>Canvas: raw 或 compatibility
    Canvas->>Engine: start()
    Canvas->>Clock: resume()
    loop 未暂停且剩余时间大于 0
        User->>Engine: movementX / movementY / click
        Engine->>Engine: 投影、命中判定、PointerSample、Trial
    end
    alt Esc / 失焦 / Pointer Lock 丢失
        Canvas->>Engine: pause(reason)
        Canvas->>Clock: pause()
        User->>Canvas: 点击继续
        Canvas->>Clock: resume()
    end
    Clock-->>Canvas: 00
    Canvas->>Engine: finish()，丢弃活跃目标
    Engine-->>Canvas: Session
    Canvas->>DB: 保存 Session
    Canvas->>Canvas: 退出 Pointer Lock / fullscreen
    Canvas-->>User: /result/:sessionId
```

## 输入到结果指标

```mermaid
flowchart TD
    Input["movementX/Y"] --> Gain["既有 angularGain / 校准因子"]
    Gain --> Camera["virtual yaw/pitch"]
    Camera --> Projection["FOV + viewport 投影"]
    Projection --> Samples["PointerSample[]"]
    Click["mousedown"] --> Hit["既有命中判定"]
    Samples --> Trial
    Hit --> Trial["Trial"]
    Trial --> Pipeline["analytics pipeline"]
    Pipeline --> Metrics["反应时间 / 点击误差 / 轨迹效率 / 过冲 / 欠冲"]
    Metrics --> Result["ResultPage"]
```

本次只给 TrainingEngine 增加 `finishOnTargetCount` 和 `minTargetDistance` 控制；灵敏度、点击、轨迹和过冲/欠冲算法没有修改。

## 准星与视觉资源

```mermaid
flowchart LR
    Aim["/aim cross/dot 选择"] --> Query["crosshair query"]
    Query --> Canvas["TrainingCanvas Canvas 2D"]
    Canvas --> Cross["stroke 十字"]
    Canvas --> Dot["fill 中心点"]
    Tokens["米白 / 深黑 / 珊瑚红 CSS tokens"] --> Shell["首页 / 导航 / HUD"]
    External["官方角色 / Logo / 技能 / 音频"] -.->|未加载| Shell
```

## 音频状态

```mermaid
flowchart LR
    UI["页面与设置"] --> None["无音乐、无击杀/命中音效"]
    Old["旧 rhythm Session"] --> History["历史显示：旧版音乐训练"]
    OldBackup["旧 soundEnabled"] --> Parse["备份解析接受后丢弃"]
```

仓库不再包含 RhythmClick、YouTube IFrame、本地音频播放器或音乐 CSS。

## 本地存储

```mermaid
flowchart LR
    Store["Zustand appStore"] --> LS["localStorage"]
    LS --> Config["user-config:v2"]
    LS --> Settings["settings:v1 / reducedMotion"]
    Store --> IDB["IndexedDB tt-aiming v1"]
    IDB --> Sessions["Session v1/v2 / 包含旧 rhythm"]
    IDB --> Reports["LabReport v1/v2"]
    History --> Backup["parse / preview / restore backup"]
    Sessions --> Backup
    Reports --> Backup
    Backup --> File["用户下载的本地备份"]
    Backend["账号 / 后端 / 云同步"] -.->|不存在| Store
```

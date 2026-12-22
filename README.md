# Open ZDJ9 3D Trainer

> **开源三维内锁闭 ZDJ9 电动转辙机拆解、6.5s T1–T6 动作电流曲线联动与 287C 虚拟仪表实训平台**  
> Open-source, browser-based 3D internal-locking ZDJ9 point machine disassembly, 6.5s T1–T6 current-curve linkage, virtual 287C multimeter, and fault troubleshooting trainer powered by **Three.js**.

[![License: MIT](https://img.shields.io/badge/License-MIT-f5c662.svg)](./LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-0.172-48d8ff.svg)](https://threejs.org/)
[![Zero Heavy Deps](https://img.shields.io/badge/Runtime%20Deps-1%20(three)-64f0a8.svg)](./package.json)

---

## ✨ 核心特性 / Key Features

- **12 总成内锁闭 ZDJ9 程序化 3D 模型**：纯 Three.js 构建机壳/端子排、冲压机盖、三相电机、两级减速箱、干式摩擦联结器、滚珠丝杠与推板套、动作板速动片、内锁闭动作杆/锁块/双缺口锁闭铁、自动开闭器与 28kN 挤脱器、双表示杆与检查柱、安全开关（遮断器）及轨间**内锁闭四杆连接总成（尖端杆 + 第一连接杆 + 密贴调整杆 + 表示连接杆）**；支持合盖 / 100° 开盖 / 全拆解爆炸 / X 光透视 / 内锁闭裸层 / CAD 防重叠引线标注。
- **同构双机牵引（C+D）与延长单开道岔岔心（辙叉）**：
  - 依据现场站场布局构建 `7.5 m` 混凝土步道、道砟床与双机基坑，完整呈现直股、曲股导曲线及 **`岔心/辙叉`**（心轨尖端、左右翼轨、护轨）；
  - **C 机（第一牵引点）与 D 机（第二牵引点）共用完整 12 总成 `ZDJ9` 模型、同方向安装**，D 机位于 C 机后方 `1.20 m` 朝向岔心方向；
  - **核心结构差异**：**C 机为不可挤型（无中央挤脱器，采用刚性固定桥座）**；**D 机为可挤型（中央集成 28±2 kN 挤脱器总成）**；
  - **每台转辙机各配 1 个独立高仿真 `HZ-12` 电缆终端盒**（`HZ-12 C` / `HZ-12 D`，均含双排 Wago 导轨端子、接地铜排与绿板双电阻/双二极管整流模块）。
- **独立 `FY-15K` 数显拉压力测力仪**：配备与 **287C 万用表物理完全独立** 的 **`FY-15K` 拉力测试仪**面板（互斥弹出，强制先断电夹入 `15 mm` 障碍物再复电正/反向空转测力，超限可在线标调摩擦压母并核验正反差 `≤0.6 kN` / 首稳差 `≤0.8 kN`）。
- **双处测表示电（断遮断器仍可测）与右键取出**：安全开关（遮断器）仅断开三相启动电源，表示电在**转辙机内部与 `HZ-12` 电缆盒内部**两处均可测量且无需闭合遮断器；3D 视口**右键点击手摇把或 2/4/6mm 试验锤**即可弹出菜单快速取出。
- **可选中英双语切换（`中文 / EN`）**：顶栏提供一键语言切换开关（默认简体中文，可选 `?lang=en` 或点击 `EN`），覆盖双模式界面、8 工序作业卡、3D 浮标、曲线标题图例、虚拟仪表/缺口尺/钢直尺/手摇把、电动扳动台与离线数字导师。
- **独立室内联控电动扳动台与分牵引点安全试验**：日常检修模式配备底部悬浮 **`电动扳动台`** 与左侧栏电动扳动控制，支持常态换位、两步夹锤电动扳动（**第一牵引点 C 机 `2mm` 锁闭 / `4mm` 不锁闭**，**第二牵引点 D 机 `6mm` 不锁闭**）以及 **`15mm` 障碍物正/反向空转测力**（带电机与摩擦打滑音效）。
- **全高 3D 操作区与 8 工序日常检修卡**：日常检修模式下将 **8 大标准工序作业卡**（含独立 `FY-15K` 拉力测试、`🛢️ 注油壶` 规范注油/禁油红线及 `🧹 工完场清·加锁销点`）移至右侧与数字导师并列，隐藏底部曲线区以最大化中间 3D 视口。
- **常态关盖 + 3D 电务专用钥匙 + 严格工具门禁**：
  - 进入任一模式时 **C/D 转辙机与 `HZ-12` 电缆盒均默认关闭**，配备 3D T 型手柄 **`🔑 专用钥匙`** 解锁动画与音效；
  - 严格工具–部件门禁：未使用对应工具时无法点击相关区域，匹配工具时呈现 3D 区域脉冲高亮、悬停预读与视口顶部实时数值反馈条。
- **手摇把双向操岔与尖轨/缺口同步**：断电插入摇把后弹出交互式双向控制小窗，支持 `0°–720°` 滑块或一键 `D→F / F→D` 摇动，同步推动 3D 尖轨横移、刷新顶栏定反位状态及 C/D 机表示缺口数值。
- **实拍级工具模型、钢直尺开程、一/二牵缺口实测与无遮挡视图**：
  - 十字星型 **`2/4/6/10 mm` 弹簧柄密贴试验锤**（不锈钢激光刻字四叶刀片 + 尼龙垫圈螺母 + 螺旋弹簧柄 + 黄色浸塑圆环手柄）；
  - 双弯头折杆式 **缺口检查尺**（哑光黑折杆 + 两端抛光不锈钢通止头）及交互式 **表示缺口实测小窗**（严格区分 **C 机一牵 `2±0.5 mm` 无挤脱器红壁** 与 **D 机二牵 `4±1.5 mm` 灰 Wago + 蓝白线束 + 右侧大型橙红色 `28kN` 挤脱器**，支持多规格测片试插、定/反位切换与四步调缺口闭环）；
  - **`📐 钢直尺` 近景实测开程**：点击一牵/二牵开程测点自动推近至俯视特写并弹出 300mm 钢直尺交互读数游标（C 机 `160±3 mm` / D 机 `70±3 mm`）；
  - **3D 词条默认关闭 + 一键开关 + 全覆盖悬停高亮拾取**：默认进入无遮挡展示 C/D 转辙机与钢轨（`🏷 显示词条 ⇄ 🙈 隐藏词条`），且独立区分 **`🎯 盲操考核（模糊步骤卡）`** 开关。
- **6.5s 曲线–3D 双向联动（严格 `T1–T6` 阶段定义）**：
  - 有效动作周期 **`6.5s`**（25 Hz 采样，171 点），物理时间阶段严格划分为 **`T1` 启动 → `T2` 解锁 → `T3–T5` 转换平推 → `T6` 缓放(小尾巴)**；
  - 曲线标题栏与导出的打印 PNG 均醒目标注**搬动方向与动作结果**（例如：`定位(D) → 故障位[反位 F] | T6 无小尾巴 · 动作影响表示`、`定位(D) → 反位(F) | 有隐患 · 当时搬动到位`）。
- **双模式一键切换与 7 级调整优先级防呆**：顶栏随时在 **`📈 曲线诊断模式`** 与 **`🛠️ 日常检修模式`** 间无缝切换；日常检修模式内置 **4 种情境**（标准双周检 / 带隐患巡检 / 综合整治优先级调校 / 双机协同与摩擦力标调），集成联控呼唤应答与红闪灯防护、**7 级道岔调整优先级阶梯**（先工务 → 0级开程 → 0.5级密贴长度 → 1级2/4/6mm红线 → 1.5级摩擦力 → 2级反弹 → 3级宏观密贴 → 4级表示缺口）、优先级倒序拦截扣分及“四步调缺口 + 3来回→2/4mm→2来回”复核闭环。
- **虚拟 287C 真有效值万用表与供电状态联锁**：
  - 内置 `OFF / V~ / V⎓ / Ω / 🔊通断 / →|+二极管` 六档位切换；
  - **AC 380V 仅在 6.5s 搬动过程中可测到**（静止态约 `0.2 V AC`）；
  - **真实五线制表示电压逻辑**：正常带载表示约为 `AC 42–60V / DC 18–26V`（示例中 `52.4 V AC / 22.8 V DC`）；**`AC ~110V / DC 0V` 为空载开路故障电压，并非正常值**；
  - 带电状态打 `Ω/通断/二极管` 档自动触发 **`WRONG_METER_RANGE (-15 分)`** 安全红线告警；须先切换**遮断器断电**方可进行电阻/通断/二极管测量。
- **定/反位双侧缺口区分与 4 份脱敏教学剧本**：
  1. `ZDJ9-F00-NORMAL`：正常基准动作（定位→反位，定/反位缺口均 `2.0 mm`，T6 小尾巴完整）
  2. `ZDJ9-F01-JAM`：滑床板异物中段卡阻（有隐患 · 当时搬动到位，T3–T5 尖峰凸起）
  3. `ZDJ9-T6-NO-TAIL`：T6 无小尾巴（定位缺口 `2.0 mm` 正常，**反位故障位缺口 `3.8 mm` 严重偏心**，检查柱未落槽）
  4. `ZDJ9-T7-LOSS-IND`：T7 曲线正常含 T6 小尾巴仍失表（定/反位缺口均 `2.0 mm`，反位表示回路 `110.2 V AC / 0.0 V DC`，断电测接点 `OL` 开路）
- **AI 数字导师适配层 & A4 评定表打印**：
  - 默认内置**离线苏格拉底式规则导师**（启发引导、不剧透答案），预留远程 HTTP Endpoint（4s 超时无感回退离线）；
  - 100 分制自动评分（曲线 20 / 安全 20 / 排查 25 / 定性 25 / 处置 10），一键打印 A4 白底《信号道岔排故实训考核评定表》。

---

## 🚀 快速开始 / Quick Start

> 📘 **详细操作手册**：请阅读 [docs/USER_GUIDE.md](./docs/USER_GUIDE.md)（含 100 分操作流程、虚拟 287C 仪表 6 档位速查、T6/T7 故障对比与 4 份剧本通关表）。

```bash
npm install
npm run dev       # http://127.0.0.1:5178/
npm run build     # 生成 dist/（GitHub Pages 部署产物）
npm run build:offline  # 生成 exports/open-zdj9-trainer-offline.html
npm run verify    # 脱敏审计 + Playwright 端到端闭环验证
```

---

## 🌐 English Overview

**Open ZDJ9 3D Trainer** is an open-source, browser-based **Three.js** training simulator for internal-locking ZDJ9 AC electric point machines featuring:
- **Optional Bilingual UI (`中文 / EN`)**: defaults to Simplified Chinese (`zh-CN`); click `EN` in the top bar (or open with `?lang=en`) to switch the full UI, 3D pins, job card, instruments, curve chart, and offline tutor into English.
- **Dual-Machine C + D Turnout Digital Twin**: identical-orientation 12-assembly ZDJ9 models with independent `HZ-12` cable boxes — C-machine (1st traction, no trailing protector, `2±0.5 mm` gap) and D-machine (2nd traction, central `28±2 kN` trailing protector, `4±1.5 mm` gap).
- **Curve Fault Diagnosis Mode**: 6.5s `T1–T6` three-phase current curve linked bidirectionally to 3D mechanics, 4 desensitized fault scenarios (`NORMAL`, `T3–T5 JAM`, `T6 NO TAIL`, `T7 LOSS OF IND`), and virtual 6-range `287C` multimeter.
- **Routine Maintenance Mode (8 Steps · 100 pts)**: closed-lid default with 3D signal key, strict tool gating, electric switch-throw console (`1st C: 2mm lock / 4mm non-lock`, `2nd D: 6mm non-lock`), standalone `FY-15K` force gauge, bidirectional hand crank, interactive gap/ruler macro overlays, lubrication/cleanup closeout, and printable A4 report.

```bash
npm install
npm run dev            # http://127.0.0.1:5178/ (add ?lang=en for English)
npm run build          # production dist/ bundle
npm run build:offline  # standalone exports/open-zdj9-trainer-offline.html
npm run verify         # sanitization audit + Playwright E2E checks
```

---

## 📜 开源声明 / License

本项目所有 3D 模型、电流曲线与教学文案均为基于公开铁路信号原理的程序化合成数据，不包含任何真实生产站场数据、原始监测记录或厂商商标素材。采用 [MIT License](./LICENSE) 开源。

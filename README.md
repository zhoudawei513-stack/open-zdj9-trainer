# Open ZDJ9 3D Trainer

> **开源三维 ZDJ9 电动转辙机拆解、T1–T6 动作电流曲线联动与排故考核平台**  
> Open-source, browser-based 3D ZDJ9 electric point machine disassembly, T1–T6 current-curve linkage, and fault troubleshooting trainer powered by **Three.js**.

[![License: MIT](https://img.shields.io/badge/License-MIT-f5c662.svg)](./LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-0.172-48d8ff.svg)](https://threejs.org/)
[![Zero Heavy Deps](https://img.shields.io/badge/Runtime%20Deps-1%20(three)-64f0a8.svg)](./package.json)

---

## ✨ 核心特性 / Key Features

- **12 总成程序化 3D 模型**：纯 Three.js 构建 ZDJ9 机壳/端子排、冲压机盖、三相电机、两级减速箱、干式摩擦联结器、滚珠丝杠与推板套、动作板速动片、动作杆/锁块、自动开闭器与 28kN 挤脱器、双表示杆与检查柱、安全开关及轨间燕尾外锁闭总成；支持**合盖 / 100° 开盖 / 全拆解爆炸 / X 光透视 / 内锁闭裸层 / CAD 防重叠引线标注**。
- **曲线–3D 双向联动（严格 `T1–T6` 阶段定义）**：
  - 电流曲线物理时间阶段严格划分为 **`T1` 启动 → `T2` 解锁 → `T3–T5` 转换平推 → `T6` 锁闭缓放（小尾巴）**；
  - 故障分类体系清晰解耦：`T6` 表示“无小尾巴/卡缺口未落槽”，`T7` 表示“动作曲线完整含 T6 小尾巴但仍失表”，`T8` 为其他类故障；
  - 点击或拖动曲线时间游标可实时定格 3D 转辙机机械瞬间；点击「操岔」同步回放 4.4s 动作周期与三相电流波形。
- **M1 内置 4 份脱敏合成教学剧本**（统一 `ScenarioPayload` JSON 协议）：
  1. `ZDJ9-F00-NORMAL`：正常基准动作（完整 `T1–T6` 与 T6 小尾巴，缺口 `2.0 mm`）
  2. `ZDJ9-F01-JAM`：滑床板异物导致转换中段卡阻（`T3–T5` 中段异常尖峰凸起）
  3. `ZDJ9-T6-NO-TAIL`：T6 无小尾巴（表示杆缺口偏离至 `3.8 mm`，检查柱未落槽）
  4. `ZDJ9-T7-LOSS-IND`：T7 曲线正常含 T6 小尾巴但仍失表（缺口 `2.0 mm` 正常，开闭器/端子排表示回路开路）
- **教学 / 考核双模式 + 自动评分评定表**：
  - 内置安全红线拦截（未安全确认操作扣 20 分、金属塞尺触碰带电测点扣 15 分）；
  - 虚拟塞尺可视化读数与电气测笔测点交互；
  - 100 分制自动评分（曲线 20 / 安全 20 / 排查 25 / 定性 25 / 处置 10），支持一键打印 A4 白底**《信号道岔排故实训考核评定表》**（内嵌当前曲线快照与操作时间轴）。
- **AI 数字导师适配层（联机 / 离线兜底）**：
  - 默认内置**离线苏格拉底式规则导师**（启发引导、不直接剧透答案），保证断网演示 100% 可用；
  - 支持在右上角配置任意兼容 HTTP Endpoint（如自建 Ollama / RAG 代理），请求失败或 4s 超时自动无感回退离线引擎。
- **离线单文件 HTML & 可嵌入架构**：
  - `npm run build:offline` 生成零网络依赖的 `exports/open-zdj9-trainer-offline.html`；
  - 核心入口 `mountZdj9Trainer(container, options)` 支持嵌入任意外部网站或教学门户。

---

## 🚀 快速开始 / Quick Start

```bash
npm install
npm run dev
```

打开浏览器访问 `http://127.0.0.1:5178/`。

```bash
# 生产构建（输出 dist/，可直接部署 GitHub Pages）
npm run build

# 打包零依赖离线单文件 HTML（输出 exports/open-zdj9-trainer-offline.html）
npm run build:offline

# 运行自动化脱敏审计 + Playwright 端到端闭环验证
npm run verify
```

---

## 🧩 目录结构 / Project Structure

```text
src/
├── core/
│   ├── mountZdj9Trainer.js   # 可嵌入主控制器
│   ├── createBenchScene.js   # 轻量化工业实训台 3D 场景
│   ├── buildZdj9Machine.js   # 12 总成程序化 ZDJ9 模型与运动学
│   ├── zdj9ModelAdapter.js   # procedural / glb(Draco) 模型替换适配层
│   └── testPointOverlay.js   # CAD 引线标注 + 测点热点 + 虚拟塞尺浮层
├── data/zdj9PartsData.js     # 12 总成结构说明、检修标准与 T1-T6 映射
├── schema/scenarioSchema.js  # ScenarioPayload 校验器与故障枚举
├── scenarios/                # 4 份脱敏合成 JSON 剧本（静态 ES 模块导入）
├── components/               # 曲线图表 / 控制台 / AI导师 / 评定表弹窗
├── services/                 # 评分引擎 / 离线规则导师 / 远程适配层
└── styles/                   # trainer.css + A4 print.css
```

---

## 📜 开源声明与免责 / Disclaimer & License

- 本项目所有 3D 模型、电流曲线与教学文案均为**基于公开铁路信号教科书原理的程序化合成数据**，不包含任何真实生产站场数据、原始监测记录或厂商商标素材。
- 代码采用 [MIT License](./LICENSE) 开源。
- 欢迎通过 PR 贡献更多脱敏故障剧本 JSON，详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

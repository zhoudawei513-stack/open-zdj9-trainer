# Open ZDJ9 3D Trainer

> **开源三维内锁闭 ZDJ9 电动转辙机拆解、6.5s T1–T6 动作电流曲线联动与 287C 虚拟仪表实训平台**  
> Open-source, browser-based 3D internal-locking ZDJ9 point machine disassembly, 6.5s T1–T6 current-curve linkage, virtual 287C multimeter, and fault troubleshooting trainer powered by **Three.js**.

[![License: MIT](https://img.shields.io/badge/License-MIT-f5c662.svg)](./LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-0.172-48d8ff.svg)](https://threejs.org/)
[![Zero Heavy Deps](https://img.shields.io/badge/Runtime%20Deps-1%20(three)-64f0a8.svg)](./package.json)

---

## ✨ 核心特性 / Key Features

- **12 总成内锁闭 ZDJ9 程序化 3D 模型**：纯 Three.js 构建机壳/端子排、冲压机盖、三相电机、两级减速箱、干式摩擦联结器、滚珠丝杠与推板套、动作板速动片、内锁闭动作杆/锁块/双缺口锁闭铁、自动开闭器与 28kN 挤脱器、双表示杆与检查柱、安全开关（遮断器）及轨间**内锁闭密贴调整杆与表示连接杆总成**；支持合盖 / 100° 开盖 / 全拆解爆炸 / X 光透视 / 内锁闭裸层 / CAD 防重叠引线标注。
- **6.5s 曲线–3D 双向联动（严格 `T1–T6` 阶段定义）**：
  - 有效动作周期 **`6.5s`**（25 Hz 采样，171 点），物理时间阶段严格划分为 **`T1` 启动 → `T2` 解锁 → `T3–T5` 转换平推 → `T6` 缓放(小尾巴)**；
  - 曲线标题栏与导出的打印 PNG 均醒目标注**搬动方向与动作结果**（例如：`定位(D) → 故障位[反位 F] | T6 无小尾巴 · 动作影响表示`、`定位(D) → 反位(F) | 有隐患 · 当时搬动到位`）。
- **双模式一键切换**：顶栏随时在 **`📈 曲线诊断模式`** 与 **`🛠️ 日常检修模式`** 间无缝切换；日常检修模式内置轨旁电缆盒（XB，可开盖测电压）、转辙机安装螺栓与钢枕吊铁螺栓（小手锤敲检带音频反馈与隐患复紧）、尖轨密贴长度塞尺、2mm/4mm 扳动试验垫块及断电手摇把（反弹手感检测）。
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

## 📜 开源声明 / License

本项目所有 3D 模型、电流曲线与教学文案均为基于公开铁路信号原理的程序化合成数据，不包含任何真实生产站场数据、原始监测记录或厂商商标素材。采用 [MIT License](./LICENSE) 开源。

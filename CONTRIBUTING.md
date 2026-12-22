# 贡献指南 / Contributing Guide

感谢关注并参与 **Open ZDJ9 3D Trainer** 开源共建！欢迎一线铁路信号工程师、职业院校教师与 Three.js 开发者共同完善故障案例库、专业口径、双语术语和 3D 交互体验。

Thank you for contributing to **Open ZDJ9 3D Trainer**! We welcome signaling engineers, instructors, and Three.js developers to expand synthetic fault scenarios, standards, translations, and 3D interactions.

---

## ⚠️ 脱敏红线（必读） / Sanitization Red Line (Mandatory)

提交任何 Issue、PR、剧本数据或截图前，请务必确认：
- **严禁**包含任何真实站场名称、线路/道岔真实编号、真实单位/车间/班组或个人姓名；
- **严禁**上传真实微机监测原始导出文件、内部规章扫描件、未脱敏现场照片或受版权保护的第三方商标/CAD 素材；
- 所有动作电流曲线、电压参数与故障剧本均须为**基于公开铁路信号原理的程序化合成数据**；
- 本地运行 `npm run verify` 时必须满足 **`sanitizationHits: 0`**。

Before submitting any Issue, PR, scenario, or screenshot:
- **Never** include real station names, real track/switch IDs, organization/team names, or personal names.
- **Never** upload raw field monitoring logs, internal document scans, or copyrighted third-party CAD/trademark assets.
- All curves, voltages, and fault scenarios must be **synthetically generated from public signaling principles**.
- Local verification (`npm run verify`) must report **`sanitizationHits: 0`**.

---

## 三类推荐贡献方式 / Contribution Tracks

### 1. 新增脱敏故障剧本（零 3D 基础可参与） / Add Synthetic Fault Scenarios
- 参考 `src/schema/scenarioSchema.js` 与 `src/scenarios/ZDJ9-F00-NORMAL.json` 新增 `6.5s` `T1–T6` 曲线剧本；
- 或在 `src/data/maintenanceData.js` 中扩展日常检修情境（如缺相、二极管开路、接触不良、螺栓松动等）；
- 同步在 `src/i18n/i18n.js` 补充对应英文标题与说明。

### 2. 专业口径校对与双语完善 / Standards Review & i18n
- 校对内锁闭 ZDJ9 电压口径（表示电压正常 `AC 42–60V / DC 18–26V`，开路 `AC ~110V / DC 0V`，三相 `AC 380V` 仅搬动中可测）、一牵 `2±0.5 mm` / 二牵 `4±1.5 mm` 缺口、摩擦力窗口及 8 工序作业步骤；
- 完善 `src/i18n/i18n.js` 中的中英双语术语和英文导师引导文案。

### 3. 3D 模型与交互功能开发 / 3D Models & Features
- 扩展新转辙机型号、新虚拟仪表、移动端/平板触控操作或考核导出功能；
- 保持零重型运行时依赖（当前仅依赖 `three`）并确保离线单文件打包正常。

---

## 本地开发与提交检查 / Local Setup & PR Workflow

```bash
npm install
npm run dev            # 本地预览 http://127.0.0.1:5178/（加 ?lang=en 可预览英文）
npm run build          # 生成 dist/
npm run build:offline  # 生成 exports/open-zdj9-trainer-offline.html
npm run verify         # 脱敏审计 + Playwright 端到端闭环验证
```

推荐工作流：**Fork 仓库 → 创建特性分支（`feat/...` / `docs/...` / `fix/...`）→ 本地构建与校验 → 提交 Pull Request → Review 通过后合并 `main`**。

# Contributing to Open ZDJ9 3D Trainer

感谢参与贡献！最欢迎的贡献方式之一是新增更多**脱敏、合成的典型故障剧本 JSON**。

## 一、贡献新故障剧本（ScenarioPayload）

1. 在 `src/scenarios/` 下新增 JSON 文件（参考 `scripts/generate_scenarios.mjs`）。
2. 确保满足以下规范：
   - **时间阶段定义**：`curveData.stages` 仅允许使用 `T1`、`T2`、`T3-T5`、`T6` 四个阶段键（`T7`/`T8` 属于故障分类 `faultClass`，不得作为时间阶段）。
   - **权重合计**：`scoringWeights` 五项之和必须等于 `100`。
   - **脱敏要求**：严禁提交任何真实车站名称、道岔编号、生产原始监测数据（`.rdb`）、厂商商标或受版权保护的商业课件原文。
3. 在 `src/scenarios/index.js` 中导入并注册新剧本。
4. 本地验证：

```bash
npm run build
npm run build:offline
npm run verify
```

## 二、替换/升级精修 3D 模型（GLB）

`src/core/zdj9ModelAdapter.js` 已预留 `loadGlb(url, { dracoDecoderPath, onLoadMap })` 异步接口，可在不改动上层业务的前提下替换 Blender/CAD 精修模型。

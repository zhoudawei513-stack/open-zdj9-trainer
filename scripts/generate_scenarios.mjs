import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../src/scenarios');
fs.mkdirSync(outDir, { recursive: true });

// 25 Hz sampling: 0.00s .. 4.40s (111 points)
const sampleRateHz = 25;
const numPoints = 111;
const timeSec = Array.from({ length: numPoints }, (_, i) => Number((i / sampleRateHz).toFixed(2)));

const round2 = (v) => Number(Math.max(0, v).toFixed(2));

function buildReferencePoint(t) {
  // Physical stages strictly follow T1-T6 (no T7/T8 time stages)
  if (t < 0.14) {
    // T1: sharp startup inrush ramp
    return 0.12 + (t / 0.14) * 3.78;
  }
  if (t < 0.40) {
    // T1 decay
    const u = (t - 0.14) / 0.26;
    return 3.90 - u * 1.75;
  }
  if (t < 0.85) {
    // T2: unlock transition
    const u = (t - 0.40) / 0.45;
    return 2.15 - u * 0.42;
  }
  if (t < 3.45) {
    // T3-T5: steady throw plateau
    return 1.62 + Math.sin(t * 7.4) * 0.045 + Math.cos(t * 13.0) * 0.02;
  }
  if (t < 3.64) {
    // T6 early: lock-in seating pulse
    const u = (t - 3.45) / 0.19;
    return 1.62 + Math.sin(u * Math.PI) * 0.30;
  }
  if (t < 3.76) {
    // T6 snap-switch drop toward slow-release holding tail
    const u = (t - 3.64) / 0.12;
    return 1.62 * (1 - u) + 0.44 * u;
  }
  if (t < 4.12) {
    // T6 iconic 1DQJ slow-release little tail / step
    return 0.44 - ((t - 3.76) / 0.36) * 0.04;
  }
  if (t < 4.24) {
    const u = (t - 4.12) / 0.12;
    return 0.40 * (1 - u);
  }
  return 0.0;
}

const referenceCurve = timeSec.map((t) => round2(buildReferencePoint(t)));

function makePhases(baseArr, opts = {}) {
  const phaseA = [];
  const phaseB = [];
  const phaseC = [];
  baseArr.forEach((v, i) => {
    const t = timeSec[i];
    const ripple = v > 0.08 ? Math.sin(t * 18.0) * (opts.ripple ?? 0.025) : 0;
    phaseA.push(round2(v + ripple + (opts.offsetA ?? 0.02) * (v > 0.1 ? 1 : 0)));
    phaseB.push(round2(v - ripple * 0.6 + (opts.offsetB ?? -0.02) * (v > 0.1 ? 1 : 0)));
    phaseC.push(round2(v + ripple * 0.4 + (opts.offsetC ?? 0.01) * (v > 0.1 ? 1 : 0)));
  });
  return { phaseA, phaseB, phaseC };
}

const BASE_STAGES = [
  { key: 'T1', label: 'T1 启动', startSec: 0.00, endSec: 0.40 },
  { key: 'T2', label: 'T2 解锁', startSec: 0.40, endSec: 0.85 },
  { key: 'T3-T5', label: 'T3–T5 转换平推', startSec: 0.85, endSec: 3.50 },
  { key: 'T6', label: 'T6 锁闭缓放(小尾巴)', startSec: 3.50, endSec: 4.40 }
];

const COMMON_DIAGNOSIS_OPTIONS = [
  { code: 'NORMAL', label: '正常基准工况（无故障）' },
  { code: 'T3_JAM', label: 'T3–T5 转换中段卡阻（滑床板异物）' },
  { code: 'T6', label: 'T6 无小尾巴（卡缺口 / 检查柱未落槽）' },
  { code: 'T7', label: 'T7 曲线正常但仍失表（表示回路开路 / 接点故障）' },
  { code: 'T8', label: 'T8 其他类故障' }
];

const COMMON_REMEDIATION_OPTIONS = [
  { code: 'RECORD_BASELINE', label: '归档正常基准曲线与缺口数值，恢复监控' },
  { code: 'CLEAR_SLIDE_PLATE', label: '要点封锁后清理滑床板异物并重新涂油润滑' },
  { code: 'RETEST_SWITCH', label: '清障后操岔复测 T1–T6 曲线与双尖轨密贴' },
  { code: 'ADJUST_IND_GAP', label: '核查尖轨密贴与表示杆 2±0.5mm 缺口，做 4mm 不落槽试验' },
  { code: 'CLEAN_SWITCH_CONTACT', label: '检查并清洁/调整自动开闭器表示接点夹持力' },
  { code: 'CHECK_IND_CIRCUIT', label: '分段排查端子排至室内的表示回路断线/虚接点' }
];

const COMMON_RED_LINES = [
  { code: 'NO_POWER_CONFIRM', penalty: 20, message: '未执行安全确认即触碰带电或运动机构部位' },
  { code: 'WRONG_TOOL_SAFETY', penalty: 15, message: '工具使用违反安全规范（如用金属塞尺触碰带电端子）' }
];

const COMMON_WEIGHTS = {
  curveAnalysis: 20,
  safetyCompliance: 20,
  testPointCoverage: 25,
  diagnosisAccuracy: 25,
  remediationPlan: 10
};

// 1) Normal baseline
const normalPhases = makePhases(referenceCurve);
const normalScenario = {
  scenarioId: 'ZDJ9-F00-NORMAL',
  title: '正常基准动作（定位⇄反位）',
  category: 'baseline_normal',
  faultClass: 'NORMAL',
  difficulty: 'L1',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  description: '用于建立正常 ZDJ9 动作曲线（完整 T1–T6 阶段与清晰 T6 小尾巴）及表示缺口 2.0mm 的机械与电气基准。',
  curveData: {
    sampleRateHz,
    timeSec,
    ...normalPhases,
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 3.76, endSec: 4.12, label: 'T6 正常缓放小尾巴' }
    ]
  },
  twinState: {
    animationMode: 'normal',
    faultComponentId: null,
    gapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'green',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'UP' }
  },
  testPoints: {
    BP_GAP_CHECK: { tool: 'feeler_gauge', status: 'normal', value: '2.0 mm（正常范围 2±0.5 mm）', hint: '双表示杆缺口对齐，检查柱可靠落槽' },
    SW_IND_CONTACT: { tool: 'electrical_probe', status: 'normal', value: '导通（0.2 Ω）', hint: '自动开闭器表示接点闭合良好' },
    TERM_IND_X1_X3: { tool: 'electrical_probe', status: 'normal', value: 'AC 110 V / DC 65 V 正常', hint: '表示回路电压正常，FBJ 励磁吸起' },
    TERM_POWER_X1_X2: { tool: 'electrical_probe', status: 'normal', value: 'AC 380 V 三相平衡', hint: '动作供电正常' },
    SLIDE_PLATE_MID: { tool: 'inspect', status: 'normal', value: '油膜均匀，无异物', hint: '滑床板状态良好' }
  },
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'NORMAL',
  correctRemediations: ['RECORD_BASELINE'],
  tutorHints: {
    curveFocus: '请先观察完整的 T1 启动、T2 解锁、T3–T5 转换平推和 T6 锁闭缓放阶段，留意虚线基准与三相曲线的重合度，尤其是 T6 末端那个 0.44A 左右的小台阶。',
    safetyFocus: '在接触转辙机内部或轨旁测点前，务必先完成“安全确认”。',
    inspectFocus: '建议开盖并使用虚拟塞尺测量一下表示缺口，建立 2.0mm 的正常基准直观印象。',
    distinguishFocus: '曲线与基准几乎完全一致，缺口也在 2±0.5mm 范围内，绿灯表示正常——这种工况属于哪一类呢？'
  }
};

// 2) Midway slide plate jam (T3-T5 anomaly)
const jamBase = referenceCurve.map((v, i) => {
  const t = timeSec[i];
  if (t >= 1.56 && t <= 2.08) {
    const bump = Math.sin(((t - 1.56) / 0.52) * Math.PI);
    return round2(v + bump * 1.28);
  }
  return v;
});
const jamPhases = makePhases(jamBase, { ripple: 0.04 });
const jamScenario = {
  scenarioId: 'ZDJ9-F01-JAM',
  title: '滑床板异物导致转换中段卡阻',
  category: 'mechanical_jam',
  faultClass: 'T3_JAM',
  difficulty: 'L2',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  description: '例行回放发现该道岔动作电流在转换中段出现明显异常凸起。请结合 T1–T6 曲线与现场排查判断原因并提出处置建议。',
  curveData: {
    sampleRateHz,
    timeSec,
    ...jamPhases,
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 1.56, endSec: 2.08, label: 'T3–T5 转换中段尖峰凸起' }
    ]
  },
  twinState: {
    animationMode: 'jam_midway',
    faultComponentId: 'extlock',
    jamWindow: [0.36, 0.48],
    gapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'green',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'UP' }
  },
  testPoints: {
    BP_GAP_CHECK: { tool: 'feeler_gauge', status: 'normal', value: '2.0 mm（正常范围 2±0.5 mm）', hint: '表示缺口无明显偏离，排除卡缺口' },
    SW_IND_CONTACT: { tool: 'electrical_probe', status: 'normal', value: '导通（0.2 Ω）', hint: '开闭器表示接点正常' },
    TERM_IND_X1_X3: { tool: 'electrical_probe', status: 'normal', value: 'AC 110 V / DC 65 V 正常', hint: '表示回路正常' },
    TERM_POWER_X1_X2: { tool: 'electrical_probe', status: 'normal', value: 'AC 380 V 三相平衡', hint: '启动电源无缺相' },
    SLIDE_PLATE_MID: { tool: 'inspect', status: 'abnormal', value: '发现石砟异物擦痕与阻滞', hint: '滑床板中段存在局部异物顶阻尖轨' }
  },
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['SLIDE_PLATE_MID'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T3_JAM',
  correctRemediations: ['CLEAR_SLIDE_PLATE', 'RETEST_SWITCH'],
  tutorHints: {
    curveFocus: '把曲线和虚线基准叠起来看：T1 启动、T2 解锁和 T6 小尾巴都正常，异常尖峰出现在哪个时间段？',
    safetyFocus: '点击曲线定位了可疑时段，下一步去现场排查滑床板或打开机盖前，别忘了安全确认。',
    inspectFocus: '拖动时间游标到 1.8s 附近观察 3D 动作杆与尖轨表现，然后用“目视排查”工具检查滑床板与外锁闭测点。',
    distinguishFocus: '缺口和表示接点都正常，但转换中段滑床板处发现了异物擦痕。请思考处置时除了清障润滑，还需要做什么验证？'
  }
};

// 3) T6 fault: missing T6 slow-release tail (notch misaligned / check pillar blocked)
const t6Base = referenceCurve.map((v, i) => {
  const t = timeSec[i];
  if (t >= 3.66) {
    // Missing iconic T6 holding tail — drops straight to 0
    if (t < 3.74) {
      const u = (t - 3.66) / 0.08;
      return round2(1.42 * (1 - u));
    }
    return 0.0;
  }
  return v;
});
const t6Phases = makePhases(t6Base);
const t6Scenario = {
  scenarioId: 'ZDJ9-T6-NO-TAIL',
  title: 'T6 无小尾巴（表示杆卡缺口未落槽）',
  category: 't6_no_tail',
  faultClass: 'T6',
  difficulty: 'L2',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  description: '道岔转换后控制台无表示报警。观察电流曲线发现 T1–T5 看似正常，请对比基准曲线找出关键差异并定位故障根因。',
  curveData: {
    sampleRateHz,
    timeSec,
    ...t6Phases,
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 3.68, endSec: 4.18, label: 'T6 缺失缓放小尾巴' }
    ]
  },
  twinState: {
    animationMode: 't6_no_tail',
    faultComponentId: 'indrod',
    gapMm: 3.8,
    contactsEngaged: false,
    signalAspectAtEnd: 'alarm_flash',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'DOWN' }
  },
  testPoints: {
    BP_GAP_CHECK: { tool: 'feeler_gauge', status: 'abnormal', value: '3.8 mm（超标！标准 2±0.5 mm）', hint: '表示缺口偏移，检查柱被顶在杆顶未能落槽' },
    SW_IND_CONTACT: { tool: 'electrical_probe', status: 'abnormal', value: '开路（动接点未切入）', hint: '受检查柱未落槽机械制约，动接点悬空' },
    TERM_IND_X1_X3: { tool: 'electrical_probe', status: 'abnormal', value: '0 V（因开闭器未接通）', hint: '前置条件未满足，表示电路未构成' },
    TERM_POWER_X1_X2: { tool: 'electrical_probe', status: 'normal', value: 'AC 380 V 三相平衡', hint: '三相启动电源正常' },
    SLIDE_PLATE_MID: { tool: 'inspect', status: 'normal', value: '无明显异物', hint: '滑床板干净顺畅' }
  },
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T6',
  correctRemediations: ['ADJUST_IND_GAP', 'RETEST_SWITCH'],
  tutorHints: {
    curveFocus: '重点比对 3.5s 之后的 T6 阶段：实测三相曲线和白色虚线基准曲线在落尾处有什么明显差别？',
    safetyFocus: '准备测量表示杆缺口或开闭器前，请先执行“安全确认”，避免触发安全红线。',
    inspectFocus: '把时间游标拉到 4.0s 附近，并切换“缺口特写”视角，再选用【虚拟塞尺】测量“表示缺口检查点”，看看读数是否落在 2±0.5mm 内。',
    distinguishFocus: '注意区分：这里缺口已经超标导致检查柱未落槽，同时曲线在 T6 阶段也丢了小尾巴——这与“曲线完全正常仍失表”不是同一类故障。'
  }
};

// 4) T7 fault: FULL normal T1-T6 curve WITH intact T6 tail, yet still loss of indication!
const t7Phases = makePhases(referenceCurve, { ripple: 0.024 });
const t7Scenario = {
  scenarioId: 'ZDJ9-T7-LOSS-IND',
  title: 'T7 曲线正常含小尾巴但仍失表（表示回路开路）',
  category: 't7_loss_indication',
  faultClass: 'T7',
  difficulty: 'L3',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  description: '车站反馈该组道岔操岔后无表示，但调阅微机监测发现动作电流曲线完整正常且含标准 T6 小尾巴。请排查机械与电气节点锁定根因。',
  curveData: {
    sampleRateHz,
    timeSec,
    ...t7Phases,
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 3.76, endSec: 4.12, label: 'T6 小尾巴正常（仍失表）' }
    ]
  },
  twinState: {
    animationMode: 't7_normal_mech_loss_ind',
    faultComponentId: 'switchgroup',
    gapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'alarm_flash',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'DOWN' }
  },
  testPoints: {
    BP_GAP_CHECK: { tool: 'feeler_gauge', status: 'normal', value: '2.0 mm（正常范围 2±0.5 mm）', hint: '双表示杆缺口居中，检查柱已正常落槽！' },
    SW_IND_CONTACT: { tool: 'electrical_probe', status: 'abnormal', value: 'OL 开路（静接点氧化/接触不良）', hint: '动接点已机械切入，但电气测量不导通！' },
    TERM_IND_X1_X3: { tool: 'electrical_probe', status: 'abnormal', value: '0 V（表示回路断路失电）', hint: '室外表示回路在此断开，FBJ 无法励磁吸起' },
    TERM_POWER_X1_X2: { tool: 'electrical_probe', status: 'normal', value: 'AC 380 V 三相平衡', hint: '三相启动电源正常' },
    SLIDE_PLATE_MID: { tool: 'inspect', status: 'normal', value: '润滑正常，锁闭到位', hint: '机械转换无阻滞' }
  },
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK', 'SW_IND_CONTACT', 'TERM_IND_X1_X3'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T7',
  correctRemediations: ['CLEAN_SWITCH_CONTACT', 'CHECK_IND_CIRCUIT'],
  tutorHints: {
    curveFocus: '先仔细看 T1–T6 每一段——特别是 T6 缓放小尾巴还在不在？既然动作曲线和基准几乎重合，说明机械锁闭和切换过程本身怎样？',
    safetyFocus: '使用电气测笔或接触接点排前，必须先执行“安全确认”，并注意严禁拿金属塞尺去碰带电端子。',
    inspectFocus: '建议做“排除法”：先用【虚拟塞尺】确认表示缺口正常（排除卡缺口），再切到【电气测笔】依次测量“开闭器表示接点”和“端子排表示回路”。',
    distinguishFocus: '机械已锁闭、T6 小尾巴也在、缺口 2.0mm 也合格，但电气测笔测出开路/0V 失表——这正是哪一类典型故障？'
  }
};

const files = [
  ['ZDJ9-F00-NORMAL.json', normalScenario],
  ['ZDJ9-F01-JAM.json', jamScenario],
  ['ZDJ9-T6-NO-TAIL.json', t6Scenario],
  ['ZDJ9-T7-LOSS-IND.json', t7Scenario]
];

for (const [name, data] of files) {
  const fullPath = path.join(outDir, name);
  fs.writeFileSync(fullPath, JSON.stringify(data, null, 2), 'utf8');
  console.log(`Generated ${name} (${data.curveData.timeSec.length} pts)`);
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../src/scenarios');
fs.mkdirSync(outDir, { recursive: true });

// 25 Hz sampling: 0.00s .. 6.80s (171 points), effective switch action = 6.50s
const sampleRateHz = 25;
const numPoints = 171;
const timeSec = Array.from({ length: numPoints }, (_, i) => Number((i / sampleRateHz).toFixed(2)));
const round2 = (v) => Number(Math.max(0, v).toFixed(2));

function buildReferencePoint(t) {
  // Physical stages strictly follow T1-T6 over 6.50s effective action
  if (t < 0.16) {
    // T1: sharp startup inrush ramp
    return 0.12 + (t / 0.16) * 3.78;
  }
  if (t < 0.48) {
    // T1 decay
    const u = (t - 0.16) / 0.32;
    return 3.90 - u * 1.72;
  }
  if (t < 1.12) {
    // T2: unlock transition
    const u = (t - 0.48) / 0.64;
    return 2.18 - u * 0.42;
  }
  if (t < 5.60) {
    // T3-T5: steady throw plateau
    return 1.62 + Math.sin(t * 5.2) * 0.045 + Math.cos(t * 9.5) * 0.02;
  }
  if (t < 5.92) {
    // T6 early: lock-in seating pulse
    const u = (t - 5.60) / 0.32;
    return 1.62 + Math.sin(u * Math.PI) * 0.30;
  }
  if (t < 6.04) {
    // T6 snap-switch drop toward slow-release holding tail
    const u = (t - 5.92) / 0.12;
    return 1.62 * (1 - u) + 0.44 * u;
  }
  if (t < 6.46) {
    // T6 iconic 1DQJ slow-release little tail / step
    return 0.44 - ((t - 6.04) / 0.42) * 0.05;
  }
  if (t < 6.54) {
    const u = (t - 6.46) / 0.08;
    return 0.39 * (1 - u);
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
    const ripple = v > 0.08 ? Math.sin(t * 14.0) * (opts.ripple ?? 0.025) : 0;
    phaseA.push(round2(v + ripple + (opts.offsetA ?? 0.02) * (v > 0.1 ? 1 : 0)));
    phaseB.push(round2(v - ripple * 0.6 + (opts.offsetB ?? -0.02) * (v > 0.1 ? 1 : 0)));
    phaseC.push(round2(v + ripple * 0.4 + (opts.offsetC ?? 0.01) * (v > 0.1 ? 1 : 0)));
  });
  return { phaseA, phaseB, phaseC };
}

const BASE_STAGES = [
  { key: 'T1', label: 'T1 启动', startSec: 0.00, endSec: 0.48 },
  { key: 'T2', label: 'T2 解锁', startSec: 0.48, endSec: 1.12 },
  { key: 'T3-T5', label: 'T3–T5 转换平推', startSec: 1.12, endSec: 5.60 },
  { key: 'T6', label: 'T6 缓放(小尾巴)', startSec: 5.60, endSec: 6.50 }
];

const COMMON_DIAGNOSIS_OPTIONS = [
  { code: 'NORMAL', label: '正常基准工况（无故障）' },
  { code: 'T3_JAM', label: 'T3–T5 转换中段卡阻（有隐患 / 滑床板异物）' },
  { code: 'T6', label: 'T6 无小尾巴（故障位卡缺口 / 检查柱未落槽）' },
  { code: 'T7', label: 'T7 曲线正常但仍失表（表示回路开路 / 接点故障）' },
  { code: 'T8', label: 'T8 其他类故障' }
];

const COMMON_REMEDIATION_OPTIONS = [
  { code: 'RECORD_BASELINE', label: '归档正常 6.5s 基准曲线与定反位缺口数值' },
  { code: 'CLEAR_SLIDE_PLATE', label: '要点封锁后清理滑床板异物并重新涂油润滑' },
  { code: 'RETEST_SWITCH', label: '清障/调整后操岔复测 6.5s T1–T6 曲线与定反位缺口' },
  { code: 'ADJUST_IND_GAP', label: '调整故障位（反位）表示杆缺口至 2±0.5mm，做 4mm 不落槽试验' },
  { code: 'CLEAN_SWITCH_CONTACT', label: '断电检查并清洁/调整自动开闭器表示接点夹持力' },
  { code: 'CHECK_IND_CIRCUIT', label: '用 287C 分段排查端子排至室内的表示回路断线/虚接点' }
];

const COMMON_RED_LINES = [
  { code: 'NO_POWER_CONFIRM', penalty: 20, message: '未执行安全确认即触碰带电或运动机构部位' },
  { code: 'WRONG_TOOL_SAFETY', penalty: 15, message: '工具使用违反安全规范（如用金属塞尺触碰带电端子）' },
  { code: 'WRONG_METER_RANGE', penalty: 15, message: '287C 万用表档位错误（带电状态下使用电阻/通断/二极管档）' }
];

const COMMON_WEIGHTS = {
  curveAnalysis: 20,
  safetyCompliance: 20,
  testPointCoverage: 25,
  diagnosisAccuracy: 25,
  remediationPlan: 10
};

// Realistic five-wire ZDJ9 meter readings helper
function normalMeterSet() {
  return {
    TERM_POWER_X1_X2: {
      label: '端子排三相启动（X1–X3/X4）',
      tool: 'meter_287c',
      liveMovingOnly380: true,
      readings: {
        v_ac: { status: 'normal', value: '381.4 V AC', hint: '6.5s 搬动中三相启动线电压正常（静止时应为 ~0.2 V）' },
        v_dc: { status: 'normal', value: '0.0 V DC', hint: '启动电路为三相交流电源，无直流分量' },
        ohm: { status: 'normal', value: '38.6 Ω', hint: '断电测电机单相控制回路阻抗正常（≤54 Ω）' },
        cont: { status: 'normal', value: '38.6 Ω（导通）', hint: '断电测电机绕组通路良好' },
        diode: { status: 'normal', value: 'OL', hint: '电机回路无串联二极管' }
      }
    },
    TERM_IND_X1_X3: {
      label: '端子排反位表示（X1–X3）',
      tool: 'meter_287c',
      readings: {
        v_ac: { status: 'normal', value: '52.4 V AC', hint: '带载正常交流表示电压（标准 42–60 V；若升高至 ~110 V 则为开路故障！）' },
        v_dc: { status: 'normal', value: '22.8 V DC', hint: '半波整流直流分量正常（标准 18–26 V，FBJ 吸起）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测表示回路等效阻抗正常（含限流电阻与二极管）' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '正常回路串联电阻/二极管，非直通短路' },
        diode: { status: 'normal', value: '0.58 V', hint: '表示回路整流二极管正向压降正常' }
      }
    },
    SW_IND_CONTACT: {
      label: '开闭器表示接点',
      tool: 'meter_287c',
      readings: {
        v_ac: { status: 'normal', value: '0.3 V AC', hint: '接点可靠闭合，两端压降极低' },
        v_dc: { status: 'normal', value: '0.1 V DC', hint: '接点闭合正常' },
        ohm: { status: 'normal', value: '0.2 Ω', hint: '断电测银合金接点接触电阻正常' },
        cont: { status: 'normal', value: '0.2 Ω（蜂鸣导通）', hint: '自动开闭器表示接点闭合导通良好' },
        diode: { status: 'normal', value: '0.00 V', hint: '纯接点闭合直通' }
      }
    },
    SLIDE_PLATE_MID: {
      label: '滑床板与密贴调整杆',
      tool: 'inspect',
      status: 'normal',
      value: '油膜均匀，无异物，密贴调整杆紧固',
      hint: '内锁闭轨间连接机构与滑床板状态良好'
    },
    BP_GAP_CHECK: {
      label: '表示缺口检查点',
      tool: 'feeler_gauge',
      normalGap: { status: 'normal', value: '2.0 mm（两侧均在 2±0.5 mm 内）', hint: '定位(D)双表示杆缺口居中，检查柱可靠落槽' },
      reverseGap: { status: 'normal', value: '2.0 mm（两侧均在 2±0.5 mm 内）', hint: '反位(F)双表示杆缺口居中，检查柱可靠落槽' }
    }
  };
}

// 1) Normal baseline
const normalScenario = {
  scenarioId: 'ZDJ9-F00-NORMAL',
  title: '正常基准动作（定位 → 反位 · 6.5s）',
  category: 'baseline_normal',
  faultClass: 'NORMAL',
  difficulty: 'L1',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  actionDurationSec: 6.5,
  description: '用于建立内锁闭 ZDJ9 正常 6.5s 动作曲线（含完整 T1–T6 与 T6 小尾巴）、五线制表示电压（AC ~52V / DC ~23V）及定反位 2.0mm 缺口基准。',
  curveData: {
    sampleRateHz,
    actionDurationSec: 6.5,
    directionBadge: '定位(D) → 反位(F)',
    outcomeBadge: '正常搬动到位 · 反位有表示',
    outcomeSeverity: 'ok',
    timeSec,
    ...makePhases(referenceCurve),
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 6.04, endSec: 6.46, label: 'T6 正常缓放小尾巴' }
    ]
  },
  twinState: {
    animationMode: 'normal',
    faultComponentId: null,
    faultPosition: null,
    normalGapMm: 2.0,
    reverseGapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'green',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'UP' }
  },
  testPoints: normalMeterSet(),
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK', 'TERM_IND_X1_X3'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'NORMAL',
  correctRemediations: ['RECORD_BASELINE'],
  tutorHints: {
    curveFocus: '请先审阅 6.5s 完整动作周期（T1 启动、T2 解锁、T3–T5 转换平推、T6 缓放小尾巴），留意与虚线基准曲线的重合度。',
    safetyFocus: '开展现场测量前，请先执行“安全确认”；测 380V 须在 6.5s 搬动过程中进行，测电阻/通断前须先断开遮断器。',
    inspectFocus: '建议用【虚拟塞尺】分别看定位和反位 2.0mm 缺口，再用【287C 仪表】打到 V~ / V⎓ 档核实正常反位表示电压（约 52V AC / 23V DC）。',
    distinguishFocus: '注意记住：AC 110V 左右不是正常表示电压，而是表示回路开路时的空载全压！当前各指标均正常，请提交定性。'
  }
};

// 2) Midway slide plate jam (had hazard, yet successfully threw to reverse)
const jamBase = referenceCurve.map((v, i) => {
  const t = timeSec[i];
  if (t >= 2.52 && t <= 3.36) {
    const bump = Math.sin(((t - 2.52) / 0.84) * Math.PI);
    return round2(v + bump * 1.28);
  }
  return v;
});
const jamTps = normalMeterSet();
jamTps.SLIDE_PLATE_MID = {
  label: '滑床板与密贴调整杆',
  tool: 'inspect',
  status: 'abnormal',
  value: '发现石砟异物擦痕与局部阻滞（当时仍搬动到位）',
  hint: '滑床板中段存在隐患异物顶阻尖轨，导致 T3–T5 电流瞬时凸起'
};
const jamScenario = {
  scenarioId: 'ZDJ9-F01-JAM',
  title: '滑床板异物中段卡阻（有隐患 · 当时搬动到位）',
  category: 'mechanical_jam',
  faultClass: 'T3_JAM',
  difficulty: 'L2',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  actionDurationSec: 6.5,
  description: '回放发现该道岔由定位搬至反位时虽当时到位并给出表示，但 6.5s 动作曲线在 T3–T5 中段出现异常凸起尖峰，存在卡阻隐患。',
  curveData: {
    sampleRateHz,
    actionDurationSec: 6.5,
    directionBadge: '定位(D) → 反位(F)',
    outcomeBadge: '有隐患 · 当时搬动到位',
    outcomeSeverity: 'warn',
    timeSec,
    ...makePhases(jamBase, { ripple: 0.04 }),
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 2.52, endSec: 3.36, label: 'T3–T5 转换中段隐患尖峰' }
    ]
  },
  twinState: {
    animationMode: 'jam_midway',
    faultComponentId: 'intlink',
    faultPosition: null,
    jamWindow: [0.38, 0.50],
    normalGapMm: 2.0,
    reverseGapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'green',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'UP' }
  },
  testPoints: jamTps,
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['SLIDE_PLATE_MID'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T3_JAM',
  correctRemediations: ['CLEAR_SLIDE_PLATE', 'RETEST_SWITCH'],
  tutorHints: {
    curveFocus: '定位→反位这次虽然搬动到位且有 T6 小尾巴，但请把曲线和虚线基准叠起来看：2.5s–3.4s 之间出现了什么异常？',
    safetyFocus: '点击曲线定位异常时段后，现场排查滑床板前务必先做“安全确认”。',
    inspectFocus: '把时间游标拖到 2.9s 附近观察 3D 动作杆与密贴调整杆，再用【目视排查】点击“滑床板与密贴调整杆”。',
    distinguishFocus: '属于“有隐患但当时搬动到位”的中段机械卡阻。清障润滑后，还需要做什么关键复测？'
  }
};

// 3) T6 fault: missing T6 slow-release tail (normal gap 2.0mm OK, reverse fault-position gap 3.8mm!)
const t6Base = referenceCurve.map((v, i) => {
  const t = timeSec[i];
  if (t >= 5.96) {
    if (t < 6.06) {
      const u = (t - 5.96) / 0.10;
      return round2(1.42 * (1 - u));
    }
    return 0.0;
  }
  return v;
});
const t6Tps = normalMeterSet();
t6Tps.TERM_IND_X1_X3 = {
  label: '端子排反位表示（X1–X3）',
  tool: 'meter_287c',
  readings: {
    v_ac: { status: 'abnormal', value: '110.2 V AC', hint: '⚠ AC ~110V 为空载开路电压（非正常 42–60V！）因反位缺口卡阻开闭器未接通' },
    v_dc: { status: 'abnormal', value: '0.0 V DC', hint: '无半波整流直流分量（正常约 18–26V），FBJ 无法吸起' },
    ohm: { status: 'abnormal', value: 'OL（开路）', hint: '断电测反位表示回路未构通' },
    cont: { status: 'abnormal', value: 'OL（无蜂鸣）', hint: '自动开闭器反位动静接点未接通' },
    diode: { status: 'abnormal', value: 'OL', hint: '回路断开，无法测到二极管压降' }
  }
};
t6Tps.SW_IND_CONTACT = {
  label: '开闭器表示接点',
  tool: 'meter_287c',
  readings: {
    v_ac: { status: 'abnormal', value: '109.8 V AC', hint: '接点悬空未闭合，承受全部开路交流电压' },
    v_dc: { status: 'abnormal', value: '0.0 V DC', hint: '无直流分量' },
    ohm: { status: 'abnormal', value: 'OL（开路）', hint: '断电测量动接点未切入静接点' },
    cont: { status: 'abnormal', value: 'OL（无蜂鸣）', hint: '检查柱被表示杆顶住未落槽，接点悬空断开' },
    diode: { status: 'abnormal', value: 'OL', hint: '接点断开' }
  }
};
t6Tps.BP_GAP_CHECK = {
  label: '表示缺口检查点',
  tool: 'feeler_gauge',
  normalGap: { status: 'normal', value: '2.0 mm（定位正常 2±0.5 mm）', hint: '当前处于定位(D)，未到故障位！请操岔或拖游标至【反位(F)】测量故障位缺口' },
  reverseGap: { status: 'abnormal', value: '3.8 mm / 对侧 0.2 mm（严重偏心超标！）', hint: '反位(F)故障位卡缺口，检查柱顶在杆顶未能落槽，导致 T6 小尾巴缺失并失表' }
};
const t6Scenario = {
  scenarioId: 'ZDJ9-T6-NO-TAIL',
  title: 'T6 无小尾巴（定位→反位故障位卡缺口）',
  category: 't6_no_tail',
  faultClass: 'T6',
  difficulty: 'L2',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  actionDurationSec: 6.5,
  description: '道岔由定位搬向反位（故障位）后无表示报警。定位本身缺口 2.0mm 正常，但反位 6.5s 曲线在 T6 阶段缺少小尾巴。',
  curveData: {
    sampleRateHz,
    actionDurationSec: 6.5,
    directionBadge: '定位(D) → 故障位[反位 F]',
    outcomeBadge: 'T6 无小尾巴 · 动作影响表示',
    outcomeSeverity: 'danger',
    timeSec,
    ...makePhases(t6Base),
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 5.98, endSec: 6.48, label: 'T6 缺失缓放小尾巴' }
    ]
  },
  twinState: {
    animationMode: 't6_no_tail',
    faultComponentId: 'indrod',
    faultPosition: 'reverse',
    normalGapMm: 2.0,
    reverseGapMm: 3.8,
    contactsEngaged: false,
    signalAspectAtEnd: 'alarm_flash',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'DOWN' }
  },
  testPoints: t6Tps,
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T6',
  correctRemediations: ['ADJUST_IND_GAP', 'RETEST_SWITCH'],
  tutorHints: {
    curveFocus: '重点比对 5.6s–6.5s 的 T6 阶段：这次“定位→反位[故障位]”与白色虚线基准在末尾有什么关键差别？',
    safetyFocus: '测量前请先执行“安全确认”；如用 287C 测电阻或通断，必须先断开安全开关（遮断器）。',
    inspectFocus: '切记区分定反位！定位缺口本来是 2.0mm 正常，请先【▶ 操岔】或把游标拖到 6.5s【反位(F)】，再用【虚拟塞尺】复测反位故障位缺口。',
    distinguishFocus: '反位卡缺口（3.8mm/0.2mm）直接导致检查柱未落槽、动接点悬空、T6 丢失小尾巴且端子电压升至 AC ~110V 开路电压！'
  }
};

// 4) T7 fault: FULL normal 6.5s T1-T6 curve WITH intact T6 tail, yet still loss of indication!
const t7Tps = normalMeterSet();
t7Tps.TERM_IND_X1_X3 = {
  label: '端子排反位表示（X1–X3）',
  tool: 'meter_287c',
  readings: {
    v_ac: { status: 'abnormal', value: '110.2 V AC', hint: '⚠ AC ~110V 为空载开路电压（正常带载为 42–60V AC），证明反位表示回路开路！' },
    v_dc: { status: 'abnormal', value: '0.0 V DC', hint: '无半波整流直流分量（正常约 18–26V DC），FBJ 无法吸起' },
    ohm: { status: 'abnormal', value: 'OL（开路）', hint: '断电测反位表示支路断开' },
    cont: { status: 'abnormal', value: 'OL（无蜂鸣）', hint: '表示回路不导通' },
    diode: { status: 'abnormal', value: 'OL', hint: '无法测得二极管正向压降，检查接点氧化或断线' }
  }
};
t7Tps.SW_IND_CONTACT = {
  label: '开闭器表示接点',
  tool: 'meter_287c',
  readings: {
    v_ac: { status: 'abnormal', value: '109.8 V AC', hint: '虽已机械切入，但静接点氧化开路，承受开路全压' },
    v_dc: { status: 'abnormal', value: '0.0 V DC', hint: '无直流分量' },
    ohm: { status: 'abnormal', value: 'OL（开路）', hint: '断电测氧化层隔断电路（正常应 ≤0.5 Ω）' },
    cont: { status: 'abnormal', value: 'OL（无蜂鸣）', hint: '动静接点已机械闭合但电气不导通！' },
    diode: { status: 'abnormal', value: 'OL', hint: '接点氧化开路' }
  }
};
t7Tps.BP_GAP_CHECK = {
  label: '表示缺口检查点',
  tool: 'feeler_gauge',
  normalGap: { status: 'normal', value: '2.0 mm（定位正常 2±0.5 mm）', hint: '定位缺口正常，请操岔至反位(F)确认故障位缺口' },
  reverseGap: { status: 'normal', value: '2.0 mm（反位正常 2±0.5 mm）', hint: '反位(F)故障位缺口合格且检查柱已落槽，排除卡缺口！请改用 287C 排查表示回路' }
};
const t7Scenario = {
  scenarioId: 'ZDJ9-T7-LOSS-IND',
  title: 'T7 曲线正常含小尾巴仍失表（反位表示开路）',
  category: 't7_loss_indication',
  faultClass: 'T7',
  difficulty: 'L3',
  deviceType: 'ZDJ9',
  direction: 'DtoF',
  actionDurationSec: 6.5,
  description: '道岔由定位搬至反位（故障位）后无表示报警，但 6.5s 动作电流曲线完整正常且含标准 T6 小尾巴。请用虚拟塞尺与 287C 万用表定位根因。',
  curveData: {
    sampleRateHz,
    actionDurationSec: 6.5,
    directionBadge: '定位(D) → 故障位[反位 F]',
    outcomeBadge: '曲线正常含小尾巴 · 到位但失表',
    outcomeSeverity: 'danger',
    timeSec,
    ...makePhases(referenceCurve, { ripple: 0.024 }),
    referenceCurve,
    stages: BASE_STAGES,
    featureHighlights: [
      { startSec: 6.04, endSec: 6.46, label: 'T6 小尾巴正常（仍失表）' }
    ]
  },
  twinState: {
    animationMode: 't7_normal_mech_loss_ind',
    faultComponentId: 'switchgroup',
    faultPosition: 'reverse',
    normalGapMm: 2.0,
    reverseGapMm: 2.0,
    contactsEngaged: true,
    signalAspectAtEnd: 'alarm_flash',
    relayStates: { '1DQJ': 'DOWN', '1DQJF': 'DOWN', '2DQJ': 'FLIP', BHJ: 'DOWN', DBJ: 'DOWN', FBJ: 'DOWN' }
  },
  testPoints: t7Tps,
  expectedWorkflow: ['inspect_curve', 'confirm_safety', 'open_cover_visual_check', 'check_test_points', 'diagnose_root_cause', 'submit_remediation'],
  requiredTestPoints: ['BP_GAP_CHECK', 'SW_IND_CONTACT', 'TERM_IND_X1_X3'],
  safetyRedLines: COMMON_RED_LINES,
  scoringWeights: COMMON_WEIGHTS,
  diagnosisOptions: COMMON_DIAGNOSIS_OPTIONS,
  remediationOptions: COMMON_REMEDIATION_OPTIONS,
  correctDiagnosis: 'T7',
  correctRemediations: ['CLEAN_SWITCH_CONTACT', 'CHECK_IND_CIRCUIT'],
  tutorHints: {
    curveFocus: '先核对 6.5s 全过程：T1–T5 和 T6 小尾巴是不是都在？这说明机械锁闭过程本身正常吗？',
    safetyFocus: '带电时 287C 只能用 V~ / V⎓ 档；如果想用 Ω / 通断 / 二极管档查接点氧化，务必先点击“遮断器断电”。',
    inspectFocus: '在反位(F)下先用【虚拟塞尺】确认缺口 2.0mm 合格，再用【287C 仪表】打到 V~ / V⎓ 测端子排：看到 AC ~110V / DC 0V 说明什么？（注意：AC 110V 是开路电压，不是正常值！）',
    distinguishFocus: '机械到位、T6 小尾巴完整、反位缺口 2.0mm 正常，但 287C 测得 AC ~110V/DC 0V 且断电测接点 OL 开路——这属于哪一类故障？'
  }
};

const files = [
  ['ZDJ9-F00-NORMAL.json', normalScenario],
  ['ZDJ9-F01-JAM.json', jamScenario],
  ['ZDJ9-T6-NO-TAIL.json', t6Scenario],
  ['ZDJ9-T7-LOSS-IND.json', t7Scenario]
];

for (const [name, data] of files) {
  fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2), 'utf8');
  console.log(`Generated ${name} (${data.curveData.timeSec.length} pts, action=${data.actionDurationSec}s)`);
}

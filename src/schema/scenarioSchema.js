/**
 * Unified ScenarioPayload schema & fault taxonomy (internal locking ZDJ9).
 *
 * Domain separation:
 * - Physical current-curve time stages ONLY have 6 phases (grouped as T1, T2, T3-T5, T6).
 *   T7 and T8 are fault classes, NOT curve time stages.
 */

export const CURVE_STAGES = [
  { key: 'T1', label: 'T1 启动', color: 'rgba(245, 198, 98, 0.11)' },
  { key: 'T2', label: 'T2 解锁', color: 'rgba(72, 216, 255, 0.08)' },
  { key: 'T3-T5', label: 'T3–T5 转换平推', color: 'rgba(90, 148, 224, 0.06)' },
  { key: 'T6', label: 'T6 缓放(小尾巴)', color: 'rgba(92, 235, 165, 0.10)' }
];

export const FAULT_CLASSES = {
  NORMAL: { code: 'NORMAL', label: '正常基准工况', isFault: false },
  T1_POWER: { code: 'T1_POWER', label: 'T1 启动供电/缺相断电故障', isFault: true, reserved: true },
  T2_UNLOCK: { code: 'T2_UNLOCK', label: 'T2 解锁阻力异常', isFault: true, reserved: true },
  T3_JAM: { code: 'T3_JAM', label: 'T3–T5 转换中段卡阻（有隐患/滑床板异物）', isFault: true },
  T4_FRICTION: { code: 'T4_FRICTION', label: 'T3–T5 摩擦电流/润滑退化异常', isFault: true, reserved: true },
  T5_LOCK: { code: 'T5_LOCK', label: 'T3–T5 末段内锁闭/密贴过紧', isFault: true, reserved: true },
  T6: { code: 'T6', label: 'T6 无小尾巴（故障位卡缺口/未落槽）', isFault: true },
  T7: { code: 'T7', label: 'T7 曲线正常但仍失表（表示回路开路）', isFault: true },
  T8: { code: 'T8', label: 'T8 其他类故障', isFault: true, reserved: true }
};

export const WORKFLOW_STEPS = [
  'inspect_curve',
  'confirm_safety',
  'open_cover_visual_check',
  'check_test_points',
  'diagnose_root_cause',
  'submit_remediation'
];

export function validateScenario(payload) {
  const errors = [];
  if (!payload || typeof payload !== 'object') {
    throw new Error('Scenario payload must be an object');
  }
  const required = [
    'scenarioId',
    'title',
    'category',
    'faultClass',
    'difficulty',
    'deviceType',
    'curveData',
    'twinState',
    'testPoints',
    'expectedWorkflow',
    'safetyRedLines',
    'scoringWeights',
    'diagnosisOptions',
    'remediationOptions',
    'correctDiagnosis',
    'correctRemediations'
  ];
  for (const k of required) {
    if (!(k in payload)) errors.push(`Missing required field: ${k}`);
  }
  if (payload.curveData) {
    const cd = payload.curveData;
    const len = cd.timeSec?.length || 0;
    if (len < 10) errors.push('curveData.timeSec must contain at least 10 points');
    for (const arrKey of ['phaseA', 'phaseB', 'phaseC', 'referenceCurve']) {
      if (!Array.isArray(cd[arrKey]) || cd[arrKey].length !== len) {
        errors.push(`curveData.${arrKey} length must match timeSec (${len})`);
      }
    }
    if (!Array.isArray(cd.stages) || cd.stages.some((s) => !['T1', 'T2', 'T3-T5', 'T6'].includes(s.key))) {
      errors.push('curveData.stages must only use T1, T2, T3-T5, T6');
    }
    if (!cd.directionBadge || !cd.outcomeBadge) {
      errors.push('curveData must specify directionBadge and outcomeBadge');
    }
  }
  if (payload.scoringWeights) {
    const sum = Object.values(payload.scoringWeights).reduce((acc, v) => acc + Number(v || 0), 0);
    if (sum !== 100) errors.push(`scoringWeights must sum to 100 (got ${sum})`);
  }
  if (errors.length > 0) {
    throw new Error(`Invalid scenario ${payload.scenarioId || '(unknown)'}: ${errors.join('; ')}`);
  }
  return payload;
}

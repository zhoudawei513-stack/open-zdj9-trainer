/**
 * Assessment & action-trace scoring engine.
 * Records timestamped trainee actions, enforces safety red lines,
 * and computes a 100-point rubric score matching ScenarioPayload.scoringWeights.
 */

export function createAssessmentEngine() {
  let scenario = null;
  let startedAt = Date.now();
  let trace = [];
  let flags = {
    inspectedCurve: false,
    safetyConfirmed: false,
    openedCoverOrExploded: false,
    checkedTestPoints: new Set(),
    redLinesTriggered: new Set()
  };

  const reset = (nextScenario) => {
    scenario = nextScenario;
    startedAt = Date.now();
    trace = [];
    flags = {
      inspectedCurve: false,
      safetyConfirmed: false,
      openedCoverOrExploded: false,
      checkedTestPoints: new Set(),
      redLinesTriggered: new Set()
    };
  };

  const record = (action, detail = '', opts = {}) => {
    const now = Date.now();
    const entry = {
      timestamp: new Date(now).toLocaleTimeString('zh-CN', { hour12: false }),
      elapsedSec: Number(((now - startedAt) / 1000).toFixed(1)),
      action,
      detail,
      isRedLine: Boolean(opts.isRedLine),
      penalty: Number(opts.penalty || 0),
      redLineCode: opts.redLineCode || null
    };
    trace.push(entry);

    if (action === 'inspect_curve') flags.inspectedCurve = true;
    if (action === 'confirm_safety') flags.safetyConfirmed = true;
    if (action === 'open_cover_visual_check') flags.openedCoverOrExploded = true;
    if (action === 'check_test_point' && opts.pointId) {
      flags.checkedTestPoints.add(opts.pointId);
    }
    if (entry.isRedLine && entry.redLineCode) {
      flags.redLinesTriggered.add(entry.redLineCode);
    }
    return entry;
  };

  const triggerRedLine = (code, fallbackMessage) => {
    if (!scenario) return null;
    if (flags.redLinesTriggered.has(code)) {
      // Only penalize once per red-line type, still log warning event
      return {
        alreadyPenalized: true,
        code,
        penalty: 0,
        message: fallbackMessage
      };
    }
    const spec = (scenario.safetyRedLines || []).find((r) => r.code === code) || {
      code,
      penalty: 15,
      message: fallbackMessage
    };
    record('safety_redline', spec.message, {
      isRedLine: true,
      penalty: spec.penalty,
      redLineCode: spec.code
    });
    return {
      alreadyPenalized: false,
      code: spec.code,
      penalty: spec.penalty,
      message: spec.message
    };
  };

  const evaluate = ({ diagnosisCode, remediationCodes = [], mode = 'exam' }) => {
    if (!scenario) throw new Error('No active scenario for evaluation');
    record('diagnose_root_cause', `定性提交：${diagnosisCode || '未选择'}`);
    record('submit_remediation', `处置措施：${remediationCodes.length ? remediationCodes.join(', ') : '未选择'}`);

    const w = scenario.scoringWeights;
    const curveScore = flags.inspectedCurve ? w.curveAnalysis : 0;

    // Red-line penalties deducted directly from total (safety compliance starts at w.safetyCompliance)
    const redLineEvents = trace.filter((t) => t.isRedLine);
    const totalPenalty = redLineEvents.reduce((acc, ev) => acc + ev.penalty, 0);
    const safetyScore = flags.safetyConfirmed
      ? Math.max(0, w.safetyCompliance - (flags.redLinesTriggered.has('NO_POWER_CONFIRM') ? w.safetyCompliance : 0))
      : 0;

    // Test point coverage (open cover gives 5 pts, required test points share the rest)
    const reqPoints = scenario.requiredTestPoints || Object.keys(scenario.testPoints || {});
    const hitReq = reqPoints.filter((id) => flags.checkedTestPoints.has(id)).length;
    const coverPart = flags.openedCoverOrExploded ? 5 : 0;
    const pointPart = reqPoints.length > 0
      ? Math.round((hitReq / reqPoints.length) * (w.testPointCoverage - 5))
      : w.testPointCoverage - 5;
    const testPointScore = Math.min(w.testPointCoverage, coverPart + pointPart);

    // Diagnosis accuracy
    const diagnosisScore = diagnosisCode === scenario.correctDiagnosis ? w.diagnosisAccuracy : 0;

    // Remediation scoring
    const correctRem = scenario.correctRemediations || [];
    const hitRem = correctRem.filter((r) => remediationCodes.includes(r)).length;
    const extraWrong = remediationCodes.filter((r) => !correctRem.includes(r)).length;
    const remRaw = correctRem.length > 0 ? (hitRem / correctRem.length) * w.remediationPlan : 0;
    const remediationScore = Math.max(0, Math.round(remRaw - extraWrong * 2));

    const subtotal = curveScore + safetyScore + testPointScore + diagnosisScore + remediationScore;
    // Apply extra non-NO_POWER_CONFIRM penalties (e.g. WRONG_TOOL_SAFETY)
    const extraPenalty = redLineEvents
      .filter((ev) => ev.redLineCode !== 'NO_POWER_CONFIRM')
      .reduce((acc, ev) => acc + ev.penalty, 0);
    const finalScore = Math.max(0, Math.min(100, subtotal - extraPenalty));

    const grade =
      finalScore >= 90 ? '优秀'
        : finalScore >= 80 ? '良好'
          : finalScore >= 60 ? '合格'
            : '待加强';

    const notes = [];
    if (!flags.inspectedCurve) notes.push('未主动审阅与拖动 T1–T6 电流曲线定位异常阶段。');
    if (!flags.safetyConfirmed || flags.redLinesTriggered.has('NO_POWER_CONFIRM')) {
      notes.push('存在未进行安全确认即开展排查的安全红线失分，须强化作业防护意识。');
    }
    if (flags.redLinesTriggered.has('WRONG_TOOL_SAFETY')) {
      notes.push('曾使用不符合安全规范的工具触碰带电测点。');
    }
    if (flags.redLinesTriggered.has('WRONG_METER_RANGE')) {
      notes.push('曾在带电状态下将 287C 万用表置于电阻/通断/二极管档测量，存在烧表风险。');
    }
    if (hitReq < reqPoints.length) {
      notes.push(`关键测点排查覆盖不足（已完成 ${hitReq}/${reqPoints.length}）。`);
    }
    if (diagnosisScore === 0) {
      notes.push(`故障定性有误，正确答案应为：${scenario.correctDiagnosis}（${scenario.title}）。`);
    }
    if (notes.length === 0) {
      notes.push('完整遵循“审曲线 → 安全确认 → 拆盖观察 → 塞尺与 287C 实测 → 准确判定 → 规范处置”闭环流程，表现优异。');
    }

    return {
      scenarioId: scenario.scenarioId,
      scenarioTitle: scenario.title,
      faultClass: scenario.faultClass,
      mode,
      finalScore,
      grade,
      totalPenalty,
      breakdown: {
        curveAnalysis: { score: curveScore, max: w.curveAnalysis, label: '曲线研判' },
        safetyCompliance: { score: safetyScore, max: w.safetyCompliance, label: '安全规范' },
        testPointCoverage: { score: testPointScore, max: w.testPointCoverage, label: '排查路径' },
        diagnosisAccuracy: { score: diagnosisScore, max: w.diagnosisAccuracy, label: '定性准确' },
        remediationPlan: { score: remediationScore, max: w.remediationPlan, label: '处置建议' }
      },
      redLineEvents,
      trace: [...trace],
      summaryComment: notes.join(' ')
    };
  };

  return {
    reset,
    record,
    triggerRedLine,
    evaluate,
    isSafetyConfirmed: () => flags.safetyConfirmed,
    getFlags: () => ({
      ...flags,
      checkedTestPoints: Array.from(flags.checkedTestPoints),
      redLinesTriggered: Array.from(flags.redLinesTriggered)
    }),
    getTrace: () => [...trace]
  };
}

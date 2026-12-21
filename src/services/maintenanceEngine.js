import { MAINTENANCE_RED_LINES, MAINTENANCE_STEPS } from '../data/maintenanceData.js';

/**
 * Routine maintenance checklist, adjustment-priority guard, red-line
 * enforcement, and 100-point scoring engine.
 */
export function createMaintenanceEngine() {
  let scenario = null;
  let startedAt = Date.now();
  let trace = [];
  let state = null;

  const reset = (nextScenario) => {
    scenario = nextScenario;
    startedAt = Date.now();
    trace = [];
    state = {
      safetyConfirmed: false,
      machineLidOpened: false,
      cableBoxOpened: false,
      cableBoxMeasured: false,
      internalIndMeasured: false,
      checkedMountBolt: false,
      checkedHangingBolt: false,
      tightenedHangingBolt: false,
      checkedRailFit: false,
      checkedDMachine: false,
      checkedGap: false,
      gapAdjusted: false,
      tested2mm: false,
      tested4mm: false,
      tested6mmD: false,
      gaugeCleared: true,
      forceObstacleInserted: false,
      forceTestedC: false,
      forceTestedD: false,
      forceCalibratedD: false,
      forceObstacleCleared: true,
      crankInserted: false,
      crankTested: false,
      crankRemovedAndRestored: false,
      lubricated: false,
      siteCleaned: false,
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
    if (entry.isRedLine && entry.redLineCode) {
      state.redLinesTriggered.add(entry.redLineCode);
    }
    return entry;
  };

  const triggerRedLine = (code, fallbackMessage) => {
    if (state.redLinesTriggered.has(code)) {
      return { alreadyPenalized: true, code, penalty: 0, message: fallbackMessage };
    }
    const spec = MAINTENANCE_RED_LINES.find((r) => r.code === code) || {
      code,
      penalty: 15,
      message: fallbackMessage
    };
    record('safety_redline', spec.message, {
      isRedLine: true,
      penalty: spec.penalty,
      redLineCode: spec.code
    });
    return { alreadyPenalized: false, code: spec.code, penalty: spec.penalty, message: spec.message };
  };

  const priorityPrerequisitesMet = () => Boolean(state.checkedRailFit && state.tested2mm && state.tested4mm);

  const getStepStatus = () => {
    const needsTighten = Boolean(scenario?.bolts?.BOLT_HANGING_IRON?.loose);
    const needsGapAdjust = Boolean(scenario?.gap?.needsAdjust);
    const needDF = Boolean(scenario?.requireDMachineForce);
    const openedAny = state.cableBoxOpened || state.machineLidOpened;
    const measuredInd = state.cableBoxMeasured || state.internalIndMeasured;
    const boltsDone = state.checkedMountBolt && state.checkedHangingBolt && (!needsTighten || state.tightenedHangingBolt);
    const strokeDone = needDF ? (state.checkedRailFit && state.checkedDMachine) : state.checkedRailFit;
    const gaugeDone = needDF
      ? (state.tested2mm && state.tested4mm && state.tested6mmD && state.gaugeCleared)
      : (state.tested2mm && state.tested4mm && state.gaugeCleared);
    const forceDone = needDF
      ? (state.forceTestedD && state.forceCalibratedD && state.forceObstacleCleared)
      : ((state.forceTestedC || state.forceTestedD) && state.forceObstacleCleared);
    const crankGapDone = state.crankTested && state.crankRemovedAndRestored && state.checkedGap && (!needsGapAdjust || state.gapAdjusted);
    const lubeCleanDone = state.lubricated && state.siteCleaned;
    return {
      safety: state.safetyConfirmed,
      cable_box: openedAny && measuredInd,
      bolts: boltsDone,
      stroke_fit: strokeDone,
      gauge_24: gaugeDone,
      force_test: forceDone,
      crank_gap: crankGapDone,
      lube_clean: lubeCleanDone
    };
  };

  const getPriorityStatus = () => {
    const needsTighten = Boolean(scenario?.bolts?.BOLT_HANGING_IRON?.loose);
    const needsGapAdjust = Boolean(scenario?.gap?.needsAdjust);
    const needDF = Boolean(scenario?.requireDMachineForce);
    const boltsDone = state.checkedMountBolt && state.checkedHangingBolt && (!needsTighten || state.tightenedHangingBolt);
    const strokeDone = needDF ? (state.checkedRailFit && state.checkedDMachine) : state.checkedRailFit;
    return {
      'L-1': state.safetyConfirmed && boltsDone,
      L0: strokeDone,
      'L0.5': state.checkedRailFit,
      L1: needDF ? (state.tested2mm && state.tested4mm && state.tested6mmD) : (state.tested2mm && state.tested4mm),
      'L1.5': needDF ? (state.forceTestedD && state.forceCalibratedD) : Boolean(state.forceTestedC || state.forceTestedD),
      L2: state.crankTested,
      L3: boltsDone && state.checkedRailFit,
      L4: state.checkedGap && (!needsGapAdjust || state.gapAdjusted)
    };
  };

  const getCompletionPercent = () => {
    const st = getStepStatus();
    const done = MAINTENANCE_STEPS.filter((s) => st[s.key]).length;
    return Math.round((done / MAINTENANCE_STEPS.length) * 100);
  };

  const evaluate = () => {
    const st = getStepStatus();
    const needsTighten = Boolean(scenario?.bolts?.BOLT_HANGING_IRON?.loose);
    const needsGapAdjust = Boolean(scenario?.gap?.needsAdjust);
    const needDF = Boolean(scenario?.requireDMachineForce);

    const openedAny = state.cableBoxOpened || state.machineLidOpened;
    const measuredInd = state.cableBoxMeasured || state.internalIndMeasured;

    const breakdown = {
      safety: { label: '联控与安全防护', max: 10, score: st.safety ? 10 : 0 },
      cable_box: {
        label: '开盖与表示电核查',
        max: 15,
        score: (openedAny ? 5 : 0) + (measuredInd ? 10 : 0)
      },
      bolts: {
        label: '结合部与螺栓敲检',
        max: 10,
        score: (() => {
          let s = 0;
          if (state.checkedMountBolt) s += 4;
          if (state.checkedHangingBolt) s += 3;
          if (!needsTighten || state.tightenedHangingBolt) s += 3;
          return s;
        })()
      },
      stroke_fit: {
        label: '0/0.5级 开程与密贴',
        max: 10,
        score: needDF
          ? (state.checkedRailFit ? 5 : 0) + (state.checkedDMachine ? 5 : 0)
          : (state.checkedRailFit ? 10 : 0)
      },
      gauge_24: {
        label: needDF ? '1级 2/4/6mm试验' : '1级 2/4mm 试验',
        max: 15,
        score: needDF
          ? (state.tested2mm ? 5 : 0) + (state.tested4mm ? 5 : 0) + (state.tested6mmD && state.gaugeCleared ? 5 : 0)
          : (state.tested2mm ? 7 : 0) + (state.tested4mm && state.gaugeCleared ? 8 : 0)
      },
      force_test: {
        label: '1.5级 摩擦转换力测试',
        max: 10,
        score: needDF
          ? (state.forceTestedD ? 5 : 0) + (state.forceCalibratedD && state.forceObstacleCleared ? 5 : 0)
          : ((state.forceTestedC || state.forceTestedD) ? 6 : 0) + (state.forceObstacleCleared && (state.forceTestedC || state.forceTestedD) ? 4 : 0)
      },
      crank_gap: {
        label: '2级反弹与4级缺口',
        max: 15,
        score:
          (state.crankTested ? 5 : 0) +
          (state.crankRemovedAndRestored ? 3 : 0) +
          (state.checkedGap ? 5 : 0) +
          (!needsGapAdjust || state.gapAdjusted ? 2 : 0)
      },
      lube_clean: {
        label: '注油养护与工完场清',
        max: 15,
        score: (state.lubricated ? 7 : 0) + (state.siteCleaned ? 8 : 0)
      }
    };

    const rawTotal = Object.values(breakdown).reduce((acc, b) => acc + b.score, 0);
    const redLineEvents = trace.filter((t) => t.isRedLine);
    const totalPenalty = redLineEvents.reduce((acc, e) => acc + e.penalty, 0);
    const finalScore = Math.max(0, Math.min(100, rawTotal - totalPenalty));
    const grade = finalScore >= 90 ? '优秀' : finalScore >= 80 ? '良好' : finalScore >= 60 ? '合格' : '待加强';

    const notes = [];
    if (!st.cable_box) notes.push('未完整执行专用钥匙开盖与表示电核查（机内或电缆盒内部任一处均可）。');
    if (!st.bolts) notes.push('工电结合部/螺栓敲检未全覆盖或未完成松动隐患复紧。');
    if (!st.stroke_fit) notes.push(needDF ? '未同时核查 C 机开程密贴及 D 机二牵(70mm/4mm缺口)。' : '未核查第0级开程(160±3mm)与第0.5级密贴长度(≤0.2/1.0mm)。');
    if (!st.gauge_24) notes.push('第1级 2/4/6mm 安全试验未全部完成或试验锤未取出。');
    if (!st.force_test) notes.push(needDF ? '未完整执行 D 机 FY-15K 拉力测试仪测力、标调压母与撤除 15mm 障碍物。' : '未完成第1.5级独立 FY-15K 拉力测试仪摩擦转换力测试或未撤除 15mm 障碍物。');
    if (!st.crank_gap) notes.push('未完整执行断电手摇反弹检验、拔出恢复或第4级表示缺口复核/调整闭环。');
    if (!st.lube_clean) notes.push('未完成外部滑床板/杆系规范注油或未执行“工完场清·加锁销点”。');
    if (totalPenalty > 0) notes.push(`触发红线扣分合计 -${totalPenalty} 分，须严守联控、停断电、禁油及调整优先级铁律。`);
    if (notes.length === 0) {
      notes.push('严格遵循双周检 8 大标准工序（联控→开盖测表示电→螺栓→0/0.5级→1级2/4/6mm→1.5级拉力测试→2级手摇与4级缺口→注油养护与工完场清加锁销点），全闭环满分通过！');
    }

    return {
      scenarioId: scenario?.id || 'MAINT',
      scenarioTitle: scenario?.title || '日常检修作业',
      faultClass: '日常检修',
      mode: 'maintenance',
      finalScore,
      grade,
      totalPenalty,
      breakdown,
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
    priorityPrerequisitesMet,
    getState: () => state,
    getStepStatus,
    getPriorityStatus,
    getCompletionPercent,
    getTrace: () => [...trace]
  };
}

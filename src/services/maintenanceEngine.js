import { MAINTENANCE_RED_LINES, MAINTENANCE_STEPS } from '../data/maintenanceData.js';

/**
 * Routine maintenance checklist, red-line enforcement, and 100-point scoring engine.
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
      cableBoxOpened: false,
      cableBoxMeasured: false,
      checkedMountBolt: false,
      checkedHangingBolt: false,
      tightenedHangingBolt: false,
      checkedRailFit: false,
      checkedGap: false,
      tested2mm: false,
      tested4mm: false,
      crankInserted: false,
      crankTested: false,
      crankRemovedAndRestored: false,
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

  const getStepStatus = () => {
    const needsTighten = Boolean(scenario?.bolts?.BOLT_HANGING_IRON?.loose);
    const boltsDone = state.checkedMountBolt && state.checkedHangingBolt && (!needsTighten || state.tightenedHangingBolt);
    return {
      safety: state.safetyConfirmed,
      cable_box: state.cableBoxOpened && state.cableBoxMeasured,
      bolts: boltsDone,
      feeler: state.checkedRailFit && state.checkedGap,
      gauge_24: state.tested2mm && state.tested4mm,
      crank: state.crankTested && state.crankRemovedAndRestored
    };
  };

  const getCompletionPercent = () => {
    const st = getStepStatus();
    const done = MAINTENANCE_STEPS.filter((s) => st[s.key]).length;
    return Math.round((done / MAINTENANCE_STEPS.length) * 100);
  };

  const evaluate = () => {
    const st = getStepStatus();
    const breakdown = {
      safety: { label: '安全确认', max: 15, score: st.safety ? 15 : 0 },
      cable_box: {
        label: '电缆盒核查',
        max: 20,
        score: (state.cableBoxOpened ? 8 : 0) + (state.cableBoxMeasured ? 12 : 0)
      },
      bolts: {
        label: '螺栓敲检',
        max: 15,
        score: (() => {
          let s = 0;
          if (state.checkedMountBolt) s += 5;
          if (state.checkedHangingBolt) s += 5;
          const needsTighten = Boolean(scenario?.bolts?.BOLT_HANGING_IRON?.loose);
          if (!needsTighten || state.tightenedHangingBolt) s += 5;
          return s;
        })()
      },
      feeler: {
        label: '密贴与缺口',
        max: 15,
        score: (state.checkedRailFit ? 8 : 0) + (state.checkedGap ? 7 : 0)
      },
      gauge_24: {
        label: '2/4mm 试验',
        max: 20,
        score: (state.tested2mm ? 10 : 0) + (state.tested4mm ? 10 : 0)
      },
      crank: {
        label: '手摇与恢复',
        max: 15,
        score: (state.crankTested ? 10 : 0) + (state.crankRemovedAndRestored ? 5 : 0)
      }
    };

    const rawTotal = Object.values(breakdown).reduce((acc, b) => acc + b.score, 0);
    const redLineEvents = trace.filter((t) => t.isRedLine);
    const totalPenalty = redLineEvents.reduce((acc, e) => acc + e.penalty, 0);
    const finalScore = Math.max(0, Math.min(100, rawTotal - totalPenalty));
    const grade = finalScore >= 90 ? '优秀' : finalScore >= 80 ? '良好' : finalScore >= 60 ? '合格' : '待加强';

    const notes = [];
    if (!st.cable_box) notes.push('未完整执行电缆盒开盖与 287C 电压核查。');
    if (!st.bolts) notes.push('螺栓敲检未全覆盖或未完成松动隐患复紧。');
    if (!st.feeler) notes.push('未同时完成尖轨密贴长度与表示缺口塞尺测量。');
    if (!st.gauge_24) notes.push('2mm 锁闭与 4mm 不锁闭扳动试验未全部完成。');
    if (!st.crank) notes.push('未完成断电手摇把反弹手感检验或未及时拔出恢复遮断器。');
    if (totalPenalty > 0) notes.push(`触发安全红线扣分合计 -${totalPenalty} 分，须严守停断电与工具规范。`);
    if (notes.length === 0) {
      notes.push('完整规范完成日常检修 6 大工序（电缆盒→螺栓敲检→密贴缺口→2/4mm试验→手摇反弹→恢复供电），作业质量优秀。');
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
    getState: () => state,
    getStepStatus,
    getCompletionPercent,
    getTrace: () => [...trace]
  };
}

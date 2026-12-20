/**
 * Offline Socratic rule-based AI tutor fallback.
 * Always guides step-by-step without spoiling the direct diagnosis code.
 */

export function askRuleTutor({ scenario, flags, userQuestion = '', mode = 'teach' }) {
  if (!scenario) {
    return '请先选择一份故障剧本，我可以结合 T1–T6 曲线与 3D 结构逐步引导你排查。';
  }

  const hints = scenario.tutorHints || {};
  const q = String(userQuestion || '').toLowerCase();

  // Exam mode stays extra concise and avoids giving away which test point is faulty
  if (mode === 'exam') {
    if (!flags.safetyConfirmed) {
      return '【考核提示】操作带电或运动部位前，请先对照现场安全规程确认防护条件。';
    }
    if (!flags.inspectedCurve) {
      return '【考核提示】建议先对照基准曲线逐段核查 T1、T2、T3–T5 和 T6 的形态差异。';
    }
    return '【考核提示】当前为考核模式：请独立结合波形特征与实测工具读数做出判断，不提供直接结论提示。';
  }

  // Question-specific Socratic guidance
  if (q.includes('答案') || q.includes('是什么故障') || q.includes('哪个故障')) {
    return '我不会直接报出故障名称哦。咱们按老师傅的排查顺序来：先看 T1–T6 哪一段和基准曲线不一样？尤其是 T6 小尾巴还在不在？再对比你测到的缺口和电气读数，你很快就能自己判断出来！';
  }

  if (q.includes('t6') || q.includes('t7') || q.includes('尾巴') || q.includes('失表')) {
    return '好问题！区分两类失表的核心口诀是：“先看 T6 小尾巴，再量缺口与回路”。如果 T6 没有小尾巴且缺口偏离，检查柱没落槽；如果 T6 小尾巴完整且缺口合格，问题往往不在机械而在电气表示回路。';
  }

  if (q.includes('塞尺') || q.includes('缺口')) {
    return 'ZDJ9 双表示杆标准缺口为 2±0.5 mm。切换到【虚拟塞尺】后，点击 3D 场景中的“表示缺口检查点”即可读数。注意切勿把金属塞尺拿去触碰带电端子！';
  }

  // Workflow-progression Socratic hints
  if (!flags.inspectedCurve) {
    return `【第一步 · 审曲线】${hints.curveFocus || '请先点击或拖动 T1–T6 电流曲线，与虚线基准曲线做对比。'}`;
  }
  if (!flags.safetyConfirmed) {
    return `【第二步 · 保安全】${hints.safetyFocus || '接触内部结构或测点前，请先点击“安全确认”按钮。'}`;
  }
  if (!flags.openedCoverOrExploded) {
    return '【第三步 · 看结构】曲线和安全都确认好了。建议切换“开盖巡检”或“全拆解爆炸”，配合 X 光透视观察检查柱、动接点和传动杆件。';
  }
  const req = scenario.requiredTestPoints || [];
  const checked = new Set(flags.checkedTestPoints || []);
  if (req.some((id) => !checked.has(id))) {
    return `【第四步 · 用工具实测】${hints.inspectFocus || '请选用合适的虚拟工具（塞尺/测笔/目视排查）点击 3D 测点获取一手证据。'}`;
  }
  return `【第五步 · 综合定性】${hints.distinguishFocus || '你已经收集了关键证据！请综合 T1–T6 波形、缺口尺寸和回路读数，在左侧提交定性与处置建议。'}`;
}

/**
 * Offline Socratic rule-based AI tutor fallback.
 * Always guides step-by-step without spoiling the direct diagnosis code.
 */

export function askRuleTutor({ scenario, flags, userQuestion = '', mode = 'teach', appMode = 'diagnosis', maintSteps = null }) {
  const q = String(userQuestion || '').toLowerCase();

  if (appMode === 'maintenance') {
    if (q.includes('手摇') || q.includes('反弹')) {
      return '手摇把作业铁律：先断开遮断器再插入摇把！终点有轻微反弹（约 10°–20°）说明密贴力适中；若反弹明显偏大（如 45°+）且阻力沉重，说明密贴调整过紧，应微调密贴调整杆螺母后复测。';
    }
    if (q.includes('锤') || q.includes('螺栓') || q.includes('吊铁')) {
      return '小手锤敲检“听声辨松紧”：紧固的转辙机安装螺栓和钢枕吊铁螺栓声音清脆；若声音发闷、有颤音或伴随震动，多半已松动，须立即复紧并检查防松螺母与开口销！';
    }
    if (q.includes('2') || q.includes('4') || q.includes('试验')) {
      return '2mm/4mm 扳动试验口诀：“2mm 须锁闭有表示（绿灯），4mm 须不锁闭无表示（黄灯频闪）”。这是保障列车不压轨岔、尖轨密贴可靠的安全底线。';
    }
    if (maintSteps) {
      if (!maintSteps.safety) return '【检修第 1 步】先点左侧「安全确认」，做好现场防护后再碰设备。';
      if (!maintSteps.cable_box) return '【检修第 2 步】用【287C 万用表】打到 V~/V⎓ 点击「轨旁电缆盒(XB)」开盖核查表示电压（正常约 AC 42–60V / DC 18–26V）。';
      if (!maintSteps.bolts) return '【检修第 3 步】切到【小手锤】分别敲检「转辙机安装螺栓」与「钢枕吊铁螺栓」，若听出松动务必在弹窗中点击复紧紧固！';
      if (!maintSteps.feeler) return '【检修第 4 步】用【塞尺】测量「尖轨密贴长度（合格 ≥200mm）」和「表示缺口检查点（2±0.5mm）」。';
      if (!maintSteps.gauge_24) return '【检修第 5 步】切到【2/4mm锤】，分别做一次 2mm 锁闭试验和 4mm 不锁闭试验，记得最后取出垫块。';
      if (!maintSteps.crank) return '【检修第 6 步】务必先切换【遮断断电】，再插入【手摇把】摇动测反弹手感，最后拔出摇把并恢复供电！';
      return '6 大日常检修工序已全部达标！点击左侧「生成日常检修评定表」即可打印 A4 检修记录。';
    }
    return '日常检修按 6 步走：安全确认 → 电缆盒电压 → 小手锤敲检螺栓 → 塞尺查密贴缺口 → 2/4mm 试验 → 断电手摇测反弹并恢复。';
  }

  if (!scenario) {
    return '请先选择一份故障剧本，我可以结合 T1–T6 曲线与 3D 结构逐步引导你排查。';
  }

  const hints = scenario.tutorHints || {};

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

  if (q.includes('110') || q.includes('电压') || q.includes('380') || q.includes('287')) {
    return '现场判断要点：① 三相 AC 380V 仅在 6.5s 搬动过程中可测到，静止时约为 0.2V；② 五线制正常带载表示电压约为 AC 42–60V / DC 18–26V；③ 若测出 AC ~110V / DC 0V，那是空载开路故障电压，绝不是正常值！④ 用 287C 测 Ω/通断/二极管前务必先断开遮断器。';
  }

  if (q.includes('t6') || q.includes('t7') || q.includes('尾巴') || q.includes('失表')) {
    return '区分两类失表的核心口诀：“先看 6.5s 曲线 T6 小尾巴，再区分定反位量缺口与测 287C 电压”。若 T6 无小尾巴且故障位（如反位）缺口偏离 2±0.5mm，说明卡缺口未落槽；若 T6 小尾巴完整且故障位缺口合格，但表示电压呈 AC ~110V / DC 0V，问题就在表示回路开路。';
  }

  if (q.includes('塞尺') || q.includes('缺口')) {
    return '内锁闭 ZDJ9 双表示杆标准缺口在定位和反位都须为 2±0.5 mm。切记不要只在定位测到 2mm 就下结论，若故障发生在反位，一定要【▶ 操岔】或把时间游标拖到 6.5s 反位后再用【虚拟塞尺】测量！切勿拿金属塞尺碰带电端子。';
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

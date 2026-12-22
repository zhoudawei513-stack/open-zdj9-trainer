import { isEn } from '../i18n/i18n.js';

/**
 * Offline Socratic rule-based AI tutor fallback.
 * Always guides step-by-step without spoiling the direct diagnosis code.
 */

export function askRuleTutor({ scenario, flags, userQuestion = '', mode = 'teach', appMode = 'diagnosis', maintSteps = null }) {
  const q = String(userQuestion || '').toLowerCase();

  if (isEn()) {
    if (appMode === 'maintenance') {
      if (q.includes('gap') || q.includes('standard')) {
        return 'Indication gap standards: 1st traction (C-machine, no trailing protector) = 2±0.5 mm; 2nd traction (D-machine, with 28kN protector) = 4±1.5 mm. Always finish L0 stroke, L0.5 close-fit, and L1 2/4/6mm throw tests before adjusting L4 gap!';
      }
      if (q.includes('t6') || q.includes('t7')) {
        return 'Distinguish T6 vs T7 in 2 steps: (1) Check the 6.5s current curve for the T6 slow-release tail. Missing tail + off-center gap = T6 check pillar blocked. (2) Normal tail + ~110V AC / 0V DC = T7 open-circuit indication loss.';
      }
      if (q.includes('force') || q.includes('fy-15k') || q.includes('15mm')) {
        return 'FY-15K force test: cut start power before inserting the 15 mm block, restore power, then throw forward/reverse via the meter buttons or bottom Electric Throw Console. Rated windows: C 5.0–5.6 kN / D 7.6–8.2 kN.';
      }
      if (maintSteps) {
        if (!maintSteps.safety) return '[Step 1] Click Safety & Radio Confirm to start beacon protection.';
        if (!maintSteps.cable_box) return '[Step 2] Unlock lids/boxes with the Key and measure indication voltage (42–60V AC / 18–26V DC) using the 287C meter — works even with cutout open!';
        if (!maintSteps.bolts) return '[Step 3] Use the small hammer to tap-check mounting and hanging-iron bolts; tighten any loose bolt.';
        if (!maintSteps.stroke_fit) return '[Step 4] Measure L0 opening stroke (C 160±3 mm / D 70±3 mm) and L0.5 close-fit.';
        if (!maintSteps.gauge_24) return '[Step 5] Insert hammer then click Electric Throw Test: C-machine 2mm lock & 4mm non-lock; D-machine 6mm non-lock.';
        if (!maintSteps.force_test) return '[Step 6] Run standalone FY-15K force test (power off → insert 15 mm block → power on → throw N/R).';
        if (!maintSteps.crank_gap) return '[Step 7] Cut power to crank and check rebound, then measure L4 indication gaps with the gap gauge.';
        if (!maintSteps.lube_clean) return '[Step 8] Oil external slide plates/rods (NO oil on insulation!), lock all lids/boxes, and click Site Cleanup & Lockout.';
      }
      return 'All 8 steps complete! Click "Generate Maint. Report" to print your A4 assessment sheet.';
    }
    if (q.includes('t6') || q.includes('t7')) {
      return 'Rule of thumb: inspect the T6 slow-release tail first. Missing T6 tail + reverse gap >2.5 mm indicates T6 (check pillar blocked). Complete T6 tail + ~110V AC / 0V DC indicates T7 open-circuit indication loss.';
    }
    if (q.includes('gap')) {
      return 'Internal-locking ZDJ9 dual gaps must both be 2±0.5 mm (C-machine) in Normal AND Reverse! Throw or scrub to 6.5s Reverse before measuring with the feeler gauge.';
    }
    if (!flags.inspectedCurve) return '[Step 1] Click or drag along the 6.5s T1–T6 curve to compare it against the dashed baseline.';
    if (!flags.safetyConfirmed) return '[Step 2] Click Safety Confirm before unlocking or probing live/moving assemblies.';
    if (!flags.openedCoverOrExploded) return '[Step 3] Open the lid (with Key) or toggle Explode / X-Ray to inspect internal assemblies.';
    return '[Step 4] Use the matching virtual tool (287C meter or feeler gauge) to gather evidence, then submit your diagnosis.';
  }

  if (appMode === 'maintenance') {
    if (q.includes('优先级') || q.includes('顺序') || q.includes('开程') || q.includes('假开程') || q.includes('框架') || q.includes('顶铁') || q.includes('三道缝')) {
      return '道岔调整铁律（严禁倒序）：先工务（框架尺寸/顶铁<1.5mm/滑床板无吊空/三道缝）→ 0级开程(C机160±3mm/D机70±3mm) → 0.5级密贴长度(尖端≤0.2mm/中段≤1mm防假开程) → 1级一牵2/4mm与二牵6mm扳动试验 → 1.5级摩擦力(C机5.0–5.6kN/D机7.6–8.2kN) → 2级反弹 → 3级宏观密贴 → 4级表示缺口。开程不达标，暂停一切后续调整！';
    }
    if (q.includes('直尺') || q.includes('隐藏') || q.includes('盲测') || q.includes('词条') || q.includes('十字锤') || q.includes('缺口尺')) {
      return '真实实训操作提示：① 3D 浮动名称词条默认关闭，界面无遮挡，点击视口左上角或左侧「🏷 显示词条 ⇄ 🙈 隐藏词条」可随时切换；② 另有独立的「🎯 盲操考核（模糊步骤卡）」开关用于考核隐藏步骤文字；③ 切换【📐 钢直尺】点击开程测点弹出 300mm 钢直尺微距游标；④ 切换【📏 缺口检查尺】直接点击 C 机或 D 机真实表示缺口区，自动飞入微距视角并弹出交互式缺口测片比对小窗（C 机 2±0.5 mm 无挤脱器 / D 机 4±1.5 mm 含 28kN 挤脱器）。';
    }
    if (q.includes('d机') || q.includes('二牵') || q.includes('挤脱') || q.includes('6mm') || q.includes('70') || q.includes('刨切点') || q.includes('同步') || q.includes('岔心')) {
      return 'C 机与 D 机外形架构一致且同向安装，D 机位于 C 机后方（远离尖轨尖端朝向岔心方向），每台转辙机各配独立 HZ-12 电缆盒。核心结构差异：C 机（一牵）为不可挤型，右侧平整红壁、无挤脱器；D 机（二牵）为可挤型，右侧紧邻表示缺口集成大型橙红色 28±2 kN 挤脱器总成！D 机标准：开程 70±3 mm、缺口 4±1.5 mm、摩擦力 7.6–8.2 kN、刨切点 6 mm 不锁闭。';
    }
    if (q.includes('拉力') || q.includes('测力') || q.includes('fy-15k') || q.includes('15mm') || q.includes('压母') || q.includes('止动') || q.includes('摩擦') || q.includes('kn')) {
      return '独立【FY-15K 拉力测试仪】（与 287C 万用表为两块完全独立的仪表）操作规程：① 先断开遮断器，在牵引点夹入 15mm 障碍物并挂装传感器（带电夹入将触发安全红线扣 15 分）；② 恢复带电后点击仪表【②/③ 扳动测力】或视口底部/左侧【电动扳动台】触发正/反向空转测力；③ 对照标准（C机 5.0–5.6 kN / D机 7.6–8.2 kN，正反差 ≤0.6 kN，首稳差 ≤0.8 kN，转换阻力 ≤4.0 kN）；④ 超差时拆止动卡板标调摩擦压母复测，最后撤除障碍物！';
    }
    if (q.includes('扳动') || q.includes('电动') || q.includes('2/4') || q.includes('2mm') || q.includes('4mm')) {
      return '电动扳动试验分工与规程：① 视口底部【电动扳动台】与左侧栏【联控扳动】均支持电动换位、2/4/6mm 扳动试验与 15mm 拉力空转测力；② 第一牵引点（C 机）做【2mm 锁闭（启动片落下） / 4mm 不锁闭（断表示黄灯频闪）】；③ 第二牵引点（D 机）做【6mm 不锁闭试验】；④ 务必先夹入试验锤再点击【⚡ 扳动试验】，试验后右键锤体或点「取出垫块」恢复。';
    }
    if (q.includes('缺口') || q.includes('调整') || q.includes('来回')) {
      return '第4级表示缺口标准四步法（须在0–2级达标后进行）：①松开缺口调整固定螺母 → ②确保有/无扣轴套无缝贴合 → ③同步校准螺母与轴套并逐个紧固 → ④操动“3来回 → 做2/4mm密贴试验 → 再2来回”复核无跑偏！';
    }
    if (q.includes('110') || q.includes('电压') || q.includes('380') || q.includes('表示电') || q.includes('遮断')) {
      return '五线制电压口径：① 遮断器（安全开关）断开的仅是三相 AC 380V 启动电源，表示电无需闭合遮断器即可测试；② 表示电在【转辙机内部 Wago 端子排】与【HZ-12 电缆盒内部】两处均可测量（正常 AC 42–60V / DC 18–26V；开路 AC ~110V / DC 0V）；③ 用 287C 测 Ω/通断/二极管前仍须先断开遮断器。';
    }
    if (q.includes('注油') || q.includes('润滑') || q.includes('清洁') || q.includes('碳化') || q.includes('短路') || q.includes('氧化') || q.includes('场清')) {
      return '养护与工完场清铁律：① 选用【🛢️ 注油壶】给滑床板、锁闭铁注油孔、动作杆两侧与表示杆外部涂油；② 严禁对绝缘件、自动开闭器接点与干摩擦腔注油（否则触发 OIL_ON_INSULATION 扣 15 分）；③ 收尾须取出 2/4/6mm 锤与 15mm 障碍物、拔出手摇把恢复启动电、钥匙锁闭 C/D 机盖与电缆盒，再点击【🧹 工完场清 · 销点确认】。';
    }
    if (q.includes('联控') || q.includes('呼唤') || q.includes('应答')) {
      return '标准联控呼唤应答：到达道岔核对编号 → 请求扳动确认 → 室内同意注意安全 → 断开遮断器设红闪灯防护开展检修 → 试验完毕核对室内外表示一致、箱盒机盖加锁良好交付使用。';
    }
    if (q.includes('钥匙') || q.includes('开盖') || q.includes('关盖') || q.includes('工具')) {
      return '现场规程提示：① 系统常态下 C/D 转辙机与 HZ-12 电缆盒均处于关盖锁闭状态，须先选用【🔑 专用钥匙】点击机盖锁或电缆盒开锁掀盖后，方可触碰内部缺口与电气端子；② 系统严格校验工具匹配：非对应工具无法点击相关区域（悬停显示锁定提示），使用正确工具时 3D 区域会高亮并实时弹出数值反馈条。';
    }
    if (q.includes('手摇') || q.includes('反弹')) {
      return '手摇把作业铁律：先断开遮断器再插入摇把！插入后可拖动滑块（0°–720°）或点击双向按钮在定位(D)⇄反位(F)间摇动道岔，带动 3D 尖轨同步动作并实时更新定反位锁闭状态与 C/D 机表示缺口；C机严禁任何反弹（锁闭后多摇1/4圈观察动接点有无退趋势），若反弹达 45°+ 且阻力沉重，说明密贴过紧。';
    }
    if (q.includes('锤') || q.includes('螺栓') || q.includes('吊铁')) {
      return '小手锤敲检“听声辨松紧”：紧固的转辙机安装螺栓和钢枕吊铁螺栓声音清脆；若声音发闷、有颤音或伴随震动，多半已松动，须立即复紧并检查防松螺母与开口销！';
    }
    if (q.includes('2') || q.includes('4') || q.includes('试验')) {
      return '2mm/4mm 安全试验口诀：“2mm 内锁块落槽锁闭、启动片落下有绿灯表示；4mm 内锁块未锁闭、启动片仍在动作板上、动接点停在1/4排断表示（黄灯频闪）”。D机还须核查 6mm 不锁闭。';
    }
    if (maintSteps) {
      if (!maintSteps.safety) return '【检修第 1 步】先点左侧「联控与安全确认」，模拟呼唤应答并点亮红闪灯防护。';
      if (!maintSteps.cable_box) return '【检修第 2 步】用【287C 万用表】打到 V~/V⎓ 点击「HZ-12 电缆终端盒」开盖核查双排导轨端子、整流板与表示电压（正常约 AC 42–60V / DC 18–26V）。';
      if (!maintSteps.bolts) return '【检修第 3 步】切到【小手锤】分别敲检「转辙机安装螺栓」与「钢枕吊铁螺栓」（同步核查顶铁<1.5mm、三道缝），若听出松动务必点击复紧紧固！';
      if (!maintSteps.stroke_fit) return '【检修第 4 步】用【塞尺】测量「开程与密贴长度[0/0.5级]」（C机开程 160±3mm，尖端至一牵 ≤0.2mm、中段 ≤1.0mm 防假开程）。';
      if (!maintSteps.gauge_24) return '【检修第 5 步】切到【2/4mm锤】，分别做一次 2mm 锁闭试验和 4mm 不锁闭试验，记得最后取出垫块。';
      if (!maintSteps.crank_gap) return '【检修第 6 步】先切【遮断断电】插入【手摇把】测第2级反弹并拔出复位；再在 0–2 级全部达标后用【塞尺】复核/四步调整第4级表示缺口！';
      return '双周检 6 大工序与 7 级调整优先级已全部达标！点击左侧「生成日常检修评定表」即可打印 A4 检修记录。';
    }
    return '双周检按 6 步走：联控红闪灯 → HZ-12电缆盒电压 → 工电结合部与螺栓 → 0/0.5级开程密贴 → 1级2/4mm试验 → 2级断电手摇反弹与4级表示缺口。';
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

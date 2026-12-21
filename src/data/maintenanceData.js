/**
 * Routine maintenance scenarios, 7-level adjustment priority ladder,
 * standard radio call-and-response scripts, and 6-step inspection checklist
 * (100 pts total) for internal-locking ZDJ9 point machine field upkeep.
 *
 * All parameters represent general desensitized railway signaling standards.
 */

export const ADJUSTMENT_PRIORITY_LADDER = [
  {
    level: 'L-1',
    badge: '先工务',
    label: '框架/顶铁/三道缝',
    standard: 'P60-9 框架 1440/1511mm · 顶铁 <1.5mm · 滑床板无吊空',
    negotiable: '不可妥协',
    consequence: '工务基础不达标前，严禁以信号调整掩盖工务病害。'
  },
  {
    level: 'L0',
    badge: '0级',
    label: '开程',
    standard: 'C机 160±3 mm / D机 70±3 mm',
    negotiable: '不可妥协',
    consequence: '开程是基础；不达标将导致密贴无法调好与缺口跑偏，须暂停后续调整。'
  },
  {
    level: 'L0.5',
    badge: '0.5级',
    label: '密贴长度',
    standard: '尖端至一牵 ≤0.2 mm · 一牵至刨切点 ≤1.0 mm',
    negotiable: '不可妥协',
    consequence: '密贴长度不足易引发“假开程”，列车通过时尖轨有被挤开风险。'
  },
  {
    level: 'L1',
    badge: '1级',
    label: '2/4/6mm 扳动试验',
    standard: '一牵(C机) 2mm锁闭/4mm不锁闭 · 二牵(D机) 6mm不锁闭',
    negotiable: '不可妥协',
    consequence: '行车安全红线；须先夹入垫块再电动扳动：一牵 2mm 启动片须落下，4mm 与二牵 6mm 须不锁闭且断开表示。'
  },
  {
    level: 'L1.5',
    badge: '1.5级',
    label: '摩擦转换力',
    standard: 'C机 5.0–5.6 kN / D机 7.6–8.2 kN',
    negotiable: '不可妥协',
    consequence: '过小打滑不到位，过大易致 4mm 误锁闭及电机/推板套损伤。'
  },
  {
    level: 'L2',
    badge: '2级',
    label: '反弹控制',
    standard: 'C机严禁反弹 / D机允许轻微',
    negotiable: 'C机不可妥协',
    consequence: '锁闭后多摇 1/4 圈观察动接点有无退趋势，反弹易致四开失表。'
  },
  {
    level: 'L3',
    badge: '3级',
    label: '宏观密贴',
    standard: '视觉贴合与结合部平顺优化',
    negotiable: '可优化',
    consequence: '不得以“宏观密贴看起来不错”替代 2/4mm 安全试验。'
  },
  {
    level: 'L4',
    badge: '4级',
    label: '表示缺口',
    standard: 'C机 2±0.5 mm / D机 4±1.5 mm',
    negotiable: '严禁提前调整',
    consequence: '须在 0–2 级达标后调整；调后按“3来回→2/4mm→2来回”复核。'
  }
];

export const RADIO_PROTOCOL_SCRIPTS = {
  arrival: '室外：已到达道岔，核对编号无误，请求扳动确认 → 室内：同意扳动，注意安全 → 室外：请求开展检修，断开遮断器并设红闪灯防护。',
  closeout: '室外：检修及试验完毕，室内外表示核对一致，箱盒机盖加锁良好，人员工具出清，交付使用。'
};

export const MAINTENANCE_STEPS = [
  { key: 'safety', label: '联控确认与安全防护', points: 10 },
  { key: 'cable_box', label: '开盖与表示电核查（机内/盒）', points: 15 },
  { key: 'bolts', label: '工电结合部与螺栓敲检', points: 10 },
  { key: 'stroke_fit', label: '第0/0.5级 开程与密贴长度', points: 10 },
  { key: 'gauge_24', label: '第1级 一牵2/4mm与二牵6mm', points: 15 },
  { key: 'force_test', label: '第1.5级 摩擦转换力拉力测试', points: 10 },
  { key: 'crank_gap', label: '第2级手摇反弹与第4级缺口', points: 15 },
  { key: 'lube_clean', label: '注油养护与工完场清（加锁销点）', points: 15 }
];

export const MAINTENANCE_RED_LINES = [
  { code: 'NO_SAFETY_CONFIRM', penalty: 20, message: '未执行联控确认与安全防护即触碰道岔、螺栓或电缆盒测点' },
  { code: 'CRANK_WITHOUT_CUTOFF', penalty: 20, message: '未断开安全开关遮断器即强行插入手摇把（严重违章！）' },
  { code: 'WRONG_METER_RANGE', penalty: 15, message: '带电状态下将 287C 万用表置于电阻/通断/二极管档测量' },
  { code: 'WRONG_TOOL_SAFETY', penalty: 15, message: '严禁使用金属塞尺或小手锤触碰电缆盒带电端子' },
  { code: 'PRIORITY_OUT_OF_ORDER', penalty: 10, message: '违反道岔调整优先级铁律：未完成第0级开程、第0.5级密贴长度及第1级一牵 2/4mm 与二牵 6mm 扳动试验前，严禁提前核查或调整第4级表示缺口！' },
  { code: 'FORCE_TEST_WITHOUT_CUTOFF', penalty: 15, message: '未断开安全开关遮断器即向尖轨间夹入 15mm 障碍物或安装拉力测试仪传感器！' },
  { code: 'OIL_ON_INSULATION', penalty: 15, message: '严禁对绝缘件、自动开闭器接点与干摩擦腔注油（防碳化短路及摩擦力失稳！）' }
];

export const MAINTENANCE_SCENARIOS = [
  {
    id: 'MAINT-STD-01',
    title: '标准双周检日常演练（P60-9 内锁闭 · 状态良好）',
    difficulty: 'L1',
    requireDMachineForce: false,
    description: '模拟双周检标准流程：联控设红闪灯 → HZ-12 电缆盒/机内表示电核查 → 工电结合部与螺栓敲检 → 第0/0.5级开程密贴 → 第1级一牵 2/4mm 与二牵 6mm 电动扳动试验 → 第1.5级拉力测力 → 第2级手摇反弹与第4级表示缺口复核。',
    dMachine: {
      label: 'D 机（第二牵引点）',
      strokeMm: 70,
      strokeStd: '70±3 mm',
      gapNormalMm: 4.0,
      gapReverseMm: 4.0,
      gapStd: '4±1.5 mm',
      reboundDeg: 16,
      mm6: {
        status: 'normal',
        locks: false,
        value: 'D机刨切点 6 mm 不锁闭试验：合格（未锁闭 · 断表示黄灯频闪）',
        hint: '第二牵引点刨切处夹入 6 mm 试验锤可靠不锁闭，确保长尖轨密贴可靠。'
      }
    },
    forceTest: {
      C: { minKn: 5.0, maxKn: 5.6, nominalKn: 5.30, fwdKn: 5.32, revKn: 5.18, firstKn: 5.54, resistKn: 2.8, needsCalibrate: false },
      D: { minKn: 7.6, maxKn: 8.2, nominalKn: 7.90, fwdKn: 7.88, revKn: 7.74, firstKn: 8.16, resistKn: 3.1, needsCalibrate: false }
    },
    frameCheck: {
      railType: 'P60-9',
      tipWidthMm: 1440,
      midWidthMm: 1511,
      topIronGapMm: 0.8,
      slidePlateNote: '一/二牵前后滑床板摩擦均匀，无连续三块吊空',
      threeGapsOk: true
    },
    strokeMm: 160,
    strokeStd: '160±3 mm (C机)',
    frictionKn: 5.3,
    frictionStd: '5.0–5.6 kN (C机)',
    cableBox: {
      label: 'HZ-12 电缆终端盒',
      condition: '盒内干燥清洁，双排导轨端子紧固、线号清晰，绿板双电阻与双二极管整流模块无烧蚀发热',
      readings: {
        v_ac: { status: 'normal', value: '52.8 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC；搬动电压须 ≥360 VAC±3%，工作电流 ≤2.0 A）' },
        v_dc: { status: 'normal', value: '23.0 V DC', hint: '半波整流直流分量正常（标准 18–26 V DC）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测表示回路等效阻抗正常' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '串联限流电阻与二极管，非直通短路' },
        diode: { status: 'normal', value: '0.58 V', hint: '整流二极管正向压降正常' }
      }
    },
    bolts: {
      BOLT_MOUNT_FOOT: {
        label: '转辙机四角安装螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 四角地脚螺栓紧固无松动',
        hint: '防松双螺母与开口销齐全，外壳与基本轨垂直偏差 ≤10mm，顶铁间隙 0.8mm（<1.5mm 未顶死）'
      },
      BOLT_HANGING_IRON: {
        label: '钢枕吊铁螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 吊铁螺栓紧固可靠',
        hint: '槽型钢枕与轨底扣压严密，三道缝状态良好，无滑床板吊空窜动痕迹'
      }
    },
    railFit: {
      label: '开程与密贴长度 [第0/0.5级]',
      strokeMm: 160,
      tipGapMm: 0.15,
      midGapMm: 0.6,
      clearanceMm: 0.15,
      lengthMm: 260,
      status: 'normal',
      value: '第0级开程 160 mm（标准 160±3 mm） · 第0.5级密贴：尖端至一牵 0.15 mm（≤0.2）、中段 0.6 mm（≤1.0）',
      hint: 'P60-9 框架 1440/1511mm 合格、顶铁 0.8mm 未顶死、三道缝合格；无假开程隐患。'
    },
    gap: {
      label: '表示缺口 [第4级]',
      normalMm: 2.0,
      reverseMm: 2.0,
      needsAdjust: false,
      status: 'normal',
      value: '定位 2.0 mm / 反位 2.0 mm（合格 2±0.5 mm）',
      hint: '在 0–2 级达标前提下复核：定位与反位双侧表示缺口均居中对称。'
    },
    gauge24: {
      mm2: {
        status: 'normal',
        locks: true,
        value: '2 mm 锁闭试验：合格（内锁块锁闭到位 · 启动片落下 · 绿灯有表示）',
        hint: '尖轨夹入 2 mm 试验锤后，内锁块可靠锁入锁闭铁缺口，启动片从动作板落下，表示电路闭合。'
      },
      mm4: {
        status: 'normal',
        locks: false,
        value: '4 mm 不锁闭试验：合格（内锁块未锁闭 · 启动片仍在动作板上 · 动接点悬空在1/4排 · 黄灯频闪）',
        hint: '尖轨夹入 4 mm 试验锤后，内锁块无法锁闭，启动片未落下，动接点停在 1、4 排不切换，可靠断开表示。'
      }
    },
    crank: {
      reboundDeg: 8,
      feel: 'normal',
      value: '手摇顺畅无卡滞 · 终点无异常反弹（回弹约 8° · C机达标）',
      hint: '锁闭后继续多摇 1/4 圈观察：动接点环无退出静接点片趋势；摩擦转换力 5.3 kN（5.0–5.6 kN）。'
    }
  },
  {
    id: 'MAINT-HAZ-02',
    title: '带隐患巡检（吊铁螺栓松动 + 密贴偏紧反弹大）',
    difficulty: 'L2',
    requireDMachineForce: false,
    description: '模拟日常巡检隐蔽病害识别：小手锤听声发现钢枕吊铁螺栓松动（须复紧闭环），手摇把终点回弹偏大提示密贴过紧需微调密贴调整杆；同时严守“先0–1级后4级”优先级规则。',
    dMachine: {
      label: 'D 机（第二牵引点）',
      strokeMm: 70,
      strokeStd: '70±3 mm',
      gapNormalMm: 4.0,
      gapReverseMm: 4.0,
      gapStd: '4±1.5 mm',
      reboundDeg: 18,
      mm6: {
        status: 'normal',
        locks: false,
        value: 'D机刨切点 6 mm 不锁闭试验：合格（未锁闭 · 断表示黄灯频闪）',
        hint: '第二牵引点刨切处夹入 6 mm 试验锤可靠不锁闭。'
      }
    },
    forceTest: {
      C: { minKn: 5.0, maxKn: 5.6, nominalKn: 5.30, fwdKn: 5.48, revKn: 5.34, firstKn: 5.68, resistKn: 3.1, needsCalibrate: false },
      D: { minKn: 7.6, maxKn: 8.2, nominalKn: 7.90, fwdKn: 7.94, revKn: 7.80, firstKn: 8.22, resistKn: 3.2, needsCalibrate: false }
    },
    frameCheck: {
      railType: 'P60-9',
      tipWidthMm: 1440,
      midWidthMm: 1511,
      topIronGapMm: 0.9,
      slidePlateNote: '滑床板无连续吊空，密贴侧受力偏大',
      threeGapsOk: true
    },
    strokeMm: 161,
    strokeStd: '160±3 mm (C机)',
    frictionKn: 5.5,
    frictionStd: '5.0–5.6 kN (C机)',
    cableBox: {
      label: 'HZ-12 电缆终端盒',
      condition: '盒内干燥清洁，Wago 导轨端子无虚接，发现轻微浮灰已标记清扫（双电阻与二极管板正常）',
      readings: {
        v_ac: { status: 'normal', value: '51.9 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC；搬动电压 ≥360 VAC±3%）' },
        v_dc: { status: 'normal', value: '22.4 V DC', hint: '半波整流直流分量正常（标准 18–26 V DC）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测表示回路阻抗正常' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '正常回路串联元件' },
        diode: { status: 'normal', value: '0.57 V', hint: '整流二极管正向压降正常' }
      }
    },
    bolts: {
      BOLT_MOUNT_FOOT: {
        label: '转辙机四角安装螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 四角地脚螺栓紧固无松动',
        hint: '机座与钢枕贴合牢固，顶铁间隙 0.9mm（<1.5mm）'
      },
      BOLT_HANGING_IRON: {
        label: '钢枕吊铁螺栓',
        loose: true,
        soundType: 'loose',
        value: '⚠ 敲击声闷哑有颤音！左前吊铁螺栓松动约 1.5 圈',
        hint: '长期受列车震动导致防松螺母退扣，请点击下方【复紧紧固】消除隐患'
      }
    },
    railFit: {
      label: '开程与密贴长度 [第0/0.5级]',
      strokeMm: 161,
      tipGapMm: 0.12,
      midGapMm: 0.5,
      clearanceMm: 0.12,
      lengthMm: 295,
      status: 'normal',
      value: '第0级开程 161 mm（160±3 mm） · 第0.5级密贴：尖端 0.12 mm（≤0.2）、中段 0.5 mm（≤1.0）密贴偏紧',
      hint: '开程与密贴长度合格，但贴靠阻力偏大，须结合第2级手摇反弹手感进一步评估。'
    },
    gap: {
      label: '表示缺口 [第4级]',
      normalMm: 2.0,
      reverseMm: 2.2,
      needsAdjust: false,
      status: 'normal',
      value: '定位 2.0 mm / 反位 2.2 mm（均在 2±0.5 mm 合格窗口内）',
      hint: '表示缺口合格，暂无影响表示风险。'
    },
    gauge24: {
      mm2: {
        status: 'normal',
        locks: true,
        value: '2 mm 锁闭试验：合格（内锁块锁闭到位 · 启动片落下 · 绿灯有表示）',
        hint: '密贴偏紧，虽 2 mm 锁闭但转换阻力偏高（摩擦转换力 5.5 kN 接近上限）。'
      },
      mm4: {
        status: 'normal',
        locks: false,
        value: '4 mm 不锁闭试验：合格（内锁块未锁闭 · 启动片仍在动作板上 · 动接点停在1/4排 · 黄灯频闪）',
        hint: '4 mm 时检查柱可靠不落槽，断开表示电路。'
      }
    },
    crank: {
      reboundDeg: 48,
      feel: 'tight',
      value: '⚠ 终点阻力明显偏大 · 反弹约 48°（C机严禁反弹！密贴过紧）',
      hint: '锁闭后继续摇 1/4 圈可见动接点受挤压弹性回退；易加剧滚珠丝杠与锁块磨损，建议微调密贴调整杆螺母后复测 2/4mm 安全试验。'
    }
  },
  {
    id: 'MAINT-PRIO-03',
    title: '综合整治优先级调校（反位缺口偏大 3.4mm · 严禁先调缺口）',
    difficulty: 'L3',
    requireDMachineForce: false,
    description: '模拟工电联合整治复查调校：反位表示缺口偏移至 3.4 mm。必须先按优先级完成框架/开程(160mm) → 密贴长度(≤0.2/1mm) → 2/4mm安全试验 → 断电手摇反弹，最后执行缺口四步调整及“3来回→2/4mm→2来回”复核闭环！',
    dMachine: {
      label: 'D 机（第二牵引点）',
      strokeMm: 70,
      strokeStd: '70±3 mm',
      gapNormalMm: 4.0,
      gapReverseMm: 4.0,
      gapStd: '4±1.5 mm',
      reboundDeg: 14,
      mm6: {
        status: 'normal',
        locks: false,
        value: 'D机刨切点 6 mm 不锁闭试验：合格（未锁闭 · 断表示黄灯频闪）',
        hint: '第二牵引点刨切处夹入 6 mm 试验锤可靠不锁闭。'
      }
    },
    forceTest: {
      C: { minKn: 5.0, maxKn: 5.6, nominalKn: 5.30, fwdKn: 5.26, revKn: 5.14, firstKn: 5.46, resistKn: 2.7, needsCalibrate: false },
      D: { minKn: 7.6, maxKn: 8.2, nominalKn: 7.90, fwdKn: 7.86, revKn: 7.72, firstKn: 8.10, resistKn: 3.0, needsCalibrate: false }
    },
    frameCheck: {
      railType: 'P60-9',
      tipWidthMm: 1440,
      midWidthMm: 1511,
      topIronGapMm: 0.7,
      slidePlateNote: '工务已拨道整治到位，滑床板无吊空',
      threeGapsOk: true
    },
    strokeMm: 160,
    strokeStd: '160±3 mm (C机)',
    frictionKn: 5.2,
    frictionStd: '5.0–5.6 kN (C机)',
    cableBox: {
      label: 'HZ-12 电缆终端盒',
      condition: '盒内密封完好，双排导轨端子紧固无锈蚀，绿板整流电阻与二极管状态正常',
      readings: {
        v_ac: { status: 'normal', value: '53.1 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC）' },
        v_dc: { status: 'normal', value: '23.2 V DC', hint: '半波整流直流分量正常（标准 18–26 V DC）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测表示回路阻抗正常' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '正常串联限流元件' },
        diode: { status: 'normal', value: '0.58 V', hint: '整流二极管正向压降正常' }
      }
    },
    bolts: {
      BOLT_MOUNT_FOOT: {
        label: '转辙机四角安装螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 四角地脚螺栓紧固无松动',
        hint: '防松螺母与开口销齐全，顶铁间隙 0.7mm（<1.5mm）'
      },
      BOLT_HANGING_IRON: {
        label: '钢枕吊铁螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 吊铁螺栓紧固可靠',
        hint: '三道缝符合标准，尖轨与基本轨无爬行窜动'
      }
    },
    railFit: {
      label: '开程与密贴长度 [第0/0.5级]',
      strokeMm: 160,
      tipGapMm: 0.16,
      midGapMm: 0.7,
      clearanceMm: 0.16,
      lengthMm: 245,
      status: 'normal',
      value: '第0级开程 160 mm（达标） · 第0.5级密贴：尖端至一牵 0.16 mm（≤0.2）、中段 0.7 mm（≤1.0）',
      hint: '基础项已达标，允许进入第1级 2/4mm 安全试验；若开程超差须先在方钢绝缘垫与尖轨间加减调整片。'
    },
    gap: {
      label: '表示缺口 [第4级]',
      normalMm: 2.0,
      reverseMm: 3.4,
      needsAdjust: true,
      status: 'abnormal',
      value: '⚠ 定位 2.0 mm / 反位 3.4 mm（超差！标准 2±0.5 mm）',
      hint: '已完成第0–2级校验！请点击下方执行标准四步调整法：①松开固定螺母 → ②贴合有/无扣轴套 → ③同步校准并逐个紧固 → ④操动“3来回→2/4mm试验→2来回”复核！'
    },
    gauge24: {
      mm2: {
        status: 'normal',
        locks: true,
        value: '2 mm 锁闭试验：合格（内锁块锁闭到位 · 启动片落下 · 绿灯有表示）',
        hint: '机械密贴与锁闭力达标，可放心推进后续级次。'
      },
      mm4: {
        status: 'normal',
        locks: false,
        value: '4 mm 不锁闭试验：合格（内锁块未锁闭 · 启动片仍在动作板上 · 动接点停在1/4排 · 黄灯频闪）',
        hint: '4 mm 安全红线试验合格。'
      }
    },
    crank: {
      reboundDeg: 10,
      feel: 'normal',
      value: '手摇顺畅 · 终点回弹约 10°（无异常反弹 · 摩擦转换力 5.2 kN）',
      hint: '0–2 级机械与安全基础已全部通过，现在可以安全执行第4级表示缺口四步调整！'
    }
  },
  {
    id: 'MAINT-D-FORCE-04',
    title: '双机协同与摩擦力标调（D机摩擦力偏大 8.74kN + 6mm刨切点）',
    difficulty: 'L3',
    requireDMachineForce: true,
    description: '模拟双机牵引（C+D）道岔综合整治：使用独立【拉力测试仪】按“先断电夹15mm障碍物→复电正反空转测力”规程排查，识别 D 机摩擦转换力超标（8.74 kN > 8.2 kN）并在线标调压母至额定窗口，同步核验 D 机 70mm 开程、4mm 缺口与刨切点 6mm 不锁闭试验。',
    frameCheck: {
      railType: 'P60-9',
      tipWidthMm: 1440,
      midWidthMm: 1511,
      topIronGapMm: 0.8,
      slidePlateNote: '双机牵引全段滑床板无吊空，第二牵引点动作滞后轻微偏重',
      threeGapsOk: true
    },
    strokeMm: 160,
    strokeStd: '160±3 mm (C机)',
    frictionKn: 5.3,
    frictionStd: '5.0–5.6 kN (C机) / 7.6–8.2 kN (D机)',
    dMachine: {
      label: 'D 机（第二牵引点）',
      strokeMm: 70,
      strokeStd: '70±3 mm',
      gapNormalMm: 4.0,
      gapReverseMm: 4.0,
      gapStd: '4±1.5 mm',
      reboundDeg: 28,
      mm6: {
        status: 'normal',
        locks: false,
        value: 'D机刨切点 6 mm 不锁闭试验：合格（摩擦标调后 6mm 可靠不锁闭 · 黄灯频闪）',
        hint: '若 D 机摩擦力过大（>8.2 kN）极易导致 6 mm 误锁闭；标调回 7.6–8.2 kN 后复核 6 mm 试验可靠断表示。'
      }
    },
    forceTest: {
      C: { minKn: 5.0, maxKn: 5.6, nominalKn: 5.30, fwdKn: 5.28, revKn: 5.16, firstKn: 5.48, resistKn: 2.9, needsCalibrate: false },
      D: {
        minKn: 7.6,
        maxKn: 8.2,
        nominalKn: 7.92,
        fwdKn: 8.74,
        revKn: 8.62,
        firstKn: 9.08,
        resistKn: 3.6,
        needsCalibrate: true,
        issueHint: '⚠ D 机摩擦转换力 8.74 kN 超出上限（7.6–8.2 kN）！摩擦力过大易引发 6mm 误锁闭、加剧机内反弹与推板套/滚珠损伤，请点击下方标调摩擦压母！'
      }
    },
    cableBox: {
      label: 'C机 HZ-12 电缆终端盒',
      condition: '盒内干燥清洁，双排导轨端子紧固无锈蚀，绿板整流电阻与二极管状态正常',
      readings: {
        v_ac: { status: 'normal', value: '52.6 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC）' },
        v_dc: { status: 'normal', value: '22.9 V DC', hint: '半波整流直流分量正常（标准 18–26 V DC）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测表示回路阻抗正常' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '正常串联限流元件' },
        diode: { status: 'normal', value: '0.58 V', hint: '整流二极管正向压降正常' }
      }
    },
    dCableBox: {
      label: 'D机 HZ-12 电缆终端盒',
      condition: '每台转辙机独立配箱；D 机盒内干燥清洁，Wago 端子排与双电阻整流板完好',
      readings: {
        v_ac: { status: 'normal', value: '52.4 V AC', hint: 'D 机带载正常交流表示电压（标准 42–60 V AC）' },
        v_dc: { status: 'normal', value: '22.8 V DC', hint: 'D 机半波整流直流分量正常（标准 18–26 V DC）' },
        ohm: { status: 'normal', value: '1.2 kΩ', hint: '断电测 D 机表示回路阻抗正常' },
        cont: { status: 'normal', value: '不蜂鸣（1.2 kΩ）', hint: '正常串联限流元件' },
        diode: { status: 'normal', value: '0.58 V', hint: '整流二极管正向压降正常' }
      }
    },
    bolts: {
      BOLT_MOUNT_FOOT: {
        label: '转辙机四角安装螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 四角地脚螺栓紧固无松动',
        hint: '防松双螺母与开口销齐全，顶铁间隙 0.8mm（<1.5mm）'
      },
      BOLT_HANGING_IRON: {
        label: '钢枕吊铁螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 吊铁螺栓紧固可靠',
        hint: '三道缝符合标准，尖轨无爬行窜动'
      }
    },
    railFit: {
      label: '开程与密贴长度 [第0/0.5级]',
      strokeMm: 160,
      tipGapMm: 0.14,
      midGapMm: 0.6,
      clearanceMm: 0.14,
      lengthMm: 255,
      status: 'normal',
      value: 'C机第0级开程 160 mm · 第0.5级密贴：尖端 0.14 mm（≤0.2）、中段 0.6 mm（≤1.0）',
      hint: '请继续核查【D机二牵[70mm/6mm/4mm]】并用独立【拉力测试仪】检查 D 机摩擦转换力！'
    },
    gap: {
      label: '表示缺口 [第4级]',
      normalMm: 2.0,
      reverseMm: 2.0,
      needsAdjust: false,
      status: 'normal',
      value: 'C机定位 2.0 mm / 反位 2.0 mm · D机定反位 4.0 mm（均达标）',
      hint: '0–2 级达标后复核双机表示缺口均在标准范围内。'
    },
    gauge24: {
      mm2: {
        status: 'normal',
        locks: true,
        value: '2 mm 锁闭试验：合格（C机内锁块锁闭到位 · 启动片落下 · 绿灯有表示）',
        hint: '一牵 2 mm 锁闭合格。'
      },
      mm4: {
        status: 'normal',
        locks: false,
        value: '4 mm 不锁闭试验：合格（C机内锁块未锁闭 · 启动片仍在动作板上 · 黄灯频闪）',
        hint: '一牵 4 mm 不锁闭合格，请继续完成 D 机刨切点 6 mm 试验与独立测力仪标调！'
      }
    },
    crank: {
      reboundDeg: 12,
      feel: 'normal',
      value: '手摇顺畅 · C机终点无异常反弹（回弹约 12°）',
      hint: 'D 机摩擦标调完成后双机协调性恢复正常。'
    }
  }
];

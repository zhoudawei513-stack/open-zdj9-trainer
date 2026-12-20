/**
 * Routine maintenance scenarios & 6 standard inspection steps (total 100 pts)
 * for internal-locking ZDJ9 point machine field upkeep practice.
 */

export const MAINTENANCE_STEPS = [
  { key: 'safety', label: '安全防护确认', points: 15 },
  { key: 'cable_box', label: '电缆盒开盖与 287C 电压核查', points: 20 },
  { key: 'bolts', label: '小手锤敲检安装/吊铁螺栓', points: 15 },
  { key: 'feeler', label: '塞尺查密贴长度与表示缺口', points: 15 },
  { key: 'gauge_24', label: '2mm/4mm 锤扳动试验', points: 20 },
  { key: 'crank', label: '断电手摇把操岔与反弹检验', points: 15 }
];

export const MAINTENANCE_RED_LINES = [
  { code: 'NO_SAFETY_CONFIRM', penalty: 20, message: '未执行安全确认即触碰道岔、螺栓或电缆盒测点' },
  { code: 'CRANK_WITHOUT_CUTOFF', penalty: 20, message: '未断开安全开关遮断器即强行插入手摇把（严重违章！）' },
  { code: 'WRONG_METER_RANGE', penalty: 15, message: '带电状态下将 287C 万用表置于电阻/通断/二极管档测量' },
  { code: 'WRONG_TOOL_SAFETY', penalty: 15, message: '严禁使用金属塞尺或小手锤触碰电缆盒带电端子' }
];

export const MAINTENANCE_SCENARIOS = [
  {
    id: 'MAINT-STD-01',
    title: '标准日常检修演练（设备状态良好）',
    difficulty: 'L1',
    description: '模拟站场日常巡检标准作业：全部 6 大工序与 5 种检修小工具走通一轮，核实电缆盒电压、螺栓紧固、密贴长度、缺口、2/4mm 试验与手摇反弹手感均达标。',
    cableBox: {
      label: '轨旁电缆盒（XB 终端盒）',
      condition: '盒内干燥清洁，端子排无锈蚀、线号清晰',
      readings: {
        v_ac: { status: 'normal', value: '52.8 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC）' },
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
        hint: '防松双螺母与开口销齐全，开口角度达标'
      },
      BOLT_HANGING_IRON: {
        label: '钢枕吊铁螺栓',
        loose: false,
        soundType: 'tight',
        value: '敲击声清脆 · 吊铁螺栓紧固可靠',
        hint: '槽型钢枕与基本轨轨底扣压严密，无窜动痕迹'
      }
    },
    railFit: {
      label: '尖轨密贴长度检查',
      clearanceMm: 0.3,
      lengthMm: 260,
      status: 'normal',
      value: '间隙 0.3 mm · 密贴长度 260 mm（合格 ≥200 mm）',
      hint: '第一牵引点至尖端密贴良好，塞尺插入受阻无贯通缝隙'
    },
    gap: {
      label: '表示缺口检查点',
      normalMm: 2.0,
      reverseMm: 2.0,
      status: 'normal',
      value: '定位 2.0 mm / 反位 2.0 mm（合格 2±0.5 mm）',
      hint: '定位与反位双侧表示缺口均居中对称'
    },
    gauge24: {
      mm2: { status: 'normal', locks: true, value: '2 mm 锁闭试验：合格（可靠锁闭 · 有表示绿灯）', hint: '尖轨夹入 2 mm 试验垫块后，转辙机可完整锁闭到位并给出表示' },
      mm4: { status: 'normal', locks: false, value: '4 mm 不锁闭试验：合格（被顶阻未锁闭 · 无表示黄灯频闪）', hint: '尖轨夹入 4 mm 试验垫块后，检查柱不落槽，可靠断开表示' }
    },
    crank: {
      reboundDeg: 14,
      feel: 'normal',
      value: '手摇顺畅无卡滞 · 终点回弹约 14°（密贴力适中）',
      hint: '正常手摇阻力均匀，锁闭到位后有轻微弹性回弹属正常手感'
    }
  },
  {
    id: 'MAINT-HAZ-02',
    title: '带隐患日常巡检（吊铁螺栓松动 + 密贴偏紧反弹大）',
    difficulty: 'L2',
    description: '模拟日常巡检中隐蔽病害识别：小手锤听声发现钢枕吊铁螺栓松动（须执行复紧闭环），手摇把终点回弹偏大提示密贴力过紧需微调密贴调整杆。',
    cableBox: {
      label: '轨旁电缆盒（XB 终端盒）',
      condition: '盒内干燥清洁，发现轻微浮灰，已标记清扫',
      readings: {
        v_ac: { status: 'normal', value: '51.9 V AC', hint: '带载正常交流表示电压（标准 42–60 V AC）' },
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
        hint: '机座与钢枕贴合牢固'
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
      label: '尖轨密贴长度检查',
      clearanceMm: 0.2,
      lengthMm: 295,
      status: 'normal',
      value: '间隙 0.2 mm · 密贴长度 295 mm（密贴偏紧，合格 ≥200 mm）',
      hint: '密贴长度充足但贴靠压力偏大，须结合手摇反弹手感判断是否过紧'
    },
    gap: {
      label: '表示缺口检查点',
      normalMm: 2.0,
      reverseMm: 2.2,
      status: 'normal',
      value: '定位 2.0 mm / 反位 2.2 mm（均在 2±0.5 mm 合格窗口内）',
      hint: '表示缺口合格，暂无影响表示风险'
    },
    gauge24: {
      mm2: { status: 'normal', locks: true, value: '2 mm 锁闭试验：合格（锁闭到位 · 有表示绿灯）', hint: '密贴偏紧，虽 2 mm 锁闭但动作阻力偏高' },
      mm4: { status: 'normal', locks: false, value: '4 mm 不锁闭试验：合格（未锁闭 · 无表示黄灯频闪）', hint: '4 mm 时检查柱可靠不落槽' }
    },
    crank: {
      reboundDeg: 48,
      feel: 'tight',
      value: '⚠ 终点阻力明显偏大 · 反弹约 48°（密贴调整过紧！）',
      hint: '手摇到位后明显反弹，易加剧锁块磨损与 T3–T5 电流抬升，建议微调密贴调整杆螺母后复测'
    }
  }
];

import { ADJUSTMENT_PRIORITY_LADDER, MAINTENANCE_STEPS, RADIO_PROTOCOL_SCRIPTS } from '../data/maintenanceData.js';
import { isEn, t, MAINT_SCENARIO_EN, STEP_EN, PRIO_EN } from '../i18n/i18n.js';

/**
 * Routine Maintenance Mode left control cockpit + bottom 6-step job card
 * with 7-level adjustment priority ladder & radio call-and-response cue.
 */
export function createMaintenanceUI(leftSlot, rightSlot, scenarios, callbacks = {}) {
  const left = document.createElement('div');
  left.className = 'trn-cockpit mnt-cockpit';
  left.innerHTML = `
    <div class="trn-section">
      <div class="trn-kicker">MAINTENANCE SCENARIO</div>
      <select id="mnt-scenario-select" class="trn-select" aria-label="选择日常检修情境"></select>
      <p id="mnt-scenario-desc" class="trn-desc"></p>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">SAFETY & START POWER CUTOFF</div>
      <div class="trn-safety-row">
        <button type="button" id="mnt-btn-safety" class="trn-btn trn-btn-safety">☐ 联控与安全确认</button>
        <button type="button" id="mnt-btn-power" class="trn-btn trn-btn-power is-live" title="遮断器仅断开三相启动电源，表示回路仍可测电压">⚡ 启动电接通</button>
      </div>
      <div id="mnt-radio-tip" class="mnt-radio-tip">${RADIO_PROTOCOL_SCRIPTS.arrival}</div>
      <div id="mnt-redline-banner" class="trn-redline-banner" hidden></div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">9 FIELD TOOLS & METERS</div>
      <div class="mnt-tool-grid" role="group" aria-label="日常检修小工具与独立仪表">
        <button type="button" class="trn-tool-btn is-active" data-mnt-tool="key">🔑 专用钥匙</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="ruler">📐 钢直尺</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="feeler">📏 缺口尺</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="hammer">🔨 小手锤</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="gauge_24">⚖️ 2/4/6锤</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="crank">🔄 手摇把</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="meter_287c">📟 287C表</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="force_gauge">🏋️ 拉力仪</button>
        <button type="button" class="trn-tool-btn" data-mnt-tool="oiler">🛢️ 注油壶</button>
      </div>
    </div>

    <div class="trn-section" id="mnt-throw-box">
      <div class="trn-kicker">ELECTRIC SWITCH THROW</div>
      <div class="trn-grid-3">
        <button type="button" class="trn-mini-btn" id="mnt-btn-throw-normal">⬅ 定位(D)</button>
        <button type="button" class="trn-mini-btn trn-btn-throw-main" id="mnt-btn-throw-toggle">⚡ 联控扳动</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-throw-reverse">反位(F) ➡</button>
      </div>
      <div class="trn-desc" id="mnt-throw-status">室内联控电动扳动：支持常态换位、2/4/6mm 扳动试验与拉力测力</div>
    </div>

    <div class="trn-section" id="mnt-gauge-box">
      <div class="trn-kicker">1ST 2/4mm &amp; 2ND 6mm TEST</div>
      <div class="mnt-gauge-grid-4">
        <button type="button" class="trn-mini-btn" id="mnt-btn-test-2mm">一牵 2mm(锁闭)</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-test-4mm">一牵 4mm(不锁)</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-test-6mm">二牵 6mm(不锁)</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-test-clear">取出垫块</button>
      </div>
      <div class="trn-desc" id="mnt-gauge-status">先夹入垫块，再点【⚡ 扳动试验】验证锁闭/不锁闭（右键锤体可取出）</div>
    </div>

    <div class="trn-section" id="mnt-crank-box">
      <div class="trn-kicker">HAND CRANK & REBOUND</div>
      <div class="trn-grid-3">
        <button type="button" class="trn-mini-btn" id="mnt-btn-crank-in">插入摇把</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-crank-spin">摇动测反弹</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-crank-out">拔出复位</button>
      </div>
      <div class="trn-desc" id="mnt-crank-status">手摇前须断开启动电遮断器（右键摇把可取出）</div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">3D VIEW & HARDWARE</div>
      <div class="trn-grid-3">
        <button type="button" class="trn-mini-btn" id="mnt-btn-cable-lid">🔑 电缆盒</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-machine-lid">🔑 机盖</button>
        <button type="button" class="trn-mini-btn" id="mnt-btn-labels">引线标注</button>
      </div>
      <button type="button" class="trn-mini-btn trn-btn-block" id="mnt-btn-hide-hints">🏷 显示词条（3D浮标）</button>
      <button type="button" class="trn-mini-btn trn-btn-block" id="mnt-btn-blind-card" style="margin-top:4px">🎯 盲操考核（模糊步骤卡）</button>
      <div class="mnt-cam-grid-6">
        <button type="button" class="trn-mini-btn" data-mnt-cam="overview">总览</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="gap_c_macro">C缺口</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="gap_d_macro">D缺口</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="cable_box">C盒</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="d_cable_box">D盒</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="linkage">四杆</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="d_machine">D机</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="frog">岔心</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="bolts">螺栓</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="crank">手摇孔</button>
        <button type="button" class="trn-mini-btn" data-mnt-cam="top_inside">C机内</button>
      </div>
    </div>

    <div class="trn-section">
      <button type="button" id="mnt-btn-submit" class="trn-btn trn-btn-primary trn-btn-block">生成日常检修评定表</button>
    </div>
  `;
  leftSlot.appendChild(left);

  // Right-side docked 8-step job card (side-by-side left of AI Tutor)
  const bottom = document.createElement('div');
  bottom.className = 'mnt-jobcard';
  bottom.innerHTML = `
    <div class="mnt-jobcard-head">
      <div class="trn-chart-title">标准作业卡（8工序·100分）</div>
      <div class="mnt-progress-wrap">
        <span class="mnt-pct" id="mnt-pct">0%</span>
        <div class="mnt-bar"><div class="mnt-bar-fill" id="mnt-bar-fill" style="width:0%"></div></div>
      </div>
    </div>
    <div class="mnt-priority-strip" id="mnt-priority-strip" aria-label="道岔调整优先级"></div>
    <div class="mnt-step-grid" id="mnt-step-grid"></div>
    <button type="button" class="trn-btn trn-btn-safety trn-btn-block" id="mnt-btn-cleanup">🧹 工完场清 · 销点确认</button>
    <div class="mnt-care-note">注油点：滑床板/锁闭铁/动作杆/表示杆 · <strong>严禁对绝缘件、接点与干摩擦腔注油</strong></div>
  `;
  rightSlot.insertBefore(bottom, rightSlot.firstChild);

  const select = left.querySelector('#mnt-scenario-select');
  const desc = left.querySelector('#mnt-scenario-desc');
  const btnSafety = left.querySelector('#mnt-btn-safety');
  const btnPower = left.querySelector('#mnt-btn-power');
  const radioTip = left.querySelector('#mnt-radio-tip');
  const redline = left.querySelector('#mnt-redline-banner');
  const throwStatus = left.querySelector('#mnt-throw-status');
  const btnThrowToggle = left.querySelector('#mnt-btn-throw-toggle');
  const gaugeStatus = left.querySelector('#mnt-gauge-status');
  const crankStatus = left.querySelector('#mnt-crank-status');
  const btnCableLid = left.querySelector('#mnt-btn-cable-lid');
  const btnLabels = left.querySelector('#mnt-btn-labels');
  const btnHideHints = left.querySelector('#mnt-btn-hide-hints');
  const btnBlindCard = left.querySelector('#mnt-btn-blind-card');
  const btnCleanup = bottom.querySelector('#mnt-btn-cleanup');
  const pctEl = bottom.querySelector('#mnt-pct');
  const barFill = bottom.querySelector('#mnt-bar-fill');
  const prioStrip = bottom.querySelector('#mnt-priority-strip');
  const stepGrid = bottom.querySelector('#mnt-step-grid');

  let activeScRef = null;
  let lastStepStatus = {};
  let lastPct = 0;
  let lastPrioStatus = null;
  let safetyOkState = false;
  let powerLiveState = true;
  let cleanupDoneState = false;
  let hintsHiddenState = true;
  let blindCardState = false;

  const populateScenarios = () => {
    const prev = select.value;
    select.innerHTML = '';
    scenarios.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.id;
      const se = MAINT_SCENARIO_EN[s.id];
      o.textContent = `[${s.difficulty}] ${isEn() && se ? se.title : s.title}`;
      select.appendChild(o);
    });
    if (prev) select.value = prev;
  };
  populateScenarios();

  select.addEventListener('change', () => callbacks.onSelectScenario?.(select.value));
  btnSafety.addEventListener('click', () => callbacks.onConfirmSafety?.());
  btnPower.addEventListener('click', () => callbacks.onTogglePower?.());

  left.querySelectorAll('[data-mnt-tool]').forEach((b) => {
    b.addEventListener('click', () => {
      left.querySelectorAll('[data-mnt-tool]').forEach((x) => x.classList.toggle('is-active', x === b));
      callbacks.onSelectTool?.(b.dataset.mntTool);
    });
  });

  left.querySelector('#mnt-btn-throw-normal').addEventListener('click', () => callbacks.onElectricThrow?.('normal'));
  left.querySelector('#mnt-btn-throw-toggle').addEventListener('click', () => callbacks.onElectricThrow?.('toggle'));
  left.querySelector('#mnt-btn-throw-reverse').addEventListener('click', () => callbacks.onElectricThrow?.('reverse'));

  left.querySelector('#mnt-btn-test-2mm').addEventListener('click', () => callbacks.onRunGaugeTest?.('2mm'));
  left.querySelector('#mnt-btn-test-4mm').addEventListener('click', () => callbacks.onRunGaugeTest?.('4mm'));
  left.querySelector('#mnt-btn-test-6mm').addEventListener('click', () => callbacks.onRunGaugeTest?.('6mm'));
  left.querySelector('#mnt-btn-test-clear').addEventListener('click', () => callbacks.onRunGaugeTest?.('none'));

  left.querySelector('#mnt-btn-crank-in').addEventListener('click', () => callbacks.onCrankAction?.('insert'));
  left.querySelector('#mnt-btn-crank-spin').addEventListener('click', () => callbacks.onCrankAction?.('spin'));
  left.querySelector('#mnt-btn-crank-out').addEventListener('click', () => callbacks.onCrankAction?.('remove'));

  btnCableLid.addEventListener('click', () => callbacks.onToggleCableBox?.());
  left.querySelector('#mnt-btn-machine-lid').addEventListener('click', () => callbacks.onToggleMachineLid?.());
  btnLabels.addEventListener('click', () => callbacks.onToggleLabels?.());
  btnHideHints.addEventListener('click', () => callbacks.onToggleHintsHidden?.());
  btnBlindCard.addEventListener('click', () => callbacks.onToggleBlindCard?.());

  left.querySelectorAll('[data-mnt-cam]').forEach((b) => {
    b.addEventListener('click', () => callbacks.onSetCamera?.(b.dataset.mntCam));
  });

  left.querySelector('#mnt-btn-submit').addEventListener('click', () => callbacks.onSubmit?.());
  btnCleanup.addEventListener('click', () => callbacks.onSiteCleanup?.());

  const renderSteps = (stepStatus, pct, prioStatus = null) => {
    lastStepStatus = stepStatus || {};
    lastPct = pct;
    lastPrioStatus = prioStatus;
    pctEl.textContent = `${pct}%`;
    barFill.style.width = `${pct}%`;
    if (prioStrip) {
      let nextMarked = false;
      prioStrip.innerHTML = ADJUSTMENT_PRIORITY_LADDER.map((item, idx) => {
        const done = Boolean(prioStatus && prioStatus[item.level]);
        let cls = 'mnt-prio-pill';
        if (done) cls += ' is-done';
        else if (!nextMarked) {
          cls += ' is-next';
          nextMarked = true;
        }
        const pe = PRIO_EN[item.level];
        const badge = isEn() && pe ? pe.badge : item.badge;
        const label = isEn() && pe ? pe.label : item.label;
        const arrow = idx < ADJUSTMENT_PRIORITY_LADDER.length - 1 ? '<span class="mnt-prio-arrow">→</span>' : '';
        return `<span class="${cls}" title="${item.standard}｜${item.consequence}"><b>${badge}</b>${label}</span>${arrow}`;
      }).join('');
    }
    stepGrid.innerHTML = MAINTENANCE_STEPS.map((st, idx) => {
      const done = Boolean(stepStatus[st.key]);
      const stLabel = isEn() && STEP_EN[st.key] ? STEP_EN[st.key] : st.label;
      return `
        <div class="mnt-step-item ${done ? 'is-done' : ''}">
          <span class="mnt-step-num">${done ? '✓' : idx + 1}</span>
          <div>
            <div class="mnt-step-title">${stLabel}</div>
            <div class="mnt-step-pts">${st.points} ${t('分', 'pts')}</div>
          </div>
        </div>
      `;
    }).join('');
  };

  const applyStaticLang = () => {
    const setT = (root, sel, zh, en) => { const el = root.querySelector(sel); if (el) el.textContent = t(zh, en); };
    setT(left, '[data-mnt-tool="key"]', '🔑 专用钥匙', '🔑 Key');
    setT(left, '[data-mnt-tool="ruler"]', '📐 钢直尺', '📐 Ruler');
    setT(left, '[data-mnt-tool="feeler"]', '📏 缺口尺', '📏 Gap');
    setT(left, '[data-mnt-tool="hammer"]', '🔨 小手锤', '🔨 Hammer');
    setT(left, '[data-mnt-tool="gauge_24"]', '⚖️ 2/4/6锤', '⚖️ 2/4/6mm');
    setT(left, '[data-mnt-tool="crank"]', '🔄 手摇把', '🔄 Crank');
    setT(left, '[data-mnt-tool="meter_287c"]', '📟 287C表', '📟 287C');
    setT(left, '[data-mnt-tool="force_gauge"]', '🏋️ 拉力仪', '🏋️ Force');
    setT(left, '[data-mnt-tool="oiler"]', '🛢️ 注油壶', '🛢️ Oiler');
    setT(left, '#mnt-btn-throw-normal', '⬅ 定位(D)', '⬅ Norm');
    setT(left, '#mnt-btn-throw-toggle', '⚡ 联控扳动', '⚡ Throw');
    setT(left, '#mnt-btn-throw-reverse', '反位(F) ➡', 'Rev ➡');
    setT(left, '#mnt-btn-test-2mm', '一牵 2mm(锁闭)', '1st 2mm(Lock)');
    setT(left, '#mnt-btn-test-4mm', '一牵 4mm(不锁)', '1st 4mm(Unl)');
    setT(left, '#mnt-btn-test-6mm', '二牵 6mm(不锁)', '2nd 6mm(Unl)');
    setT(left, '#mnt-btn-test-clear', '取出垫块', 'Remove');
    setT(left, '#mnt-btn-crank-in', '插入摇把', 'Insert');
    setT(left, '#mnt-btn-crank-spin', '摇动测反弹', 'Crank');
    setT(left, '#mnt-btn-crank-out', '拔出复位', 'Remove');
    setT(left, '#mnt-btn-cable-lid', '🔑 电缆盒', '🔑 Box');
    setT(left, '#mnt-btn-machine-lid', '🔑 机盖', '🔑 Lid');
    setT(left, '#mnt-btn-labels', '引线标注', 'Leaders');
    setT(left, '[data-mnt-cam="overview"]', '总览', 'Overview');
    setT(left, '[data-mnt-cam="gap_c_macro"]', 'C缺口', 'C Gap');
    setT(left, '[data-mnt-cam="gap_d_macro"]', 'D缺口', 'D Gap');
    setT(left, '[data-mnt-cam="cable_box"]', 'C盒', 'C Box');
    setT(left, '[data-mnt-cam="d_cable_box"]', 'D盒', 'D Box');
    setT(left, '[data-mnt-cam="linkage"]', '四杆', '4-Rod');
    setT(left, '[data-mnt-cam="d_machine"]', 'D机', 'D-Mach');
    setT(left, '[data-mnt-cam="frog"]', '岔心', 'Frog');
    setT(left, '[data-mnt-cam="bolts"]', '螺栓', 'Bolts');
    setT(left, '[data-mnt-cam="crank"]', '手摇孔', 'Crank');
    setT(left, '[data-mnt-cam="top_inside"]', 'C机内', 'C-In');
    setT(left, '#mnt-btn-submit', '生成日常检修评定表', 'Generate Maint. Report');
    setT(bottom, '.trn-chart-title', '标准作业卡（8工序·100分）', 'Standard Job Card (8 Steps · 100)');
    const noteEl = bottom.querySelector('.mnt-care-note');
    if (noteEl) {
      noteEl.innerHTML = isEn()
        ? 'Oil points: slide plates / lock iron / rods · <strong>NO oil on insulation, contacts, or dry clutch</strong>'
        : '注油点：滑床板/锁闭铁/动作杆/表示杆 · <strong>严禁对绝缘件、接点与干摩擦腔注油</strong>';
    }
    btnSafety.textContent = safetyOkState ? t('☑ 已联控·红闪灯防护', '☑ Safety Confirmed · Beacon') : t('☐ 联控与安全确认', '☐ Safety & Radio Confirm');
    btnPower.textContent = powerLiveState ? t('⚡ 启动电接通', '⚡ Start Power ON') : t('🔒 遮断启动电', '🔒 Start Power OFF');
    btnCleanup.textContent = cleanupDoneState ? t('☑ 已工完场清 · 加锁销点', '☑ Cleanup & Lockout Done') : t('🧹 工完场清 · 销点确认', '🧹 Site Cleanup & Lockout');
    btnHideHints.textContent = hintsHiddenState ? t('🏷 显示词条（3D浮标）', '🏷 Show Pins (3D Labels)') : t('🙈 隐藏词条（3D浮标）', '🙈 Hide Pins (3D Labels)');
    btnBlindCard.textContent = blindCardState ? t('📖 退出盲操考核（显示步骤）', '📖 Exit Blind Card') : t('🎯 盲操考核（模糊步骤卡）', '🎯 Blind Card Exam');
    if (radioTip) {
      radioTip.textContent = safetyOkState
        ? (isEn() ? '✓ Radio safety confirmed, beacon ON | Closeout: verify ind., lock lids/boxes, clear tools.' : `✓ 联控已生效，红闪灯防护已开启｜收尾提示：${RADIO_PROTOCOL_SCRIPTS.closeout}`)
        : (isEn() ? 'Outdoor: arrived at switch, ID verified → Request throw → Cut power & deploy red beacon.' : RADIO_PROTOCOL_SCRIPTS.arrival);
    }
    populateScenarios();
    if (activeScRef) {
      const se = MAINT_SCENARIO_EN[activeScRef.id];
      desc.textContent = isEn() && se ? se.description : activeScRef.description;
    }
    renderSteps(lastStepStatus, lastPct, lastPrioStatus);
  };

  return {
    rootLeft: left,
    rootBottom: bottom,
    setLang: () => applyStaticLang(),
    setVisible: (vis) => {
      left.hidden = !vis;
      bottom.hidden = !vis;
    },
    setScenario: (sc) => {
      activeScRef = sc;
      select.value = sc.id;
      const se = MAINT_SCENARIO_EN[sc.id];
      desc.textContent = isEn() && se ? se.description : sc.description;
      redline.hidden = true;
      if (radioTip) radioTip.textContent = isEn() ? 'Outdoor: arrived at switch, ID verified → Request throw → Cut power & deploy red beacon.' : RADIO_PROTOCOL_SCRIPTS.arrival;
    },
    setSafetyConfirmed: (ok) => {
      safetyOkState = Boolean(ok);
      btnSafety.classList.toggle('is-confirmed', ok);
      btnSafety.textContent = ok ? t('☑ 已联控·红闪灯防护', '☑ Safety Confirmed · Beacon') : t('☐ 联控与安全确认', '☐ Safety & Radio Confirm');
      if (radioTip) {
        radioTip.textContent = ok
          ? (isEn() ? '✓ Radio safety confirmed, beacon ON | Closeout: verify ind., lock lids/boxes, clear tools.' : `✓ 联控已生效，红闪灯防护已开启｜收尾提示：${RADIO_PROTOCOL_SCRIPTS.closeout}`)
          : (isEn() ? 'Outdoor: arrived at switch, ID verified → Request throw → Cut power & deploy red beacon.' : RADIO_PROTOCOL_SCRIPTS.arrival);
      }
      if (ok) redline.hidden = true;
    },
    setPowerState: (isLive) => {
      powerLiveState = Boolean(isLive);
      btnPower.classList.toggle('is-live', isLive);
      btnPower.classList.toggle('is-off', !isLive);
      btnPower.textContent = isLive ? t('⚡ 启动电接通', '⚡ Start Power ON') : t('🔒 遮断启动电', '🔒 Start Power OFF');
    },
    setCleanupDone: (ok) => {
      cleanupDoneState = Boolean(ok);
      btnCleanup.classList.toggle('is-confirmed', Boolean(ok));
      btnCleanup.textContent = ok ? t('☑ 已工完场清 · 加锁销点', '☑ Cleanup & Lockout Done') : t('🧹 工完场清 · 销点确认', '🧹 Site Cleanup & Lockout');
    },
    setToolActive: (tool) => {
      left.querySelectorAll('[data-mnt-tool]').forEach((x) => x.classList.toggle('is-active', x.dataset.mntTool === tool));
    },
    setLabelsActive: (on) => btnLabels.classList.toggle('is-active', on),
    setHintsHiddenActive: (hidden) => {
      hintsHiddenState = Boolean(hidden);
      btnHideHints.classList.toggle('is-active', !hidden);
      btnHideHints.textContent = hidden ? t('🏷 显示词条（3D浮标）', '🏷 Show Pins (3D Labels)') : t('🙈 隐藏词条（3D浮标）', '🙈 Hide Pins (3D Labels)');
    },
    setBlindCardActive: (on) => {
      blindCardState = Boolean(on);
      btnBlindCard.classList.toggle('is-active', on);
      btnBlindCard.textContent = on ? t('📖 退出盲操考核（显示步骤）', '📖 Exit Blind Card') : t('🎯 盲操考核（模糊步骤卡）', '🎯 Blind Card Exam');
      bottom.classList.toggle('is-blind-mode', Boolean(on));
    },
    setCableLidActive: (on) => btnCableLid.classList.toggle('is-active', on),
    setThrowStatus: (txt, attention = false) => {
      if (throwStatus) throwStatus.textContent = txt;
      if (btnThrowToggle) btnThrowToggle.classList.toggle('is-attention', Boolean(attention));
    },
    setGaugeStatus: (txt) => { gaugeStatus.textContent = txt; },
    setCrankStatus: (txt) => { crankStatus.textContent = txt; },
    showRedLine: (msg) => {
      redline.hidden = false;
      redline.textContent = `⚠ 安全红线：${msg}`;
    },
    updateSteps: renderSteps
  };
}

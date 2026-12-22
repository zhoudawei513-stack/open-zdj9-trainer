import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBenchScene, CAMERA_PRESETS } from './createBenchScene.js';
import { createTestPointOverlay } from './testPointOverlay.js';
import { SCENARIOS, getScenarioById } from '../scenarios/index.js';
import { MAINTENANCE_SCENARIOS } from '../data/maintenanceData.js';
import { createCurveChartCanvas } from '../components/curveChartCanvas.js';
import { createCockpitUI } from '../components/cockpitUI.js';
import { createMaintenanceUI } from '../components/maintenanceUI.js';
import { createTutorPanel } from '../components/tutorPanel.js';
import { createEvaluationSheet } from '../components/evaluationSheet.js';
import { createVirtual287CMeter } from '../components/virtual287CMeter.js';
import { createVirtualForceMeter } from '../components/virtualForceMeter.js';
import { createVirtualSteelRuler } from '../components/virtualSteelRuler.js';
import { createVirtualGapGauge } from '../components/virtualGapGauge.js';
import { createVirtualHandCrank } from '../components/virtualHandCrank.js';
import { createAssessmentEngine } from '../services/assessmentEngine.js';
import { createMaintenanceEngine } from '../services/maintenanceEngine.js';
import { createTutorAdapter } from '../services/tutorAdapter.js';
import { playBoltTapSound, playMeterBeep, playKeyUnlockSound, playThrowSound } from '../services/soundEffects.js';
import { getLang, setLang as setGlobalLang, isEn, t, translatePointLabel } from '../i18n/i18n.js';

/**
 * Dual-mode embeddable entry point for Open ZDJ9 3D Trainer:
 * 1) Curve Fault Diagnosis Mode (6.5s T1-T6 curve + 287C + feeler + 4 scenarios)
 * 2) Routine Maintenance Mode (XB cable box + bolts + 2/4mm gauge + hand crank + 5 tools)
 */
export function mountZdj9Trainer(container, options = {}) {
  const title = options.title || 'Open ZDJ9 3D Trainer';
  const subtitle = options.subtitle || '内锁闭转辙机三维拆解 · 曲线诊断 & 日常检修双模式实训平台';
  const orgLabel = options.orgLabel || 'Open ZDJ9 3D Trainer · 开源信号仿真教学平台';
  const reportHeader = options.reportHeader || 'ZDJ9 信号道岔排故实训考核评定表';

  container.innerHTML = `
    <div class="trn-app">
      <header class="trn-topbar">
        <div class="trn-brand">
          <span class="trn-brand-dot"></span>
          <div>
            <div class="trn-brand-title">${title}</div>
            <div class="trn-brand-sub">${subtitle}</div>
          </div>
        </div>

        <div class="trn-app-mode-switch" role="tablist" aria-label="切换实训模式">
          <button type="button" class="trn-app-mode-btn is-active" id="trn-switch-diagnosis" data-app-mode="diagnosis">📈 曲线诊断模式</button>
          <button type="button" class="trn-app-mode-btn" id="trn-switch-maintenance" data-app-mode="maintenance">🛠️ 日常检修模式</button>
        </div>

        <div class="trn-topbar-meta">
          <div class="trn-lang-switch" role="group" aria-label="Language / 语言切换">
            <button type="button" class="trn-lang-btn is-active" id="trn-lang-zh" data-lang="zh">中文</button>
            <button type="button" class="trn-lang-btn" id="trn-lang-en" data-lang="en">EN</button>
          </div>
          <span class="trn-pill-tag trn-pill-cyan" id="trn-pos-pill">当前位姿：定位(D)</span>
          <span class="trn-pill-tag trn-pill-ok" id="trn-signal-pill">信号状态：定位绿灯表示</span>
        </div>
      </header>

      <main class="trn-layout">
        <aside class="trn-col-left" id="trn-cockpit-slot"></aside>

        <section class="trn-col-center">
          <div class="trn-viewport" id="trn-viewport">
            <div class="trn-vp-hud-tl">
              <button type="button" class="trn-vp-pin-toggle" id="trn-btn-toggle-pins" title="一键显示或隐藏 3D 浮动名称词条">🏷 显示词条</button>
              <span class="trn-vp-hover-badge" id="trn-hover-badge" hidden></span>
            </div>
            <div class="trn-live-feedback" id="trn-live-feedback" hidden></div>
            <div class="trn-ctx-menu" id="trn-ctx-menu" hidden role="menu"></div>
            <div class="trn-throw-bar" id="trn-throw-bar" hidden role="toolbar" aria-label="室内联控电动扳动台">
              <span class="tb-status" id="vp-throw-status">⚡ 室内联控：定位(D)</span>
              <button type="button" class="tb-btn" id="vp-btn-throw-normal">⬅ 扳至定位(D)</button>
              <button type="button" class="tb-btn is-primary" id="vp-btn-throw-test">⚡ 扳动试验</button>
              <button type="button" class="tb-btn" id="vp-btn-throw-reverse">扳至反位(F) ➡</button>
            </div>
            <div class="trn-overlay" id="trn-overlay"></div>
          </div>
          <div class="trn-curve-dock" id="trn-curve-slot"></div>
        </section>

        <aside class="trn-col-right" id="trn-tutor-slot"></aside>
      </main>

      <dialog id="trn-eval-dialog" class="trn-eval-dialog" closedby="any"></dialog>
    </div>
    <section id="print-report-root" class="prt-root" aria-hidden="true"></section>
  `;

  const viewportEl = container.querySelector('#trn-viewport');
  const overlayEl = container.querySelector('#trn-overlay');
  const cockpitSlot = container.querySelector('#trn-cockpit-slot');
  const curveSlot = container.querySelector('#trn-curve-slot');
  const tutorSlot = container.querySelector('#trn-tutor-slot');
  const evalDialog = container.querySelector('#trn-eval-dialog');
  const printRoot = container.querySelector('#print-report-root');
  const posPill = container.querySelector('#trn-pos-pill');
  const signalPill = container.querySelector('#trn-signal-pill');
  const layoutEl = container.querySelector('.trn-layout');
  const btnModeDiag = container.querySelector('#trn-switch-diagnosis');
  const btnModeMaint = container.querySelector('#trn-switch-maintenance');
  const btnLangZh = container.querySelector('#trn-lang-zh');
  const btnLangEn = container.querySelector('#trn-lang-en');
  const brandSubEl = container.querySelector('.trn-brand-sub');
  const btnTogglePins = container.querySelector('#trn-btn-toggle-pins');
  const hoverBadgeEl = container.querySelector('#trn-hover-badge');
  const liveFeedbackEl = container.querySelector('#trn-live-feedback');
  const ctxMenuEl = container.querySelector('#trn-ctx-menu');
  const throwBarEl = container.querySelector('#trn-throw-bar');
  const vpThrowStatusEl = container.querySelector('#vp-throw-status');
  const vpBtnThrowNormal = container.querySelector('#vp-btn-throw-normal');
  const vpBtnThrowTest = container.querySelector('#vp-btn-throw-test');
  const vpBtnThrowReverse = container.querySelector('#vp-btn-throw-reverse');

  // Three.js setup
  const scene = new THREE.Scene();
  const rectInit = viewportEl.getBoundingClientRect();
  const camera = new THREE.PerspectiveCamera(44, Math.max(320, rectInit.width || 800) / Math.max(240, rectInit.height || 480), 0.05, 60);
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(Math.max(320, rectInit.width || 800), Math.max(240, rectInit.height || 480));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  viewportEl.insertBefore(renderer.domElement, overlayEl);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 0.28;
  controls.maxDistance = 12.0;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(...CAMERA_PRESETS.overview.target);
  controls.update();

  const bench = createBenchScene(scene);
  const zdj9 = bench.zdj9;
  const assessment = createAssessmentEngine();
  const maintEngine = createMaintenanceEngine();
  const tutorAdapter = createTutorAdapter({ tutorApiUrl: options.tutorApiUrl });
  const evalSheet = createEvaluationSheet(evalDialog, printRoot, {
    reportHeader,
    orgLabel,
    onRetry: () => {
      if (appMode === 'maintenance') loadMaintenanceScenario(activeMaintScenario.id);
      else loadScenario(activeScenario.scenarioId);
    }
  });

  // Shared state
  let appMode = 'diagnosis'; // 'diagnosis' | 'maintenance'
  let activeScenario = SCENARIOS[0];
  let activeMaintScenario = MAINTENANCE_SCENARIOS[0];
  let activeMode = 'teach';
  let activeTool = 'key';
  let activeMaintTool = 'key';
  let powerState = 'live';
  let lastMeterPointId = null;
  let isPlaying = false;
  let cyclePos = 0.0;
  let disposed = false;

  // Hand crank & force-gauge animation state
  let crankInserted = false;
  let lastCrankAngle = 0.0;
  let crankSpinAnim = { active: false, phase: 0, fromPos: 0, toPos: 1, targetReboundDeg: 14, startAngle: 0 };
  let gaugeBlockMode = 'none'; // 'none' | '2mm' | '4mm' | '6mm'
  let gaugeTestExecuted = false;
  let maintThrowAnim = {
    active: false,
    kind: 'free', // 'free' | 'gauge_2mm' | 'gauge_4mm' | 'gauge_6mm' | 'force'
    phase: 0,
    duration: 0.95,
    fromPos: 0,
    toPos: 1,
    dirSign: 1,
    gaugeMode: 'none',
    forceMachine: 'D',
    forceDir: 'fwd',
    targetForceKn: 0
  };
  let forceSlipTimer = 0.0;
  let forceMeasuredFwd = { C: null, D: null };
  let forceMeasuredRev = { C: null, D: null };
  let hintsHidden = true;
  let blindCardMode = false;
  let liveFeedbackTimer = null;

  // Strict tool-to-component access tables
  const MAINT_TOOL_LABELS = {
    key: '🔑 专用钥匙',
    ruler: '📐 钢直尺',
    feeler: '📏 缺口检查尺',
    hammer: '🔨 小手锤',
    gauge_24: '⚖️ 2/4/6mm锤',
    crank: '🔄 手摇把',
    meter_287c: '📟 287C 万用表',
    force_gauge: '🏋️ 拉力测试仪',
    oiler: '🛢️ 注油壶'
  };
  const MAINT_TOOL_TARGETS = {
    key: ['C_LID_LOCK', 'D_LID_LOCK', 'CABLE_BOX_XB', 'D_CABLE_BOX_XB'],
    ruler: ['STROKE_C_POINT', 'STROKE_D_POINT', 'RAIL_FIT_CHECK'],
    feeler: ['BP_GAP_CHECK', 'GAP_D_CHECK', 'RAIL_FIT_CHECK', 'D_MACHINE_CHECK'],
    hammer: ['BOLT_MOUNT_FOOT', 'BOLT_HANGING_IRON'],
    gauge_24: ['GAUGE_24_POINT', 'GAUGE_6_POINT'],
    crank: ['HAND_CRANK_PORT'],
    meter_287c: ['CABLE_BOX_XB', 'D_CABLE_BOX_XB', 'C_INTERNAL_IND', 'D_INTERNAL_IND'],
    force_gauge: ['FORCE_TEST_POINT'],
    oiler: ['LUBE_SLIDE_PLATES', 'LUBE_FORBIDDEN_ZONE']
  };
  const DIAG_TOOL_LABELS = {
    key: '🔑 专用钥匙',
    inspect: '目视排查',
    feeler_gauge: '虚拟塞尺',
    meter_287c: '287C 仪表'
  };
  const DIAG_TOOL_TARGETS = {
    key: ['C_LID_LOCK'],
    inspect: ['SLIDE_PLATE_MID'],
    feeler_gauge: ['BP_GAP_CHECK'],
    meter_287c: ['TERM_POWER_X1_X2', 'TERM_IND_X1_X3', 'SW_IND_CONTACT']
  };

  const showLiveFeedback = (text, tone = 'info', shake = false) => {
    if (!liveFeedbackEl) return;
    liveFeedbackEl.hidden = false;
    liveFeedbackEl.className = `trn-live-feedback is-${tone}`;
    liveFeedbackEl.textContent = text;
    if (shake) {
      liveFeedbackEl.classList.remove('is-shake');
      void liveFeedbackEl.offsetWidth;
      liveFeedbackEl.classList.add('is-shake');
    }
    if (liveFeedbackTimer) clearTimeout(liveFeedbackTimer);
    liveFeedbackTimer = setTimeout(() => {
      if (liveFeedbackEl) liveFeedbackEl.hidden = true;
    }, 3600);
  };

  const evaluatePointAccess = (pointId) => {
    if (appMode === 'maintenance') {
      if ((pointId === 'BP_GAP_CHECK' || pointId === 'C_INTERNAL_IND' || pointId === 'LUBE_FORBIDDEN_ZONE') && !zdj9.isLidOpen()) {
        return { allowed: false, reason: '🔒 C机机盖未开：请先用【🔑 专用钥匙】开盖' };
      }
      if ((pointId === 'GAP_D_CHECK' || pointId === 'D_INTERNAL_IND' || pointId === 'D_MACHINE_CHECK') && !bench.isDMachineLidOpen()) {
        return { allowed: false, reason: '🔒 D机机盖未开：请先用【🔑 专用钥匙】开盖' };
      }
      if (pointId === 'CABLE_BOX_XB' && activeMaintTool === 'meter_287c' && !bench.isCableBoxOpen('C')) {
        return { allowed: false, reason: '🔒 C机电缆盒未开：请先用【🔑 专用钥匙】开盖' };
      }
      if (pointId === 'D_CABLE_BOX_XB' && activeMaintTool === 'meter_287c' && !bench.isCableBoxOpen('D')) {
        return { allowed: false, reason: '🔒 D机电缆盒未开：请先用【🔑 专用钥匙】开盖' };
      }
      const allowedList = MAINT_TOOL_TARGETS[activeMaintTool] || [];
      if (!allowedList.includes(pointId)) {
        const needed = Object.entries(MAINT_TOOL_TARGETS)
          .filter(([, ids]) => ids.includes(pointId))
          .map(([tk]) => MAINT_TOOL_LABELS[tk]);
        const hint = needed.length > 0 ? needed.join(' / ') : '对应工具';
        return { allowed: false, reason: `🔒 需切换【${hint}】操作` };
      }
      return { allowed: true, reason: '' };
    }
    // Diagnosis Mode gating
    const needsLidOpen = ['BP_GAP_CHECK', 'TERM_POWER_X1_X2', 'TERM_IND_X1_X3', 'SW_IND_CONTACT'].includes(pointId);
    if (needsLidOpen && !zdj9.isLidOpen() && zdj9.getStructuralMode() !== 'exploded') {
      return { allowed: false, reason: '🔒 C机机盖未开：请先用【🔑 专用钥匙】开盖' };
    }
    const diagList = DIAG_TOOL_TARGETS[activeTool] || [];
    if (!diagList.includes(pointId)) {
      const needed = Object.entries(DIAG_TOOL_TARGETS)
        .filter(([, ids]) => ids.includes(pointId))
        .map(([tk]) => DIAG_TOOL_LABELS[tk]);
      const hint = needed.length > 0 ? needed.join(' / ') : '对应工具';
      return { allowed: false, reason: `🔒 需切换【${hint}】操作` };
    }
    return { allowed: true, reason: '' };
  };

  const refreshToolHighlights = () => {
    syncThrowBarUI();
    if (appMode === 'maintenance') {
      if (blindCardMode || gapGauge.isVisible() || steelRuler.isVisible() || handCrank.isVisible()) {
        bench.setActiveToolTargets([]);
        return;
      }
      const ids = (MAINT_TOOL_TARGETS[activeMaintTool] || []).filter((pid) => evaluatePointAccess(pid).allowed);
      bench.setActiveToolTargets(ids);
      return;
    }
    if (activeTool === 'key' && !zdj9.isLidOpen()) {
      bench.setActiveToolTargets(['C_LID_LOCK']);
    } else {
      bench.setActiveToolTargets([]);
    }
  };

  const camTargetPos = new THREE.Vector3(...CAMERA_PRESETS.overview.pos);
  const camTargetLook = new THREE.Vector3(...CAMERA_PRESETS.overview.target);
  let camAnimating = false;

  const flyToPreset = (presetKey) => {
    const p = CAMERA_PRESETS[presetKey] || CAMERA_PRESETS.overview;
    camTargetPos.set(...p.pos);
    camTargetLook.set(...p.target);
    camAnimating = true;
  };
  controls.addEventListener('start', () => { camAnimating = false; });

  const getCurrentPositionKey = () => (cyclePos >= 0.5 ? 'reverse' : 'normal');

  const updatePosPill = (pos, moving) => {
    if (moving || (pos >= 0.06 && pos <= 0.90)) {
      posPill.textContent = t('当前位姿：搬动中 (D → F)', 'Pos: Moving (D → F)');
      posPill.className = 'trn-pill-tag trn-pill-warn';
    } else if (pos > 0.90) {
      const isFaultPos = appMode === 'diagnosis' && activeScenario.twinState?.faultPosition === 'reverse';
      posPill.textContent = isFaultPos
        ? t('当前位姿：反位(F · 故障位)', 'Pos: Reverse (F · Fault)')
        : t('当前位姿：反位(F)', 'Pos: Reverse (F)');
      posPill.className = isFaultPos ? 'trn-pill-tag trn-pill-danger' : 'trn-pill-tag trn-pill-cyan';
    } else {
      posPill.textContent = t('当前位姿：定位(D)', 'Pos: Normal (D)');
      posPill.className = 'trn-pill-tag trn-pill-cyan';
    }
  };

  const updateSignalPill = (aspect) => {
    const offTag = powerState !== 'live' ? t(' · 启动电已遮断', ' · Start Pwr OFF') : '';
    if (aspect === 'alarm_flash') {
      signalPill.textContent = `${t('信号状态：失表报警（黄灯频闪）', 'Signal: Ind. Lost (Yellow Flash)')}${offTag}`;
      signalPill.className = 'trn-pill-tag trn-pill-danger';
    } else if (aspect === 'moving_yellow') {
      signalPill.textContent = t('信号状态：道岔转换中（黄灯）', 'Signal: Moving (Yellow)');
      signalPill.className = 'trn-pill-tag trn-pill-warn';
    } else {
      signalPill.textContent = `${t('信号状态：锁闭有表示（绿灯）', 'Signal: Locked & Ind. (Green)')}${offTag}`;
      signalPill.className = 'trn-pill-tag trn-pill-ok';
    }
  };

  const applySignalForCycle = (pos, moving) => {
    updatePosPill(pos, moving);
    // NOTE: Safety cutout switch ONLY cuts 3-phase 380V start power — indication circuit stays live!
    if (appMode === 'maintenance' && (gaugeBlockMode === '4mm' || gaugeBlockMode === '6mm')) {
      bench.setSignalAspect('alarm_flash');
      updateSignalPill('alarm_flash');
      return;
    }
    if (moving) {
      bench.setSignalAspect('moving_yellow');
      updateSignalPill('moving_yellow');
    } else if (appMode === 'diagnosis' && pos >= 0.92) {
      const endAsp = activeScenario.twinState.signalAspectAtEnd || 'green';
      bench.setSignalAspect(endAsp);
      updateSignalPill(endAsp);
    } else {
      bench.setSignalAspect('green');
      updateSignalPill('green');
    }
  };

  // Virtual 287C digital multimeter (shared across both modes)
  const meter = createVirtual287CMeter(viewportEl, {
    onRangeChange: () => {
      if (lastMeterPointId) refreshMeterReading(lastMeterPointId, false);
    }
  });

  const getActiveGapValues = () => {
    const st = maintEngine.getState();
    const gp = activeMaintScenario.gap;
    const dm = activeMaintScenario.dMachine;
    const needsClosure = Boolean(gp.needsAdjust && !st?.gapAdjusted);
    return {
      cNormalMm: gp.normalMm,
      cReverseMm: needsClosure ? gp.reverseMm : (gp.needsAdjust ? 2.0 : gp.reverseMm),
      dNormalMm: dm.gapNormalMm,
      dReverseMm: dm.gapReverseMm,
      cStrokeMax: activeMaintScenario.railFit.strokeMm,
      dStrokeMax: dm.strokeMm
    };
  };

  // Interactive bidirectional hand-crank control HUD
  const handCrank = createVirtualHandCrank(viewportEl, {
    onScrub: (ratio, deg) => {
      crankSpinAnim.active = false;
      const dir = ratio >= cyclePos ? 1 : -1;
      cyclePos = ratio;
      lastCrankAngle = (deg * Math.PI) / 180;
      const moving = ratio > 0.04 && ratio < 0.96;
      zdj9.setHandCrankState({ inserted: true, spinAngle: lastCrankAngle });
      bench.setCycleState(cyclePos, moving, dir);
      applySignalForCycle(cyclePos, moving);
      const gv = getActiveGapValues();
      if (!moving) {
        const st = maintEngine.getState();
        st.crankTested = true;
        overlay.markChecked('HAND_CRANK_PORT');
        syncMaintSteps();
        const isRev = ratio >= 0.96;
        const cMm = isRev ? gv.cReverseMm : gv.cNormalMm;
        const dMm = isRev ? gv.dReverseMm : gv.dNormalMm;
        showLiveFeedback(`🔄 手摇到位：${isRev ? '反位(F)' : '定位(D)'} · C机缺口 ${cMm.toFixed(1)}mm / D机 ${dMm.toFixed(1)}mm`, 'ok');
      }
      handCrank.syncState({
        cyclePos,
        ...gv,
        reboundDeg: moving ? null : activeMaintScenario.crank.reboundDeg,
        feel: activeMaintScenario.crank.feel
      });
    },
    onDriveTo: (targetPos) => {
      startCrankDriveTo(targetPos);
    },
    onRemove: () => {
      handleCrankAction('remove');
    },
    onClose: () => {
      refreshToolHighlights();
    }
  });

  const syncHandCrankHud = (reboundDeg = null) => {
    handCrank.syncState({
      cyclePos,
      ...getActiveGapValues(),
      reboundDeg,
      feel: activeMaintScenario.crank.feel
    });
  };

  const startCrankDriveTo = (targetPos) => {
    const dest = targetPos >= 0.5 ? 1.0 : 0.0;
    if (!crankInserted) {
      maintUI.setCrankStatus('请先点击「插入摇把」');
      return;
    }
    const cSpec = activeMaintScenario.crank;
    const fromPos = Math.abs(cyclePos - dest) < 0.04 ? (dest >= 0.5 ? 0.0 : 1.0) : cyclePos;
    crankSpinAnim = {
      active: true,
      phase: 0,
      fromPos,
      toPos: dest,
      targetReboundDeg: cSpec.reboundDeg,
      startAngle: lastCrankAngle
    };
    const st = maintEngine.getState();
    st.crankTested = true;
    maintEngine.record('crank_rebound_test', `手摇至${dest >= 0.5 ? '反位(F)' : '定位(D)'}：${cSpec.value}`);
    maintUI.setCrankStatus(`正在摇向${dest >= 0.5 ? '反位(F)' : '定位(D)'}…`);
    overlay.markChecked('HAND_CRANK_PORT');
    showLiveFeedback(`🔄 手摇把转动中：${fromPos >= 0.5 ? '反位(F)' : '定位(D)'} → ${dest >= 0.5 ? '反位(F)' : '定位(D)'}`, 'info');
    syncMaintSteps();
  };

  // Interactive macro 300mm steel ruler for opening-stroke measurement (C & D traction points)
  const steelRuler = createVirtualSteelRuler(viewportEl, {
    onConfirm: ({ machine, measuredMm, ok }) => {
      if (!ok) return;
      const st = maintEngine.getState();
      if (machine === 'D') {
        st.checkedDMachine = true;
        maintEngine.record('ruler_stroke_d', `钢直尺近景实测二牵(D机)开程 → ${measuredMm} mm（合格）`);
        overlay.markChecked('STROKE_D_POINT');
      } else {
        st.checkedRailFit = true;
        maintEngine.record('ruler_stroke_c', `钢直尺近景实测一牵(C机)开程 → ${measuredMm} mm（合格）`);
        overlay.markChecked('STROKE_C_POINT');
      }
      showLiveFeedback(`📐 [钢直尺] ${machine === 'D' ? '二牵(D机)' : '一牵(C机)'} 开程实测 ${measuredMm} mm（合格）`, 'ok');
      syncMaintSteps();
    },
    onExit: () => {
      bench.setSteelRulerState({ visible: false });
      flyToPreset('overview');
      refreshToolHighlights();
    }
  });

  const openSteelRulerFor = (machine = 'C') => {
    const st = maintEngine.getState();
    if (!st.safetyConfirmed) {
      const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行联控与安全确认即测量道岔开程！');
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      syncMaintSteps();
      return;
    }
    const isD = machine === 'D';
    meter.hide();
    forceMeter.hide();
    gapGauge.hide();
    handCrank.hide();
    overlay.hideProbe();
    bench.setGapGaugeVisible(false);
    bench.pulseOperatedPoint(isD ? 'STROKE_D_POINT' : 'STROKE_C_POINT');
    activeMaintTool = 'ruler';
    maintUI.setToolActive('ruler');
    overlay.setActiveTool('ruler');
    // Ensure switch blades are open at far stock rail so ruler spans the open flangeway cleanly
    cyclePos = 1.0;
    bench.setCycleState(1.0, false, 1);
    bench.setSteelRulerState({ visible: true, machine: isD ? 'D' : 'C' });
    flyToPreset(isD ? 'stroke_d_macro' : 'stroke_c_macro');
    steelRuler.open({
      machine: isD ? 'D' : 'C',
      strokeMm: isD ? activeMaintScenario.dMachine.strokeMm : activeMaintScenario.railFit.strokeMm,
      standard: isD ? activeMaintScenario.dMachine.strokeStd : activeMaintScenario.strokeStd,
      blindMode: hintsHidden
    });
  };

  // Interactive macro Indication Gap Check Gauge (C 2±0.5mm vs D 4±1.5mm + 28kN trailing protector)
  const focusGapMachine = (machine = 'C') => {
    const isD = machine === 'D';
    if (isD) bench.setDMachineLidOpen(true);
    else zdj9.setStructuralMode('openLid');
    bench.setGapGaugeVisible(true, isD ? 'D' : 'C');
    flyToPreset(isD ? 'gap_d_macro' : 'gap_c_macro');
  };

  const gapGauge = createVirtualGapGauge(viewportEl, {
    onSwitchMachine: (m) => {
      focusGapMachine(m);
    },
    onSwitchPosition: (pos) => {
      cyclePos = pos === 'reverse' ? 1.0 : 0.0;
      isPlaying = false;
      bench.setCycleState(cyclePos, false, 1);
      applySignalForCycle(cyclePos, false);
    },
    onConfirmReading: ({ machine, position, measuredMm, ok, inSpec }) => {
      if (!ok) return;
      const st = maintEngine.getState();
      st.checkedGap = true;
      const posLabel = position === 'reverse' ? '反位(F)' : '定位(D)';
      maintEngine.record('check_gap', `缺口检查尺实测 ${machine}机 ${posLabel} → ${measuredMm.toFixed(1)} mm（${inSpec ? '合格' : '超差待调'}）`);
      overlay.markChecked(machine === 'D' ? 'GAP_D_CHECK' : 'BP_GAP_CHECK');
      showLiveFeedback(`📏 [缺口检查尺] ${machine}机 ${posLabel} 缺口 ${measuredMm.toFixed(1)} mm（${inSpec ? '合格' : '超差!'}）`, inSpec ? 'ok' : 'warn');
      syncMaintSteps();
    },
    onAdjustGapClosure: () => {
      const st = maintEngine.getState();
      const gp = activeMaintScenario.gap;
      st.checkedGap = true;
      st.gapAdjusted = true;
      zdj9.setScenarioKinematics({ mode: 'normal', normalGapMm: gp.normalMm, reverseGapMm: 2.0, contactsEngaged: true });
      maintEngine.record('adjust_gap_closure', '四步调整表示缺口并完成“3来回→2/4mm→2来回”复核，定位2.0mm/反位2.0mm');
      overlay.markChecked('BP_GAP_CHECK');
      showLiveFeedback('🔧 [缺口调整] 四步调整与复核闭环完成：定位 2.0 / 反位 2.0 mm', 'ok');
      syncMaintSteps();
    },
    onExit: () => {
      bench.setGapGaugeVisible(false);
      flyToPreset('overview');
      refreshToolHighlights();
    }
  });

  const openGapGaugeFor = (machine = 'C') => {
    const st = maintEngine.getState();
    if (!maintEngine.priorityPrerequisitesMet()) {
      const rl = maintEngine.triggerRedLine(
        'PRIORITY_OUT_OF_ORDER',
        '违反道岔调整优先级铁律：未完成第0级开程、第0.5级密贴长度及第1级 2/4mm 安全试验前，严禁提前核查或调整第4级表示缺口！'
      );
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      overlay.showActionCard({
        kicker: '优先级倒序拦截 · 严禁跳过 0–1 级',
        title: `${machine}机表示缺口 [第4级]`,
        status: 'abnormal',
        value: '请先完成 0/0.5 级开程密贴 与 1 级 2/4mm 试验！',
        hint: '铁律：开程是基础 → 密贴长度防假开程 → 2/4mm 是安全红线 → 反弹是质量 → 表示缺口是结果。'
      });
      syncMaintSteps();
      return;
    }
    const isD = machine === 'D';
    meter.hide();
    forceMeter.hide();
    steelRuler.hide();
    handCrank.hide();
    overlay.hideProbe();
    bench.setSteelRulerState({ visible: false });
    activeMaintTool = 'feeler';
    maintUI.setToolActive('feeler');
    overlay.setActiveTool('feeler');
    bench.pulseOperatedPoint(isD ? 'GAP_D_CHECK' : 'BP_GAP_CHECK');
    // Snap cyclePos cleanly to normal/reverse end position so top pill matches the gauge modal
    const targetPos = getCurrentPositionKey();
    crankSpinAnim.active = false;
    cyclePos = targetPos === 'reverse' ? 1.0 : 0.0;
    bench.setCycleState(cyclePos, false, 1);
    applySignalForCycle(cyclePos, false);
    focusGapMachine(isD ? 'D' : 'C');
    const gp = activeMaintScenario.gap;
    const dm = activeMaintScenario.dMachine;
    const needsClosure = Boolean(gp.needsAdjust && !st.gapAdjusted);
    gapGauge.open({
      targetMachine: isD ? 'D' : 'C',
      targetPos,
      cNormalMm: gp.normalMm,
      cReverseMm: needsClosure ? gp.reverseMm : (gp.needsAdjust ? 2.0 : gp.reverseMm),
      dNormalMm: dm.gapNormalMm,
      dReverseMm: dm.gapReverseMm,
      needsAdjust: needsClosure,
      blindMode: blindCardMode
    });
    refreshToolHighlights();
  };

  // Standalone portable digital Traction / Friction Force Gauge (FY-15K)
  // Physically independent instrument — NEVER nested inside 287C.
  const openForceMeterFor = (targetMachine = null) => {
    const m = targetMachine || forceMeter.getMachine();
    forceMeter.setMachine(m);
    meter.hide();
    steelRuler.hide();
    gapGauge.hide();
    handCrank.hide();
    bench.setSteelRulerState({ visible: false });
    bench.setGapGaugeVisible(false);
    bench.pulseOperatedPoint('FORCE_TEST_POINT');
    overlay.hideProbe();
    activeMaintTool = 'force_gauge';
    maintUI.setToolActive('force_gauge');
    overlay.setActiveTool('force_gauge');
    forceMeter.show();
    if (m === 'D') {
      bench.setDMachineLidOpen(true);
      flyToPreset('d_machine');
    } else {
      flyToPreset('overview');
    }
    const st = maintEngine.getState();
    bench.setForceRigState({
      inserted: Boolean(st?.forceObstacleInserted),
      targetMachine: m,
      slipping: forceSlipTimer > 0
    });
  };

  const renderForceResult = (m, dir, valueKn) => {
    const ft = activeMaintScenario.forceTest?.[m];
    const st = maintEngine.getState();
    const isCalibrated = m === 'D' ? st.forceCalibratedD : false;
    const fwdKn = isCalibrated ? ft.nominalKn : ft.fwdKn;
    const revKn = isCalibrated ? Number((ft.nominalKn - 0.10).toFixed(2)) : ft.revKn;
    const firstKn = isCalibrated ? Number((ft.nominalKn + 0.18).toFixed(2)) : ft.firstKn;
    const activeVal = valueKn !== undefined ? valueKn : (dir === 'rev' ? revKn : fwdKn);
    const outOfRange = activeVal < ft.minKn || activeVal > ft.maxKn || (ft.needsCalibrate && !isCalibrated);

    const diffVal = forceMeasuredFwd[m] != null && forceMeasuredRev[m] != null
      ? Math.abs(forceMeasuredFwd[m] - forceMeasuredRev[m])
      : Math.abs(fwdKn - revKn);
    const firstDiff = Math.abs(firstKn - activeVal);

    forceMeter.setReading({
      stageTag: `${m}机 · ${dir === 'rev' ? '反向' : '正向'}空转峰值保持`,
      value: `${activeVal.toFixed(2)} kN`,
      ratioPct: (activeVal / 10.0) * 100,
      status: outOfRange ? 'abnormal' : 'normal',
      fwdText: forceMeasuredFwd[m] != null ? `${forceMeasuredFwd[m].toFixed(2)} kN` : '待测',
      revText: forceMeasuredRev[m] != null ? `${forceMeasuredRev[m].toFixed(2)} kN` : '待测',
      diffText: `${diffVal.toFixed(2)} kN`,
      firstText: `${firstDiff.toFixed(2)} kN`,
      hint: outOfRange
        ? (ft.issueHint || `⚠ ${m}机摩擦力超出额定窗口（${ft.minKn}–${ft.maxKn} kN）！`)
        : `✓ 合格！额定窗口 ${ft.minKn}–${ft.maxKn} kN，转换阻力 ${ft.resistKn.toFixed(1)} kN（≤4.0 kN）。测毕请撤除 15mm 障碍物复位。`,
      showCalibrate: outOfRange && Boolean(ft.needsCalibrate && !isCalibrated),
      calibrateLabel: `🔧 拆止动卡板 · 标调 ${m}机摩擦压母并复测`
    });
  };

  const forceMeter = createVirtualForceMeter(viewportEl, {
    onSelectMachine: (m) => {
      const st = maintEngine.getState();
      if (m === 'D') {
        bench.setDMachineLidOpen(true);
        flyToPreset('d_machine');
      } else {
        flyToPreset('overview');
      }
      bench.setForceRigState({ inserted: Boolean(st?.forceObstacleInserted), targetMachine: m, slipping: false });
      forceMeter.resetReadout(m);
    },
    onInsertObstacle: () => {
      const st = maintEngine.getState();
      const m = forceMeter.getMachine();
      if (!st.safetyConfirmed) {
        const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行联控安全确认即夹入 15mm 障碍物！');
        maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        forceMeter.setReading({ stageTag: '安全拦截', value: 'ERR!', ratioPct: 0, status: 'abnormal', hint: '请先点击左侧「☐ 联控与安全确认」' });
        syncMaintSteps();
        return;
      }
      if (powerState === 'live') {
        const rl = maintEngine.triggerRedLine('FORCE_TEST_WITHOUT_CUTOFF', '未断开安全开关遮断器即向尖轨间夹入 15mm 障碍物或安装拉力测试仪传感器！');
        maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        forceMeter.setReading({
          stageTag: '带电违章拦截',
          value: 'ERR!',
          ratioPct: 0,
          status: 'abnormal',
          hint: '⚠ 严禁带电夹入 15mm 障碍物！请先切换【🔒 遮断断电】后再安装测力传感器。'
        });
        syncMaintSteps();
        return;
      }
      st.forceObstacleInserted = true;
      st.forceObstacleCleared = false;
      forceMeter.setObstacleInserted(true);
      bench.setForceRigState({ inserted: true, targetMachine: m, slipping: false });
      maintEngine.record('insert_force_obstacle', `断电确认后在 ${m}机牵引点夹入 15mm 障碍物并挂装 FY-15K 传感器`);
      forceMeter.setReading({
        stageTag: '15mm 障碍物已就位',
        value: '0.00 kN',
        ratioPct: 0,
        status: 'warn',
        hint: '下一步：恢复【⚡ 启动电接通】后，点击【②/③ 扳动测力】或底部【⚡ 扳动试验】台驱动空转测力！'
      });
      overlay.markChecked('FORCE_TEST_POINT');
      syncThrowBarUI();
      syncMaintSteps();
    },
    onRunSlipTest: (dir) => {
      const st = maintEngine.getState();
      if (!st.forceObstacleInserted) {
        forceMeter.setReading({ stageTag: '未安装障碍物', value: '0.00 kN', ratioPct: 0, status: 'warn', hint: '请先执行 ① 断电夹入 15mm 障碍物与传感器！' });
        return;
      }
      if (powerState !== 'live') {
        forceMeter.setReading({ stageTag: '遮断器断开', value: '0.00 kN', ratioPct: 0, status: 'warn', hint: '请先切换回【⚡ 启动电接通】后再进行正/反向扳动空转测力！' });
        return;
      }
      triggerElectricThrow(dir === 'rev' ? 'normal' : 'reverse');
    },
    onCalibrateFriction: () => {
      const st = maintEngine.getState();
      const m = forceMeter.getMachine();
      const ft = activeMaintScenario.forceTest?.[m];
      if (!ft) return;
      if (m === 'D') st.forceCalibratedD = true;
      forceMeasuredFwd[m] = ft.nominalKn;
      forceMeasuredRev[m] = Number((ft.nominalKn - 0.10).toFixed(2));
      forceSlipTimer = 0.6;
      bench.setForceRigState({ inserted: Boolean(st.forceObstacleInserted), targetMachine: m, slipping: true });
      maintEngine.record('calibrate_friction', `拆止动卡板标调 ${m}机摩擦压母，复测 ${ft.nominalKn.toFixed(2)}/${(ft.nominalKn - 0.10).toFixed(2)} kN（合格）`);
      renderForceResult(m, 'fwd', ft.nominalKn);
      syncMaintSteps();
    },
    onClearObstacle: () => {
      const st = maintEngine.getState();
      const m = forceMeter.getMachine();
      st.forceObstacleInserted = false;
      st.forceObstacleCleared = true;
      forceSlipTimer = 0;
      forceMeter.setObstacleInserted(false);
      bench.setForceRigState({ inserted: false, targetMachine: m, slipping: false });
      maintEngine.record('clear_force_obstacle', `撤除 ${m}机 15mm 障碍物与 FY-15K 传感器，恢复正常`);
      forceMeter.setReading({
        stageTag: '已撤除障碍物 · 复位',
        value: '0.00 kN',
        ratioPct: 0,
        status: 'normal',
        hint: '已安全撤除 15mm 障碍物并恢复正常，请继续完成第2级手摇把反弹或收尾确认。'
      });
      syncThrowBarUI();
      syncMaintSteps();
    }
  });

  const refreshMeterReading = (pointId, logCheck = true) => {
    const isMaint = appMode === 'maintenance';
    let tpSpec = null;
    if (isMaint && pointId === 'CABLE_BOX_XB') tpSpec = activeMaintScenario.cableBox;
    else if (isMaint && pointId === 'D_CABLE_BOX_XB') tpSpec = activeMaintScenario.dCableBox || activeMaintScenario.cableBox;
    else if (isMaint && pointId === 'C_INTERNAL_IND') tpSpec = { ...activeMaintScenario.cableBox, label: 'C机机内表示端子 (Wago)' };
    else if (isMaint && pointId === 'D_INTERNAL_IND') tpSpec = { ...(activeMaintScenario.dCableBox || activeMaintScenario.cableBox), label: 'D机机内表示端子 (Wago)' };
    else tpSpec = activeScenario.testPoints?.[pointId];
    if (!tpSpec || !tpSpec.readings) return;

    lastMeterPointId = pointId;
    const range = meter.getRange();
    const isLive = powerState === 'live';
    const isResRange = range === 'ohm' || range === 'cont' || range === 'diode';

    if (range === 'off') {
      meter.setReading({
        pointTag: tpSpec.label,
        value: 'OFF',
        hint: '请先选择 V~ / V⎓ / Ω / 🔊 / →|+ 档位',
        status: 'warn'
      });
      return;
    }

    if (isLive && isResRange) {
      if (isMaint) {
        const rl = maintEngine.triggerRedLine('WRONG_METER_RANGE', '带电状态下禁止使用 287C 电阻/通断/二极管档测量');
        maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      } else {
        const rl = assessment.triggerRedLine('WRONG_METER_RANGE', '带电状态下禁止使用 287C 电阻/通断/二极管档测量');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      }
      meter.setReading({
        pointTag: '档位保护告警',
        value: 'ERR!',
        hint: '带电禁测 Ω/通断/二极管！请先切换【🔒 遮断启动电】后再测量',
        status: 'abnormal'
      });
      return;
    }

    if (!isMaint && tpSpec.liveMovingOnly380 && (range === 'v_ac' || range === 'v_dc')) {
      const isThrowing = isPlaying || (cyclePos >= 0.03 && cyclePos <= 0.88);
      if (!isLive) {
        meter.setReading({ pointTag: tpSpec.label, value: '0.0 V AC', hint: '遮断器已断开三相启动电源（注意：表示回路仍可测表示电！）', status: 'warn' });
      } else if (range === 'v_ac' && !isThrowing) {
        meter.setReading({
          pointTag: tpSpec.label,
          value: '0.2 V AC',
          hint: '静止无 380V 启动电！请点击【▶ 操岔】在 6.5s 搬动中实时测量（或拖动曲线至 T1–T5 段）',
          status: 'warn'
        });
      } else {
        const rd = tpSpec.readings[range];
        meter.setReading({ pointTag: `${tpSpec.label}（${isThrowing ? '搬动中' : '静止'}）`, value: rd.value, hint: rd.hint, status: rd.status });
      }
      if (logCheck) {
        assessment.record('check_test_point', `287C[${range}] 测量 ${pointId}`, { pointId });
        overlay.markChecked(pointId);
      }
      return;
    }

    // Indication voltage stays LIVE even when the cutout switch (start power) is OPEN!
    const rd = tpSpec.readings[range];
    if (!rd) return;
    if (range === 'cont' && String(rd.value).includes('导通') && !String(rd.value).includes('不蜂鸣')) {
      playMeterBeep();
    }
    const cutoffNote = (!isLive && (range === 'v_ac' || range === 'v_dc'))
      ? '（遮断器仅断开三相启动电源，表示回路仍带表示电）'
      : '';
    meter.setReading({ pointTag: tpSpec.label, value: rd.value, hint: `${rd.hint}${cutoffNote}`, status: rd.status });
    showLiveFeedback(`📟 [287C 万用表] ${tpSpec.label}：${rd.value}${cutoffNote ? '（断遮断器仍带表示电）' : ''}`, rd.status === 'abnormal' ? 'warn' : 'ok');

    if (logCheck) {
      if (isMaint) {
        if (pointId === 'CABLE_BOX_XB' || pointId === 'D_CABLE_BOX_XB') {
          maintEngine.getState().cableBoxMeasured = true;
          maintEngine.record('measure_cable_box', `287C[${range}] 测 ${pointId === 'D_CABLE_BOX_XB' ? 'D机' : 'C机'} HZ-12 电缆盒 → ${rd.value}`);
          syncMaintSteps();
        } else if (pointId === 'C_INTERNAL_IND' || pointId === 'D_INTERNAL_IND') {
          maintEngine.getState().internalIndMeasured = true;
          maintEngine.record('measure_internal_ind', `287C[${range}] 测 ${pointId === 'D_INTERNAL_IND' ? 'D机' : 'C机'} 机内表示端子 → ${rd.value}`);
          syncMaintSteps();
        }
      } else {
        assessment.record('check_test_point', `287C[${range}] 测量 ${pointId} → ${rd.value}`, { pointId });
      }
      overlay.markChecked(pointId);
    }
  };

  // Dedicated signal key unlock/lock helper (works for C/D machine lids & HZ-12 cable boxes)
  const handleKeyToggle = (target, forcedOpen) => {
    if (target === 'C_LID' || target === 'D_LID') {
      const m = target === 'D_LID' ? 'D' : 'C';
      const nextOpen = bench.triggerMachineKey(m, forcedOpen);
      playKeyUnlockSound(nextOpen);
      bench.pulseOperatedPoint(m === 'D' ? 'D_LID_LOCK' : 'C_LID_LOCK');
      if (appMode === 'diagnosis' && m === 'C') {
        cockpit.setStructureActive(nextOpen ? 'openLid' : 'closed');
        if (nextOpen) assessment.record('open_cover_visual_check', '专用钥匙解锁打开 C机机盖');
      }
      if (appMode === 'maintenance') {
        if (nextOpen) maintEngine.getState().machineLidOpened = true;
        maintEngine.record('key_machine_lid', `专用钥匙${nextOpen ? '解锁打开' : '关闭加锁'} ${m}机机盖`);
        syncMaintSteps();
      }
      showLiveFeedback(`🔑 [专用钥匙] ${m}机机盖已${nextOpen ? '解锁打开' : '合盖加锁'}`, 'ok');
      refreshToolHighlights();
      return nextOpen;
    }
    if (target === 'C_BOX' || target === 'D_BOX') {
      const box = target === 'D_BOX' ? 'D' : 'C';
      const nextOpen = forcedOpen !== undefined ? Boolean(forcedOpen) : !bench.isCableBoxOpen(box);
      bench.triggerCableBoxKey(box, nextOpen);
      playKeyUnlockSound(nextOpen);
      bench.pulseOperatedPoint(box === 'D' ? 'D_CABLE_BOX_XB' : 'CABLE_BOX_XB');
      maintUI.setCableLidActive(bench.isCableBoxOpen('C') || bench.isCableBoxOpen('D') || nextOpen);
      if (nextOpen) {
        maintEngine.getState().cableBoxOpened = true;
        maintEngine.record('open_cable_box', `专用钥匙解锁打开 ${box}机 HZ-12 电缆盒`);
        flyToPreset(box === 'D' ? 'd_cable_box' : 'cable_box');
        syncMaintSteps();
      }
      showLiveFeedback(`🔑 [专用钥匙] ${box}机 HZ-12 电缆盒已${nextOpen ? '解锁掀盖' : '合盖加锁'}`, 'ok');
      refreshToolHighlights();
      return nextOpen;
    }
    return false;
  };

  // Maintenance interaction handler (STRICT tool & lid gating enforced!)
  const handleMaintenancePointClick = (pointId) => {
    const st = maintEngine.getState();

    // 0) Strict tool & lid gate FIRST — block mismatched clicks immediately without auto-switching!
    const gate = evaluatePointAccess(pointId);
    if (!gate.allowed) {
      showLiveFeedback(gate.reason, 'warn', true);
      return;
    }

    if (!st.safetyConfirmed) {
      const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行安全确认即触碰道岔、螺栓或电缆盒测点');
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      overlay.showActionCard({
        kicker: '安全拦截',
        title: '请先执行安全确认',
        status: 'abnormal',
        value: '未完成防护确认',
        hint: '点击左侧「☐ 联控与安全确认」后再开展现场检修与测量。'
      });
      showLiveFeedback('⚠ 安全拦截：请先点击左侧「联控与安全确认」', 'warn', true);
      syncMaintSteps();
      return;
    }

    // 0b) Machine lid locks (dedicated signal key)
    if (pointId === 'C_LID_LOCK') {
      handleKeyToggle('C_LID');
      return;
    }
    if (pointId === 'D_LID_LOCK') {
      handleKeyToggle('D_LID');
      return;
    }

    // 1) Trackside HZ-12 Cable Box & Internal Wago indication terminal strips (287C works even with cutout OPEN!)
    if (pointId === 'CABLE_BOX_XB' || pointId === 'D_CABLE_BOX_XB' || pointId === 'C_INTERNAL_IND' || pointId === 'D_INTERNAL_IND') {
      const isBox = pointId === 'CABLE_BOX_XB' || pointId === 'D_CABLE_BOX_XB';
      const boxTarget = (pointId === 'D_CABLE_BOX_XB' || pointId === 'D_INTERNAL_IND') ? 'D' : 'C';
      if (isBox && activeMaintTool === 'key') {
        handleKeyToggle(boxTarget === 'D' ? 'D_BOX' : 'C_BOX');
        return;
      }
      // activeMaintTool === 'meter_287c' and lid/box already unlocked!
      overlay.hideProbe();
      forceMeter.hide();
      steelRuler.hide();
      gapGauge.hide();
      handCrank.hide();
      bench.setGapGaugeVisible(false);
      bench.setSteelRulerState({ visible: false });
      bench.pulseOperatedPoint(pointId);
      if (isBox) flyToPreset(boxTarget === 'D' ? 'd_cable_box' : 'cable_box');
      else flyToPreset(boxTarget === 'D' ? 'gap_d_macro' : 'gap_c_macro');
      meter.show();
      if (meter.getRange() === 'off') meter.setRange('v_ac');
      refreshMeterReading(pointId, true);
      syncMaintSteps();
      return;
    }

    // 1b) Lubrication & forbidden insulation oil zone
    if (pointId === 'LUBE_SLIDE_PLATES') {
      st.lubricated = true;
      bench.pulseOperatedPoint('LUBE_SLIDE_PLATES');
      maintEngine.record('lubricate_external', '使用注油壶对滑床板、锁闭铁注油孔、动作杆两侧与表示杆外部规范注油');
      overlay.markChecked('LUBE_SLIDE_PLATES');
      overlay.showActionCard({
        kicker: '🛢️ 规范注油完成',
        title: '滑床板与杆系外部润滑',
        status: 'normal',
        value: '已规范涂油（薄而均匀）',
        hint: '提醒：严禁对绝缘件、自动开闭器接点与干摩擦腔注油；收尾前须完成“工完场清·加锁销点”。'
      });
      showLiveFeedback('🛢️ [注油壶] 滑床板/动作杆/表示杆外部已规范注油', 'ok');
      syncMaintSteps();
      return;
    }
    if (pointId === 'LUBE_FORBIDDEN_ZONE') {
      const rl = maintEngine.triggerRedLine(
        'OIL_ON_INSULATION',
        '严禁对绝缘件、自动开闭器接点与干摩擦腔注油（防碳化短路及摩擦力失稳！）'
      );
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      overlay.showActionCard({
        kicker: '⚠ 禁油红线拦截',
        title: '绝缘件 / 接点 / 干摩擦腔禁油',
        status: 'abnormal',
        value: '严禁向机内绝缘件与干摩擦腔注油！',
        hint: '油污积尘会引发胶木座碳化短路或干摩擦离合器打滑失效。请改用【🛢️ 注油壶】涂抹外部滑床板与杆系！'
      });
      showLiveFeedback('⚠ 禁油红线：严禁对绝缘件与干摩擦腔注油（扣 15 分）', 'warn', true);
      syncMaintSteps();
      return;
    }

    // 2) Mounting & Hanging Iron Bolts (small hammer tap)
    if (pointId === 'BOLT_MOUNT_FOOT' || pointId === 'BOLT_HANGING_IRON') {
      const boltSpec = activeMaintScenario.bolts[pointId];
      const isLoose = boltSpec.loose && !st.tightenedHangingBolt;
      playBoltTapSound(isLoose);
      if (pointId === 'BOLT_HANGING_IRON') {
        st.checkedHangingBolt = true;
        bench.pulseHangingBolts();
      } else {
        st.checkedMountBolt = true;
      }
      maintEngine.record('hammer_check', `小手锤敲检 ${boltSpec.label}：${isLoose ? '闷哑松动' : '清脆紧固'}`);
      bench.pulseOperatedPoint(pointId);
      showLiveFeedback(`🔨 [小手锤] ${boltSpec.label}：${isLoose ? '闷哑松动（需复紧）' : '声响清脆（紧固）'}`, isLoose ? 'warn' : 'ok');
      overlay.markChecked(pointId);
      overlay.showActionCard({
        kicker: `小手锤敲检 · ${isLoose ? '声响闷哑/有颤音' : '声响清脆'}`,
        title: boltSpec.label,
        status: isLoose ? 'abnormal' : 'normal',
        value: isLoose ? boltSpec.value : '敲击声清脆 · 紧固良好',
        hint: isLoose ? boltSpec.hint : '防松双螺母与开口销状态完好。',
        actionLabel: isLoose ? '🔧 复紧紧固螺栓并检查开口销' : '',
        onAction: isLoose
          ? () => {
              st.tightenedHangingBolt = true;
              playBoltTapSound(false);
              maintEngine.record('tighten_bolt', '已复紧左前钢枕吊铁螺栓并核验开口销');
              overlay.showActionCard({
                kicker: '复紧完成 · 声响清脆',
                title: boltSpec.label,
                status: 'normal',
                value: '隐患已闭环 · 吊铁螺栓紧固达标',
                hint: '二次敲击声音清脆，防松螺母贴合严密。'
              });
              syncMaintSteps();
            }
          : null
      });
      syncMaintSteps();
      return;
    }

    // 3) Steel Ruler opening-stroke macro measurement (1st & 2nd traction points)
    if (pointId === 'STROKE_C_POINT') {
      openSteelRulerFor('C');
      return;
    }
    if (pointId === 'STROKE_D_POINT') {
      openSteelRulerFor('D');
      return;
    }

    // 3b) Stroke (Level 0) & Close-fit length (Level 0.5) check
    if (pointId === 'RAIL_FIT_CHECK') {
      if (activeMaintTool === 'ruler') {
        openSteelRulerFor('C');
        return;
      }
      const rf = activeMaintScenario.railFit;
      const fc = activeMaintScenario.frameCheck;
      st.checkedRailFit = true;
      maintEngine.record('check_rail_fit', `第0级开程 ${rf.strokeMm}mm · 第0.5级密贴长度 ${rf.lengthMm}mm`);
      bench.pulseOperatedPoint(pointId);
      showLiveFeedback(`📏 [缺口检查尺] 密贴：尖端 ${rf.tipGapMm}mm / 中段 ${rf.midGapMm}mm（合格）`, 'ok');
      overlay.markChecked(pointId);
      overlay.showActionCard({
        kicker: '塞尺 · 第0级开程 & 第0.5级密贴长度',
        title: rf.label,
        status: rf.status,
        value: rf.value,
        hint: `${rf.hint}${fc ? `｜工务前提：${fc.railType} 顶铁 ${fc.topIronGapMm}mm（<1.5mm）、${fc.slidePlateNote}。` : ''}`,
        extraHtml: `
          <div class="mnt-rebound-viz">
            <div class="mnt-rebound-bar"><div class="mnt-rebound-fill is-ok" style="width:${Math.min(100, (rf.lengthMm / 320) * 100)}%"></div></div>
            <div class="trn-feeler-ticks"><span>0mm</span><span>100</span><span>200(合格线)</span><span>300mm</span></div>
          </div>
        `
      });
      syncMaintSteps();
      return;
    }

    // 4) Indication gap check (Level 4 — MUST pass Levels 0, 0.5 & 1 first!)
    if (pointId === 'BP_GAP_CHECK') {
      openGapGaugeFor('C');
      return;
    }
    if (pointId === 'GAP_D_CHECK') {
      openGapGaugeFor('D');
      return;
    }

    // 5a) 1st traction point (C machine): strictly 2mm lock / 4mm non-lock
    if (pointId === 'GAUGE_24_POINT') {
      meter.hide();
      forceMeter.hide();
      const nextMode = !st.tested2mm ? '2mm' : '4mm';
      placeGaugeHammer(nextMode);
      return;
    }

    // 5b) 2nd traction point (D machine): strictly 6mm non-lock
    if (pointId === 'GAUGE_6_POINT') {
      meter.hide();
      forceMeter.hide();
      placeGaugeHammer('6mm');
      return;
    }

    // 6) Hand crank port
    if (pointId === 'HAND_CRANK_PORT') {
      bench.pulseOperatedPoint('HAND_CRANK_PORT');
      if (!crankInserted) handleCrankAction('insert');
      else handleCrankAction('spin');
      return;
    }

    // 7) Second traction point D-machine inspection
    if (pointId === 'D_MACHINE_CHECK') {
      const dm = activeMaintScenario.dMachine;
      st.checkedDMachine = true;
      bench.pulseOperatedPoint('D_MACHINE_CHECK');
      flyToPreset('d_machine');
      maintEngine.record('check_d_machine', `核查 D机二牵：开程 ${dm.strokeMm}mm · 缺口 ${dm.gapNormalMm}/${dm.gapReverseMm}mm · 反弹 ${dm.reboundDeg}°`);
      showLiveFeedback(`📏 [D机二牵] 开程 ${dm.strokeMm} mm · 缺口 定${dm.gapNormalMm.toFixed(1)}/反${dm.gapReverseMm.toFixed(1)} mm`, 'ok');
      overlay.markChecked('D_MACHINE_CHECK');
      overlay.showActionCard({
        kicker: 'D 机二牵（可挤型 · 中央配 28kN 挤脱器 · 独立 HZ-12 盒）',
        title: dm.label,
        status: 'normal',
        value: `开程 ${dm.strokeMm} mm（${dm.strokeStd}） · 缺口 定${dm.gapNormalMm.toFixed(1)}/反${dm.gapReverseMm.toFixed(1)} mm（${dm.gapStd}）`,
        hint: `位于 C 机后方（朝向岔心方向），与 C 机同向安装且架构一致。核心差异：C 机为不可挤型（无挤脱器），D 机为可挤型（中央集成 28±2 kN 挤脱器）！动程 150mm｜摩擦力 7.6–8.2 kN｜反弹 ${dm.reboundDeg}°。`
      });
      syncMaintSteps();
      return;
    }

    // 8) Standalone FY-15K force-gauge test point
    if (pointId === 'FORCE_TEST_POINT') {
      openForceMeterFor(activeMaintScenario.requireDMachineForce ? 'D' : forceMeter.getMachine());
    }
  };

  function syncThrowBarUI() {
    if (!throwBarEl) return;
    const modalBlocking = handCrank.isVisible() || gapGauge.isVisible() || steelRuler.isVisible();
    const shouldShow = appMode === 'maintenance' && !modalBlocking;
    throwBarEl.hidden = !shouldShow;
    const st = maintEngine.getState();
    const posLabel = cyclePos < 0.06 ? t('定位(D)', 'Normal(D)') : (cyclePos > 0.94 ? t('反位(F)', 'Reverse(F)') : t('中间位', 'Mid'));
    let statusTxt = `${t('⚡ 室内联控：', '⚡ Throw: ')}${posLabel}`;
    let mntTxt = isEn()
      ? `Electric throw ready: ${posLabel} (free throw, 2/4/6mm test, or force slip)`
      : `室内联控电动扳动：当前${posLabel}（可随时扳动或配合 2/4/6mm、拉力测力）`;
    let attention = false;
    if (maintThrowAnim.active) {
      statusTxt = maintThrowAnim.kind === 'force'
        ? t(`⚡ 测力扳动中 (${maintThrowAnim.forceMachine}机·${maintThrowAnim.forceDir === 'rev' ? 'F→D' : 'D→F'})…`, `⚡ Force Throw (${maintThrowAnim.forceMachine}·${maintThrowAnim.forceDir === 'rev' ? 'F→D' : 'D→F'})…`)
        : maintThrowAnim.kind.startsWith('gauge_')
          ? t(`⚡ 电动扳动试验 (${maintThrowAnim.gaugeMode})…`, `⚡ Throw Test (${maintThrowAnim.gaugeMode})…`)
          : t('⚡ 电动转换中…', '⚡ Throwing…');
      mntTxt = statusTxt;
    } else if (gaugeBlockMode !== 'none' && !gaugeTestExecuted) {
      const pt = gaugeBlockMode === '6mm' ? t('二牵D机', '2nd D') : t('一牵C机', '1st C');
      statusTxt = t(`⚖️ 已夹入 ${gaugeBlockMode}(${pt}) → 请点【⚡ 扳动试验】`, `⚖️ ${gaugeBlockMode}(${pt}) Inserted → Click Throw Test`);
      mntTxt = t(`待扳动：${pt}已夹入 ${gaugeBlockMode}，请点【⚡ 联控扳动】或底部【⚡ 扳动试验】`, `Pending: ${gaugeBlockMode}(${pt}) inserted — click Throw Test`);
      attention = true;
    } else if (st?.forceObstacleInserted) {
      const fm = forceMeter.getMachine();
      statusTxt = t(`🏋️ 已夹入15mm(${fm}机) → 可扳至反位/定位测力`, `🏋️ 15mm(${fm}) Ready → Throw N/R to Measure`);
      mntTxt = t(`待测力扳动：${fm}机已夹入15mm障碍物，恢复带电后点正/反向扳动即可空转测力`, `Force ready: 15mm block in ${fm} — throw N/R while powered`);
      attention = powerState === 'live';
    } else if (powerState !== 'live') {
      statusTxt = t('🔒 启动电已遮断（无法电动扳动）', '🔒 Start Power OFF (Throw Locked)');
      mntTxt = t('遮断器断开启动电，电动扳动已锁定；恢复后可扳动试验', 'Cutout open: electric throw locked until restored');
    } else if (crankInserted) {
      statusTxt = t('🔄 手摇把已插入（禁止电动扳动）', '🔄 Hand Crank Inserted (Throw Locked)');
      mntTxt = t('手摇把在机内，须先拔出手摇把后方可电动扳动', 'Remove hand crank before electric throw');
    }
    if (vpThrowStatusEl) vpThrowStatusEl.textContent = statusTxt;
    if (vpBtnThrowTest) vpBtnThrowTest.classList.toggle('is-attention', attention);
    if (typeof maintUI !== 'undefined' && maintUI?.setThrowStatus) maintUI.setThrowStatus(mntTxt, attention);
  }

  const placeGaugeHammer = (mode) => {
    const st = maintEngine.getState();
    if (!st.safetyConfirmed) {
      const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行安全确认即插入 2/4/6mm 试验锤');
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      syncMaintSteps();
      return;
    }
    maintThrowAnim.active = false;
    bench.setGaugeSlipMachine(null);
    gaugeBlockMode = mode;
    gaugeTestExecuted = false;
    bench.setGaugeBlock(mode);
    if (mode === 'none') {
      st.gaugeCleared = true;
      maintUI.setGaugeStatus('已取出试验垫块，恢复正常工作状态');
      showLiveFeedback('⚖️ 已取出试验锤，恢复正常锁闭监测', 'ok');
      applySignalForCycle(cyclePos, false);
      syncThrowBarUI();
      syncMaintSteps();
      return;
    }
    st.gaugeCleared = false;
    cyclePos = 0.22;
    bench.setCycleState(0.22, false, 1);
    updatePosPill(0.22, false);
    bench.setSignalAspect('moving_yellow');
    updateSignalPill('moving_yellow');
    if (mode === '6mm') {
      bench.setDMachineLidOpen(true);
      bench.pulseOperatedPoint('GAUGE_6_POINT');
      flyToPreset('hammer_d_closeup');
    } else {
      bench.pulseOperatedPoint('GAUGE_24_POINT');
      flyToPreset('hammer_closeup');
    }
    const ptName = mode === '6mm' ? '第二牵引点(D机)' : '第一牵引点(C机)';
    const expectTxt = mode === '2mm' ? '预期锁闭有表示' : '预期可靠不锁闭·断表示';
    maintUI.setGaugeStatus(`已夹入 ${ptName} ${mode} 试验锤（${expectTxt}）→ 请点【⚡ 联控扳动】或底部【⚡ 扳动试验】！`);
    showLiveFeedback(`⚖️ 已夹入 ${ptName} ${mode} 锤 · 请点【⚡ 扳动试验】触发电动扳动`, 'warn');
    syncThrowBarUI();
    syncMaintSteps();
  };

  const runGaugeTest = (mode) => placeGaugeHammer(mode);

  const finalizeGaugeThrowOutcome = (mode) => {
    const st = maintEngine.getState();
    gaugeTestExecuted = true;
    const spec = mode === '2mm'
      ? activeMaintScenario.gauge24.mm2
      : mode === '6mm'
        ? activeMaintScenario.dMachine.mm6
        : activeMaintScenario.gauge24.mm4;
    if (mode === '2mm') {
      st.tested2mm = true;
      cyclePos = 1.0;
      bench.setGaugeSlipMachine(null);
      bench.setCycleState(1.0, false, 1);
      bench.setSignalAspect('green');
      updateSignalPill('green');
    } else if (mode === '6mm') {
      st.tested6mmD = true;
      cyclePos = 0.80;
      bench.setGaugeSlipMachine('D');
      bench.setCycleState(0.80, false, 1);
      bench.setSignalAspect('alarm_flash');
      updateSignalPill('alarm_flash');
      overlay.markChecked('GAUGE_6_POINT');
      overlay.markChecked('D_MACHINE_CHECK');
    } else {
      st.tested4mm = true;
      cyclePos = 0.78;
      bench.setGaugeSlipMachine('C');
      bench.setCycleState(0.78, false, 1);
      bench.setSignalAspect('alarm_flash');
      updateSignalPill('alarm_flash');
    }
    updatePosPill(cyclePos, false);
    maintEngine.record('gauge_24_test', `${mode} 电动扳动试验：${spec.value}`);
    maintUI.setGaugeStatus(spec.value);
    showLiveFeedback(`⚖️ [${mode}扳动试验] ${spec.locks ? '锁闭有表示（绿灯）' : '可靠不锁闭·黄灯频闪'}`, spec.status === 'abnormal' ? 'warn' : 'ok');
    overlay.markChecked(mode === '6mm' ? 'GAUGE_6_POINT' : 'GAUGE_24_POINT');
    overlay.showActionCard({
      kicker: mode === '6mm' ? '第二牵引点(D机) · 6mm 不锁闭试验' : `第一牵引点(C机) · ${mode} ${mode === '2mm' ? '锁闭' : '不锁闭'}试验`,
      title: mode === '6mm' ? '第二牵引点刨切处安全扳动试验' : '第一牵引点尖轨密贴扳动试验',
      status: spec.status,
      value: spec.value,
      hint: spec.hint
    });
    syncThrowBarUI();
    syncMaintSteps();
  };

  function triggerElectricThrow(dir = 'toggle') {
    const st = maintEngine.getState();
    if (!st.safetyConfirmed) {
      const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行联控与安全确认即电动扳动道岔');
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      showLiveFeedback('⚠ 请先执行【联控与安全确认】后再扳动道岔！', 'warn', true);
      syncMaintSteps();
      return;
    }
    if (powerState !== 'live') {
      maintUI.showRedLine('遮断器已断开启动电，无法电动扳动！请先恢复【⚡ 启动电接通】。');
      showLiveFeedback('🔒 启动电遮断器已断开，无法电动扳动！', 'warn', true);
      syncThrowBarUI();
      return;
    }
    if (crankInserted) {
      maintUI.showRedLine('手摇把仍在机内，严禁电动扳动！请先拔出手摇把。');
      showLiveFeedback('⚠ 手摇把未拔出，严禁电动扳动！', 'warn', true);
      syncThrowBarUI();
      return;
    }

    // 1) Active 2/4/6mm hammer safety throw test
    if (gaugeBlockMode !== 'none') {
      const mode = gaugeBlockMode;
      const isLock = mode === '2mm';
      bench.setGaugeSlipMachine(null);
      maintThrowAnim = {
        active: true,
        kind: isLock ? 'gauge_2mm' : (mode === '6mm' ? 'gauge_6mm' : 'gauge_4mm'),
        phase: 0,
        duration: isLock ? 0.90 : 0.95,
        fromPos: 0.22,
        toPos: isLock ? 1.0 : (mode === '6mm' ? 0.80 : 0.78),
        dirSign: 1,
        gaugeMode: mode,
        forceMachine: mode === '6mm' ? 'D' : 'C',
        forceDir: 'fwd',
        targetForceKn: 0
      };
      playThrowSound(isLock ? 'lock' : 'slip');
      showLiveFeedback(`⚡ 电动扳动试验中（${mode === '6mm' ? '二牵D机 6mm' : `一牵C机 ${mode}`}）…`, 'info');
      syncThrowBarUI();
      return;
    }

    // 2) Active 15mm FY-15K pull/friction force slip test
    if (st.forceObstacleInserted) {
      const m = forceMeter.getMachine();
      if (!forceMeter.isVisible()) forceMeter.show();
      const forceDir = dir === 'reverse'
        ? 'fwd'
        : dir === 'normal'
          ? 'rev'
          : (forceMeasuredFwd[m] == null ? 'fwd' : 'rev');
      const ft = activeMaintScenario.forceTest?.[m];
      const isCalibrated = m === 'D' ? st.forceCalibratedD : false;
      const val = forceDir === 'rev'
        ? (isCalibrated ? Number((ft.nominalKn - 0.10).toFixed(2)) : ft.revKn)
        : (isCalibrated ? ft.nominalKn : ft.fwdKn);
      bench.setForceRigState({ inserted: true, targetMachine: m, slipping: true });
      maintThrowAnim = {
        active: true,
        kind: 'force',
        phase: 0,
        duration: 0.85,
        fromPos: forceDir === 'fwd' ? 0.22 : 0.78,
        toPos: forceDir === 'fwd' ? 0.56 : 0.44,
        dirSign: forceDir === 'fwd' ? 1 : -1,
        gaugeMode: 'none',
        forceMachine: m,
        forceDir,
        targetForceKn: val
      };
      playThrowSound('slip');
      showLiveFeedback(`⚡ 电动扳动空转测力中：${m}机 ${forceDir === 'rev' ? '反向(F→D)' : '正向(D→F)'}…`, 'info');
      syncThrowBarUI();
      return;
    }

    // 3) Free switch throw between 定位(D) & 反位(F)
    const targetPos = dir === 'normal'
      ? 0.0
      : dir === 'reverse'
        ? 1.0
        : (cyclePos < 0.5 ? 1.0 : 0.0);
    if (Math.abs(cyclePos - targetPos) < 0.05) {
      showLiveFeedback(`ℹ 道岔当前已在${targetPos >= 0.5 ? '反位(F)' : '定位(D)'}，可点另一侧按钮或【⚡ 扳动试验】换位`, 'info');
      return;
    }
    maintThrowAnim = {
      active: true,
      kind: 'free',
      phase: 0,
      duration: 0.95,
      fromPos: cyclePos,
      toPos: targetPos,
      dirSign: targetPos > cyclePos ? 1 : -1,
      gaugeMode: 'none',
      forceMachine: 'C',
      forceDir: 'fwd',
      targetForceKn: 0
    };
    playThrowSound('lock');
    showLiveFeedback(`⚡ 电动扳动：${cyclePos >= 0.5 ? '反位(F)' : '定位(D)'} → ${targetPos >= 0.5 ? '反位(F)' : '定位(D)'}`, 'info');
    syncThrowBarUI();
  }

  if (vpBtnThrowNormal) vpBtnThrowNormal.addEventListener('click', () => triggerElectricThrow('normal'));
  if (vpBtnThrowTest) vpBtnThrowTest.addEventListener('click', () => triggerElectricThrow('toggle'));
  if (vpBtnThrowReverse) vpBtnThrowReverse.addEventListener('click', () => triggerElectricThrow('reverse'));

  const handleCrankAction = (action) => {
    const st = maintEngine.getState();
    if (!st.safetyConfirmed) {
      const rl = maintEngine.triggerRedLine('NO_SAFETY_CONFIRM', '未执行安全确认即操作手摇把');
      maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      syncMaintSteps();
      return;
    }
    if (action === 'insert') {
      if (powerState === 'live') {
        const rl = maintEngine.triggerRedLine('CRANK_WITHOUT_CUTOFF', '未断开安全开关遮断器即强行插入手摇把！');
        maintUI.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showActionCard({
          kicker: '严重安全红线',
          title: '禁止带电插手摇把',
          status: 'abnormal',
          value: '请先点击左侧【⚡ 带电运行】切换至【🔒 遮断断电】！',
          hint: '手摇作业前必须可靠断开三相动作电源，防止转辙机突然动作伤人。'
        });
        syncMaintSteps();
        return;
      }
      crankInserted = true;
      st.crankInserted = true;
      lastCrankAngle = cyclePos * Math.PI * 4;
      meter.hide();
      forceMeter.hide();
      steelRuler.hide();
      gapGauge.hide();
      overlay.hideProbe();
      bench.setGapGaugeVisible(false);
      bench.setSteelRulerState({ visible: false });
      zdj9.setHandCrankState({ inserted: true, spinAngle: lastCrankAngle });
      flyToPreset('crank');
      handCrank.open({ cyclePos, ...getActiveGapValues() });
      maintUI.setCrankStatus(`手摇把已插入（已断电安全态），当前${cyclePos >= 0.5 ? '反位(F)' : '定位(D)'}`);
      maintEngine.record('insert_crank', '断电确认后插入手摇把');
      showLiveFeedback(`🔄 [手摇把] 已插入 · 当前${cyclePos >= 0.5 ? '反位(F)' : '定位(D)'}，可双向摇动道岔`, 'ok');
      refreshToolHighlights();
      return;
    }
    if (action === 'spin') {
      if (!crankInserted) {
        maintUI.setCrankStatus('请先点击「插入摇把」');
        return;
      }
      // Bidirectional toggle: normal -> reverse, reverse -> normal!
      startCrankDriveTo(cyclePos >= 0.5 ? 0.0 : 1.0);
      return;
    }
    if (action === 'remove') {
      crankInserted = false;
      crankSpinAnim.active = false;
      handCrank.hide();
      zdj9.setHandCrankState({ inserted: false, spinAngle: 0 });
      gaugeBlockMode = 'none';
      bench.setGaugeBlock('none');
      st.gaugeCleared = true;
      powerState = 'live';
      maintUI.setPowerState(true);
      meter.setPowerState(true);
      forceMeter.setPowerState(true);
      if (st.crankTested) st.crankRemovedAndRestored = true;
      applySignalForCycle(cyclePos, false);
      maintUI.setCrankStatus('已拔出摇把、恢复遮断器带电状态');
      maintEngine.record('remove_crank_restore', '拔出手摇把并恢复遮断器供电');
      showLiveFeedback(`🔄 [手摇把] 已拔出复位并恢复带电（当前${cyclePos >= 0.5 ? '反位(F)' : '定位(D)'}）`, 'ok');
      syncMaintSteps();
      refreshToolHighlights();
    }
  };

  const overlay = createTestPointOverlay(overlayEl, {
    onSelectPart: (partId) => {
      zdj9.selectPart(partId);
      if (appMode === 'diagnosis') {
        cockpit.setSelectedPart(partId);
        assessment.record('select_part', `查看部件：${partId}`);
      }
    },
    onClickTestPoint: (pointId) => {
      if (appMode === 'maintenance') {
        handleMaintenancePointClick(pointId);
        return;
      }

      const gate = evaluatePointAccess(pointId);
      if (!gate.allowed) {
        showLiveFeedback(gate.reason, 'warn', true);
        return;
      }

      const tpSpec = activeScenario.testPoints?.[pointId];
      if (!tpSpec) return;
      const isElectricalPoint = pointId === 'SW_IND_CONTACT' || pointId === 'TERM_IND_X1_X3' || pointId === 'TERM_POWER_X1_X2';

      if (!assessment.isSafetyConfirmed()) {
        const rl = assessment.triggerRedLine('NO_POWER_CONFIRM', '未执行安全确认即触碰带电或运动机构部位');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showProbeResult({ pointId, label: '安全拦截', toolUsed: activeTool, result: '请先点击左侧「安全确认」后再进行测量操作。', isError: true });
        return;
      }

      if (activeTool === 'feeler_gauge' && isElectricalPoint) {
        const rl = assessment.triggerRedLine('WRONG_TOOL_SAFETY', '严禁使用金属塞尺触碰带电端子或接点');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showProbeResult({ pointId, label: '工具违章拦截', toolUsed: activeTool, result: '金属塞尺仅用于测量表示杆缺口，请切换至【287C 仪表】测量电气测点！', isError: true });
        return;
      }

      if (pointId === 'BP_GAP_CHECK') {
        const posKey = getCurrentPositionKey();
        const posLabel = posKey === 'reverse' ? '反位(F)' : '定位(D)';
        const gapRes = posKey === 'reverse' ? tpSpec.reverseGap : tpSpec.normalGap;
        assessment.record('check_test_point', `塞尺测缺口[${posLabel}] → ${gapRes.value}`, { pointId });
        overlay.markChecked(pointId);
        overlay.showProbeResult({
          pointId,
          label: tpSpec.label,
          toolUsed: 'feeler_gauge',
          positionTag: posLabel,
          gapSummary: {
            active: posKey,
            normalMm: activeScenario.twinState.normalGapMm ?? 2.0,
            reverseMm: activeScenario.twinState.reverseGapMm ?? 2.0,
            faultPos: activeScenario.twinState.faultPosition
          },
          result: gapRes
        });
        return;
      }

      if (isElectricalPoint) {
        overlay.hideProbe();
        meter.show();
        if (activeTool !== 'meter_287c') {
          activeTool = 'meter_287c';
          cockpit.setToolActive('meter_287c');
          overlay.setActiveTool('meter_287c');
        }
        refreshMeterReading(pointId, true);
        return;
      }

      assessment.record('check_test_point', `目视排查 ${pointId} → ${tpSpec.value}`, { pointId });
      overlay.markChecked(pointId);
      overlay.showProbeResult({ pointId, label: tpSpec.label, toolUsed: 'inspect', result: tpSpec });
    }
  });

  const chart = createCurveChartCanvas(curveSlot, {
    onScrub: (ratio) => {
      if (appMode !== 'diagnosis') return;
      isPlaying = false;
      cockpit.setPlaying(false);
      cyclePos = ratio;
      bench.setCycleState(cyclePos, false, 1);
      applySignalForCycle(cyclePos, false);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) refreshMeterReading('TERM_POWER_X1_X2', false);
    },
    onInspect: (sample) => {
      if (appMode === 'diagnosis' && sample) {
        assessment.record('inspect_curve', `审阅曲线 ${sample.stageLabel} t=${sample.timeSec.toFixed(2)}s`);
      }
    }
  });

  const tutor = createTutorPanel(tutorSlot, {
    onSaveApiUrl: (url) => tutorAdapter.setApiUrl(url),
    onAsk: async (question) => {
      if (appMode === 'maintenance') maintEngine.record('ask_tutor', `向导师提问：${question}`);
      else assessment.record('ask_tutor', `向导师提问：${question}`);
      return tutorAdapter.ask({
        scenario: activeScenario,
        flags: assessment.getFlags(),
        trace: appMode === 'maintenance' ? maintEngine.getTrace() : assessment.getTrace(),
        mode: activeMode,
        appMode,
        maintSteps: appMode === 'maintenance' ? maintEngine.getStepStatus() : null,
        userQuestion: question
      });
    }
  });
  tutor.setApiUrlValue(tutorAdapter.getApiUrl());

  const cockpit = createCockpitUI(cockpitSlot, SCENARIOS, {
    onSelectScenario: (id) => loadScenario(id),
    onChangeMode: (mode) => {
      activeMode = mode;
      applyFaultHighlight();
      tutor.appendSystem(mode === 'exam' ? '已切换至【技能考核模式】：关闭故障高亮提示。' : '已切换至【带徒教学模式】：启用苏格拉底式启发引导。');
    },
    onConfirmSafety: () => {
      assessment.record('confirm_safety', '完成安全防护确认');
      cockpit.setSafetyConfirmed(true);
      bench.setSafetyBeaconActive(true);
    },
    onTogglePower: () => {
      powerState = powerState === 'live' ? 'off' : 'live';
      const isLive = powerState === 'live';
      cockpit.setPowerState(isLive);
      meter.setPowerState(isLive);
      assessment.record('toggle_power', isLive ? '恢复遮断器带电运行' : '断开安全开关遮断器');
      if (!isLive && isPlaying) { isPlaying = false; cockpit.setPlaying(false); }
      applySignalForCycle(cyclePos, isPlaying);
      if (lastMeterPointId && meter.isVisible()) refreshMeterReading(lastMeterPointId, false);
    },
    onSelectTool: (tool) => {
      activeTool = tool;
      overlay.setActiveTool(tool);
      if (tool === 'meter_287c') meter.show(); else meter.hide();
      assessment.record('select_tool', `切换工具：${tool}`);
      showLiveFeedback(`已切换工具：${DIAG_TOOL_LABELS[tool] || tool}`, 'info');
      refreshToolHighlights();
    },
    onSetStructure: (mode) => {
      zdj9.setStructuralMode(mode);
      bench.syncLidHitboxes(mode === 'openLid' || mode === 'exploded', bench.isDMachineLidOpen());
      if (mode === 'openLid' || mode === 'exploded') assessment.record('open_cover_visual_check', `切换结构视图：${mode}`);
      if (mode === 'exploded') { overlay.setShowPartLabels(true); cockpit.setLabelsActive(true); flyToPreset('exploded'); }
      else if (mode === 'openLid') flyToPreset('overview');
      refreshToolHighlights();
    },
    onTogglePlay: () => {
      if (powerState !== 'live') { cockpit.showRedLine('遮断器已断电，无法电动操岔！请先恢复【⚡ 带电运行】。'); return; }
      if (isPlaying) isPlaying = false;
      else { if (cyclePos >= 0.99) cyclePos = 0.0; isPlaying = true; assessment.record('play_switch', '启动 6.5s 搬动动作与 T1–T6 曲线同步回放'); }
      cockpit.setPlaying(isPlaying);
    },
    onToggleXray: () => { const n = zdj9.setXRayMode(!zdj9.isXRayMode()); cockpit.setXrayActive(n); },
    onToggleBare: () => { const n = zdj9.setBareLockMode(!zdj9.isBareLockMode()); cockpit.setBareActive(n); },
    onToggleLabels: () => { const n = !overlay.isShowPartLabels(); overlay.setShowPartLabels(n); cockpit.setLabelsActive(n); },
    onSetCameraPreset: (k) => flyToPreset(k),
    onSubmit: ({ diagnosisCode, remediationCodes }) => {
      isPlaying = false;
      cockpit.setPlaying(false);
      const result = assessment.evaluate({ diagnosisCode, remediationCodes, mode: activeMode });
      evalSheet.open(result, chart.exportPngDataUrl(), reportHeader);
    }
  });

  const handleSiteCleanup = () => {
    const st = maintEngine.getState();
    const pending = [];
    if (gaugeBlockMode !== 'none') pending.push(`取出 ${gaugeBlockMode} 试验锤`);
    if (!st.forceObstacleCleared) pending.push('撤除 15mm 测力障碍物');
    if (crankInserted) pending.push('拔出手摇把');
    if (powerState !== 'live') pending.push('恢复遮断器启动电');
    if (zdj9.isLidOpen()) pending.push('钥匙关闭 C机机盖');
    if (bench.isDMachineLidOpen()) pending.push('钥匙关闭 D机机盖');
    if (bench.isCableBoxOpen('C')) pending.push('钥匙关闭 C机 HZ-12 电缆盒');
    if (bench.isCableBoxOpen('D')) pending.push('钥匙关闭 D机 HZ-12 电缆盒');

    if (pending.length > 0) {
      const msg = `工完场清未完成，请先：${pending.join('、')}`;
      showLiveFeedback(`⚠ ${msg}`, 'warn', true);
      overlay.showActionCard({
        kicker: '工完场清核验未通过',
        title: '仍有未复位/未加锁项',
        status: 'abnormal',
        value: `待办 ${pending.length} 项`,
        hint: pending.map((p, i) => `${i + 1}. ${p}`).join('；')
      });
      return false;
    }
    st.siteCleaned = true;
    bench.setSafetyBeaconActive(false);
    maintUI.setCleanupDone(true);
    maintEngine.record('site_cleanup_closeout', '工完场清确认：工具垫块全出清、启动电已恢复、双机及双电缆盒均已加锁、红闪灯撤除并交付销点');
    overlay.showActionCard({
      kicker: '工完场清 · 销点交付',
      title: '检修收尾确认通过',
      status: 'normal',
      value: '现场出清 · 箱盒加锁良好 · 销点完毕',
      hint: '室内外表示核对一致，人员工具全出清，红闪灯已撤除！'
    });
    showLiveFeedback('🧹 [工完场清] 工具全出清、双机双盒已加锁、红闪灯已撤除！', 'ok');
    syncMaintSteps();
    return true;
  };

  // Mount Maintenance UI: left cockpit + RIGHT job card docked beside AI Tutor (center 3D viewport gets full height!)
  const maintUI = createMaintenanceUI(cockpitSlot, tutorSlot, MAINTENANCE_SCENARIOS, {
    onSelectScenario: (id) => loadMaintenanceScenario(id),
    onConfirmSafety: () => {
      maintEngine.getState().safetyConfirmed = true;
      maintEngine.record('confirm_safety', '完成联控呼唤应答、核对道岔号并布设红闪灯防护');
      maintUI.setSafetyConfirmed(true);
      bench.setSafetyBeaconActive(true);
      syncMaintSteps();
    },
    onTogglePower: () => {
      powerState = powerState === 'live' ? 'off' : 'live';
      const isLive = powerState === 'live';
      maintUI.setPowerState(isLive);
      meter.setPowerState(isLive);
      forceMeter.setPowerState(isLive);
      maintEngine.record('toggle_power', isLive ? '恢复遮断器带电运行' : '断开安全开关遮断器');
      if (isLive && crankInserted) {
        maintUI.showRedLine('提示：手摇把仍插在机内，请先拔出手摇把后再恢复带电！');
      }
      applySignalForCycle(cyclePos, false);
      if (lastMeterPointId && meter.isVisible()) refreshMeterReading(lastMeterPointId, false);
      syncThrowBarUI();
    },
    onSelectTool: (tool) => {
      activeMaintTool = tool;
      overlay.setActiveTool(tool);
      bench.setGapGaugeVisible(false);
      if (tool === 'meter_287c') {
        forceMeter.hide();
        steelRuler.hide();
        gapGauge.hide();
        handCrank.hide();
        bench.setSteelRulerState({ visible: false });
        meter.show();
      } else if (tool === 'force_gauge') {
        openForceMeterFor(activeMaintScenario.requireDMachineForce ? 'D' : forceMeter.getMachine());
      } else if (tool === 'ruler') {
        meter.hide();
        forceMeter.hide();
        gapGauge.hide();
        handCrank.hide();
        openSteelRulerFor('C');
      } else {
        meter.hide();
        forceMeter.hide();
        steelRuler.hide();
        gapGauge.hide();
        if (tool !== 'crank') handCrank.hide();
        bench.setSteelRulerState({ visible: false });
      }
      maintEngine.record('select_tool', `切换检修工具：${tool}`);
      showLiveFeedback(`已切换工具：${MAINT_TOOL_LABELS[tool] || tool}（仅高亮对应可操作区域）`, 'info');
      refreshToolHighlights();
    },
    onElectricThrow: (dir) => triggerElectricThrow(dir),
    onRunGaugeTest: (m) => placeGaugeHammer(m),
    onCrankAction: (act) => handleCrankAction(act),
    onToggleCableBox: () => {
      const next = !bench.isCableBoxOpen('C');
      handleKeyToggle('C_BOX', next);
      bench.triggerCableBoxKey('D', next);
    },
    onToggleMachineLid: () => {
      const next = !zdj9.isLidOpen();
      handleKeyToggle('C_LID', next);
      bench.triggerMachineKey('D', next);
    },
    onToggleLabels: () => {
      const n = !overlay.isShowPartLabels();
      overlay.setShowPartLabels(n);
      maintUI.setLabelsActive(n);
    },
    onToggleHintsHidden: () => setHintsHidden(!hintsHidden),
    onToggleBlindCard: () => setBlindCardMode(!blindCardMode),
    onSiteCleanup: () => handleSiteCleanup(),
    onSetCamera: (k) => flyToPreset(k),
    onSubmit: () => {
      const result = maintEngine.evaluate();
      evalSheet.open(result, null, 'ZDJ9 内锁闭道岔日常检修作业记录与评定表');
    }
  });

  const diagCockpitEl = cockpitSlot.querySelector('.trn-cockpit:not(.mnt-cockpit)');
  const diagCurveEl = curveSlot.querySelector('.trn-chart-wrap');

  const setHintsHidden = (hidden) => {
    hintsHidden = Boolean(hidden);
    overlay.setHotspotLabelsHidden(hintsHidden);
    maintUI.setHintsHiddenActive(hintsHidden);
    if (btnTogglePins) {
      btnTogglePins.classList.toggle('is-active', !hintsHidden);
      btnTogglePins.textContent = hintsHidden
        ? t('🏷 显示词条', '🏷 Show Pins')
        : t('🙈 隐藏词条', '🙈 Hide Pins');
    }
  };

  function applyLanguage(nextLang) {
    const lang = setGlobalLang(nextLang);
    const en = lang === 'en';
    if (btnLangZh) btnLangZh.classList.toggle('is-active', !en);
    if (btnLangEn) btnLangEn.classList.toggle('is-active', en);
    if (brandSubEl) {
      brandSubEl.textContent = en
        ? '3D ZDJ9 Disassembly · T1–T6 Curve Diagnosis & Routine Maintenance Trainer'
        : (options.subtitle || '内锁闭转辙机三维拆解 · 曲线诊断 & 日常检修双模式实训平台');
    }
    btnModeDiag.textContent = en ? '📈 Curve Diagnosis' : '📈 曲线诊断模式';
    btnModeMaint.textContent = en ? '🛠️ Routine Maintenance' : '🛠️ 日常检修模式';
    if (vpBtnThrowNormal) vpBtnThrowNormal.textContent = en ? '⬅ Normal(D)' : '⬅ 扳至定位(D)';
    if (vpBtnThrowTest) vpBtnThrowTest.textContent = en ? '⚡ Throw Test' : '⚡ 扳动试验';
    if (vpBtnThrowReverse) vpBtnThrowReverse.textContent = en ? 'Reverse(F) ➡' : '扳至反位(F) ➡';
    setHintsHidden(hintsHidden);
    cockpit.setLang(lang);
    maintUI.setLang(lang);
    tutor.setLang(lang);
    chart.setLang(lang);
    meter.setLang(lang);
    forceMeter.setLang(lang);
    gapGauge.setLang(lang);
    steelRuler.setLang(lang);
    handCrank.setLang(lang);
    evalSheet.setLang(lang);
    applySignalForCycle(cyclePos, false);
    syncMaintSteps();
    syncThrowBarUI();
    tutor.appendSystem(en
      ? 'Switched to English (EN). Click 中文 anytime to switch back.'
      : '已切换回简体中文（默认）。随时可点击右上角 EN 切换双语。');
  }

  if (btnLangZh) btnLangZh.addEventListener('click', () => applyLanguage('zh'));
  if (btnLangEn) btnLangEn.addEventListener('click', () => applyLanguage('en'));

  const setBlindCardMode = (on) => {
    blindCardMode = Boolean(on);
    maintUI.setBlindCardActive(blindCardMode);
    gapGauge.setBlindMode(blindCardMode);
    if (blindCardMode && hoverBadgeEl) hoverBadgeEl.hidden = true;
    refreshToolHighlights();
  };

  overlay.setToolGateFn(evaluatePointAccess);

  if (btnTogglePins) {
    btnTogglePins.addEventListener('click', () => setHintsHidden(!hintsHidden));
  }

  const syncMaintSteps = () => {
    maintUI.updateSteps(
      maintEngine.getStepStatus(),
      maintEngine.getCompletionPercent(),
      maintEngine.getPriorityStatus()
    );
  };

  const applyFaultHighlight = () => {
    if (appMode === 'diagnosis' && activeMode === 'teach' && activeScenario.twinState?.faultComponentId) {
      zdj9.setFaultHighlight(activeScenario.twinState.faultComponentId);
    } else {
      zdj9.setFaultHighlight(null);
    }
  };

  function loadScenario(scenarioId) {
    activeScenario = getScenarioById(scenarioId);
    isPlaying = false;
    cyclePos = 0.0;
    powerState = 'live';
    lastMeterPointId = null;
    gaugeBlockMode = 'none';
    gaugeTestExecuted = false;
    maintThrowAnim.active = false;
    bench.setGaugeBlock('none');
    bench.setGaugeSlipMachine(null);
    bench.setGapGaugeVisible(false);
    bench.setSteelRulerState({ visible: false });
    bench.setCableBoxOpen(false, 'both');
    bench.setDMachineLidOpen(false);
    bench.syncLidHitboxes(false, false);
    bench.setSafetyBeaconActive(false);
    steelRuler.hide();
    gapGauge.hide();
    handCrank.hide();
    bench.setHoverHighlight(null);
    if (hoverBadgeEl) hoverBadgeEl.hidden = true;
    if (liveFeedbackEl) liveFeedbackEl.hidden = true;
    crankInserted = false;
    lastCrankAngle = 0;
    zdj9.setHandCrankState({ inserted: false, spinAngle: 0 });

    cockpit.setPlaying(false);
    cockpit.setScenario(activeScenario);
    cockpit.setSafetyConfirmed(false);
    cockpit.setPowerState(true);
    cockpit.setToolActive('key');
    activeTool = 'key';
    meter.setPowerState(true);
    meter.setRange('off');
    meter.hide();
    forceMeter.hide();
    forceMeter.setPowerState(true);
    forceMeter.setObstacleInserted(false);
    bench.setForceRigState({ inserted: false, targetMachine: 'D', slipping: false });
    overlay.setCustomModeHotspots(false);
    overlay.setActiveTool('key');
    overlay.setScenario(activeScenario);
    chart.setScenario(activeScenario);
    assessment.reset(activeScenario);

    zdj9.setTrailFaultMode(false);
    zdj9.setXRayMode(false);
    zdj9.setBareLockMode(false);
    cockpit.setXrayActive(false);
    cockpit.setBareActive(false);
    zdj9.setStructuralMode('closed');
    cockpit.setStructureActive('closed');
    zdj9.setScenarioKinematics({
      mode: activeScenario.twinState.animationMode,
      jamWindow: activeScenario.twinState.jamWindow,
      normalGapMm: activeScenario.twinState.normalGapMm ?? 2.0,
      reverseGapMm: activeScenario.twinState.reverseGapMm ?? 2.0,
      contactsEngaged: activeScenario.twinState.contactsEngaged
    });
    applyFaultHighlight();

    bench.setCycleState(0, false, 1);
    applySignalForCycle(0, false);
    flyToPreset('overview');
    refreshToolHighlights();
    tutor.reset(`已加载曲线诊断剧本：${activeScenario.title}（${activeScenario.curveData.directionBadge} · ${activeScenario.curveData.outcomeBadge}）。常态为关盖状态，请先观察曲线并选用【🔑 专用钥匙】开盖后再进行实测！`);
  }

  function loadMaintenanceScenario(id) {
    activeMaintScenario = MAINTENANCE_SCENARIOS.find((s) => s.id === id) || MAINTENANCE_SCENARIOS[0];
    isPlaying = false;
    cyclePos = 0.0;
    powerState = 'live';
    lastMeterPointId = null;
    gaugeBlockMode = 'none';
    gaugeTestExecuted = false;
    maintThrowAnim.active = false;
    crankInserted = false;
    lastCrankAngle = 0;
    crankSpinAnim.active = false;
    zdj9.setHandCrankState({ inserted: false, spinAngle: 0 });
    zdj9.setFaultHighlight(null);
    zdj9.setTrailFaultMode(false);
    zdj9.setXRayMode(false);
    zdj9.setBareLockMode(false);
    zdj9.setStructuralMode('closed');
    zdj9.setScenarioKinematics({ mode: 'normal', normalGapMm: activeMaintScenario.gap.normalMm, reverseGapMm: activeMaintScenario.gap.reverseMm, contactsEngaged: true });
    bench.setGaugeBlock('none');
    bench.setGaugeSlipMachine(null);
    bench.setGapGaugeVisible(false);
    bench.setSteelRulerState({ visible: false });
    bench.setCableBoxOpen(false, 'both');
    bench.setDMachineLidOpen(false);
    bench.syncLidHitboxes(false, false);
    bench.setSafetyBeaconActive(false);
    steelRuler.hide();
    gapGauge.hide();
    handCrank.hide();
    bench.setHoverHighlight(null);
    if (hoverBadgeEl) hoverBadgeEl.hidden = true;
    if (liveFeedbackEl) liveFeedbackEl.hidden = true;
    bench.setForceRigState({ inserted: false, targetMachine: 'D', slipping: false });
    forceSlipTimer = 0;
    forceMeasuredFwd = { C: null, D: null };
    forceMeasuredRev = { C: null, D: null };
    bench.setCycleState(0, false, 1);

    maintEngine.reset(activeMaintScenario);
    maintUI.setScenario(activeMaintScenario);
    maintUI.setSafetyConfirmed(false);
    maintUI.setPowerState(true);
    maintUI.setToolActive('key');
    maintUI.setCableLidActive(false);
    maintUI.setCleanupDone(false);
    maintUI.setGaugeStatus('先夹入垫块，再点【⚡ 扳动试验】验证锁闭/不锁闭（右键锤体可取出）');
    maintUI.setCrankStatus('手摇前须断开启动电遮断器（右键摇把可取出）');
    activeMaintTool = 'key';
    meter.setPowerState(true);
    meter.setRange('off');
    meter.hide();
    forceMeter.hide();
    forceMeter.setPowerState(true);
    forceMeter.setObstacleInserted(false);
    forceMeter.resetReadout(activeMaintScenario.requireDMachineForce ? 'D' : 'C');
    overlay.setCustomModeHotspots(true);
    overlay.setActiveTool('key');
    overlay.hideProbe();
    syncMaintSteps();
    applySignalForCycle(0, false);
    flyToPreset('overview');
    refreshToolHighlights();
    tutor.reset(`已进入【日常检修模式】：${activeMaintScenario.title}。常态为关盖状态，请先联控确认并用【🔑 专用钥匙】开锁掀盖，再严格使用对应工具完成巡检！`);
  }

  function switchAppMode(nextMode) {
    appMode = nextMode === 'maintenance' ? 'maintenance' : 'diagnosis';
    const isMaint = appMode === 'maintenance';
    btnModeDiag.classList.toggle('is-active', !isMaint);
    btnModeMaint.classList.toggle('is-active', isMaint);

    if (layoutEl) layoutEl.classList.toggle('is-maint-mode', isMaint);
    if (diagCockpitEl) diagCockpitEl.hidden = isMaint;
    if (diagCurveEl) diagCurveEl.hidden = isMaint;
    curveSlot.hidden = isMaint;
    maintUI.setVisible(isMaint);
    hideCtxMenu();

    if (isMaint) loadMaintenanceScenario(activeMaintScenario.id);
    else loadScenario(activeScenario.scenarioId);
    handleResize();
    setTimeout(handleResize, 30);
  }

  btnModeDiag.addEventListener('click', () => switchAppMode('diagnosis'));
  btnModeMaint.addEventListener('click', () => switchAppMode('maintenance'));

  // 3D raycasting for picking individual ZDJ9 assemblies
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };
  let rightDownPos = { x: 0, y: 0 };
  const hideCtxMenu = () => { if (ctxMenuEl) ctxMenuEl.hidden = true; };
  const openCtxMenuAt = (clientX, clientY, items) => {
    if (!ctxMenuEl || !items.length) return;
    const vr = viewportEl.getBoundingClientRect();
    ctxMenuEl.innerHTML = items.map((it, i) => (
      `<button type="button" class="trn-ctx-item ${it.danger ? 'is-danger' : ''}" data-ctx-idx="${i}" role="menuitem">${it.label}</button>`
    )).join('');
    ctxMenuEl.hidden = false;
    const leftPx = Math.max(8, Math.min(vr.width - 210, clientX - vr.left));
    const topPx = Math.max(8, Math.min(vr.height - items.length * 36 - 16, clientY - vr.top));
    ctxMenuEl.style.left = `${leftPx}px`;
    ctxMenuEl.style.top = `${topPx}px`;
    ctxMenuEl.querySelectorAll('[data-ctx-idx]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const item = items[Number(btn.dataset.ctxIdx)];
        hideCtxMenu();
        item?.action?.();
      });
    });
  };
  document.addEventListener('pointerdown', (e) => {
    if (ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) hideCtxMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideCtxMenu();
  });
  // Allow right-clicking the hand-crank floating panel to remove the crank
  const hcWrap = viewportEl.querySelector('.trn-hand-crank');
  if (hcWrap) {
    hcWrap.addEventListener('contextmenu', (e) => {
      if (!crankInserted) return;
      e.preventDefault();
      openCtxMenuAt(e.clientX, e.clientY, [
        { label: '⏏ 取出手摇把并恢复启动电', danger: true, action: () => handleCrankAction('remove') },
        { label: '↻ 摇向反位 (D→F)', action: () => startCrankDriveTo(1.0) },
        { label: '↺ 摇回定位 (F→D)', action: () => startCrankDriveTo(0.0) }
      ]);
    });
  }
  const getPointerNDC = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / Math.max(1, r.height)) * 2 + 1;
  };
  renderer.domElement.addEventListener('pointermove', (e) => {
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    if (appMode === 'maintenance') {
      const mHits = raycaster.intersectObjects(bench.maintPickMeshes, false)
        .filter((h) => {
          const pid = h.object.userData.maintPointId;
          if (!pid || h.object.userData.disabled) return false;
          // Ignore side latch hitbox when lid is already OPEN and user isn't holding the key;
          // ignore internal Wago / forbidden oil zones unless holding the matching tool so gap picking stays unobstructed.
          if (activeMaintTool !== 'key') {
            if (pid === 'C_LID_LOCK' && zdj9.isLidOpen()) return false;
            if (pid === 'D_LID_LOCK' && bench.isDMachineLidOpen()) return false;
          }
          if (activeMaintTool !== 'meter_287c' && (pid === 'C_INTERNAL_IND' || pid === 'D_INTERNAL_IND')) return false;
          if (activeMaintTool !== 'oiler' && pid === 'LUBE_FORBIDDEN_ZONE') return false;
          return true;
        });
      if (mHits.length > 0) {
        const pid = mHits[0].object.userData.maintPointId;
        const gate = evaluatePointAccess(pid);
        const meta = bench.getMaintPointMeta(pid);
        if (gate.allowed) {
          bench.setHoverHighlight(pid, 'valid');
          renderer.domElement.style.cursor = 'pointer';
          if (hoverBadgeEl && meta && !blindCardMode) {
            hoverBadgeEl.hidden = false;
            hoverBadgeEl.className = 'trn-vp-hover-badge is-valid';
            hoverBadgeEl.textContent = `✓ [${MAINT_TOOL_LABELS[activeMaintTool]}] ${translatePointLabel(pid, meta.label)}`;
          }
        } else {
          bench.setHoverHighlight(null, 'none');
          renderer.domElement.style.cursor = 'not-allowed';
          if (hoverBadgeEl && meta && !blindCardMode) {
            hoverBadgeEl.hidden = false;
            hoverBadgeEl.className = 'trn-vp-hover-badge is-locked';
            hoverBadgeEl.textContent = `${gate.reason} · ${translatePointLabel(pid, meta.label)}`;
          }
        }
        return;
      }
      bench.setHoverHighlight(null, 'none');
      if (hoverBadgeEl) hoverBadgeEl.hidden = true;
    } else if (activeTool === 'key') {
      const lidHits = raycaster.intersectObjects(bench.maintPickMeshes, false)
        .filter((h) => !h.object.userData.disabled && h.object.userData.maintPointId === 'C_LID_LOCK');
      if (lidHits.length > 0) {
        bench.setHoverHighlight('C_LID_LOCK', 'valid');
        renderer.domElement.style.cursor = 'pointer';
        if (hoverBadgeEl && !blindCardMode) {
          hoverBadgeEl.hidden = false;
          hoverBadgeEl.className = 'trn-vp-hover-badge is-valid';
          hoverBadgeEl.textContent = `✓ [🔑 专用钥匙] ${zdj9.isLidOpen() ? '合盖加锁 C机' : '开锁掀盖 C机'}`;
        }
        return;
      }
      bench.setHoverHighlight(null, 'none');
      if (hoverBadgeEl) hoverBadgeEl.hidden = true;
    }
    const hits = raycaster.intersectObjects(zdj9.partPickMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.zdj9Part) {
      zdj9.hoverPart(hits[0].object.userData.zdj9Part.id);
      renderer.domElement.style.cursor = 'pointer';
    } else {
      zdj9.hoverPart(null);
      renderer.domElement.style.cursor = 'grab';
    }
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.button === 2) rightDownPos = { x: e.clientX, y: e.clientY };
    else downPos = { x: e.clientX, y: e.clientY };
  });
  renderer.domElement.addEventListener('contextmenu', (e) => {
    if (appMode !== 'maintenance') return;
    if (Math.hypot(e.clientX - rightDownPos.x, e.clientY - rightDownPos.y) > 8) return;
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    const ctxMeshes = bench.getContextPickMeshes();
    const ctxHits = raycaster.intersectObjects(ctxMeshes, false);
    let kind = ctxHits[0]?.object?.userData?.contextTarget || null;
    if (!kind) {
      const mHits = raycaster.intersectObjects(bench.maintPickMeshes, false).filter((h) => !h.object.userData.disabled);
      const pid = mHits[0]?.object?.userData?.maintPointId;
      if (pid === 'HAND_CRANK_PORT' && crankInserted) kind = 'hand_crank';
      else if ((pid === 'GAUGE_24_POINT' || pid === 'GAUGE_6_POINT') && gaugeBlockMode !== 'none') kind = 'gauge_hammer';
    }
    if (kind === 'hand_crank' && crankInserted) {
      e.preventDefault();
      openCtxMenuAt(e.clientX, e.clientY, [
        { label: '⏏ 取出手摇把并恢复启动电', danger: true, action: () => handleCrankAction('remove') },
        { label: '↻ 摇向反位 (D→F)', action: () => startCrankDriveTo(1.0) },
        { label: '↺ 摇回定位 (F→D)', action: () => startCrankDriveTo(0.0) }
      ]);
    } else if (kind === 'gauge_hammer' && gaugeBlockMode !== 'none') {
      e.preventDefault();
      openCtxMenuAt(e.clientX, e.clientY, [
        { label: '⚡ 立即电动扳动试验', action: () => triggerElectricThrow('toggle') },
        { label: `⏏ 取出 ${gaugeBlockMode} 试验锤（恢复正常）`, danger: true, action: () => placeGaugeHammer('none') },
        { label: '切换 一牵 2mm 锤(C机·锁闭)', action: () => placeGaugeHammer('2mm') },
        { label: '切换 一牵 4mm 锤(C机·不锁)', action: () => placeGaugeHammer('4mm') },
        { label: '切换 二牵 6mm 锤(D机·不锁)', action: () => placeGaugeHammer('6mm') }
      ]);
    }
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    if (appMode === 'maintenance') {
      const mHits = raycaster.intersectObjects(bench.maintPickMeshes, false)
        .filter((h) => {
          const pid = h.object.userData.maintPointId;
          if (!pid || h.object.userData.disabled) return false;
          // Ignore side latch hitbox when lid is already OPEN and user isn't holding the key;
          // ignore internal Wago / forbidden oil zones unless holding the matching tool so gap picking stays unobstructed.
          if (activeMaintTool !== 'key') {
            if (pid === 'C_LID_LOCK' && zdj9.isLidOpen()) return false;
            if (pid === 'D_LID_LOCK' && bench.isDMachineLidOpen()) return false;
          }
          if (activeMaintTool !== 'meter_287c' && (pid === 'C_INTERNAL_IND' || pid === 'D_INTERNAL_IND')) return false;
          if (activeMaintTool !== 'oiler' && pid === 'LUBE_FORBIDDEN_ZONE') return false;
          return true;
        });
      if (mHits.length > 0) {
        handleMaintenancePointClick(mHits[0].object.userData.maintPointId);
        return;
      }
    } else if (activeTool === 'key') {
      const lidHits = raycaster.intersectObjects(bench.maintPickMeshes, false)
        .filter((h) => !h.object.userData.disabled && h.object.userData.maintPointId === 'C_LID_LOCK');
      if (lidHits.length > 0) {
        handleKeyToggle('C_LID');
        return;
      }
    }
    const hits = raycaster.intersectObjects(zdj9.partPickMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.zdj9Part) {
      const part = hits[0].object.userData.zdj9Part;
      zdj9.selectPart(part.id);
      if (appMode === 'diagnosis') {
        cockpit.setSelectedPart(part.id);
        assessment.record('select_part', `3D 点选部件：${part.num} ${part.shortName}`);
      }
    }
  });

  const handleResize = () => {
    if (disposed) return;
    const r = viewportEl.getBoundingClientRect();
    camera.aspect = Math.max(200, r.width) / Math.max(160, r.height);
    camera.updateProjectionMatrix();
    renderer.setSize(Math.max(200, r.width), Math.max(160, r.height));
    chart.resize();
  };
  const vpObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
  if (vpObserver) vpObserver.observe(viewportEl);
  window.addEventListener('resize', handleResize);

  const clock = new THREE.Clock();
  const CYCLE_DURATION_SEC = 6.5;

  const animate = () => {
    if (disposed) return;
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (isPlaying && appMode === 'diagnosis') {
      cyclePos = Math.min(1.0, cyclePos + dt / CYCLE_DURATION_SEC);
      chart.setPlayheadRatio(cyclePos);
      bench.setCycleState(cyclePos, cyclePos < 0.99, 1);
      applySignalForCycle(cyclePos, cyclePos < 0.99);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) refreshMeterReading('TERM_POWER_X1_X2', false);
      if (cyclePos >= 1.0) { isPlaying = false; cockpit.setPlaying(false); applySignalForCycle(1.0, false); }
    }

    if (crankSpinAnim.active) {
      crankSpinAnim.phase = Math.min(1.0, crankSpinAnim.phase + dt * 0.72);
      const p = crankSpinAnim.phase;
      const reboundRad = (crankSpinAnim.targetReboundDeg * Math.PI) / 180;
      const dir = crankSpinAnim.toPos >= crankSpinAnim.fromPos ? 1 : -1;
      const driveT = Math.min(1.0, p / 0.76);
      const curPos = THREE.MathUtils.lerp(crankSpinAnim.fromPos, crankSpinAnim.toPos, driveT);
      const travelAngle = curPos * Math.PI * 4;
      const spinAngle = p < 0.76
        ? travelAngle
        : travelAngle - dir * Math.sin(((p - 0.76) / 0.24) * Math.PI) * reboundRad;
      lastCrankAngle = spinAngle;
      zdj9.setHandCrankState({ inserted: true, spinAngle });
      cyclePos = curPos;
      bench.setCycleState(cyclePos, p < 0.76, dir);
      applySignalForCycle(cyclePos, p < 0.76);
      syncHandCrankHud(p >= 0.76 ? crankSpinAnim.targetReboundDeg : null);
      if (p >= 1.0) {
        crankSpinAnim.active = false;
        cyclePos = crankSpinAnim.toPos;
        lastCrankAngle = cyclePos * Math.PI * 4;
        zdj9.setHandCrankState({ inserted: true, spinAngle: lastCrankAngle });
        bench.setCycleState(cyclePos, false, dir);
        applySignalForCycle(cyclePos, false);
        const gv = getActiveGapValues();
        const isRev = cyclePos >= 0.5;
        const cMm = isRev ? gv.cReverseMm : gv.cNormalMm;
        const dMm = isRev ? gv.dReverseMm : gv.dNormalMm;
        maintUI.setCrankStatus(`已手摇至${isRev ? '反位(F)' : '定位(D)'} · 回弹 ${crankSpinAnim.targetReboundDeg}° · C机缺口 ${cMm.toFixed(1)}mm / D机 ${dMm.toFixed(1)}mm`);
        showLiveFeedback(`🔄 手摇到位：${isRev ? '反位(F)' : '定位(D)'} · C机缺口 ${cMm.toFixed(1)}mm / D机 ${dMm.toFixed(1)}mm`, 'ok');
        syncHandCrankHud(crankSpinAnim.targetReboundDeg);
      }
    }

    if (maintThrowAnim.active) {
      maintThrowAnim.phase = Math.min(1.0, maintThrowAnim.phase + dt / maintThrowAnim.duration);
      const p = maintThrowAnim.phase;
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      cyclePos = THREE.MathUtils.lerp(maintThrowAnim.fromPos, maintThrowAnim.toPos, eased);
      bench.setCycleState(cyclePos, p < 0.99, maintThrowAnim.dirSign);
      updatePosPill(cyclePos, p < 0.99);
      if (maintThrowAnim.kind === 'gauge_4mm' && p > 0.55) {
        bench.setGaugeSlipMachine('C');
      } else if (maintThrowAnim.kind === 'gauge_6mm' && p > 0.55) {
        bench.setGaugeSlipMachine('D');
      }
      if (maintThrowAnim.kind === 'force') {
        const curKn = maintThrowAnim.targetForceKn * Math.min(1, p * 1.15);
        forceMeter.setReading({
          stageTag: `${maintThrowAnim.forceMachine}机 · ${maintThrowAnim.forceDir === 'rev' ? '反向' : '正向'}扳动测力中…`,
          value: `${curKn.toFixed(2)} kN`,
          ratioPct: (curKn / 10.0) * 100,
          status: 'warn'
        });
      }
      if (p >= 1.0) {
        const finished = { ...maintThrowAnim };
        maintThrowAnim.active = false;
        if (finished.kind === 'free') {
          cyclePos = finished.toPos;
          bench.setCycleState(cyclePos, false, finished.dirSign);
          applySignalForCycle(cyclePos, false);
          const gv = getActiveGapValues();
          const isRev = cyclePos >= 0.5;
          const cMm = isRev ? gv.cReverseMm : gv.cNormalMm;
          const dMm = isRev ? gv.dReverseMm : gv.dNormalMm;
          showLiveFeedback(`⚡ 电动扳动到位：${isRev ? '反位(F)' : '定位(D)'} · C缺口 ${cMm.toFixed(1)}mm / D缺口 ${dMm.toFixed(1)}mm`, 'ok');
          maintEngine.record('electric_throw', `室内联控电动扳动至${isRev ? '反位(F)' : '定位(D)'}`);
          syncThrowBarUI();
        } else if (finished.kind.startsWith('gauge_')) {
          finalizeGaugeThrowOutcome(finished.gaugeMode);
        } else if (finished.kind === 'force') {
          const st = maintEngine.getState();
          const m = finished.forceMachine;
          const dir = finished.forceDir;
          const val = finished.targetForceKn;
          if (dir === 'rev') forceMeasuredRev[m] = val;
          else forceMeasuredFwd[m] = val;
          if (m === 'D') st.forceTestedD = true;
          else st.forceTestedC = true;
          forceSlipTimer = 0.4;
          playMeterBeep();
          maintEngine.record('force_slip_test', `电动扳动 FY-15K 测 ${m}机${dir === 'rev' ? '反向' : '正向'}摩擦转换力 → ${val.toFixed(2)} kN`);
          renderForceResult(m, dir, val);
          showLiveFeedback(`🏋️ [${m}机${dir === 'rev' ? '反向' : '正向'}测力] 峰值 ${val.toFixed(2)} kN`, 'ok');
          syncThrowBarUI();
          syncMaintSteps();
        }
      }
    }

    if (forceSlipTimer > 0) {
      forceSlipTimer = Math.max(0, forceSlipTimer - dt);
      if (forceSlipTimer === 0) {
        const st = maintEngine.getState();
        bench.setForceRigState({
          inserted: Boolean(st?.forceObstacleInserted),
          targetMachine: forceMeter.getMachine(),
          slipping: false
        });
      }
    }

    if (camAnimating) {
      const k = Math.min(1, dt * 5.2);
      camera.position.lerp(camTargetPos, k);
      controls.target.lerp(camTargetLook, k);
      if (camera.position.distanceTo(camTargetPos) < 0.02 && controls.target.distanceTo(camTargetLook) < 0.02) camAnimating = false;
    }

    controls.update();
    bench.update(elapsed, dt);
    renderer.render(scene, camera);

    overlay.update({
      partAnchors: zdj9.getPartWorldAnchors(),
      tpAnchors: appMode === 'maintenance' ? bench.getMaintenanceAnchors() : zdj9.getTestPointWorldAnchors(),
      camera,
      viewportEl
    });
  };

  setHintsHidden(true);
  setBlindCardMode(false);
  maintUI.setVisible(false);
  loadScenario(options.initialScenarioId || SCENARIOS[0].scenarioId);
  if ((options.lang || getLang()) === 'en') applyLanguage('en');
  animate();

  const getMaintPointClientPos = (pointId) => {
    const worldPos = bench.getMaintPointWorldPos(pointId);
    if (!worldPos) return null;
    const p = worldPos.clone().project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return {
      x: r.left + (p.x * 0.5 + 0.5) * r.width,
      y: r.top + (-p.y * 0.5 + 0.5) * r.height,
      inView: p.z >= -1 && p.z <= 1
    };
  };

  return {
    switchAppMode,
    getAppMode: () => appMode,
    setLang: applyLanguage,
    getLang,
    loadScenario,
    loadMaintenanceScenario,
    flyToPreset,
    setHintsHidden,
    isHintsHidden: () => hintsHidden,
    getMaintPointClientPos,
    getContextTargetClientPos: (kind) => {
      const wp = bench.getContextTargetWorldPos(kind);
      if (!wp) return null;
      const p = wp.clone().project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return {
        x: r.left + (p.x * 0.5 + 0.5) * r.width,
        y: r.top + (-p.y * 0.5 + 0.5) * r.height,
        inView: p.z >= -1 && p.z <= 1
      };
    },
    getLidStates: () => ({
      cLidOpen: zdj9.isLidOpen(),
      dLidOpen: bench.isDMachineLidOpen(),
      cBoxOpen: bench.isCableBoxOpen('C'),
      dBoxOpen: bench.isCableBoxOpen('D')
    }),
    getCrankState: () => ({
      inserted: crankInserted,
      cyclePos,
      position: getCurrentPositionKey(),
      gaps: getActiveGapValues()
    }),
    getActiveScenario: () => activeScenario,
    setCycleRatio: (ratio) => {
      cyclePos = Math.max(0, Math.min(1, ratio));
      isPlaying = false;
      cockpit.setPlaying(false);
      chart.setPlayheadRatio(cyclePos);
      bench.setCycleState(cyclePos, false, 1);
      applySignalForCycle(cyclePos, false);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) refreshMeterReading('TERM_POWER_X1_X2', false);
    },
    getFlags: () => assessment.getFlags(),
    dispose: () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      if (vpObserver) vpObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      chart.dispose();
      container.innerHTML = '';
    }
  };
}

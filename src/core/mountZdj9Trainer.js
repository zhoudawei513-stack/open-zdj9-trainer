import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBenchScene, CAMERA_PRESETS } from './createBenchScene.js';
import { createTestPointOverlay } from './testPointOverlay.js';
import { SCENARIOS, getScenarioById } from '../scenarios/index.js';
import { createCurveChartCanvas } from '../components/curveChartCanvas.js';
import { createCockpitUI } from '../components/cockpitUI.js';
import { createTutorPanel } from '../components/tutorPanel.js';
import { createEvaluationSheet } from '../components/evaluationSheet.js';
import { createVirtual287CMeter } from '../components/virtual287CMeter.js';
import { createAssessmentEngine } from '../services/assessmentEngine.js';
import { createTutorAdapter } from '../services/tutorAdapter.js';

/**
 * Embeddable entry point for Open ZDJ9 3D Trainer (internal-locking ZDJ9, 6.5s cycle).
 */
export function mountZdj9Trainer(container, options = {}) {
  const title = options.title || 'Open ZDJ9 3D Trainer';
  const subtitle = options.subtitle || '内锁闭电动转辙机三维拆解 · 6.5s T1–T6 曲线联动 · 287C 虚拟仪表实训';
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
        <div class="trn-topbar-meta">
          <span class="trn-pill-tag trn-pill-cyan" id="trn-pos-pill">当前位姿：定位(D)</span>
          <span class="trn-pill-tag trn-pill-ok" id="trn-signal-pill">信号状态：定位绿灯表示</span>
        </div>
      </header>

      <main class="trn-layout">
        <aside class="trn-col-left" id="trn-cockpit-slot"></aside>

        <section class="trn-col-center">
          <div class="trn-viewport" id="trn-viewport">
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

  // Three.js core setup
  const scene = new THREE.Scene();
  const rectInit = viewportEl.getBoundingClientRect();
  const widthInit = Math.max(320, rectInit.width || 800);
  const heightInit = Math.max(240, rectInit.height || 480);

  const camera = new THREE.PerspectiveCamera(44, widthInit / heightInit, 0.05, 60);
  camera.position.set(...CAMERA_PRESETS.overview.pos);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(widthInit, heightInit);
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
  controls.minDistance = 0.55;
  controls.maxDistance = 5.5;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.set(...CAMERA_PRESETS.overview.target);
  controls.update();

  const bench = createBenchScene(scene);
  const zdj9 = bench.zdj9;
  const assessment = createAssessmentEngine();
  const tutorAdapter = createTutorAdapter({ tutorApiUrl: options.tutorApiUrl });
  const evalSheet = createEvaluationSheet(evalDialog, printRoot, {
    reportHeader,
    orgLabel,
    onRetry: () => loadScenario(activeScenario.scenarioId)
  });

  let activeScenario = SCENARIOS[0];
  let activeMode = 'teach';
  let activeTool = 'inspect'; // 'inspect' | 'feeler_gauge' | 'meter_287c'
  let powerState = 'live'; // 'live' | 'off'
  let lastMeterPointId = null;
  let isPlaying = false;
  let cyclePos = 0.0;
  let disposed = false;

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
      posPill.textContent = '当前位姿：搬动中 (D → F)';
      posPill.className = 'trn-pill-tag trn-pill-warn';
    } else if (pos > 0.90) {
      const isFaultPos = activeScenario.twinState?.faultPosition === 'reverse';
      posPill.textContent = isFaultPos ? '当前位姿：反位(F · 故障位)' : '当前位姿：反位(F)';
      posPill.className = isFaultPos ? 'trn-pill-tag trn-pill-danger' : 'trn-pill-tag trn-pill-cyan';
    } else {
      posPill.textContent = '当前位姿：定位(D)';
      posPill.className = 'trn-pill-tag trn-pill-cyan';
    }
  };

  const updateSignalPill = (aspect) => {
    if (aspect === 'alarm_flash') {
      signalPill.textContent = '信号状态：失表报警（黄灯频闪）';
      signalPill.className = 'trn-pill-tag trn-pill-danger';
    } else if (aspect === 'moving_yellow') {
      signalPill.textContent = '信号状态：道岔转换中（黄灯）';
      signalPill.className = 'trn-pill-tag trn-pill-warn';
    } else {
      signalPill.textContent = '信号状态：锁闭有表示（绿灯）';
      signalPill.className = 'trn-pill-tag trn-pill-ok';
    }
  };

  const applySignalForCycle = (pos, moving) => {
    updatePosPill(pos, moving);
    if (powerState !== 'live') {
      bench.setSignalAspect('alarm_flash');
      updateSignalPill('alarm_flash');
      return;
    }
    if (moving) {
      bench.setSignalAspect('moving_yellow');
      updateSignalPill('moving_yellow');
    } else if (pos >= 0.92) {
      const endAsp = activeScenario.twinState.signalAspectAtEnd || 'green';
      bench.setSignalAspect(endAsp);
      updateSignalPill(endAsp);
    } else {
      bench.setSignalAspect('green');
      updateSignalPill('green');
    }
  };

  // Virtual 287C digital multimeter
  const meter = createVirtual287CMeter(viewportEl, {
    onRangeChange: () => {
      if (lastMeterPointId) refreshMeterReading(lastMeterPointId, false);
    }
  });

  const refreshMeterReading = (pointId, logCheck = true) => {
    const tpSpec = activeScenario.testPoints?.[pointId];
    if (!tpSpec || !tpSpec.readings) return;

    lastMeterPointId = pointId;
    const range = meter.getRange();
    const isLive = powerState === 'live';
    const isResistanceRange = range === 'ohm' || range === 'cont' || range === 'diode';

    if (range === 'off') {
      meter.setReading({
        pointTag: tpSpec.label,
        value: 'OFF',
        hint: '请先旋转/点击 287C 档位开关选择 V~ / V⎓ / Ω / 🔊 / →|+',
        status: 'warn'
      });
      return;
    }

    // Safety red line: measuring Ohm / Continuity / Diode while energized
    if (isLive && isResistanceRange) {
      const rl = assessment.triggerRedLine('WRONG_METER_RANGE', '带电状态下禁止使用 287C 电阻/通断/二极管档测量');
      cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
      meter.setReading({
        pointTag: '档位保护告警',
        value: 'ERR!',
        hint: '带电禁测 Ω/通断/二极管！请先点击左侧【遮断断电】再测量',
        status: 'abnormal'
      });
      return;
    }

    // Special live-moving rule for AC 380V start power
    if (tpSpec.liveMovingOnly380 && (range === 'v_ac' || range === 'v_dc')) {
      const isThrowing = isPlaying || (cyclePos >= 0.03 && cyclePos <= 0.88);
      if (!isLive) {
        meter.setReading({
          pointTag: tpSpec.label,
          value: '0.0 V',
          hint: '当前遮断器已断电，无三相启动电源',
          status: 'warn'
        });
      } else if (range === 'v_ac' && !isThrowing) {
        meter.setReading({
          pointTag: tpSpec.label,
          value: '0.2 V AC',
          hint: '道岔静止无 380V 启动电！请点击【▶ 操岔】在 6.5s 搬动过程中实时测量（或拖动曲线至 T1–T5 段）',
          status: 'warn'
        });
      } else {
        const rd = tpSpec.readings[range];
        meter.setReading({
          pointTag: `${tpSpec.label}（${isThrowing ? '搬动中' : '静止'}）`,
          value: rd.value,
          hint: rd.hint,
          status: rd.status
        });
      }
      if (logCheck) {
        assessment.record('check_test_point', `287C[${range}] 测量 ${pointId}`, { pointId });
        overlay.markChecked(pointId);
      }
      return;
    }

    // Power-off handling for voltage measurements on indication terminals
    if (!isLive && (range === 'v_ac' || range === 'v_dc')) {
      meter.setReading({
        pointTag: tpSpec.label,
        value: range === 'v_ac' ? '0.0 V AC' : '0.0 V DC',
        hint: '遮断器已断电，如需测电压请恢复【带电运行】',
        status: 'warn'
      });
      return;
    }

    const rd = tpSpec.readings[range];
    if (!rd) return;
    meter.setReading({
      pointTag: tpSpec.label,
      value: rd.value,
      hint: rd.hint,
      status: rd.status
    });
    if (logCheck) {
      assessment.record('check_test_point', `287C[${range}] 测量 ${pointId} → ${rd.value}`, { pointId });
      overlay.markChecked(pointId);
    }
  };

  const overlay = createTestPointOverlay(overlayEl, {
    onSelectPart: (partId) => {
      zdj9.selectPart(partId);
      cockpit.setSelectedPart(partId);
      assessment.record('select_part', `查看部件：${partId}`);
    },
    onClickTestPoint: (pointId) => {
      const tpSpec = activeScenario.testPoints?.[pointId];
      if (!tpSpec) return;

      const isElectricalPoint = pointId === 'SW_IND_CONTACT' || pointId === 'TERM_IND_X1_X3' || pointId === 'TERM_POWER_X1_X2';

      // 1) Safety confirmation red line
      if (!assessment.isSafetyConfirmed()) {
        const rl = assessment.triggerRedLine('NO_POWER_CONFIRM', '未执行安全确认即触碰带电或运动机构部位');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showProbeResult({
          pointId,
          label: '安全拦截',
          toolUsed: activeTool,
          result: '请先点击左侧「安全确认」后再进行测量操作。',
          isError: true
        });
        return;
      }

      // 2) Wrong-tool red line (metal feeler gauge touching electrical terminals)
      if (activeTool === 'feeler_gauge' && isElectricalPoint) {
        const rl = assessment.triggerRedLine('WRONG_TOOL_SAFETY', '严禁使用金属塞尺触碰带电端子或接点');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showProbeResult({
          pointId,
          label: '工具违章拦截',
          toolUsed: activeTool,
          result: '金属塞尺仅用于测量表示杆缺口，请切换至【287C 仪表】测量电气测点！',
          isError: true
        });
        return;
      }

      // 3) Indication gap measurement (distinguishes Normal vs Reverse!)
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

      // 4) Electrical point measured via virtual 287C multimeter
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

      // 5) Visual inspection point (slide plate / internal adjusting rod)
      assessment.record('check_test_point', `目视排查 ${pointId} → ${tpSpec.value}`, { pointId });
      overlay.markChecked(pointId);
      overlay.showProbeResult({
        pointId,
        label: tpSpec.label,
        toolUsed: 'inspect',
        result: tpSpec
      });
    }
  });

  const chart = createCurveChartCanvas(curveSlot, {
    onScrub: (ratio) => {
      isPlaying = false;
      cockpit.setPlaying(false);
      cyclePos = ratio;
      bench.setCycleState(cyclePos, false, 1);
      applySignalForCycle(cyclePos, false);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) {
        refreshMeterReading('TERM_POWER_X1_X2', false);
      }
    },
    onInspect: (sample) => {
      if (sample) {
        assessment.record('inspect_curve', `审阅曲线 ${sample.stageLabel} t=${sample.timeSec.toFixed(2)}s`);
      }
    }
  });

  const tutor = createTutorPanel(tutorSlot, {
    onSaveApiUrl: (url) => tutorAdapter.setApiUrl(url),
    onAsk: async (question) => {
      assessment.record('ask_tutor', `向导师提问：${question}`);
      return tutorAdapter.ask({
        scenario: activeScenario,
        flags: assessment.getFlags(),
        trace: assessment.getTrace(),
        mode: activeMode,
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
      tutor.appendSystem(mode === 'exam'
        ? '已切换至【技能考核模式】：关闭故障高亮提示，导师仅提供最小合规提醒。'
        : '已切换至【带徒教学模式】：启用苏格拉底式启发引导。');
    },
    onConfirmSafety: () => {
      assessment.record('confirm_safety', '完成安全防护确认');
      cockpit.setSafetyConfirmed(true);
    },
    onTogglePower: () => {
      powerState = powerState === 'live' ? 'off' : 'live';
      const isLive = powerState === 'live';
      cockpit.setPowerState(isLive);
      meter.setPowerState(isLive);
      assessment.record('toggle_power', isLive ? '恢复遮断器带电运行' : '断开安全开关遮断器');
      if (!isLive && isPlaying) {
        isPlaying = false;
        cockpit.setPlaying(false);
      }
      applySignalForCycle(cyclePos, isPlaying);
      if (lastMeterPointId && meter.isVisible()) refreshMeterReading(lastMeterPointId, false);
    },
    onSelectTool: (tool) => {
      activeTool = tool;
      overlay.setActiveTool(tool);
      if (tool === 'meter_287c') meter.show();
      else meter.hide();
      assessment.record('select_tool', `切换工具：${tool}`);
    },
    onSetStructure: (mode) => {
      zdj9.setStructuralMode(mode);
      if (mode === 'openLid' || mode === 'exploded') {
        assessment.record('open_cover_visual_check', `切换结构视图：${mode}`);
      }
      if (mode === 'exploded') {
        overlay.setShowPartLabels(true);
        cockpit.setLabelsActive(true);
        flyToPreset('exploded');
      } else if (mode === 'openLid') {
        flyToPreset('overview');
      }
    },
    onTogglePlay: () => {
      if (powerState !== 'live') {
        cockpit.showRedLine('遮断器已断电，无法电动操岔！请先切换回【⚡ 带电运行】。');
        return;
      }
      if (isPlaying) {
        isPlaying = false;
      } else {
        if (cyclePos >= 0.99) cyclePos = 0.0;
        isPlaying = true;
        assessment.record('play_switch', '启动 6.5s 搬动动作与 T1–T6 曲线同步回放');
      }
      cockpit.setPlaying(isPlaying);
    },
    onToggleXray: () => {
      const next = zdj9.setXRayMode(!zdj9.isXRayMode());
      cockpit.setXrayActive(next);
      assessment.record('toggle_xray', next ? '开启壳体X光透视' : '关闭壳体X光透视');
    },
    onToggleBare: () => {
      const next = zdj9.setBareLockMode(!zdj9.isBareLockMode());
      cockpit.setBareActive(next);
      assessment.record('toggle_bare_lock', next ? '开启内锁闭裸层' : '关闭内锁闭裸层');
    },
    onToggleLabels: () => {
      const next = !overlay.isShowPartLabels();
      overlay.setShowPartLabels(next);
      cockpit.setLabelsActive(next);
    },
    onSetCameraPreset: (presetKey) => flyToPreset(presetKey),
    onSubmit: ({ diagnosisCode, remediationCodes }) => {
      isPlaying = false;
      cockpit.setPlaying(false);
      const result = assessment.evaluate({ diagnosisCode, remediationCodes, mode: activeMode });
      const curvePng = chart.exportPngDataUrl();
      evalSheet.open(result, curvePng);
    }
  });

  const applyFaultHighlight = () => {
    if (activeMode === 'teach' && activeScenario.twinState?.faultComponentId) {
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

    cockpit.setPlaying(false);
    cockpit.setScenario(activeScenario);
    cockpit.setSafetyConfirmed(false);
    cockpit.setPowerState(true);
    cockpit.setToolActive('inspect');
    activeTool = 'inspect';
    meter.setPowerState(true);
    meter.setRange('off');
    meter.hide();
    overlay.setActiveTool('inspect');
    overlay.setScenario(activeScenario);
    chart.setScenario(activeScenario);
    assessment.reset(activeScenario);

    zdj9.setTrailFaultMode(false);
    zdj9.setXRayMode(false);
    zdj9.setBareLockMode(false);
    cockpit.setXrayActive(false);
    cockpit.setBareActive(false);
    zdj9.setStructuralMode('openLid');
    cockpit.setStructureActive('openLid');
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

    tutor.reset(`已加载剧本：${activeScenario.title}（${activeScenario.curveData.directionBadge} · ${activeScenario.curveData.outcomeBadge}）。请先观察 6.5s T1–T6 电流曲线，再区分定位/反位进行缺口与 287C 测量。`);
  }

  // 3D raycasting for picking individual ZDJ9 assemblies
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downPos = { x: 0, y: 0 };

  const getPointerNDC = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / Math.max(1, r.height)) * 2 + 1;
  };

  renderer.domElement.addEventListener('pointermove', (e) => {
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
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
    downPos = { x: e.clientX, y: e.clientY };
  });

  renderer.domElement.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    getPointerNDC(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(zdj9.partPickMeshes, false);
    if (hits.length > 0 && hits[0].object.userData.zdj9Part) {
      const part = hits[0].object.userData.zdj9Part;
      zdj9.selectPart(part.id);
      cockpit.setSelectedPart(part.id);
      assessment.record('select_part', `3D 点选部件：${part.num} ${part.shortName}`);
    }
  });

  const handleResize = () => {
    if (disposed) return;
    const r = viewportEl.getBoundingClientRect();
    const w = Math.max(200, r.width);
    const h = Math.max(160, r.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    chart.resize();
  };
  const vpObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
  if (vpObserver) vpObserver.observe(viewportEl);
  window.addEventListener('resize', handleResize);

  // Main animation loop (6.5s real-time cycle matched to T1-T6 waveform)
  const clock = new THREE.Clock();
  const CYCLE_DURATION_SEC = 6.5;

  const animate = () => {
    if (disposed) return;
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (isPlaying) {
      cyclePos = Math.min(1.0, cyclePos + dt / CYCLE_DURATION_SEC);
      chart.setPlayheadRatio(cyclePos);
      bench.setCycleState(cyclePos, cyclePos < 0.99, 1);
      applySignalForCycle(cyclePos, cyclePos < 0.99);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) {
        refreshMeterReading('TERM_POWER_X1_X2', false);
      }
      if (cyclePos >= 1.0) {
        isPlaying = false;
        cockpit.setPlaying(false);
        applySignalForCycle(1.0, false);
        if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) {
          refreshMeterReading('TERM_POWER_X1_X2', false);
        }
      }
    }

    if (camAnimating) {
      const k = Math.min(1, dt * 5.2);
      camera.position.lerp(camTargetPos, k);
      controls.target.lerp(camTargetLook, k);
      if (camera.position.distanceTo(camTargetPos) < 0.02 && controls.target.distanceTo(camTargetLook) < 0.02) {
        camAnimating = false;
      }
    }

    controls.update();
    bench.update(elapsed, dt);
    renderer.render(scene, camera);

    overlay.update({
      partAnchors: zdj9.getPartWorldAnchors(),
      tpAnchors: zdj9.getTestPointWorldAnchors(),
      camera,
      viewportEl
    });
  };

  loadScenario(options.initialScenarioId || SCENARIOS[0].scenarioId);
  animate();

  return {
    loadScenario,
    getActiveScenario: () => activeScenario,
    setCycleRatio: (ratio) => {
      cyclePos = Math.max(0, Math.min(1, ratio));
      isPlaying = false;
      cockpit.setPlaying(false);
      chart.setPlayheadRatio(cyclePos);
      bench.setCycleState(cyclePos, false, 1);
      applySignalForCycle(cyclePos, false);
      if (lastMeterPointId === 'TERM_POWER_X1_X2' && meter.isVisible()) {
        refreshMeterReading('TERM_POWER_X1_X2', false);
      }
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

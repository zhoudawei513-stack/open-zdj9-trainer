import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBenchScene, CAMERA_PRESETS } from './createBenchScene.js';
import { createTestPointOverlay } from './testPointOverlay.js';
import { SCENARIOS, getScenarioById } from '../scenarios/index.js';
import { createCurveChartCanvas } from '../components/curveChartCanvas.js';
import { createCockpitUI } from '../components/cockpitUI.js';
import { createTutorPanel } from '../components/tutorPanel.js';
import { createEvaluationSheet } from '../components/evaluationSheet.js';
import { createAssessmentEngine } from '../services/assessmentEngine.js';
import { createTutorAdapter } from '../services/tutorAdapter.js';

/**
 * Embeddable entry point for Open ZDJ9 3D Trainer.
 * Can run standalone or be mounted cleanly inside an external host portal.
 */
export function mountZdj9Trainer(container, options = {}) {
  const title = options.title || 'Open ZDJ9 3D Trainer';
  const subtitle = options.subtitle || '电动转辙机三维拆解 · T1–T6 曲线联动 · 排故实训与考核';
  const orgLabel = options.orgLabel || 'Open ZDJ9 3D Trainer · 开源信号仿真教学平台';
  const reportHeader = options.reportHeader || 'ZDJ9 信号道岔实训考核评定表';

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
          <span class="trn-pill-tag">MIT Open Source</span>
          <span class="trn-pill-tag trn-pill-cyan" id="trn-signal-pill">信号状态：定位绿灯表示</span>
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
  let activeMode = 'teach'; // 'teach' | 'exam'
  let activeTool = 'inspect'; // 'inspect' | 'feeler_gauge' | 'electrical_probe'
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
          result: '请先点击左侧「安全确认（停电/防护就绪）」后再进行测量操作。',
          isError: true
        });
        return;
      }

      // 2) Wrong-tool safety red line (metal feeler gauge touching live electrical terminals)
      if (activeTool === 'feeler_gauge' && isElectricalPoint) {
        const rl = assessment.triggerRedLine('WRONG_TOOL_SAFETY', '严禁使用金属塞尺触碰带电端子或接点');
        cockpit.showRedLine(`${rl.message}${rl.penalty > 0 ? `（扣 ${rl.penalty} 分）` : ''}`);
        overlay.showProbeResult({
          pointId,
          label: '工具违章拦截',
          toolUsed: activeTool,
          result: '金属塞尺仅用于机械缺口测量，请切换至【电气测笔】测量该电气节点！',
          isError: true
        });
        return;
      }

      // Valid measurement
      assessment.record('check_test_point', `测量 ${pointId} (${activeTool}) → ${tpSpec.value}`, { pointId });
      overlay.markChecked(pointId);
      const tpLabel = zdj9.getTestPointWorldAnchors().find((t) => t.id === pointId)?.label || pointId;
      overlay.showProbeResult({
        pointId,
        label: tpLabel,
        toolUsed: activeTool,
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
      assessment.record('confirm_safety', '完成停电/安全防护确认');
      cockpit.setSafetyConfirmed(true);
    },
    onSelectTool: (tool) => {
      activeTool = tool;
      overlay.setActiveTool(tool);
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
      if (isPlaying) {
        isPlaying = false;
      } else {
        if (cyclePos >= 0.99) cyclePos = 0.0;
        isPlaying = true;
        assessment.record('play_switch', '启动剧本动作与 T1–T6 曲线同步回放');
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
    cockpit.setPlaying(false);
    cockpit.setScenario(activeScenario);
    cockpit.setSafetyConfirmed(false);
    cockpit.setToolActive('inspect');
    activeTool = 'inspect';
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
      gapMm: activeScenario.twinState.gapMm,
      contactsEngaged: activeScenario.twinState.contactsEngaged
    });
    applyFaultHighlight();

    bench.setCycleState(0, false, 1);
    bench.setSignalAspect('green');
    updateSignalPill('green');
    flyToPreset('overview');

    tutor.reset(`已加载剧本：${activeScenario.title}。请先观察或拖动下方 T1–T6 动作电流曲线，对比虚线基准找出异常线索；需要启发时随时点“下一步引导”。`);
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

  // Resize handling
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

  // Main animation loop (4.4s real-time cycle matched to T1-T6 waveform)
  const clock = new THREE.Clock();
  const CYCLE_DURATION_SEC = 4.4;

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
      if (cyclePos >= 1.0) {
        isPlaying = false;
        cockpit.setPlaying(false);
        applySignalForCycle(1.0, false);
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

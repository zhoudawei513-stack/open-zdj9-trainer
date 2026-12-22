import { ZDJ9_PARTS } from '../data/zdj9PartsData.js';
import { isEn, t, SCENARIO_EN, DIAG_OPTIONS_EN, REM_OPTIONS_EN, PART_EN } from '../i18n/i18n.js';

/**
 * Left control cockpit for scenario selection, teach/exam mode toggle,
 * safety confirmation, virtual tools, structural controls, part info card,
 * and diagnosis/remediation submission.
 */
export function createCockpitUI(container, scenarios, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-cockpit';
  wrap.innerHTML = `
    <div class="trn-section">
      <div class="trn-kicker">SCENARIO SELECT</div>
      <select id="trn-scenario-select" class="trn-select" aria-label="选择实训剧本"></select>
      <p id="trn-scenario-desc" class="trn-desc"></p>
      <div class="trn-mode-switch" role="group" aria-label="实训模式">
        <button type="button" class="trn-seg-btn is-active" data-mode="teach">带徒教学</button>
        <button type="button" class="trn-seg-btn" data-mode="exam">技能考核</button>
      </div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">SAFETY & ACTIONS</div>
      <div class="trn-safety-row">
        <button type="button" id="trn-btn-safety" class="trn-btn trn-btn-safety">☐ 安全确认</button>
        <button type="button" id="trn-btn-power" class="trn-btn trn-btn-power is-live" title="遮断器仅断开三相启动电源，表示回路仍可测电压">⚡ 启动电接通</button>
      </div>
      <div id="trn-redline-banner" class="trn-redline-banner" hidden></div>

      <div class="trn-tool-row" role="group" aria-label="虚拟工具">
        <button type="button" class="trn-tool-btn is-active" data-tool="key">🔑 专用钥匙</button>
        <button type="button" class="trn-tool-btn" data-tool="inspect">目视排查</button>
        <button type="button" class="trn-tool-btn" data-tool="feeler_gauge">虚拟塞尺</button>
        <button type="button" class="trn-tool-btn" data-tool="meter_287c">287C 仪表</button>
      </div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">3D STRUCTURE & PLAYBACK</div>
      <div class="trn-grid-4">
        <button type="button" class="trn-mini-btn is-active" data-struct="closed">合盖</button>
        <button type="button" class="trn-mini-btn" data-struct="openLid">开盖</button>
        <button type="button" class="trn-mini-btn" data-struct="exploded">爆炸</button>
        <button type="button" class="trn-mini-btn" id="trn-btn-play">▶ 操岔</button>
      </div>
      <div class="trn-grid-3">
        <button type="button" class="trn-mini-btn" id="trn-btn-xray">X光透视</button>
        <button type="button" class="trn-mini-btn" id="trn-btn-bare">内锁闭裸层</button>
        <button type="button" class="trn-mini-btn" id="trn-btn-labels">引线标注</button>
      </div>
      <div class="trn-grid-4">
        <button type="button" class="trn-mini-btn" data-cam="overview">总览</button>
        <button type="button" class="trn-mini-btn" data-cam="top_inside">俯视</button>
        <button type="button" class="trn-mini-btn" data-cam="gap_closeup">缺口</button>
        <button type="button" class="trn-mini-btn" data-cam="exploded">全景</button>
      </div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">SELECTED COMPONENT</div>
      <div id="trn-part-card" class="trn-part-card">
        <div class="trn-part-head">
          <span class="trn-part-badge" id="trn-part-num">10</span>
          <span class="trn-part-title" id="trn-part-name">点击 3D 部件查看结构与检修标准</span>
        </div>
        <p class="trn-part-text" id="trn-part-std"></p>
      </div>
    </div>

    <div class="trn-section">
      <div class="trn-kicker">DIAGNOSIS & SUBMIT</div>
      <select id="trn-diag-select" class="trn-select" aria-label="故障定性选择">
        <option value="">— 请选择故障定性 —</option>
      </select>
      <div id="trn-remediation-list" class="trn-rem-list"></div>
      <button type="button" id="trn-btn-submit" class="trn-btn trn-btn-primary trn-btn-block">提交诊断并生成评定表</button>
    </div>
  `;
  container.appendChild(wrap);

  const scenarioSelect = wrap.querySelector('#trn-scenario-select');
  const scenarioDesc = wrap.querySelector('#trn-scenario-desc');
  const btnSafety = wrap.querySelector('#trn-btn-safety');
  const btnPower = wrap.querySelector('#trn-btn-power');
  const redlineBanner = wrap.querySelector('#trn-redline-banner');
  const btnPlay = wrap.querySelector('#trn-btn-play');
  const btnXray = wrap.querySelector('#trn-btn-xray');
  const btnBare = wrap.querySelector('#trn-btn-bare');
  const btnLabels = wrap.querySelector('#trn-btn-labels');
  const diagSelect = wrap.querySelector('#trn-diag-select');
  const remList = wrap.querySelector('#trn-remediation-list');
  const btnSubmit = wrap.querySelector('#trn-btn-submit');
  const partNum = wrap.querySelector('#trn-part-num');
  const partName = wrap.querySelector('#trn-part-name');
  const partStd = wrap.querySelector('#trn-part-std');

  let activeScenarioRef = null;
  let activePartId = 'indrod';
  let safetyOkState = false;
  let powerLiveState = true;
  let playingState = false;

  const populateScenarioOptions = () => {
    const prev = scenarioSelect.value;
    scenarioSelect.innerHTML = '';
    scenarios.forEach((sc) => {
      const opt = document.createElement('option');
      opt.value = sc.scenarioId;
      const scEn = SCENARIO_EN[sc.scenarioId];
      opt.textContent = `[${sc.difficulty}] ${isEn() && scEn ? scEn.title : sc.title}`;
      scenarioSelect.appendChild(opt);
    });
    if (prev) scenarioSelect.value = prev;
  };
  populateScenarioOptions();

  scenarioSelect.addEventListener('change', () => {
    callbacks.onSelectScenario?.(scenarioSelect.value);
  });

  wrap.querySelectorAll('[data-mode]').forEach((b) => {
    b.addEventListener('click', () => {
      wrap.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('is-active', x === b));
      callbacks.onChangeMode?.(b.dataset.mode);
    });
  });

  btnSafety.addEventListener('click', () => {
    callbacks.onConfirmSafety?.();
  });

  btnPower.addEventListener('click', () => {
    callbacks.onTogglePower?.();
  });

  wrap.querySelectorAll('[data-tool]').forEach((b) => {
    b.addEventListener('click', () => {
      wrap.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('is-active', x === b));
      callbacks.onSelectTool?.(b.dataset.tool);
    });
  });

  wrap.querySelectorAll('[data-struct]').forEach((b) => {
    b.addEventListener('click', () => {
      wrap.querySelectorAll('[data-struct]').forEach((x) => x.classList.toggle('is-active', x === b));
      callbacks.onSetStructure?.(b.dataset.struct);
    });
  });

  btnPlay.addEventListener('click', () => callbacks.onTogglePlay?.());
  btnXray.addEventListener('click', () => callbacks.onToggleXray?.());
  btnBare.addEventListener('click', () => callbacks.onToggleBare?.());
  btnLabels.addEventListener('click', () => callbacks.onToggleLabels?.());

  wrap.querySelectorAll('[data-cam]').forEach((b) => {
    b.addEventListener('click', () => callbacks.onSetCameraPreset?.(b.dataset.cam));
  });

  btnSubmit.addEventListener('click', () => {
    const diagnosisCode = diagSelect.value;
    const remediationCodes = [...remList.querySelectorAll('input:checked')].map((el) => el.value);
    callbacks.onSubmit?.({ diagnosisCode, remediationCodes });
  });

  const populateDiagOptions = (sc) => {
    const prevDiag = diagSelect.value;
    diagSelect.innerHTML = `<option value="">${t('— 请选择故障定性 —', '— Select Fault Diagnosis —')}</option>`;
    (sc.diagnosisOptions || []).forEach((optSpec) => {
      const o = document.createElement('option');
      o.value = optSpec.code;
      o.textContent = isEn() && DIAG_OPTIONS_EN[optSpec.code] ? DIAG_OPTIONS_EN[optSpec.code] : optSpec.label;
      diagSelect.appendChild(o);
    });
    if (prevDiag) diagSelect.value = prevDiag;
  };

  const populateRemOptions = (sc, keepChecked = false) => {
    const checked = keepChecked ? new Set([...remList.querySelectorAll('input:checked')].map((el) => el.value)) : new Set();
    remList.innerHTML = '';
    (sc.remediationOptions || []).forEach((rem) => {
      const lbl = document.createElement('label');
      lbl.className = 'trn-rem-item';
      const txt = isEn() && REM_OPTIONS_EN[rem.code] ? REM_OPTIONS_EN[rem.code] : rem.label;
      lbl.innerHTML = `<input type="checkbox" value="${rem.code}" ${checked.has(rem.code) ? 'checked' : ''} /><span>${txt}</span>`;
      remList.appendChild(lbl);
    });
  };

  const setScenario = (sc) => {
    activeScenarioRef = sc;
    scenarioSelect.value = sc.scenarioId;
    const scEn = SCENARIO_EN[sc.scenarioId];
    scenarioDesc.textContent = isEn() && scEn ? scEn.description : sc.description;
    safetyOkState = false;
    btnSafety.classList.remove('is-confirmed');
    btnSafety.textContent = t('☐ 安全确认', '☐ Safety Confirm');
    redlineBanner.hidden = true;
    populateDiagOptions(sc);
    populateRemOptions(sc, false);
  };

  const setSelectedPart = (partId) => {
    const p = ZDJ9_PARTS.find((x) => x.id === partId);
    if (!p) return;
    activePartId = partId;
    partNum.textContent = p.num;
    const pe = PART_EN[partId];
    partName.textContent = isEn() && pe ? pe.shortName : p.shortName;
    partStd.textContent = isEn() && pe ? `${pe.standard} ${pe.curveLink}` : `${p.standard} ${p.curveLink}`;
  };
  setSelectedPart('indrod');

  const applyStaticLang = () => {
    const setText = (sel, zh, en) => { const el = wrap.querySelector(sel); if (el) el.textContent = t(zh, en); };
    setText('[data-mode="teach"]', '带徒教学', 'Guided');
    setText('[data-mode="exam"]', '技能考核', 'Exam');
    setText('[data-tool="key"]', '🔑 专用钥匙', '🔑 Key');
    setText('[data-tool="inspect"]', '目视排查', 'Inspect');
    setText('[data-tool="feeler_gauge"]', '虚拟塞尺', 'Feeler');
    setText('[data-tool="meter_287c"]', '287C 仪表', '287C Meter');
    setText('[data-struct="closed"]', '合盖', 'Closed');
    setText('[data-struct="openLid"]', '开盖', 'Open');
    setText('[data-struct="exploded"]', '爆炸', 'Explode');
    setText('#trn-btn-xray', 'X光透视', 'X-Ray');
    setText('#trn-btn-bare', '内锁闭裸层', 'Bare Lock');
    setText('#trn-btn-labels', '引线标注', 'Leaders');
    setText('[data-cam="overview"]', '总览', 'Overview');
    setText('[data-cam="top_inside"]', '俯视', 'Top');
    setText('[data-cam="gap_closeup"]', '缺口', 'Gap');
    setText('[data-cam="exploded"]', '全景', 'Full');
    setText('#trn-btn-submit', '提交诊断并生成评定表', 'Submit & Score Report');
    btnSafety.textContent = safetyOkState ? t('☑ 安全已确认', '☑ Safety Confirmed') : t('☐ 安全确认', '☐ Safety Confirm');
    btnPower.textContent = powerLiveState ? t('⚡ 启动电接通', '⚡ Start Power ON') : t('🔒 遮断启动电', '🔒 Start Power OFF');
    btnPlay.textContent = playingState ? t('⏸ 暂停', '⏸ Pause') : t('▶ 操岔', '▶ Throw');
    populateScenarioOptions();
    if (activeScenarioRef) {
      const scEn = SCENARIO_EN[activeScenarioRef.scenarioId];
      scenarioDesc.textContent = isEn() && scEn ? scEn.description : activeScenarioRef.description;
      populateDiagOptions(activeScenarioRef);
      populateRemOptions(activeScenarioRef, true);
    }
    setSelectedPart(activePartId);
  };

  return {
    setScenario,
    setSelectedPart,
    setLang: () => applyStaticLang(),
    setSafetyConfirmed: (ok) => {
      safetyOkState = Boolean(ok);
      btnSafety.classList.toggle('is-confirmed', ok);
      btnSafety.textContent = ok ? t('☑ 安全已确认', '☑ Safety Confirmed') : t('☐ 安全确认', '☐ Safety Confirm');
      if (ok) redlineBanner.hidden = true;
    },
    setPowerState: (isLive) => {
      powerLiveState = Boolean(isLive);
      btnPower.classList.toggle('is-live', isLive);
      btnPower.classList.toggle('is-off', !isLive);
      btnPower.textContent = isLive ? t('⚡ 启动电接通', '⚡ Start Power ON') : t('🔒 遮断启动电', '🔒 Start Power OFF');
    },
    showRedLine: (msg) => {
      redlineBanner.hidden = false;
      redlineBanner.textContent = `${t('⚠ 安全红线：', '⚠ Safety Red Line: ')}${msg}`;
    },
    setPlaying: (playing) => {
      playingState = Boolean(playing);
      btnPlay.textContent = playing ? t('⏸ 暂停', '⏸ Pause') : t('▶ 操岔', '▶ Throw');
      btnPlay.classList.toggle('is-active', playing);
    },
    setStructureActive: (mode) => {
      wrap.querySelectorAll('[data-struct]').forEach((x) => x.classList.toggle('is-active', x.dataset.struct === mode));
    },
    setXrayActive: (on) => btnXray.classList.toggle('is-active', on),
    setBareActive: (on) => btnBare.classList.toggle('is-active', on),
    setLabelsActive: (on) => btnLabels.classList.toggle('is-active', on),
    setModeActive: (mode) => {
      wrap.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('is-active', x.dataset.mode === mode));
    },
    setToolActive: (tool) => {
      wrap.querySelectorAll('[data-tool]').forEach((x) => x.classList.toggle('is-active', x.dataset.tool === tool));
    }
  };
}

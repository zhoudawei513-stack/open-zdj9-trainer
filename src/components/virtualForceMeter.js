import { t } from '../i18n/i18n.js';

/**
 * Standalone portable digital Traction / Friction Force Gauge (FY-15K).
 * Physically separate instrument from the 287C digital multimeter:
 * rugged slate-blue & safety-orange housing with backlit teal-green LCD.
 */

const MACHINE_SPECS = {
  C: { id: 'C', label: 'C 机一牵', rated: '5.0–5.6 kN', min: 5.0, max: 5.6, scaleMax: 10.0 },
  D: { id: 'D', label: 'D 机二牵', rated: '7.6–8.2 kN', min: 7.6, max: 8.2, scaleMax: 10.0 }
};

export function createVirtualForceMeter(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-force-meter';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="fm-bezel">
      <div class="fm-head">
        <div>
          <span class="fm-brand">FY-15K</span>
          <span class="fm-sub">独立拉压力测力仪</span>
        </div>
        <div class="fm-head-right">
          <span class="fm-pwr is-live" id="fm-pwr-badge">⚡ 带电</span>
          <button type="button" class="trn-icon-btn" id="fm-close" aria-label="收起拉力测试仪">✕</button>
        </div>
      </div>

      <div class="fm-machine-tabs" role="tablist" aria-label="选择测力牵引点">
        <button type="button" class="fm-tab" data-fm-machine="C">C 机一牵 · 5.0–5.6 kN</button>
        <button type="button" class="fm-tab is-active" data-fm-machine="D">D 机二牵 · 7.6–8.2 kN</button>
      </div>

      <div class="fm-lcd" id="fm-lcd">
        <div class="fm-lcd-top">
          <span id="fm-stage-tag">未夹入 15mm 障碍物</span>
          <span id="fm-rated-tag">额定 7.6–8.2 kN</span>
        </div>
        <div class="fm-lcd-val" id="fm-val">0.00 kN</div>
        <div class="fm-scale-wrap">
          <div class="fm-scale">
            <div class="fm-safe-band" id="fm-safe-band" style="left:76%;width:6%"></div>
            <div class="fm-bar-fill" id="fm-bar-fill" style="width:0%"></div>
          </div>
          <div class="fm-scale-ticks"><span>0</span><span>2.5</span><span>5.0</span><span>7.5</span><span>10.0 kN</span></div>
        </div>
        <div class="fm-metrics">
          <div><span>正向 F+</span><strong id="fm-fwd-val">—</strong></div>
          <div><span>反向 F-</span><strong id="fm-rev-val">—</strong></div>
          <div><span>正反差 ≤0.6</span><strong id="fm-diff-val">—</strong></div>
          <div><span>首稳差 ≤0.8</span><strong id="fm-first-val">—</strong></div>
        </div>
        <div class="fm-lcd-hint" id="fm-hint">规程：① 断电夹入 15mm 障碍物 → ② 恢复带电后可用下方按钮或底部【⚡ 扳动试验】台正/反空转测力</div>
      </div>

      <div class="fm-actions">
        <button type="button" class="fm-btn" id="fm-btn-insert">① 断电夹入 15mm 障碍物</button>
        <button type="button" class="fm-btn" id="fm-btn-fwd">② 扳动正向测力 (D→F)</button>
        <button type="button" class="fm-btn" id="fm-btn-rev">③ 扳动反向测力 (F→D)</button>
        <button type="button" class="fm-btn" id="fm-btn-clear">④ 撤除障碍物复位</button>
      </div>

      <button type="button" class="fm-btn-cal" id="fm-btn-calibrate" hidden>🔧 拆止动卡板 · 标调摩擦压母并复测</button>

      <div class="fm-foot">
        <span>量程 0–15.0 kN</span>
        <span>S型/液压传感器</span>
        <span class="fm-obs-tag" id="fm-obs-tag">障碍物：未夹入</span>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const lcd = wrap.querySelector('#fm-lcd');
  const pwrBadge = wrap.querySelector('#fm-pwr-badge');
  const stageTagEl = wrap.querySelector('#fm-stage-tag');
  const ratedTagEl = wrap.querySelector('#fm-rated-tag');
  const valEl = wrap.querySelector('#fm-val');
  const safeBandEl = wrap.querySelector('#fm-safe-band');
  const barFillEl = wrap.querySelector('#fm-bar-fill');
  const fwdEl = wrap.querySelector('#fm-fwd-val');
  const revEl = wrap.querySelector('#fm-rev-val');
  const diffEl = wrap.querySelector('#fm-diff-val');
  const firstEl = wrap.querySelector('#fm-first-val');
  const hintEl = wrap.querySelector('#fm-hint');
  const btnCal = wrap.querySelector('#fm-btn-calibrate');
  const obsTagEl = wrap.querySelector('#fm-obs-tag');

  let currentMachine = 'D';
  let lastPowerLive = true;
  let lastInserted = false;

  const applyMachineBand = (m) => {
    currentMachine = m === 'C' ? 'C' : 'D';
    const spec = MACHINE_SPECS[currentMachine];
    wrap.querySelectorAll('.fm-tab').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.fmMachine === currentMachine);
    });
    ratedTagEl.textContent = `额定 ${spec.rated}`;
    safeBandEl.style.left = `${(spec.min / spec.scaleMax) * 100}%`;
    safeBandEl.style.width = `${((spec.max - spec.min) / spec.scaleMax) * 100}%`;
  };

  const resetReadout = (m = currentMachine) => {
    applyMachineBand(m);
    lcd.className = 'fm-lcd';
    stageTagEl.textContent = '未夹入 15mm 障碍物';
    valEl.textContent = '0.00 kN';
    barFillEl.style.width = '0%';
    fwdEl.textContent = '—';
    revEl.textContent = '—';
    diffEl.textContent = '—';
    firstEl.textContent = '—';
    btnCal.hidden = true;
    hintEl.textContent = '规程：① 先断开遮断器夹入 15mm 障碍物 → ② 恢复带电后点【②/③ 扳动测力】或底部【电动扳动台】触发空转测力（阻力 ≤4.0 kN）';
  };

  wrap.querySelectorAll('.fm-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      applyMachineBand(tab.dataset.fmMachine);
      callbacks.onSelectMachine?.(currentMachine);
    });
  });
  wrap.querySelector('#fm-close').addEventListener('click', () => {
    wrap.hidden = true;
    callbacks.onClose?.();
  });
  wrap.querySelector('#fm-btn-insert').addEventListener('click', () => callbacks.onInsertObstacle?.());
  wrap.querySelector('#fm-btn-fwd').addEventListener('click', () => callbacks.onRunSlipTest?.('fwd'));
  wrap.querySelector('#fm-btn-rev').addEventListener('click', () => callbacks.onRunSlipTest?.('rev'));
  wrap.querySelector('#fm-btn-clear').addEventListener('click', () => callbacks.onClearObstacle?.());
  btnCal.addEventListener('click', () => callbacks.onCalibrateFriction?.());

  applyMachineBand('D');

  return {
    setLang: () => {
      const sub = wrap.querySelector('.fm-sub');
      if (sub) sub.textContent = t('独立拉压力测力仪', 'Standalone Force Gauge');
      const setT = (sel, zh, en) => { const el = wrap.querySelector(sel); if (el) el.textContent = t(zh, en); };
      setT('[data-fm-machine="C"]', 'C 机一牵 · 5.0–5.6 kN', 'C-Mach 1st · 5.0–5.6 kN');
      setT('[data-fm-machine="D"]', 'D 机二牵 · 7.6–8.2 kN', 'D-Mach 2nd · 7.6–8.2 kN');
      setT('#fm-btn-insert', '① 断电夹入 15mm 障碍物', '① Power-Off 15mm Block');
      setT('#fm-btn-fwd', '② 扳动正向测力 (D→F)', '② Throw Fwd (D→F)');
      setT('#fm-btn-rev', '③ 扳动反向测力 (F→D)', '③ Throw Rev (F→D)');
      setT('#fm-btn-clear', '④ 撤除障碍物复位', '④ Clear Block & Reset');
      pwrBadge.textContent = lastPowerLive ? t('⚡ 带电', '⚡ LIVE') : t('🔒 已断电', '🔒 OFF');
      obsTagEl.textContent = lastInserted ? t('障碍物：15mm 已夹入', 'Block: 15mm Inserted') : t('障碍物：未夹入', 'Block: None');
    },
    show: () => { wrap.hidden = false; },
    hide: () => { wrap.hidden = true; },
    isVisible: () => !wrap.hidden,
    setMachine: (m) => applyMachineBand(m),
    getMachine: () => currentMachine,
    setPowerState: (isLive) => {
      lastPowerLive = Boolean(isLive);
      pwrBadge.textContent = isLive ? t('⚡ 带电', '⚡ LIVE') : t('🔒 已断电', '🔒 OFF');
      pwrBadge.className = `fm-pwr ${isLive ? 'is-live' : 'is-off'}`;
    },
    setObstacleInserted: (yes) => {
      lastInserted = Boolean(yes);
      obsTagEl.textContent = yes ? t('障碍物：15mm 已夹入', 'Block: 15mm Inserted') : t('障碍物：未夹入', 'Block: None');
      obsTagEl.classList.toggle('is-inserted', Boolean(yes));
    },
    setReading: ({
      stageTag = '',
      value = '0.00 kN',
      ratioPct = 0,
      status = 'normal',
      hint = '',
      fwdText,
      revText,
      diffText,
      firstText,
      showCalibrate = false,
      calibrateLabel = ''
    }) => {
      if (stageTag) stageTagEl.textContent = stageTag;
      valEl.textContent = value;
      barFillEl.style.width = `${Math.max(0, Math.min(100, ratioPct))}%`;
      if (fwdText !== undefined) fwdEl.textContent = fwdText;
      if (revText !== undefined) revEl.textContent = revText;
      if (diffText !== undefined) diffEl.textContent = diffText;
      if (firstText !== undefined) firstEl.textContent = firstText;
      if (hint) hintEl.textContent = hint;
      lcd.className = `fm-lcd is-${status}`;
      btnCal.hidden = !showCalibrate;
      if (calibrateLabel) btnCal.textContent = calibrateLabel;
    },
    resetReadout
  };
}

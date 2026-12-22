import { t } from '../i18n/i18n.js';

/**
 * Interactive bidirectional hand-crank control HUD for ZDJ9 routine maintenance.
 * Driving the slider (0°–720°) or bidirectional buttons rotates the 3D crank,
 * translates the switch blades synchronously, and updates normal/reverse lock
 * state plus C/D-machine indication gaps in real time.
 */
export function createVirtualHandCrank(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-hand-crank';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="hc-card">
      <div class="hc-head">
        <div>
          <span class="hc-title">🔄 手摇把双向操岔控制</span>
          <span class="hc-pos-badge" id="hc-pos-badge">定位 (D) 已锁闭</span>
        </div>
        <button type="button" class="trn-icon-btn" id="hc-close" aria-label="收起手摇把面板">✕</button>
      </div>

      <div class="hc-slider-row">
        <span class="hc-end-lbl">定位 D (0°)</span>
        <input type="range" id="hc-slider" min="0" max="720" step="2" value="0" aria-label="手摇把转动角度" />
        <span class="hc-end-lbl">反位 F (720°)</span>
      </div>

      <div class="hc-metrics">
        <div class="hc-metric">
          <span class="hc-m-lbl">摇把转角 / 行程</span>
          <strong class="hc-m-val" id="hc-angle-val">0° (0%)</strong>
        </div>
        <div class="hc-metric">
          <span class="hc-m-lbl">尖轨同步位移</span>
          <strong class="hc-m-val" id="hc-stroke-val">一牵 0/160 · 二牵 0/70 mm</strong>
        </div>
        <div class="hc-metric hc-metric-wide">
          <span class="hc-m-lbl">表示缺口实时联动</span>
          <strong class="hc-m-val" id="hc-gap-val">C机 2.0 mm (合格) · D机 4.0 mm (合格)</strong>
        </div>
      </div>

      <div class="hc-rebound-row">
        <div class="hc-rebound-head">
          <span>终点回弹检测（C机严禁反弹）</span>
          <strong id="hc-rebound-val">待摇至终点</strong>
        </div>
        <div class="mnt-rebound-bar">
          <div class="mnt-rebound-fill is-ok" id="hc-rebound-fill" style="width:0%"></div>
        </div>
      </div>

      <div class="hc-actions">
        <button type="button" class="trn-mini-btn" id="hc-btn-to-norm">↺ 摇回定位 (F→D)</button>
        <button type="button" class="trn-btn trn-btn-primary" id="hc-btn-to-rev">↻ 摇向反位 (D→F)</button>
        <button type="button" class="trn-mini-btn" id="hc-btn-remove">⏏ 拔出摇把并复电</button>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const posBadge = wrap.querySelector('#hc-pos-badge');
  const slider = wrap.querySelector('#hc-slider');
  const angleVal = wrap.querySelector('#hc-angle-val');
  const strokeVal = wrap.querySelector('#hc-stroke-val');
  const gapVal = wrap.querySelector('#hc-gap-val');
  const reboundVal = wrap.querySelector('#hc-rebound-val');
  const reboundFill = wrap.querySelector('#hc-rebound-fill');

  let currentCyclePos = 0;

  const formatGapText = ({ cyclePos, cNormalMm, cReverseMm, dNormalMm, dReverseMm, cInSpec, dInSpec }) => {
    if (cyclePos > 0.04 && cyclePos < 0.96) {
      return { text: '转换中 · 检查柱未落槽（无表示）', cls: 'is-warn' };
    }
    const isRev = cyclePos >= 0.96;
    const cMm = isRev ? cReverseMm : cNormalMm;
    const dMm = isRev ? dReverseMm : dNormalMm;
    const cOk = cInSpec !== undefined ? cInSpec : (cMm >= 1.5 && cMm <= 2.5);
    const dOk = dInSpec !== undefined ? dInSpec : (dMm >= 2.5 && dMm <= 5.5);
    return {
      text: `${isRev ? '反位' : '定位'}：C机 ${cMm.toFixed(1)} mm (${cOk ? '合格' : '超差!'}) · D机 ${dMm.toFixed(1)} mm (${dOk ? '合格' : '超差!'})`,
      cls: cOk && dOk ? 'is-ok' : 'is-bad'
    };
  };

  const syncState = ({
    cyclePos = 0,
    cStrokeMax = 160,
    dStrokeMax = 70,
    cNormalMm = 2.0,
    cReverseMm = 2.0,
    dNormalMm = 4.0,
    dReverseMm = 4.0,
    reboundDeg = null,
    feel = 'normal'
  } = {}) => {
    const p = Math.max(0, Math.min(1, Number(cyclePos)));
    currentCyclePos = p;
    const deg = Math.round(p * 720);
    const pct = Math.round(p * 100);
    if (document.activeElement !== slider) {
      slider.value = String(deg);
    }
    angleVal.textContent = `${deg}° (${pct}%)`;
    strokeVal.textContent = `一牵 ${Math.round(p * cStrokeMax)}/${cStrokeMax} · 二牵 ${Math.round(p * dStrokeMax)}/${dStrokeMax} mm`;

    if (p <= 0.04) {
      posBadge.textContent = '定位 (D) 已锁闭';
      posBadge.className = 'hc-pos-badge is-normal';
    } else if (p >= 0.96) {
      posBadge.textContent = '反位 (F) 已锁闭';
      posBadge.className = 'hc-pos-badge is-reverse';
    } else {
      posBadge.textContent = `手摇转换中 (${pct}%)`;
      posBadge.className = 'hc-pos-badge is-moving';
    }

    const gapInfo = formatGapText({ cyclePos: p, cNormalMm, cReverseMm, dNormalMm, dReverseMm });
    gapVal.textContent = gapInfo.text;
    gapVal.className = `hc-m-val ${gapInfo.cls}`;

    if (reboundDeg != null && (p <= 0.04 || p >= 0.96)) {
      const isTight = feel === 'tight' || reboundDeg >= 30;
      reboundVal.textContent = `终点回弹 ${reboundDeg}°${isTight ? '（偏紧预警）' : '（正常）'}`;
      reboundFill.style.width = `${Math.min(100, (reboundDeg / 60) * 100)}%`;
      reboundFill.className = `mnt-rebound-fill ${isTight ? 'is-tight' : 'is-ok'}`;
    } else {
      reboundVal.textContent = p > 0.04 && p < 0.96 ? '转换过程中…' : '待摇至终点检测';
    }
  };

  slider.addEventListener('input', () => {
    const deg = Number(slider.value);
    const ratio = Math.max(0, Math.min(1, deg / 720));
    callbacks.onScrub?.(ratio, deg);
  });

  wrap.querySelector('#hc-btn-to-rev').addEventListener('click', () => {
    callbacks.onDriveTo?.(1.0);
  });
  wrap.querySelector('#hc-btn-to-norm').addEventListener('click', () => {
    callbacks.onDriveTo?.(0.0);
  });
  wrap.querySelector('#hc-btn-remove').addEventListener('click', () => {
    callbacks.onRemove?.();
  });
  wrap.querySelector('#hc-close').addEventListener('click', () => {
    wrap.hidden = true;
    callbacks.onClose?.();
  });

  return {
    setLang: () => {
      const setT = (sel, zh, en) => { const el = wrap.querySelector(sel); if (el) el.textContent = t(zh, en); };
      setT('.hc-title', '🔄 手摇把双向操岔控制', '🔄 Bidirectional Hand Crank Control');
      setT('#hc-btn-to-norm', '↺ 摇回定位 (F→D)', '↺ Crank Normal (F→D)');
      setT('#hc-btn-to-rev', '↻ 摇向反位 (D→F)', '↻ Crank Reverse (D→F)');
      setT('#hc-btn-remove', '⏏ 拔出摇把并复电', '⏏ Remove & Restore Power');
    },
    open: (state) => {
      wrap.hidden = false;
      syncState(state);
    },
    hide: () => {
      wrap.hidden = true;
    },
    isVisible: () => !wrap.hidden,
    syncState,
    getPos: () => currentCyclePos
  };
}

import * as THREE from 'three';
import { isEn, t, PART_EN, translatePointLabel } from '../i18n/i18n.js';

/**
 * Projects 3D world anchors for:
 * 1) 12 ZDJ9 sub-assembly CAD leader-line badges (toggleable)
 * 2) 5 interactive test-point hotspots (tool-aware highlight)
 * 3) Visual virtual feeler gauge overlay popover for BP_GAP_CHECK
 */
export function createTestPointOverlay(layerEl, callbacks = {}) {
  layerEl.innerHTML = '';
  const svgNS = 'http://www.w3.org/2000/svg';

  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('class', 'trn-leader-svg');
  svg.setAttribute('aria-hidden', 'true');
  layerEl.appendChild(svg);

  const partPinsWrap = document.createElement('div');
  partPinsWrap.className = 'trn-part-pins';
  layerEl.appendChild(partPinsWrap);

  const tpWrap = document.createElement('div');
  tpWrap.className = 'trn-tp-pins';
  layerEl.appendChild(tpWrap);

  // Result tooltip / virtual feeler gauge modal card
  const probeCard = document.createElement('div');
  probeCard.className = 'trn-probe-card';
  probeCard.hidden = true;
  layerEl.appendChild(probeCard);

  let showPartLabels = false;
  let hotspotLabelsHidden = true;
  let activeTool = 'inspect';
  let activeScenario = null;
  let customModeHotspots = false;
  let checkedPoints = new Set();
  let toolGateFn = null;

  const partPinMap = new Map();
  const tpBtnMap = new Map();
  const projVec = new THREE.Vector3();

  const ensurePartNode = (part) => {
    if (partPinMap.has(part.id)) return partPinMap.get(part.id);
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'trn-part-pin';
    pin.dataset.partId = part.id;
    pin.innerHTML = `<span class="trn-part-num">${part.num}</span><span>${part.shortName}</span>`;
    pin.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onSelectPart?.(part.id);
    });
    partPinsWrap.appendChild(pin);

    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', 'trn-leader-g');
    const poly = document.createElementNS(svgNS, 'polyline');
    poly.setAttribute('fill', 'none');
    const dot = document.createElementNS(svgNS, 'circle');
    dot.setAttribute('r', '3');
    g.appendChild(poly);
    g.appendChild(dot);
    svg.appendChild(g);

    const entry = { pin, g, poly, dot };
    partPinMap.set(part.id, entry);
    return entry;
  };

  const ensureTpNode = (tp) => {
    if (tpBtnMap.has(tp.id)) {
      const existing = tpBtnMap.get(tp.id);
      const lbl = existing.querySelector('.trn-tp-label');
      const disp = translatePointLabel(tp.id, tp.label);
      if (lbl && lbl.textContent !== disp) lbl.textContent = disp;
      return existing;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'trn-tp-pin';
    btn.dataset.pointId = tp.id;
    btn.innerHTML = `<span class="trn-tp-dot"></span><span class="trn-tp-label">${translatePointLabel(tp.id, tp.label)}</span>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onClickTestPoint?.(tp.id);
    });
    tpWrap.appendChild(btn);
    tpBtnMap.set(tp.id, btn);
    return btn;
  };

  const showProbeResult = ({ pointId, label, toolUsed, result, isError = false, positionTag = '', gapSummary = null }) => {
    probeCard.hidden = false;
    const isFeeler = pointId === 'BP_GAP_CHECK' && toolUsed === 'feeler_gauge';
    const isAbn = result?.status === 'abnormal' || isError;

    let visualHtml = '';
    if (isFeeler && !isError) {
      const gapMatch = String(result.value || '').match(/(\d+(?:\.\d+)?)\s*mm/);
      const gapVal = gapMatch ? parseFloat(gapMatch[1]) : 2.0;
      const pct = Math.max(8, Math.min(96, (gapVal / 5.0) * 100));
      const inRange = gapVal >= 1.5 && gapVal <= 2.5;
      const pairHtml = gapSummary
        ? `
          <div class="trn-gap-pair">
            <span class="trn-gap-chip ${gapSummary.active === 'normal' ? 'is-cur' : ''} ${gapSummary.normalMm >= 1.5 && gapSummary.normalMm <= 2.5 ? 'is-ok' : 'is-bad'}">定位(D): ${gapSummary.normalMm.toFixed(1)}mm</span>
            <span class="trn-gap-chip ${gapSummary.active === 'reverse' ? 'is-cur' : ''} ${gapSummary.reverseMm >= 1.5 && gapSummary.reverseMm <= 2.5 ? 'is-ok' : 'is-bad'}">反位(F)${gapSummary.faultPos === 'reverse' ? '[故障位]' : ''}: ${gapSummary.reverseMm.toFixed(1)}mm</span>
          </div>
        `
        : '';
      visualHtml = `
        ${pairHtml}
        <div class="trn-feeler-viz">
          <div class="trn-feeler-scale">
            <div class="trn-feeler-safe" title="标准范围 2±0.5 mm"></div>
            <div class="trn-feeler-blade ${inRange ? 'is-ok' : 'is-bad'}" style="width:${pct}%"></div>
          </div>
          <div class="trn-feeler-ticks">
            <span>0mm</span><span>1.5</span><span>2.0</span><span>2.5</span><span>4.0</span><span>5.0mm</span>
          </div>
        </div>
      `;
    }

    const toolLabelMap = {
      feeler_gauge: '虚拟塞尺',
      meter_287c: '287C 万用表',
      inspect: '目视排查'
    };

    probeCard.className = `trn-probe-card ${isAbn ? 'is-abnormal' : 'is-normal'}`;
    probeCard.innerHTML = `
      <div class="trn-probe-head">
        <div>
          <div class="trn-probe-kicker">${toolLabelMap[toolUsed] || '现场测量'} · ${positionTag || pointId}</div>
          <div class="trn-probe-title">${label}</div>
        </div>
        <button type="button" class="trn-icon-btn" id="trn-close-probe" aria-label="关闭测量弹窗">✕</button>
      </div>
      ${visualHtml}
      <div class="trn-probe-val">${isError ? result : result.value}</div>
      ${!isError && result.hint ? `<div class="trn-probe-hint">${result.hint}</div>` : ''}
    `;
    probeCard.querySelector('#trn-close-probe')?.addEventListener('click', () => {
      probeCard.hidden = true;
    });
  };

  const projectToScreen = (worldPos, camera, rect) => {
    projVec.copy(worldPos).project(camera);
    if (projVec.z < -1 || projVec.z > 1) return null;
    return {
      x: (projVec.x * 0.5 + 0.5) * rect.width,
      y: (-projVec.y * 0.5 + 0.5) * rect.height
    };
  };

  const update = ({ partAnchors = [], tpAnchors = [], camera, viewportEl }) => {
    if (!camera || !viewportEl) return;
    const rect = viewportEl.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
    svg.querySelectorAll('.trn-tp-leader-tmp').forEach((n) => n.remove());

    // 1) 12-part CAD labels
    partPinMap.forEach(({ pin, g }) => {
      pin.style.display = 'none';
      g.style.display = 'none';
    });

    if (showPartLabels && partAnchors.length > 0) {
      const items = [];
      partAnchors.forEach((a) => {
        const s = projectToScreen(a.worldPos, camera, rect);
        if (!s) return;
        items.push({ ...a, sx: s.x, sy: s.y });
      });

      const leftItems = items.filter((it) => it.sx < rect.width * 0.5).sort((a, b) => a.sy - b.sy);
      const rightItems = items.filter((it) => it.sx >= rect.width * 0.5).sort((a, b) => a.sy - b.sy);

      const layoutSide = (list, side) => {
        const step = 28;
        let lastY = 42;
        const maxY = rect.height - 54;
        list.forEach((it) => {
          const entry = ensurePartNode(it.part);
          const partLbl = isEn() && PART_EN[it.part.id] ? PART_EN[it.part.id].shortName : it.part.shortName;
          const spanText = entry.pin.querySelector('span:last-child');
          if (spanText && spanText.textContent !== partLbl) spanText.textContent = partLbl;
          const py = Math.min(maxY, Math.max(lastY, it.sy));
          lastY = py + step;
          const px = side === 'left' ? 14 : rect.width - 134;
          const anchorEndX = side === 'left' ? px + 114 : px;

          entry.pin.style.display = 'inline-flex';
          entry.pin.style.left = `${px}px`;
          entry.pin.style.top = `${py - 11}px`;
          entry.pin.classList.toggle('is-selected', Boolean(it.selected));

          entry.g.style.display = '';
          entry.g.classList.toggle('is-selected', Boolean(it.selected));
          entry.dot.setAttribute('cx', it.sx.toFixed(1));
          entry.dot.setAttribute('cy', it.sy.toFixed(1));
          const elbowX = side === 'left' ? Math.max(anchorEndX + 12, it.sx - 20) : Math.min(anchorEndX - 12, it.sx + 20);
          entry.poly.setAttribute('points', `${it.sx.toFixed(1)},${it.sy.toFixed(1)} ${elbowX.toFixed(1)},${py.toFixed(1)} ${anchorEndX.toFixed(1)},${py.toFixed(1)}`);
        });
      };

      layoutSide(leftItems, 'left');
      layoutSide(rightItems, 'right');
    }

    // 2) Interactive test-point hotspots with anti-overlap pill separation
    tpBtnMap.forEach((btn) => { btn.style.display = 'none'; });
    if (hotspotLabelsHidden) return;
    const tpSpecs = activeScenario?.testPoints || {};
    const visibleTps = [];
    tpAnchors.forEach((tp) => {
      let isRec = false;
      if (customModeHotspots) {
        isRec = tp.toolHint === activeTool || (tp.toolHint === 'feeler' && activeTool === 'feeler');
      } else {
        const spec = tpSpecs[tp.id];
        if (!spec) return;
        isRec = spec.tool === activeTool;
      }
      const s = projectToScreen(tp.worldPos, camera, rect);
      if (!s || s.x < 10 || s.x > rect.width - 10 || s.y < 10 || s.y > rect.height - 10) return;

      const btn = ensureTpNode(tp);
      btn.style.display = 'inline-flex';
      const gate = toolGateFn ? toolGateFn(tp.id) : { allowed: true, reason: '' };
      btn.classList.toggle('is-recommended', isRec && gate.allowed);
      btn.classList.toggle('is-tool-locked', !gate.allowed);
      btn.classList.toggle('is-checked', checkedPoints.has(tp.id));
      btn.title = gate.allowed ? '' : (gate.reason || t('请切换对应工具', 'Switch to the matching tool'));
      visibleTps.push({ tp, btn, ax: s.x, ay: s.y, x: s.x, y: s.y, w: 122, h: 26 });
    });

    // Sort top-to-bottom and resolve bounding-box overlaps vertically
    visibleTps.sort((a, b) => a.y - b.y);
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < visibleTps.length; i++) {
        for (let j = i + 1; j < visibleTps.length; j++) {
          const a = visibleTps[i];
          const b = visibleTps[j];
          const dx = Math.abs(a.x - b.x);
          const dy = Math.abs(a.y - b.y);
          const minDx = (a.w + b.w) * 0.5 + 8;
          const minDy = (a.h + b.h) * 0.5 + 8;
          if (dx < minDx && dy < minDy) {
            const push = (minDy - dy) * 0.55;
            if (a.y <= b.y) {
              a.y -= push;
              b.y += push;
            } else {
              a.y += push;
              b.y -= push;
            }
          }
        }
      }
    }

    visibleTps.forEach((it) => {
      const clampedX = Math.round(Math.max(70, Math.min(rect.width - 70, it.x)));
      const clampedY = Math.round(Math.max(24, Math.min(rect.height - 24, it.y)));
      const xStr = `${clampedX}px`;
      const yStr = `${clampedY}px`;
      if (it.btn.style.left !== xStr) it.btn.style.left = xStr;
      if (it.btn.style.top !== yStr) it.btn.style.top = yStr;

      // Draw subtle SVG connector line if shifted from anchor
      if (Math.hypot(clampedX - it.ax, clampedY - it.ay) > 6) {
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'trn-tp-leader-tmp');
        const ln = document.createElementNS(svgNS, 'line');
        ln.setAttribute('x1', Math.round(it.ax));
        ln.setAttribute('y1', Math.round(it.ay));
        ln.setAttribute('x2', clampedX);
        ln.setAttribute('y2', clampedY);
        ln.setAttribute('stroke', 'rgba(245,198,98,0.55)');
        ln.setAttribute('stroke-width', '1');
        ln.setAttribute('stroke-dasharray', '3,2');
        const c = document.createElementNS(svgNS, 'circle');
        c.setAttribute('cx', it.ax.toFixed(1));
        c.setAttribute('cy', it.ay.toFixed(1));
        c.setAttribute('r', '2.5');
        c.setAttribute('fill', '#f5c662');
        g.appendChild(ln);
        g.appendChild(c);
        svg.appendChild(g);
      }
    });
  };

  const showActionCard = ({ kicker, title, status = 'normal', value, hint = '', extraHtml = '', actionLabel = '', onAction = null }) => {
    probeCard.hidden = false;
    probeCard.className = `trn-probe-card is-${status === 'abnormal' ? 'abnormal' : 'normal'}`;
    probeCard.innerHTML = `
      <div class="trn-probe-head">
        <div>
          <div class="trn-probe-kicker">${kicker || '日常检修'}</div>
          <div class="trn-probe-title">${title || ''}</div>
        </div>
        <button type="button" class="trn-icon-btn" id="trn-close-probe" aria-label="关闭弹窗">✕</button>
      </div>
      ${extraHtml}
      <div class="trn-probe-val">${value || ''}</div>
      ${hint ? `<div class="trn-probe-hint">${hint}</div>` : ''}
      ${actionLabel ? `<button type="button" class="trn-btn trn-btn-primary trn-btn-block" id="trn-probe-action" style="margin-top:9px">${actionLabel}</button>` : ''}
    `;
    probeCard.querySelector('#trn-close-probe')?.addEventListener('click', () => {
      probeCard.hidden = true;
    });
    if (actionLabel && typeof onAction === 'function') {
      probeCard.querySelector('#trn-probe-action')?.addEventListener('click', () => onAction());
    }
  };

  return {
    setShowPartLabels: (on) => { showPartLabels = Boolean(on); },
    isShowPartLabels: () => showPartLabels,
    setHotspotLabelsHidden: (hidden) => { hotspotLabelsHidden = Boolean(hidden); },
    isHotspotLabelsHidden: () => hotspotLabelsHidden,
    setActiveTool: (tool) => { activeTool = tool; },
    setToolGateFn: (fn) => { toolGateFn = typeof fn === 'function' ? fn : null; },
    setCustomModeHotspots: (enabled) => {
      customModeHotspots = Boolean(enabled);
      checkedPoints = new Set();
      probeCard.hidden = true;
    },
    setScenario: (sc) => {
      activeScenario = sc;
      checkedPoints = new Set();
      probeCard.hidden = true;
    },
    markChecked: (pointId) => { checkedPoints.add(pointId); },
    showProbeResult,
    showActionCard,
    hideProbe: () => { probeCard.hidden = true; },
    update
  };
}

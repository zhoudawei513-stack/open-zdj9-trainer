import { isEn, t, SCENARIO_EN } from '../i18n/i18n.js';

/**
 * Zero-dependency high-DPI Canvas 2D interactive three-phase current chart
 * with T1-T6 stage shading, dashed reference curve, feature highlight bands,
 * hover readout, clickable/draggable playhead linked to 3D cyclePos, and
 * PNG snapshot export for printable evaluation sheets.
 */

export function createCurveChartCanvas(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-chart-wrap';

  const header = document.createElement('div');
  header.className = 'trn-chart-header';
  header.innerHTML = `
    <div class="trn-chart-title-group">
      <div class="trn-chart-title">三相动作电流曲线（6.5s · T1–T6 阶段）</div>
      <div class="trn-curve-badges" id="trn-curve-badges">
        <span class="trn-dir-badge" id="trn-dir-badge">定位(D) → 反位(F)</span>
        <span class="trn-outcome-badge is-ok" id="trn-outcome-badge">正常搬动到位</span>
      </div>
    </div>
    <div class="trn-chart-legend">
      <span class="trn-leg trn-leg-a"><i></i>A相</span>
      <span class="trn-leg trn-leg-b"><i></i>B相</span>
      <span class="trn-leg trn-leg-c"><i></i>C相</span>
      <span class="trn-leg trn-leg-ref"><i></i>基准曲线</span>
    </div>
  `;
  wrap.appendChild(header);
  const dirBadgeEl = header.querySelector('#trn-dir-badge');
  const outcomeBadgeEl = header.querySelector('#trn-outcome-badge');

  const canvas = document.createElement('canvas');
  canvas.className = 'trn-chart-canvas';
  canvas.setAttribute('aria-label', 'ZDJ9 三相动作电流与基准曲线联动图表');
  wrap.appendChild(canvas);

  const readout = document.createElement('div');
  readout.className = 'trn-chart-readout';
  readout.textContent = '点击或拖动曲线时间轴，可实时定格 3D 转辙机机械动作瞬间';
  wrap.appendChild(readout);

  container.appendChild(wrap);

  const ctx = canvas.getContext('2d');
  let scenario = null;
  let playheadRatio = 0; // 0..1 mapped to 3D cyclePos
  let hoverRatio = null;
  let isDragging = false;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let cssW = 520;
  let cssH = 190;

  const PAD = { left: 42, right: 16, top: 26, bottom: 26 };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    cssW = rect.width;
    cssH = rect.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    draw();
  };

  const getPlotRect = () => ({
    x: PAD.left,
    y: PAD.top,
    w: Math.max(40, cssW - PAD.left - PAD.right),
    h: Math.max(40, cssH - PAD.top - PAD.bottom)
  });

  const getMaxTime = () => {
    if (!scenario) return 6.8;
    const t = scenario.curveData.timeSec;
    return t[t.length - 1] || 6.8;
  };

  const getMaxCurrent = () => 4.6;

  const ratioToSample = (ratio) => {
    if (!scenario) return null;
    const cd = scenario.curveData;
    const maxT = getMaxTime();
    const targetT = Math.max(0, Math.min(1, ratio)) * maxT;
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < cd.timeSec.length; i++) {
      const diff = Math.abs(cd.timeSec[i] - targetT);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    const tVal = cd.timeSec[bestIdx];
    const stageObj = (cd.stages || []).find((s) => tVal >= s.startSec && tVal <= s.endSec) || cd.stages?.[cd.stages.length - 1];
    return {
      idx: bestIdx,
      timeSec: tVal,
      a: cd.phaseA[bestIdx],
      b: cd.phaseB[bestIdx],
      c: cd.phaseC[bestIdx],
      ref: cd.referenceCurve[bestIdx],
      stageLabel: stageObj ? stageObj.label : 'T1–T6'
    };
  };

  const draw = () => {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Background panel
    ctx.fillStyle = '#070e19';
    ctx.fillRect(0, 0, cssW, cssH);

    const p = getPlotRect();
    const maxT = getMaxTime();
    const maxI = getMaxCurrent();
    const toX = (t) => p.x + (t / maxT) * p.w;
    const toY = (val) => p.y + p.h - (Math.max(0, Math.min(maxI, val)) / maxI) * p.h;

    if (scenario) {
      const cd = scenario.curveData;

      // 1) T1-T6 stage background bands
      const stageColors = {
        T1: 'rgba(245, 198, 98, 0.11)',
        T2: 'rgba(72, 216, 255, 0.08)',
        'T3-T5': 'rgba(90, 148, 224, 0.055)',
        T6: 'rgba(92, 235, 165, 0.10)'
      };
      (cd.stages || []).forEach((s) => {
        const sx = toX(s.startSec);
        const ex = toX(s.endSec);
        ctx.fillStyle = stageColors[s.key] || 'rgba(255,255,255,0.03)';
        ctx.fillRect(sx, p.y, Math.max(0, ex - sx), p.h);

        ctx.strokeStyle = 'rgba(255,255,255,0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx, p.y);
        ctx.lineTo(sx, p.y + p.h);
        ctx.stroke();

        ctx.fillStyle = 'rgba(216, 232, 250, 0.78)';
        ctx.font = '600 10px "Microsoft YaHei", system-ui, sans-serif';
        ctx.textAlign = 'center';
        if (ex - sx > 28) {
          const shortLbl = s.key === 'T6' ? 'T6 缓放' : s.label;
          ctx.fillText(shortLbl, (sx + ex) / 2, p.y - 8);
        }
      });

      // 2) Horizontal grid & Y axis labels
      ctx.font = '10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'right';
      [0, 1, 2, 3, 4].forEach((amp) => {
        const y = toY(amp);
        ctx.strokeStyle = amp === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, y);
        ctx.lineTo(p.x + p.w, y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(186, 200, 220, 0.72)';
        ctx.fillText(`${amp}A`, p.x - 6, y + 3);
      });

      // 3) Feature highlights (only shown when user inspects or in teach mode after interaction)
      (cd.featureHighlights || []).forEach((fh) => {
        const fx = toX(fh.startSec);
        const fw = Math.max(8, toX(fh.endSec) - fx);
        ctx.fillStyle = 'rgba(255, 82, 82, 0.14)';
        ctx.fillRect(fx, p.y, fw, p.h);
        ctx.strokeStyle = 'rgba(255, 107, 107, 0.72)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.2;
        ctx.strokeRect(fx, p.y + 1, fw, p.h - 2);
        ctx.setLineDash([]);

        ctx.fillStyle = '#ff9c9e';
        ctx.font = '600 10px "Microsoft YaHei", system-ui, sans-serif';
        ctx.textAlign = fw > 96 ? 'center' : 'right';
        const lx = fw > 96 ? fx + fw / 2 : Math.min(p.x + p.w - 4, fx + fw);
        ctx.fillText(fh.label, lx, p.y + 18);
      });

      // 4) Dashed reference benchmark curve
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(235, 242, 255, 0.65)';
      ctx.lineWidth = 1.5;
      cd.timeSec.forEach((t, i) => {
        const x = toX(t);
        const y = toY(cd.referenceCurve[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);

      // 5) Three-phase current traces
      const series = [
        { data: cd.phaseC, color: '#64f0a8', width: 1.5 },
        { data: cd.phaseB, color: '#f5c662', width: 1.7 },
        { data: cd.phaseA, color: '#48d8ff', width: 2.1 }
      ];
      series.forEach(({ data, color, width }) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineJoin = 'round';
        cd.timeSec.forEach((t, i) => {
          const x = toX(t);
          const y = toY(data[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
      });

      // 6) X axis ticks (highlight 6.5s action completion)
      ctx.fillStyle = 'rgba(186, 200, 220, 0.72)';
      ctx.font = '10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center';
      [0, 1, 2, 3, 4, 5, 6, 6.5].forEach((t) => {
        if (t > maxT + 0.01) return;
        const x = toX(t);
        ctx.fillStyle = t === 6.5 ? '#f5c662' : 'rgba(186, 200, 220, 0.72)';
        ctx.fillText(`${t.toFixed(1)}s`, x, p.y + p.h + 15);
      });

      // Vertical marker line at 6.5s action end
      if (maxT >= 6.5) {
        const endX = toX(6.5);
        ctx.strokeStyle = 'rgba(245, 198, 98, 0.45)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(endX, p.y);
        ctx.lineTo(endX, p.y + p.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 7) Playhead synced with 3D ZDJ9 cyclePos
      const px = toX(Math.max(0, Math.min(1, playheadRatio)) * maxT);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, p.y);
      ctx.lineTo(px, p.y + p.h);
      ctx.stroke();

      ctx.fillStyle = '#f5c662';
      ctx.beginPath();
      ctx.arc(px, p.y, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // 8) Hover vertical guide
      if (hoverRatio !== null) {
        const hx = toX(hoverRatio * maxT);
        ctx.strokeStyle = 'rgba(72, 216, 255, 0.45)';
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx, p.y);
        ctx.lineTo(hx, p.y + p.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Plot frame border
    ctx.strokeStyle = 'rgba(72, 216, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
  };

  const clientXToRatio = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    const p = getPlotRect();
    const localX = clientX - rect.left;
    return Math.max(0, Math.min(1, (localX - p.x) / p.w));
  };

  const updateReadout = (ratio) => {
    const s = ratioToSample(ratio);
    if (!s) return;
    const diff = (s.a - s.ref).toFixed(2);
    const sign = Number(diff) >= 0 ? '+' : '';
    const posLabel = ratio < 0.06 ? '定位(D)' : ratio > 0.90 ? '反位(F)' : '搬动中(D→F)';
    readout.textContent = `${posLabel} | ${s.stageLabel} | t=${s.timeSec.toFixed(2)}s/6.5s | A:${s.a.toFixed(2)}A B:${s.b.toFixed(2)}A C:${s.c.toFixed(2)}A | 基准:${s.ref.toFixed(2)}A (${sign}${diff}A)`;
  };

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    canvas.setPointerCapture(e.pointerId);
    const ratio = clientXToRatio(e.clientX);
    playheadRatio = ratio;
    hoverRatio = ratio;
    updateReadout(ratio);
    draw();
    const sample = ratioToSample(ratio);
    callbacks.onScrub?.(ratio, sample);
    callbacks.onInspect?.(sample);
  });

  canvas.addEventListener('pointermove', (e) => {
    const ratio = clientXToRatio(e.clientX);
    hoverRatio = ratio;
    updateReadout(ratio);
    if (isDragging) {
      playheadRatio = ratio;
      callbacks.onScrub?.(ratio, ratioToSample(ratio));
    }
    draw();
  });

  canvas.addEventListener('pointerup', (e) => {
    isDragging = false;
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
  });

  canvas.addEventListener('pointerleave', () => {
    if (!isDragging) {
      hoverRatio = null;
      draw();
    }
  });

  const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
  if (resizeObserver) resizeObserver.observe(canvas);
  setTimeout(resize, 30);

  const syncHeaderBadges = () => {
    const titleEl = header.querySelector('.trn-chart-title');
    if (titleEl) titleEl.textContent = t('三相动作电流曲线（6.5s · T1–T6 阶段）', '3-Phase Action Current Curve (6.5s · T1–T6)');
    const setLeg = (cls, zh, en) => {
      const el = header.querySelector(`.${cls}`);
      if (el) el.innerHTML = `<i></i>${t(zh, en)}`;
    };
    setLeg('trn-leg-a', 'A相', 'Ph A');
    setLeg('trn-leg-b', 'B相', 'Ph B');
    setLeg('trn-leg-c', 'C相', 'Ph C');
    setLeg('trn-leg-ref', '基准曲线', 'Baseline');
    if (scenario?.curveData) {
      const scEn = SCENARIO_EN[scenario.scenarioId];
      dirBadgeEl.textContent = isEn() && scEn ? scEn.directionBadge : (scenario.curveData.directionBadge || '定位(D) → 反位(F)');
      outcomeBadgeEl.textContent = isEn() && scEn ? scEn.outcomeBadge : (scenario.curveData.outcomeBadge || '');
      outcomeBadgeEl.className = `trn-outcome-badge is-${scenario.curveData.outcomeSeverity || 'ok'}`;
    }
    if (!scenario) {
      readout.textContent = t('点击或拖动曲线时间轴，可实时定格 3D 转辙机机械动作瞬间', 'Click or drag the timeline to scrub the 3D switch action in real time');
    }
  };

  return {
    setScenario: (nextScenario) => {
      scenario = nextScenario;
      playheadRatio = 0;
      hoverRatio = null;
      syncHeaderBadges();
      resize();
      if (scenario) updateReadout(0);
    },
    setLang: () => {
      syncHeaderBadges();
      draw();
      if (scenario) updateReadout(playheadRatio);
    },
    setPlayheadRatio: (ratio) => {
      playheadRatio = Math.max(0, Math.min(1, ratio));
      draw();
      updateReadout(playheadRatio);
    },
    getPlayheadRatio: () => playheadRatio,
    exportPngDataUrl: () => {
      draw();
      const out = document.createElement('canvas');
      out.width = 960;
      out.height = 330;
      const octx = out.getContext('2d');
      octx.fillStyle = '#070e19';
      octx.fillRect(0, 0, out.width, out.height);
      if (scenario?.curveData) {
        octx.fillStyle = '#f5c662';
        octx.font = '700 15px "Microsoft YaHei", system-ui, sans-serif';
        octx.fillText(
          `${scenario.curveData.directionBadge || ''}  |  ${scenario.curveData.outcomeBadge || ''}  |  动作周期 6.5s`,
          18,
          24
        );
      }
      octx.drawImage(canvas, 0, 32, out.width, out.height - 32);
      return out.toDataURL('image/png');
    },
    resize,
    dispose: () => {
      if (resizeObserver) resizeObserver.disconnect();
      wrap.remove();
    }
  };
}

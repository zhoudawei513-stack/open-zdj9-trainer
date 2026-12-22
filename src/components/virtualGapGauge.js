import { t } from '../i18n/i18n.js';

/**
 * Interactive Indication Gap Check Gauge overlay for ZDJ9 routine maintenance.
 * Visually distinguishes the 1st traction point (C-machine, 2±0.5 mm, flat red
 * inner wall, NO trailing protector) from the 2nd traction point (D-machine,
 * 4±1.5 mm, gray Wago strip, blue/white zip-tied harnesses, large orange-red
 * 28kN trailing protector cylinder adjacent to the gap).
 */
const BLADE_SIZES_MM = [1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5];

export function createVirtualGapGauge(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-gap-gauge';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="gg-card">
      <div class="gg-head">
        <div class="gg-head-left">
          <span class="gg-title" id="gg-title">📏 缺口检查尺实测 · 第一牵引点 (C机)</span>
          <span class="gg-std" id="gg-std">标准 2±0.5 mm</span>
        </div>
        <button type="button" class="trn-icon-btn" id="gg-close" aria-label="收起缺口检查尺">✕</button>
      </div>

      <div class="gg-switch-row">
        <div class="gg-seg" role="group" aria-label="切换牵引点">
          <button type="button" class="gg-seg-btn is-active" data-gg-machine="C">C机一牵 (2±0.5)</button>
          <button type="button" class="gg-seg-btn" data-gg-machine="D">D机二牵 (4±1.5 · 含挤脱器)</button>
        </div>
        <div class="gg-seg" role="group" aria-label="切换定反位">
          <button type="button" class="gg-seg-btn is-active" data-gg-pos="normal">定位 (D)</button>
          <button type="button" class="gg-seg-btn" data-gg-pos="reverse">反位 (F)</button>
        </div>
      </div>

      <div class="gg-stage" id="gg-stage">
        <svg id="gg-svg" viewBox="0 0 560 218" class="gg-svg" role="img" aria-label="表示缺口微距特写示意"></svg>
        <div class="gg-stage-badge" id="gg-stage-badge">C机 · 无挤脱器</div>
        <div class="gg-pos-tag" id="gg-pos-tag">当前位：定位(D)</div>
      </div>

      <div class="gg-blade-section">
        <div class="gg-blade-head">
          <span>选择插入测片厚度（曲柄缺口检查尺通止片）：</span>
          <strong class="gg-blade-val" id="gg-blade-val">未插入测片</strong>
        </div>
        <div class="gg-blade-grid" id="gg-blade-grid"></div>
      </div>

      <div class="gg-status" id="gg-status">请点击上方测片规格试插缺口，感受“轻松插入 / 恰可贴合 / 卡滞阻挡”后确认实测缺口数值。</div>

      <div class="gg-actions">
        <button type="button" class="trn-mini-btn" id="gg-btn-snap">⌖ 贴合匹配片</button>
        <button type="button" class="trn-btn trn-btn-primary" id="gg-btn-confirm">✓ 确认实测缺口读数</button>
        <button type="button" class="trn-mini-btn" id="gg-btn-exit">↩ 返回总览视角</button>
      </div>
      <button type="button" class="trn-btn trn-btn-primary trn-btn-block" id="gg-btn-adjust" hidden style="margin-top:2px">
        🔧 执行四步缺口调整 +“3来回→2/4mm→2来回”复核闭环
      </button>
    </div>
  `;
  container.appendChild(wrap);

  const titleEl = wrap.querySelector('#gg-title');
  const stdEl = wrap.querySelector('#gg-std');
  const svgEl = wrap.querySelector('#gg-svg');
  const stageBadge = wrap.querySelector('#gg-stage-badge');
  const posTag = wrap.querySelector('#gg-pos-tag');
  const bladeGrid = wrap.querySelector('#gg-blade-grid');
  const bladeVal = wrap.querySelector('#gg-blade-val');
  const statusEl = wrap.querySelector('#gg-status');
  const btnAdjust = wrap.querySelector('#gg-btn-adjust');

  // Build thickness blade selector buttons once
  bladeGrid.innerHTML = BLADE_SIZES_MM.map((mm) => (
    `<button type="button" class="gg-blade-btn" data-gg-blade="${mm.toFixed(1)}">${mm.toFixed(1)}mm</button>`
  )).join('');

  let machine = 'C';
  let position = 'normal';
  let gaps = {
    C: { normalMm: 2.0, reverseMm: 2.0 },
    D: { normalMm: 4.0, reverseMm: 4.0 }
  };
  let needsAdjustC = false;
  let blindCardMode = false;
  let selectedBladeMm = null;

  const getActualGapMm = () => {
    const pair = gaps[machine];
    return position === 'reverse' ? pair.reverseMm : pair.normalMm;
  };

  const getStandardText = () => (machine === 'D' ? '4±1.5 mm' : '2±0.5 mm');
  const isGapInSpec = (mm) => (machine === 'D' ? mm >= 2.5 && mm <= 5.5 : mm >= 1.5 && mm <= 2.5);

  const evaluateBladeFit = (bladeMm, actualMm) => {
    const diff = bladeMm - actualMm;
    if (diff < -0.25) return { code: 'loose', label: '轻松插入（偏松，缺口大于测片）' };
    if (Math.abs(diff) <= 0.25) return { code: 'fit', label: `恰可插入·微阻力贴合（实测约 ${actualMm.toFixed(1)} mm）` };
    return { code: 'blocked', label: '卡滞无法插入（缺口小于测片）' };
  };

  const buildCoilSpringSvg = (xStart, yTop, height, coils, coilW) => {
    const dy = height / coils;
    const parts = [];
    for (let i = 0; i < coils; i++) {
      const y = yTop + i * dy;
      parts.push(
        `<ellipse cx="${xStart + coilW / 2}" cy="${(y + dy * 0.48).toFixed(1)}" rx="${(coilW * 0.5).toFixed(1)}" ry="${(dy * 0.32).toFixed(1)}" fill="none" stroke="#0d1014" stroke-width="5.2" />` +
        `<path d="M ${xStart + 3} ${(y + dy * 0.34).toFixed(1)} Q ${xStart + coilW * 0.5} ${(y + dy * 0.08).toFixed(1)} ${xStart + coilW - 3} ${(y + dy * 0.36).toFixed(1)}" fill="none" stroke="#47505c" stroke-width="1.6" stroke-linecap="round" />`
      );
    }
    return parts.join('');
  };

  const renderMacroSvg = () => {
    const isD = machine === 'D';
    const actualMm = getActualGapMm();
    // Map mm into clear SVG vertical milled notch height (px)
    const gapPx = Math.max(8, Math.min(46, actualMm * 7.8));
    const notchTopY = 58;
    const upperRodBottomY = notchTopY + gapPx;

    // Blade insertion graphic (dog-leg black handle + polished steel tip)
    let bladeSvg = '';
    if (selectedBladeMm != null) {
      const fit = evaluateBladeFit(selectedBladeMm, actualMm);
      const tipH = Math.max(4, Math.min(38, selectedBladeMm * 6.8));
      const tipY = notchTopY + (gapPx - tipH) / 2;
      const tipX = fit.code === 'blocked' ? (isD ? 168 : 132) : (isD ? 214 : 182);
      const tipColor = fit.code === 'fit' ? '#38bdf8' : fit.code === 'blocked' ? '#ef4444' : '#cbd5e1';
      bladeSvg = `
        <g class="gg-blade-graphic">
          <line x1="${tipX - 88}" y1="${tipY + tipH / 2 - 26}" x2="${tipX - 18}" y2="${tipY + tipH / 2}" stroke="#14181f" stroke-width="9" stroke-linecap="round"/>
          <line x1="${tipX - 18}" y1="${tipY + tipH / 2}" x2="${tipX + 6}" y2="${tipY + tipH / 2}" stroke="#14181f" stroke-width="7.5" stroke-linecap="round"/>
          <rect x="${tipX}" y="${Math.max(notchTopY - 2, tipY)}" width="${fit.code === 'blocked' ? 32 : 52}" height="${tipH}" rx="1.5" fill="${tipColor}" stroke="#f8fafc" stroke-width="1.2"/>
          <text x="${tipX + (fit.code === 'blocked' ? 16 : 26)}" y="${tipY + tipH / 2 + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0f172a">${selectedBladeMm.toFixed(1)}</text>
        </g>
      `;
    }

    if (isD) {
      // D-machine (2nd traction, Photo 3): Wago grey terminal strip far left,
      // black helical spring, wider dual indication rod gap, LARGE orange-red
      // 28kN trailing protector cylinder on the right, blue/white zip-tied harnesses!
      const wagoBlocks = [];
      for (let i = 0; i < 8; i++) {
        const wy = 46 + i * 19;
        wagoBlocks.push(
          `<rect x="18" y="${wy}" width="32" height="17" rx="2" fill="#9ea6b0" stroke="#475569" stroke-width="1"/>` +
          `<circle cx="32" cy="${wy + 8.5}" r="4.2" fill="#334155"/>` +
          `<circle cx="42" cy="${wy + 8.5}" r="3.0" fill="#e2e8f0"/>`
        );
      }

      svgEl.innerHTML = `
        <defs>
          <linearGradient id="ggMetalPlateD" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#8d8b74"/>
            <stop offset="55%" stop-color="#a2a08a"/>
            <stop offset="100%" stop-color="#6b6956"/>
          </linearGradient>
          <linearGradient id="ggRodSteelD" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#6b7280"/>
            <stop offset="50%" stop-color="#d5dde6"/>
            <stop offset="100%" stop-color="#7c8594"/>
          </linearGradient>
          <linearGradient id="ggTrailCyl" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#9e2416"/>
            <stop offset="35%" stop-color="#e33e24"/>
            <stop offset="78%" stop-color="#c9301a"/>
            <stop offset="100%" stop-color="#7a1b10"/>
          </linearGradient>
          <radialGradient id="ggBrassCap" cx="40%" cy="38%" r="60%">
            <stop offset="0%" stop-color="#f3df91"/>
            <stop offset="65%" stop-color="#c89e42"/>
            <stop offset="100%" stop-color="#8c6922"/>
          </radialGradient>
        </defs>
        <rect width="560" height="218" fill="url(#ggMetalPlateD)"/>
        <!-- Top dark red housing lip -->
        <rect x="0" y="0" width="560" height="58" fill="#6d2219"/>
        <path d="M 190 58 L 350 58 L 336 74 L 288 74 L 278 58 Z" fill="#8b2b1e"/>
        <!-- Far left: Gray Wago spring-clamp terminal row -->
        <rect x="12" y="42" width="44" height="162" rx="3" fill="#4b5563"/>
        ${wagoBlocks.join('')}
        <!-- Left-center: Black helical coil spring -->
        ${buildCoilSpringSvg(74, 34, 174, 12, 46)}
        <!-- Dual machined steel indication rods (wide gap!) -->
        <rect x="166" y="44" width="60" height="16" fill="#3a332a"/>
        <!-- Recessed notch cavity with subtle brass highlight -->
        <rect x="192" y="${notchTopY}" width="72" height="${gapPx}" fill="#14110f"/>
        <rect x="198" y="${notchTopY + 1}" width="18" height="${Math.max(4, gapPx * 0.45)}" fill="#a39742" opacity="0.55"/>
        <!-- Left thin rod + main dual rod -->
        <rect x="172" y="${upperRodBottomY - 6}" width="32" height="${218 - upperRodBottomY + 6}" fill="url(#ggRodSteelD)" stroke="#272d36" stroke-width="1"/>
        <rect x="206" y="${upperRodBottomY}" width="54" height="${218 - upperRodBottomY}" fill="url(#ggRodSteelD)" stroke="#272d36" stroke-width="1"/>
        <!-- Center machined steel guide channel -->
        <rect x="260" y="58" width="90" height="160" fill="#8b8875" opacity="0.45"/>
        <!-- RIGHT: HUGE unmistakable orange-red 28kN Trailing Protector Cylinder -->
        <rect x="352" y="22" width="22" height="170" fill="#842014"/>
        <rect x="344" y="138" width="18" height="24" rx="2" fill="#2c333c" stroke="#11151b" stroke-width="1"/>
        <ellipse cx="478" cy="112" rx="116" ry="120" fill="url(#ggTrailCyl)" stroke="#61140c" stroke-width="3"/>
        <ellipse cx="496" cy="96" rx="82" ry="86" fill="url(#ggBrassCap)" stroke="#6e5116" stroke-width="2.5"/>
        <text x="488" y="92" text-anchor="middle" font-size="14" font-weight="900" fill="#3a2804">28 kN</text>
        <text x="488" y="112" text-anchor="middle" font-size="13" font-weight="800" fill="#3a2804">挤脱器</text>
        <!-- Gap inspection red ring -->
        <circle cx="222" cy="${notchTopY + gapPx * 0.5}" r="36" fill="none" stroke="#ef4444" stroke-width="2.6"/>
        <!-- Top & Bottom blue/white zip-tied wire harnesses -->
        <g opacity="0.96">
          <path d="M 0 18 Q 220 34 520 6" fill="none" stroke="#3b82f6" stroke-width="6"/>
          <path d="M 0 24 Q 220 40 520 12" fill="none" stroke="#f8fafc" stroke-width="4"/>
          <path d="M 0 14 Q 220 30 520 2" fill="none" stroke="#60a5fa" stroke-width="4"/>
          <rect x="112" y="16" width="10" height="20" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <rect x="206" y="21" width="10" height="20" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <rect x="310" y="18" width="10" height="20" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <rect x="412" y="10" width="10" height="20" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <!-- Bottom harness -->
          <path d="M 0 198 Q 220 182 560 202" fill="none" stroke="#2563eb" stroke-width="6.5"/>
          <path d="M 0 205 Q 220 189 560 209" fill="none" stroke="#fef08a" stroke-width="3.6"/>
          <path d="M 0 193 Q 220 177 560 197" fill="none" stroke="#e2e8f0" stroke-width="3.5"/>
          <rect x="128" y="180" width="10" height="22" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <rect x="292" y="176" width="10" height="22" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
          <rect x="448" y="184" width="10" height="22" rx="2" fill="#e7e5e4" stroke="#78716c" stroke-width="0.8"/>
        </g>
        <!-- Crisp gap width callout (dark pill, clear of inserted blade & red ring) -->
        <rect x="272" y="${Math.max(66, notchTopY + gapPx * 0.5 - 10)}" width="78" height="20" rx="5" fill="rgba(15,23,42,0.88)" stroke="#fef08a" stroke-width="0.9"/>
        <text x="311" y="${Math.max(80, notchTopY + gapPx * 0.5 + 4)}" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="800" fill="#fef08a">≈ ${blindCardMode ? '?.?' : actualMm.toFixed(1)} mm</text>
        ${bladeSvg}
      `;
    } else {
      // C-machine (1st traction, Photo 2): Thick black helical coil spring left,
      // dual machined steel indication rods with narrow 2±0.5mm gap notch,
      // metallic oil-brushed center plate, flat brownish-red cast-iron housing
      // inner wall on RIGHT (NO trailing protector!).
      svgEl.innerHTML = `
        <defs>
          <linearGradient id="ggMetalPlateC" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#9e9c80"/>
            <stop offset="50%" stop-color="#c2c2b2"/>
            <stop offset="100%" stop-color="#7c7b63"/>
          </linearGradient>
          <linearGradient id="ggRodSteelC" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#646d7a"/>
            <stop offset="48%" stop-color="#d9e1ea"/>
            <stop offset="100%" stop-color="#7a8492"/>
          </linearGradient>
          <linearGradient id="ggRedWallC" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#983024"/>
            <stop offset="40%" stop-color="#b03a2c"/>
            <stop offset="100%" stop-color="#6f2018"/>
          </linearGradient>
        </defs>
        <rect width="560" height="218" fill="url(#ggMetalPlateC)"/>
        <!-- Top dark oxide-red cast-iron recess wall -->
        <rect x="0" y="0" width="560" height="58" fill="#6f2119"/>
        <rect x="190" y="28" width="160" height="30" fill="#8b2b20"/>
        <!-- Subtle top white/blue wire edge like photo -->
        <rect x="0" y="0" width="560" height="10" fill="#cbd5e1" opacity="0.5"/>
        <!-- Leftmost vertical housing edge strip -->
        <rect x="0" y="0" width="38" height="218" fill="#bdb8b0"/>
        <!-- Black helical coil spring (left side) -->
        ${buildCoilSpringSvg(52, 8, 208, 12, 68)}
        <!-- Dual machined steel indication rods (left narrow bar + center recess) -->
        <rect x="150" y="58" width="70" height="${gapPx}" fill="#141210"/>
        <rect x="150" y="${notchTopY + 1}" width="20" height="${Math.max(4, gapPx * 0.4)}" fill="#8f8334" opacity="0.45"/>
        <rect x="150" y="${upperRodBottomY}" width="66" height="${218 - upperRodBottomY}" fill="url(#ggRodSteelC)" stroke="#2f3640" stroke-width="1"/>
        <!-- Machined olive-metal middle baseplate with realistic oil sheen -->
        <circle cx="316" cy="148" r="14" fill="#d1d5db" opacity="0.45"/>
        <circle cx="319" cy="145" r="5" fill="#f8fafc" opacity="0.72"/>
        <!-- Right steel guide rail flanking flat oxide-red inner wall -->
        <rect x="374" y="64" width="60" height="154" fill="url(#ggRodSteelC)" stroke="#2f3640" stroke-width="1"/>
        <path d="M 374 64 L 402 48 L 434 64 Z" fill="#9ea6b2" stroke="#374151" stroke-width="1"/>
        <!-- RIGHT: Flat oxide-red cast-iron inner housing wall (NO trailing protector!) -->
        <rect x="434" y="0" width="126" height="218" fill="url(#ggRedWallC)" stroke="#5b1811" stroke-width="2"/>
        <line x1="454" y1="0" x2="454" y2="218" stroke="#6f2119" stroke-width="4" opacity="0.65"/>
        <text x="498" y="106" text-anchor="middle" font-size="13" font-weight="800" fill="#fde68a">平整红漆内壁</text>
        <text x="498" y="128" text-anchor="middle" font-size="11.5" font-weight="700" fill="#fecaca">（无挤脱器）</text>
        <!-- Gap inspection red ring -->
        <circle cx="182" cy="${notchTopY + gapPx * 0.5}" r="34" fill="none" stroke="#ef4444" stroke-width="2.6"/>
        <!-- Crisp gap width callout (dark pill, clear of inserted blade & red ring) -->
        <rect x="248" y="${Math.max(64, notchTopY + gapPx * 0.5 - 10)}" width="86" height="20" rx="5" fill="rgba(15,23,42,0.88)" stroke="#fef08a" stroke-width="0.9"/>
        <text x="291" y="${Math.max(78, notchTopY + gapPx * 0.5 + 4)}" text-anchor="middle" font-family="Consolas, monospace" font-size="10.5" font-weight="800" fill="#fef08a">缺口 ≈ ${blindCardMode ? '?.?' : actualMm.toFixed(1)}mm</text>
        ${bladeSvg}
      `;
    }
  };

  const syncHeaderAndToggles = () => {
    const isD = machine === 'D';
    titleEl.textContent = `📏 缺口检查尺实测 · ${isD ? '第二牵引点 (D机)' : '第一牵引点 (C机)'}`;
    stdEl.textContent = blindCardMode ? '盲操考核（已隐藏标准）' : `标准 ${getStandardText()}`;
    stageBadge.textContent = isD ? 'D机 · 右侧含 28kN 挤脱器 + 灰 Wago + 蓝白线束' : 'C机 · 右侧平整红壁（无挤脱器）';
    stageBadge.className = `gg-stage-badge ${isD ? 'is-d' : 'is-c'}`;
    posTag.textContent = `当前位：${position === 'reverse' ? '反位(F)' : '定位(D)'}`;
    wrap.querySelectorAll('[data-gg-machine]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.ggMachine === machine);
    });
    wrap.querySelectorAll('[data-gg-pos]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.ggPos === position);
    });
    wrap.querySelectorAll('[data-gg-blade]').forEach((b) => {
      b.classList.toggle('is-active', selectedBladeMm != null && Math.abs(Number(b.dataset.ggBlade) - selectedBladeMm) < 0.05);
    });
    const showAdjust = !isD && needsAdjustC && position === 'reverse' && !isGapInSpec(gaps.C.reverseMm);
    btnAdjust.hidden = !showAdjust;
  };

  const selectBlade = (mm) => {
    selectedBladeMm = Number(mm);
    const actualMm = getActualGapMm();
    const fit = evaluateBladeFit(selectedBladeMm, actualMm);
    bladeVal.textContent = `${selectedBladeMm.toFixed(1)} mm`;
    statusEl.className = `gg-status ${fit.code === 'fit' ? 'is-ok' : fit.code === 'blocked' ? 'is-bad' : 'is-warn'}`;
    statusEl.textContent = `${selectedBladeMm.toFixed(1)} mm 测片：${fit.label}`;
    syncHeaderAndToggles();
    renderMacroSvg();
  };

  bladeGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-gg-blade]');
    if (!btn) return;
    selectBlade(Number(btn.dataset.ggBlade));
  });

  wrap.querySelectorAll('[data-gg-machine]').forEach((b) => {
    b.addEventListener('click', () => {
      const next = b.dataset.ggMachine === 'D' ? 'D' : 'C';
      if (next === machine) return;
      machine = next;
      selectedBladeMm = null;
      bladeVal.textContent = '未插入测片';
      statusEl.className = 'gg-status';
      statusEl.textContent = `已切换至 ${machine === 'D' ? '第二牵引点 (D机 · 标准 4±1.5 mm · 含 28kN 挤脱器)' : '第一牵引点 (C机 · 标准 2±0.5 mm · 无挤脱器)'}，请选择测片试插。`;
      syncHeaderAndToggles();
      renderMacroSvg();
      callbacks.onSwitchMachine?.(machine);
    });
  });

  wrap.querySelectorAll('[data-gg-pos]').forEach((b) => {
    b.addEventListener('click', () => {
      position = b.dataset.ggPos === 'reverse' ? 'reverse' : 'normal';
      selectedBladeMm = null;
      bladeVal.textContent = '未插入测片';
      statusEl.className = 'gg-status';
      statusEl.textContent = `已操动至${position === 'reverse' ? '反位(F)' : '定位(D)'}，请选择测片试插当前位表示缺口。`;
      syncHeaderAndToggles();
      renderMacroSvg();
      callbacks.onSwitchPosition?.(position);
    });
  });

  wrap.querySelector('#gg-btn-snap').addEventListener('click', () => {
    const actualMm = getActualGapMm();
    // Snap to closest 0.5mm blade size
    const closest = BLADE_SIZES_MM.reduce((best, cur) => (
      Math.abs(cur - actualMm) < Math.abs(best - actualMm) ? cur : best
    ), BLADE_SIZES_MM[0]);
    selectBlade(closest);
  });

  wrap.querySelector('#gg-btn-confirm').addEventListener('click', () => {
    const actualMm = getActualGapMm();
    const measuredMm = selectedBladeMm != null ? selectedBladeMm : null;
    if (measuredMm == null) {
      statusEl.className = 'gg-status is-warn';
      statusEl.textContent = '⚠ 请先点击上方测片规格（或【⌖ 贴合匹配片】）试插缺口后再确认读数！';
      return;
    }
    const diff = Math.abs(measuredMm - actualMm);
    if (diff > 0.35) {
      statusEl.className = 'gg-status is-warn';
      statusEl.textContent = `⚠ 所选测片 ${measuredMm.toFixed(1)} mm 与实际缺口偏差过大（请换用能“恰可微阻力插入”的测片）。`;
      callbacks.onConfirmReading?.({ machine, position, measuredMm, ok: false, inSpec: isGapInSpec(actualMm) });
      return;
    }
    const inSpec = isGapInSpec(actualMm);
    statusEl.className = `gg-status ${inSpec ? 'is-ok' : 'is-bad'}`;
    statusEl.textContent = inSpec
      ? `✓ 确认 ${machine}机 ${position === 'reverse' ? '反位(F)' : '定位(D)'} 实测缺口 ${actualMm.toFixed(1)} mm，符合标准（${getStandardText()}）！`
      : `⚠ 确认 ${machine}机 ${position === 'reverse' ? '反位(F)' : '定位(D)'} 实测缺口 ${actualMm.toFixed(1)} mm，超出标准（${getStandardText()}）！请执行四步调整闭环。`;
    callbacks.onConfirmReading?.({ machine, position, measuredMm: actualMm, ok: true, inSpec });
    syncHeaderAndToggles();
    renderMacroSvg();
  });

  btnAdjust.addEventListener('click', () => {
    gaps.C.reverseMm = 2.0;
    needsAdjustC = false;
    selectedBladeMm = 2.0;
    bladeVal.textContent = '2.0 mm';
    statusEl.className = 'gg-status is-ok';
    statusEl.textContent = '✓ 四步调整与复核闭环完成：定位 2.0 mm / 反位 2.0 mm（①松螺母→②贴合有/无扣轴套→③紧固→④3来回→2/4mm→2来回无跑偏）！';
    syncHeaderAndToggles();
    renderMacroSvg();
    callbacks.onAdjustGapClosure?.();
  });

  const handleExit = () => {
    wrap.hidden = true;
    callbacks.onExit?.();
  };
  wrap.querySelector('#gg-btn-exit').addEventListener('click', handleExit);
  wrap.querySelector('#gg-close').addEventListener('click', handleExit);

  return {
    setLang: () => {
      const setT = (sel, zh, en) => { const el = wrap.querySelector(sel); if (el) el.textContent = t(zh, en); };
      titleEl.textContent = machine === 'D'
        ? t('📏 缺口检查尺实测 · 第二牵引点 (D机)', '📏 Gap Gauge · 2nd Traction (D-Mach)')
        : t('📏 缺口检查尺实测 · 第一牵引点 (C机)', '📏 Gap Gauge · 1st Traction (C-Mach)');
      setT('[data-gg-machine="C"]', 'C机一牵 (2±0.5)', 'C-Mach 1st (2±0.5)');
      setT('[data-gg-machine="D"]', 'D机二牵 (4±1.5 · 含挤脱器)', 'D-Mach 2nd (4±1.5 · Protector)');
      setT('[data-gg-pos="normal"]', '定位 (D)', 'Normal (D)');
      setT('[data-gg-pos="reverse"]', '反位 (F)', 'Reverse (F)');
      setT('#gg-btn-snap', '⌖ 贴合匹配片', '⌖ Snap Blade');
      setT('#gg-btn-confirm', '✓ 确认实测缺口读数', '✓ Confirm Gap');
      setT('#gg-btn-exit', '↩ 返回总览视角', '↩ Overview');
      if (btnAdjust) btnAdjust.textContent = t('🔧 执行四步缺口调整 +“3来回→2/4mm→2来回”复核闭环', '🔧 Run 4-Step Gap Adjustment + Re-Check Closure');
    },
    open: ({
      targetMachine = 'C',
      targetPos = 'normal',
      cNormalMm = 2.0,
      cReverseMm = 2.0,
      dNormalMm = 4.0,
      dReverseMm = 4.0,
      needsAdjust = false,
      blindMode = false
    } = {}) => {
      machine = targetMachine === 'D' ? 'D' : 'C';
      position = targetPos === 'reverse' ? 'reverse' : 'normal';
      gaps = {
        C: { normalMm: Number(cNormalMm), reverseMm: Number(cReverseMm) },
        D: { normalMm: Number(dNormalMm), reverseMm: Number(dReverseMm) }
      };
      needsAdjustC = Boolean(needsAdjust);
      blindCardMode = Boolean(blindMode);
      selectedBladeMm = null;
      bladeVal.textContent = '未插入测片';
      wrap.hidden = false;
      statusEl.className = 'gg-status';
      statusEl.textContent = `已切至${machine === 'D' ? '第二牵引点 (D机 · 标准 4±1.5 mm)' : '第一牵引点 (C机 · 标准 2±0.5 mm)'}缺口微距视角：请选择测片试插缺口后点击【确认实测缺口读数】。`;
      syncHeaderAndToggles();
      renderMacroSvg();
    },
    setBlindMode: (on) => {
      blindCardMode = Boolean(on);
      if (!wrap.hidden) {
        syncHeaderAndToggles();
        renderMacroSvg();
      }
    },
    hide: () => { wrap.hidden = true; },
    isVisible: () => !wrap.hidden,
    getState: () => ({ machine, position, actualGapMm: getActualGapMm(), selectedBladeMm })
  };
}

import { t } from '../i18n/i18n.js';

/**
 * Interactive macro 300mm stainless-steel ruler overlay for manually measuring
 * ZDJ9 1st traction (C-machine, 160±3 mm) and 2nd traction (D-machine, 70±3 mm)
 * opening stroke between stock rail inner edge (0 mm) and open switch blade.
 */
export function createVirtualSteelRuler(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-steel-ruler';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="sr-card">
      <div class="sr-head">
        <div>
          <span class="sr-title" id="sr-title">📐 300mm 钢直尺实测开程 · 第一牵引点 (C机)</span>
          <span class="sr-std" id="sr-std">标准 160±3 mm</span>
        </div>
        <button type="button" class="trn-icon-btn" id="sr-close" aria-label="收起钢直尺">✕</button>
      </div>

      <div class="sr-stage">
        <div class="sr-edge-label sr-edge-left">基本轨内缘 (0mm)</div>
        <div class="sr-edge-label sr-edge-right" id="sr-blade-label" style="left:80%">尖轨作用边</div>
        <div class="sr-rail-block"></div>
        <div class="sr-blade-block" id="sr-blade-block" style="left:80%"></div>
        <div class="sr-ruler-strip" id="sr-ruler-strip">
          <div class="sr-ticks" id="sr-ticks"></div>
          <div class="sr-cursor" id="sr-cursor" style="left:40%">
            <span class="sr-cursor-flag" id="sr-cursor-flag">80 mm</span>
          </div>
        </div>
      </div>

      <div class="sr-controls">
        <span class="sr-readout-lbl">滑动游标对准尖轨边缘：</span>
        <input type="range" id="sr-slider" min="0" max="200" step="1" value="80" aria-label="钢直尺毫米读数游标" />
        <strong class="sr-read-val" id="sr-read-val">80 mm</strong>
      </div>

      <div class="sr-status" id="sr-status">已切换至近景俯视视角：请将红色准线对准右侧黄色尖轨作用边内缘后点击确认。</div>

      <div class="sr-actions">
        <button type="button" class="trn-mini-btn" id="sr-btn-snap">⌖ 对准尖轨边缘</button>
        <button type="button" class="trn-btn trn-btn-primary" id="sr-btn-confirm">✓ 确认开程读数</button>
        <button type="button" class="trn-mini-btn" id="sr-btn-exit">↩ 返回总览视角</button>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const titleEl = wrap.querySelector('#sr-title');
  const stdEl = wrap.querySelector('#sr-std');
  const bladeBlock = wrap.querySelector('#sr-blade-block');
  const bladeLabel = wrap.querySelector('#sr-blade-label');
  const ticksEl = wrap.querySelector('#sr-ticks');
  const cursorEl = wrap.querySelector('#sr-cursor');
  const cursorFlag = wrap.querySelector('#sr-cursor-flag');
  const slider = wrap.querySelector('#sr-slider');
  const readVal = wrap.querySelector('#sr-read-val');
  const statusEl = wrap.querySelector('#sr-status');

  // Build engraved 0-200 mm ticks once
  const tickParts = [];
  for (let mm = 0; mm <= 200; mm += 5) {
    const pct = (mm / 200) * 100;
    const isMajor = mm % 20 === 0;
    const is10 = mm % 10 === 0;
    tickParts.push(
      `<i class="sr-tick ${isMajor ? 'is-major' : is10 ? 'is-mid' : ''}" style="left:${pct}%"></i>` +
      (isMajor ? `<b class="sr-tick-num" style="left:${pct}%">${mm}</b>` : '')
    );
  }
  ticksEl.innerHTML = tickParts.join('');

  let activeMachine = 'C';
  let trueStrokeMm = 160;
  let stdText = '160±3 mm';

  const setCursorMm = (mm) => {
    const v = Math.max(0, Math.min(200, Math.round(mm)));
    slider.value = String(v);
    const pct = (v / 200) * 100;
    cursorEl.style.left = `${pct}%`;
    cursorFlag.textContent = `${v} mm`;
    readVal.textContent = `${v} mm`;
  };

  slider.addEventListener('input', () => setCursorMm(Number(slider.value)));

  wrap.querySelector('#sr-btn-snap').addEventListener('click', () => {
    setCursorMm(trueStrokeMm);
    statusEl.className = 'sr-status';
    statusEl.textContent = `已将红色准线对准尖轨作用边（${trueStrokeMm} mm），请点击【确认开程读数】。`;
  });

  wrap.querySelector('#sr-btn-confirm').addEventListener('click', () => {
    const measuredMm = Number(slider.value);
    const diff = Math.abs(measuredMm - trueStrokeMm);
    if (diff > 2) {
      statusEl.className = 'sr-status is-warn';
      statusEl.textContent = `⚠ 读数 ${measuredMm} mm 与实际尖轨边缘偏差 ${diff} mm！请重新将红色准线对准尖轨作用边后再确认。`;
      callbacks.onConfirm?.({ machine: activeMachine, measuredMm, ok: false });
      return;
    }
    statusEl.className = 'sr-status is-ok';
    statusEl.textContent = `✓ 实测${activeMachine === 'D' ? '二牵(D机)' : '一牵(C机)'}开程 ${measuredMm} mm，符合标准（${stdText}）！`;
    callbacks.onConfirm?.({ machine: activeMachine, measuredMm, ok: true });
  });

  const handleExit = () => {
    wrap.hidden = true;
    callbacks.onExit?.();
  };
  wrap.querySelector('#sr-btn-exit').addEventListener('click', handleExit);
  wrap.querySelector('#sr-close').addEventListener('click', handleExit);

  return {
    setLang: () => {
      const setT = (sel, zh, en) => { const el = wrap.querySelector(sel); if (el) el.textContent = t(zh, en); };
      titleEl.textContent = activeMachine === 'D'
        ? t('📐 300mm 钢直尺实测开程 · 第二牵引点 (D机)', '📐 300mm Steel Ruler · 2nd Traction (D-Mach)')
        : t('📐 300mm 钢直尺实测开程 · 第一牵引点 (C机)', '📐 300mm Steel Ruler · 1st Traction (C-Mach)');
      setT('#sr-btn-snap', '⌖ 对准尖轨边缘', '⌖ Snap to Blade');
      setT('#sr-btn-confirm', '✓ 确认开程读数', '✓ Confirm Reading');
      setT('#sr-btn-exit', '↩ 返回总览视角', '↩ Overview');
    },
    open: ({ machine = 'C', strokeMm = 160, standard = '160±3 mm', blindMode = false } = {}) => {
      activeMachine = machine === 'D' ? 'D' : 'C';
      trueStrokeMm = Number(strokeMm);
      stdText = standard;
      wrap.hidden = false;
      titleEl.textContent = `📐 300mm 钢直尺实测开程 · ${activeMachine === 'D' ? '第二牵引点 (D机)' : '第一牵引点 (C机)'}`;
      stdEl.textContent = blindMode ? '盲测模式（已隐藏标准）' : `标准 ${stdText}`;
      const bladePct = Math.max(10, Math.min(96, (trueStrokeMm / 200) * 100));
      bladeBlock.style.left = `${bladePct}%`;
      bladeLabel.style.left = `${bladePct}%`;
      setCursorMm(activeMachine === 'D' ? 30 : 80);
      statusEl.className = 'sr-status';
      statusEl.textContent = '已切换至近景俯视视角：请将红色准线对准右侧尖轨作用边内缘读取开程毫米数。';
    },
    hide: () => { wrap.hidden = true; },
    isVisible: () => !wrap.hidden,
    getValue: () => Number(slider.value)
  };
}

import { isEn, t } from '../i18n/i18n.js';

/**
 * Virtual 287C True-RMS digital multimeter overlay with 6 selectable ranges:
 * OFF | V~ (AC V) | V= (DC V) | Ohm | Continuity | Diode
 */

const RANGES = [
  { id: 'off', label: 'OFF', name: '关机' },
  { id: 'v_ac', label: 'V~', name: '交流电压' },
  { id: 'v_dc', label: 'V⎓', name: '直流电压' },
  { id: 'ohm', label: 'Ω', name: '电阻' },
  { id: 'cont', label: '🔊', name: '通断' },
  { id: 'diode', label: '→|+', name: '二极管' }
];

export function createVirtual287CMeter(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-meter-287c';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="m287-bezel">
      <div class="m287-head">
        <div>
          <span class="m287-brand">287C</span>
          <span class="m287-sub">TRUE RMS</span>
        </div>
        <div class="m287-head-right">
          <span class="m287-pwr is-live" id="m287-pwr-badge">⚡ 带电</span>
          <button type="button" class="trn-icon-btn" id="m287-close" aria-label="收起 287C 仪表">✕</button>
        </div>
      </div>

      <div class="m287-lcd" id="m287-lcd">
        <div class="m287-lcd-top">
          <span id="m287-range-name">OFF · 关机</span>
          <span id="m287-point-tag">未搭接测点</span>
        </div>
        <div class="m287-lcd-val" id="m287-val">----</div>
        <div class="m287-lcd-hint" id="m287-hint">请选择档位后点击 3D 电气测点测量</div>
      </div>

      <div class="m287-dial" role="radiogroup" aria-label="287C 档位旋钮">
        ${RANGES.map(
          (r) => `<button type="button" class="m287-range-btn ${r.id === 'off' ? 'is-active' : ''}" data-range="${r.id}" title="${r.name}">${r.label}</button>`
        ).join('')}
      </div>

      <div class="m287-ports">
        <span>V Ω →|+</span>
        <span class="m287-com">COM</span>
        <span class="m287-jack-note">红/黑表笔已接入</span>
      </div>
    </div>
  `;
  container.appendChild(wrap);

  const lcd = wrap.querySelector('#m287-lcd');
  const pwrBadge = wrap.querySelector('#m287-pwr-badge');
  const rangeNameEl = wrap.querySelector('#m287-range-name');
  const pointTagEl = wrap.querySelector('#m287-point-tag');
  const valEl = wrap.querySelector('#m287-val');
  const hintEl = wrap.querySelector('#m287-hint');
  const closeBtn = wrap.querySelector('#m287-close');

  let currentRange = 'off';
  let lastPowerLive = true;

  const RANGE_EN = { off: 'Power Off', v_ac: 'AC Voltage', v_dc: 'DC Voltage', ohm: 'Resistance', cont: 'Continuity', diode: 'Diode' };

  const setRangeUI = (rangeId) => {
    currentRange = rangeId;
    const spec = RANGES.find((r) => r.id === rangeId) || RANGES[0];
    rangeNameEl.textContent = `${spec.label} · ${isEn() ? RANGE_EN[spec.id] : spec.name}`;
    wrap.querySelectorAll('.m287-range-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.range === rangeId);
    });
    if (rangeId === 'off') {
      lcd.className = 'm287-lcd';
      valEl.textContent = '----';
      pointTagEl.textContent = t('关机', 'OFF');
      hintEl.textContent = t('旋至 V~/V⎓ 测电压，断电后可测 Ω/🔊/→|+', 'Select V~/V⎓ for voltage; cut power for Ω/🔊/→|+');
    }
  };

  wrap.querySelectorAll('.m287-range-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setRangeUI(btn.dataset.range);
      callbacks.onRangeChange?.(btn.dataset.range);
    });
  });

  closeBtn.addEventListener('click', () => {
    wrap.hidden = true;
    callbacks.onClose?.();
  });

  return {
    setLang: () => {
      setRangeUI(currentRange);
      pwrBadge.textContent = lastPowerLive ? t('⚡ 带电', '⚡ LIVE') : t('🔒 已断电', '🔒 OFF');
      const jn = wrap.querySelector('.m287-jack-note');
      if (jn) jn.textContent = t('红/黑表笔已接入', 'Probes connected');
    },
    show: () => { wrap.hidden = false; },
    hide: () => { wrap.hidden = true; },
    isVisible: () => !wrap.hidden,
    setRange: (r) => setRangeUI(r),
    getRange: () => currentRange,
    setPowerState: (isLive) => {
      lastPowerLive = Boolean(isLive);
      pwrBadge.textContent = isLive ? t('⚡ 带电', '⚡ LIVE') : t('🔒 已断电', '🔒 OFF');
      pwrBadge.className = `m287-pwr ${isLive ? 'is-live' : 'is-off'}`;
    },
    setReading: ({ pointTag, value, hint, status = 'normal' }) => {
      pointTagEl.textContent = pointTag || '测点';
      valEl.textContent = value || '----';
      hintEl.textContent = hint || '';
      lcd.className = `m287-lcd is-${status}`;
    }
  };
}

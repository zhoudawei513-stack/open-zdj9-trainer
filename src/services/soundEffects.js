/**
 * Zero-dependency Web Audio synthesizer for field maintenance feedback:
 * - tight bolt tap: crisp high-Q metallic ring
 * - loose bolt tap: dull muted thud with slight rattle
 * - continuity beep: classic multimeter 2.2 kHz tone
 * Gracefully no-ops in headless/restricted audio environments.
 */
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playBoltTapSound(isLoose = false) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (isLoose) {
      // Muted low thud + rattle
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.14);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    } else {
      // Crisp bright steel ring
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, now);
      osc.frequency.exponentialRampToValueAtTime(1120, now + 0.22);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } catch {
    // Silent fallback
  }
}

export function playMeterBeep() {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2200, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // Silent fallback
  }
}

export function playKeyUnlockSound(opening = true) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = opening ? [920, 1340] : [1180, 760];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.075);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  } catch {
    // Silent fallback
  }
}

export function playThrowSound(outcome = 'lock') {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Brief electric motor whir
    const motor = ctx.createOscillator();
    const mGain = ctx.createGain();
    motor.type = 'sawtooth';
    motor.frequency.setValueAtTime(125, now);
    motor.frequency.linearRampToValueAtTime(outcome === 'slip' ? 148 : 168, now + 0.32);
    mGain.gain.setValueAtTime(0.001, now);
    mGain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    mGain.gain.linearRampToValueAtTime(0.032, now + 0.34);
    mGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    motor.connect(mGain);
    mGain.connect(ctx.destination);
    motor.start(now);
    motor.stop(now + 0.44);

    if (outcome === 'slip') {
      // Low pulsing friction-clutch slip buzz
      [0.36, 0.50, 0.64].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(98, now + offset);
        gain.gain.setValueAtTime(0.055, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.095);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.10);
      });
    } else {
      // Crisp mechanical locking click
      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(640, now + 0.38);
      click.frequency.exponentialRampToValueAtTime(220, now + 0.45);
      cGain.gain.setValueAtTime(0.16, now + 0.38);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      click.connect(cGain);
      cGain.connect(ctx.destination);
      click.start(now + 0.38);
      click.stop(now + 0.48);
    }
  } catch {
    // Silent fallback
  }
}

// src/utils/refreshSound.js
//
// A short, soft "pop + chime" played when the site loads / is refreshed.
// It is generated with the Web Audio API, so there is no audio file to ship.
//
// IMPORTANT: browsers only allow sound without a click in some cases (for
// example a site you visit often, or a PWA). If the browser blocks it, this
// stays silent — it never plays late — and returns false.

const VOLUME = 0.18; // 0 – 1. Keep it low; it should be a gentle touch.

let played = false; // one sound per page load (also stops React StrictMode doubling it)

export default async function playRefreshSound() {
  if (played) return false;
  played = true;

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return false;

  let ctx;
  try {
    ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      // Resolves only if the browser allows audio right now.
      await Promise.race([
        ctx.resume(),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);
    }
    if (ctx.state !== 'running') {
      ctx.close();
      return false; // blocked by the browser: stay silent
    }

    const t0 = ctx.currentTime + 0.02;
    const master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);

    // One note with a quick fade-in and a smooth fade-out.
    const note = ({ type = 'sine', from, to = from, start, length, peak = 1 }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t0 + start);
      if (to !== from) {
        osc.frequency.exponentialRampToValueAtTime(to, t0 + start + length * 0.4);
      }
      gain.gain.setValueAtTime(0.0001, t0 + start);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + length);
      osc.connect(gain).connect(master);
      osc.start(t0 + start);
      osc.stop(t0 + start + length + 0.05);
    };

    // 1) soft "pop" (a quick rising blip)
    note({ type: 'triangle', from: 320, to: 760, start: 0, length: 0.11, peak: 0.9 });
    // 2) two-note chime
    note({ from: 988, start: 0.08, length: 0.45, peak: 0.55 });  // B5
    note({ from: 1319, start: 0.17, length: 0.6, peak: 0.45 });  // E6

    setTimeout(() => ctx.close(), 1200);
    return true;
  } catch {
    try { ctx?.close(); } catch { /* ignore */ }
    return false;
  }
}

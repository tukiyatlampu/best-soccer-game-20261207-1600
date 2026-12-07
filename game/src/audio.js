// audio.js — synthesized crowd, whistle and boot sounds. No audio files, no network.
// The crowd bed swells with momentum and erupts when the ball crosses the line.

export function createAudio() {
  let ctx = null, crowdGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass'; filter.frequency.value = 720; filter.Q.value = 0.45;
      crowdGain = ctx.createGain(); crowdGain.gain.value = 0.035;
      src.connect(filter).connect(crowdGain).connect(ctx.destination);
      src.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  return {
    unlock: ensure,
    setMuted(v) { muted = v; if (crowdGain) crowdGain.gain.value = v ? 0 : 0.035; },
    crowd(level) { if (crowdGain && !muted) crowdGain.gain.setTargetAtTime(0.02 + Math.max(0, Math.min(1, level)) * 0.075, ctx.currentTime, 0.4); },
    kick(power = 0.5) { tone(82, 0.09, 'sine', 0.05 + power * 0.08, -45); },
    whistle(long = false) { for (let i = 0; i < (long ? 3 : 1); i++) setTimeout(() => tone(2350, long ? 0.34 : 0.16, 'square', 0.022), i * 210); },
    goal() {
      if (!ctx || muted) return;
      crowdGain.gain.cancelScheduledValues(ctx.currentTime);
      crowdGain.gain.setValueAtTime(0.22, ctx.currentTime);
      crowdGain.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 2.6);
      tone(523, 0.5, 'triangle', 0.05); setTimeout(() => tone(659, 0.5, 'triangle', 0.05), 130);
      setTimeout(() => tone(784, 0.8, 'triangle', 0.06), 260);
    },
    save() { tone(310, 0.14, 'triangle', 0.06, 160); },
    tackle() { tone(120, 0.08, 'sawtooth', 0.03, -60); },
  };
}

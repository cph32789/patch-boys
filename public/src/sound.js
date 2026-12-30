// Small synthesized sound effects, so there are no audio files to download.
(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem('patch-muted') === '1'; } catch { /* storage blocked */ }

  function audio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    ctx = ctx || new Ctx();
    // iOS also reports 'interrupted' after a call or a switch to another app.
    if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
    return ctx;
  }

  function envelope(a, at, length, volume) {
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(a.destination);
    return gain;
  }

  // Filtered noise whose pitch slides from one frequency to another.
  function noise(a, { from, to, length, volume = 0.3, delay = 0, q = 1, type = 'bandpass' }) {
    const at = a.currentTime + delay;
    const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * length), a.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = a.createBufferSource();
    source.buffer = buffer;
    const filter = a.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(filter).connect(envelope(a, at, length, volume));
    source.start(at);
  }

  function tone(a, { from, to = from, length, volume = 0.2, delay = 0, type = 'sine' }) {
    const at = a.currentTime + delay;
    const osc = a.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(envelope(a, at, length, volume));
    osc.start(at);
    osc.stop(at + length);
  }

  const SOUNDS = {
    whoosh: (a) => noise(a, { from: 300, to: 2000, length: 0.45, volume: 0.15 }),
    mud: (a) => {
      noise(a, { from: 1200, to: 120, length: 0.35, volume: 0.6, type: 'lowpass', q: 6 });
      tone(a, { from: 140, to: 45, length: 0.25, volume: 0.5 });
    },
    tape: (a) => {
      for (let i = 0; i < 9; i++) noise(a, { from: 2500 + i * 250, to: 4200, length: 0.05, delay: i * 0.035, volume: 0.25, q: 3 });
      tone(a, { from: 110, to: 60, length: 0.15, volume: 0.35, delay: 0.32 });
    },
    sponge: (a) => {
      for (let i = 0; i < 4; i++) noise(a, { from: i % 2 ? 1800 : 700, to: i % 2 ? 700 : 1800, length: 0.17, delay: i * 0.17, volume: 0.3, q: 4 });
    },
    win: (a) => [523, 659, 784, 1047].forEach((f, i) => tone(a, { from: f, length: 0.35, delay: i * 0.11, type: 'triangle' })),
    loss: (a) => [330, 262, 196].forEach((f, i) => tone(a, { from: f, length: 0.35, delay: i * 0.16, type: 'triangle' })),
    stamp: (a) => {
      tone(a, { from: 120, to: 35, length: 0.3, volume: 0.7 });
      noise(a, { from: 900, to: 100, length: 0.18, volume: 0.4, type: 'lowpass' });
    },
  };

  function play(name) {
    if (muted) return;
    const a = audio();
    if (a) SOUNDS[name](a);
  }

  function toggle() {
    muted = !muted;
    try { localStorage.setItem('patch-muted', muted ? '1' : '0'); } catch { /* storage blocked */ }
    return muted;
  }

  // `unlock` is called from a tap, which phones require before any sound.
  window.PatchSound = { play, toggle, unlock: () => { if (!muted) audio(); }, get muted() { return muted; } };
})();

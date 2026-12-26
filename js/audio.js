// Alarm sounds made with the Web Audio API (no audio files needed).
const Sound = (() => {
  let ctx = null;
  let loop = null;
  let current = "bell";
  // Each note: [frequency in Hz, start in seconds, length in seconds]
  const PATTERNS = {
    bell:    { wave: "triangle", notes: [[880, 0, .5], [660, .5, .5]] },
    beep:    { wave: "square",   notes: [[1000, 0, .15], [1000, .25, .15], [1000, .5, .15]] },
    chime:   { wave: "sine",     notes: [[523, 0, .4], [659, .25, .4], [784, .5, .6]] },
    digital: { wave: "sawtooth", notes: [[1200, 0, .1], [900, .12, .1], [1200, .24, .1], [900, .36, .1]] }
  };

  function context() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    return ctx;
  }
  function unlock() {
    const c = context();
    return c ? c.resume() : Promise.resolve();
  }
  function play(name) {
    const c = context();
    if (!c || c.state !== "running") return;
    const pattern = PATTERNS[name] || PATTERNS.bell;
    pattern.notes.forEach(([freq, start, length]) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      const t = c.currentTime + start;
      osc.type = pattern.wave;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + length);
    });
  }
  return {
    unlock,
    ready: () => Boolean(context()) && context().state === "running",
    preview(name) { unlock().then(() => play(name)); },
    start(name) {
      if (loop && current === name) return;
      this.stop();
      current = name;
      context();
      play(name);
      loop = setInterval(() => play(current), 1200);
    },
    stop() { clearInterval(loop); loop = null; },
    isRinging: () => loop !== null
  };
})();

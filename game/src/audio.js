// All sound is WebAudio oscillators and filtered noise, made at run time: no audio
// files, no network. The context is created on the first user gesture (browsers block
// sound before that), and every effect is a short envelope over one or two tones.
export function createAudio() {
  let context = null;
  let muted = false;
  let wind = null;

  function ensure() {
    if (context) return context;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
    } catch {
      return null;
    }
    return context;
  }

  /** A tone that slides from `from` to `to` over `seconds`, fading out as it goes. */
  function tone(from, to, seconds, type, gainValue, delay) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.12, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function startWind() {
    const ctx = ensure();
    if (!ctx || wind) return;
    try {
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();
      wind = { source, gain };
    } catch {
      // Silence is fine: the game never depends on sound.
    }
  }

  return {
    unlock() {
      if (typeof document !== 'undefined' && document.hidden) return;
      startWind();
      if (context && context.state === 'suspended') context.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (wind) wind.gain.gain.value = muted ? 0 : 0.035;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      tone(660, 520, 0.06, 'triangle', 0.06);
    },
    talk() {
      tone(520, 700, 0.09, 'sine', 0.07);
      tone(700, 880, 0.09, 'sine', 0.05, 0.08);
    },
    pickup() {
      tone(523, 523, 0.1, 'sine', 0.1);
      tone(784, 784, 0.14, 'sine', 0.1, 0.09);
    },
    unlockDoor() {
      tone(220, 220, 0.12, 'square', 0.07);
      tone(330, 330, 0.12, 'square', 0.07, 0.11);
      tone(440, 440, 0.2, 'square', 0.07, 0.22);
    },
    fail() {
      tone(180, 110, 0.25, 'sawtooth', 0.06);
    },
    /** One quiet knock for the last minute: the clock, not the music. */
    tick() {
      tone(980, 940, 0.04, 'square', 0.025);
    },
    success() {
      tone(523, 523, 0.15, 'sine', 0.1);
      tone(659, 659, 0.15, 'sine', 0.1, 0.13);
      tone(784, 784, 0.15, 'sine', 0.1, 0.26);
      tone(1047, 1047, 0.35, 'sine', 0.11, 0.39);
    },
    gull() {
      tone(1200, 900, 0.12, 'sine', 0.05);
      tone(1400, 1000, 0.12, 'sine', 0.05, 0.14);
    },
  };
}

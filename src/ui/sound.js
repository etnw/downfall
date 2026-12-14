// Sound, generated in code with WebAudio. No audio files.
// Sound is off until setEnabled(true). While it is off no audio context
// exists and nothing is played. The context is created by setEnabled(true) or
// by unlock(), which the page calls from key presses and clicks only (browsers
// do not allow sound before a user action).

// Do not repeat the same sound within this many milliseconds (fast mode and
// held keys would otherwise stack dozens of copies).
const MIN_GAP_MS = 25;
const VOLUME = 0.5;

export function createSound(windowObject) {
  const AudioContextClass = windowObject && (windowObject.AudioContext || windowObject.webkitAudioContext);
  let context = null;
  let master = null;
  let enabled = false;
  const lastPlayed = {};
  // For checks: how often each sound was started, and the last failure.
  const played = {};
  let lastError = null;

  // Create the audio context if sound is on and there is none yet.
  // Call from a user action only.
  function unlock() {
    if (!enabled || context || !AudioContextClass) return;
    try {
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = VOLUME;
      master.connect(context.destination);
    } catch (err) {
      context = null;
    }
  }

  // One tone with a quick attack and an exponential fade.
  function tone({ type = 'sine', from, to = from, start = 0, length, gain = 0.3 }) {
    const t0 = context.currentTime + start;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t0 + length);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.005);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t0);
    osc.stop(t0 + length + 0.02);
  }

  // A short burst of filtered noise.
  function noise({ start = 0, length, frequency, gain = 0.3 }) {
    const t0 = context.currentTime + start;
    const frames = Math.max(1, Math.floor(context.sampleRate * length));
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    filter.Q.value = 1.2;
    const amp = context.createGain();
    amp.gain.value = gain;
    source.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    source.start(t0);
  }

  const sounds = {
    // Wheel turned by one key step: a dry ratchet click.
    click() {
      noise({ length: 0.03, frequency: 2400, gain: 0.35 });
      tone({ type: 'square', from: 190, length: 0.03, gain: 0.05 });
    },
    // A chip changes wheel: a soft, short, higher tick.
    tick() {
      tone({ type: 'sine', from: 980, to: 620, length: 0.09, gain: 0.3 });
      noise({ length: 0.015, frequency: 5200, gain: 0.08 });
    },
    // A chip lands in the tray: a low double knock.
    tray() {
      tone({ type: 'triangle', from: 300, to: 130, length: 0.16, gain: 0.5 });
      tone({ type: 'triangle', from: 240, to: 110, start: 0.11, length: 0.14, gain: 0.3 });
      noise({ length: 0.05, frequency: 900, gain: 0.2 });
    },
    // Win: four rising notes.
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        tone({ type: 'triangle', from: f, start: i * 0.13, length: i === 3 ? 0.6 : 0.2, gain: 0.35 });
      });
    },
    // Loss: three falling notes.
    lose() {
      [392, 311.13, 196].forEach((f, i) => {
        tone({ type: 'sawtooth', from: f, to: f * 0.94, start: i * 0.22, length: i === 2 ? 0.7 : 0.26, gain: 0.16 });
      });
    },
  };

  function play(name) {
    if (!enabled || !context || !sounds[name]) return;
    const now = context.currentTime * 1000;
    if (lastPlayed[name] !== undefined && now - lastPlayed[name] < MIN_GAP_MS) return;
    lastPlayed[name] = now;
    try {
      if (context.state === 'suspended') context.resume();
      sounds[name]();
      played[name] = (played[name] || 0) + 1;
    } catch (err) {
      // Sound is never worth breaking the game for. The error is kept for checks.
      lastError = String(err);
    }
  }

  return {
    unlock,
    play,
    // Switch the sound on or off. With userAction true (a key press or a
    // click) the audio context is created at once; without it (the option in
    // the address) it waits for the first unlock().
    setEnabled(value, userAction = false) {
      enabled = Boolean(value);
      if (enabled && userAction) unlock();
      // Off also silences sounds that are still ringing.
      if (master) master.gain.value = enabled ? VOLUME : 0;
    },
    get enabled() {
      return enabled;
    },
    get started() {
      return context !== null;
    },
    get stats() {
      return { played: { ...played }, lastError };
    },
  };
}

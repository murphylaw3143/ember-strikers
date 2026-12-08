// Tiny synthesised sounds (WebAudio, no audio files): a referee's whistle,
// a boot on the ball, a pass tick, a crowd roar and a goal horn. Audio
// starts only after the first user gesture.

let context = null;

export function ensureAudio() {
  if (context) return context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    context = new Ctor();
  } catch {
    context = null;
  }
  return context;
}

function tone(freq, start, duration, type, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + duration + 0.05);
}

function noise(start, duration, gain) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  source.connect(amp);
  amp.connect(ctx.destination);
  source.start(ctx.currentTime + start);
}

export function playClick() {
  tone(620, 0, 0.07, 'sine', 0.1);
}

export function playKick() {
  tone(150, 0, 0.1, 'sine', 0.22);
  noise(0, 0.08, 0.12);
}

export function playPass() {
  tone(440, 0, 0.08, 'triangle', 0.12);
}

export function playWhistle(blasts) {
  for (let i = 0; i < blasts; i += 1) {
    tone(2350, i * 0.28, 0.22, 'square', 0.05);
    tone(2480, i * 0.28, 0.22, 'square', 0.04);
  }
}

export function playGoalHorn() {
  tone(392, 0, 0.9, 'sawtooth', 0.08);
  tone(523.25, 0, 0.9, 'sawtooth', 0.08);
  tone(659.25, 0.1, 0.8, 'sawtooth', 0.07);
}

export function playCrowd() {
  noise(0, 1.6, 0.16);
  noise(0.15, 1.2, 0.1);
}

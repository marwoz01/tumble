// Synthesizes the game's sound effects and music into assets/sounds/*.wav (no samples, no licences).
//   node scripts/make-sounds.mjs
// Everything is deterministic: the same script always writes the same files.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(import.meta.dirname, '..', 'assets', 'sounds');
const SFX_RATE = 44100;
const MUSIC_RATE = 32000;
const TAU = Math.PI * 2;

// ---------- tiny DSP toolkit ----------

function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const buffer = (seconds, rate) => new Float32Array(Math.ceil(seconds * rate));
const midi = (note) => 440 * 2 ** ((note - 69) / 12);

/** Adds `fn(t, i)` into `out` from `start` seconds for `seconds`. */
function add(out, rate, start, seconds, fn) {
  const from = Math.floor(start * rate);
  const length = Math.floor(seconds * rate);
  for (let i = 0; i < length; i++) {
    const j = from + i;
    if (j < 0 || j >= out.length) continue;
    out[j] += fn(i / rate, i);
  }
}

/** Attack then exponential decay. */
const env = (t, attack, decay) => (t < attack ? t / attack : Math.exp(-(t - attack) / decay));

/**
 * A plucked / struck tone: a sine with a few soft partials, each fading faster than the last.
 * `bell` adds the inharmonic partials of a small bell or a kalimba tine.
 */
function tone(out, rate, start, freq, { seconds = 1, gain = 0.3, attack = 0.004, decay = 0.3, bell = false } = {}) {
  const partials = bell
    ? [[1, 1, 1], [2.76, 0.35, 0.45], [5.4, 0.12, 0.25]]
    : [[1, 1, 1], [2, 0.25, 0.6], [3, 0.08, 0.4]];
  add(out, rate, start, seconds, (t) => {
    let v = 0;
    for (const [ratio, level, life] of partials) v += Math.sin(TAU * freq * ratio * t) * level * env(t, attack, decay * life);
    return v * gain;
  });
}

/** A sine whose pitch glides from f0 to f1 (exponentially). */
function glide(out, rate, start, f0, f1, seconds, { gain = 0.3, attack = 0.01, release = 0.1, wobble = 0 } = {}) {
  let phase = 0;
  add(out, rate, start, seconds, (t) => {
    const k = t / seconds;
    const f = f0 * (f1 / f0) ** k * (1 + wobble * Math.sin(TAU * 7 * t));
    phase += (TAU * f) / rate;
    const shape = Math.min(1, t / attack) * Math.min(1, (seconds - t) / release);
    return Math.sin(phase) * gain * Math.max(0, shape);
  });
}

/** Filtered noise with an envelope; `cutoff` in Hz (one-pole low-pass), optional high-pass. */
function noise(out, rate, start, seconds, { gain = 0.2, cutoff = 2000, highpass = 0, attack = 0.002, decay = 0.05, seed = 1 } = {}) {
  const random = seeded(seed);
  const a = 1 - Math.exp((-TAU * cutoff) / rate);
  const h = highpass > 0 ? 1 - Math.exp((-TAU * highpass) / rate) : 0;
  let low = 0;
  let lowForHigh = 0;
  add(out, rate, start, seconds, (t) => {
    low += a * (random() * 2 - 1 - low);
    let v = low;
    if (h > 0) {
      lowForHigh += h * (v - lowForHigh);
      v -= lowForHigh;
    }
    return v * gain * env(t, attack, decay);
  });
}

function lowpass(samples, rate, cutoff) {
  const a = 1 - Math.exp((-TAU * cutoff) / rate);
  let y = 0;
  for (let i = 0; i < samples.length; i++) {
    y += a * (samples[i] - y);
    samples[i] = y;
  }
  return samples;
}

/** Small Schroeder reverb (4 combs + 2 all-passes), mixed in with `wet`. */
function reverb(samples, rate, { wet = 0.25, size = 1, damping = 0.35 } = {}) {
  const scale = rate / 44100;
  const combs = [1557, 1617, 1491, 1422].map((d) => ({ buf: new Float32Array(Math.floor(d * size * scale)), i: 0, store: 0 }));
  const passes = [225, 556].map((d) => ({ buf: new Float32Array(Math.floor(d * scale)), i: 0 }));
  const feedback = 0.8;
  const out = new Float32Array(samples.length);
  for (let n = 0; n < samples.length; n++) {
    const x = samples[n];
    let sum = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.store = y * (1 - damping) + c.store * damping;
      c.buf[c.i] = x + c.store * feedback;
      c.i = (c.i + 1) % c.buf.length;
      sum += y;
    }
    let y = sum / combs.length;
    for (const p of passes) {
      const b = p.buf[p.i];
      p.buf[p.i] = y + b * 0.5;
      y = b - y * 0.5;
      p.i = (p.i + 1) % p.buf.length;
    }
    out[n] = x * (1 - wet) + y * wet * 1.6;
  }
  return out;
}

/** Scales to `peak`, rounds off with a gentle soft clip, and fades the very ends to avoid clicks. */
function finish(samples, rate, peak = 0.8, fade = 0.004) {
  let max = 0;
  for (const v of samples) max = Math.max(max, Math.abs(v));
  const k = max > 0 ? peak / max : 1;
  const fadeLength = Math.floor(fade * rate);
  for (let i = 0; i < samples.length; i++) {
    let v = Math.tanh(samples[i] * k * 1.1) / Math.tanh(1.1);
    if (i < fadeLength) v *= i / fadeLength;
    if (i > samples.length - fadeLength) v *= (samples.length - i) / fadeLength;
    samples[i] = v;
  }
  return samples;
}

function wav(samples, rate) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((v, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

// ---------- sound effects ----------

const R = SFX_RATE;
const sfx = {
  /** The block tips onto its side: a soft wooden knock. */
  roll() {
    const out = buffer(0.25, R);
    glide(out, R, 0, 150, 85, 0.16, { gain: 0.55, attack: 0.002, release: 0.12 });
    noise(out, R, 0, 0.08, { gain: 0.35, cutoff: 1800, highpass: 300, decay: 0.018, seed: 2 });
    tone(out, R, 0, 330, { seconds: 0.12, gain: 0.08, decay: 0.04 });
    return finish(lowpass(out, R, 4000), R, 0.7);
  },
  /** The block drops onto the board at the start. */
  land() {
    const out = buffer(0.45, R);
    glide(out, R, 0, 110, 55, 0.3, { gain: 0.7, attack: 0.002, release: 0.25 });
    noise(out, R, 0, 0.2, { gain: 0.3, cutoff: 900, decay: 0.05, seed: 3 });
    return finish(reverb(out, R, { wet: 0.15, size: 0.6 }), R, 0.75);
  },
  /** A coin is picked up: two bright bell notes. */
  coin() {
    const out = buffer(0.9, R);
    tone(out, R, 0, midi(88), { seconds: 0.5, gain: 0.35, decay: 0.25, bell: true });
    tone(out, R, 0.075, midi(95), { seconds: 0.7, gain: 0.35, decay: 0.35, bell: true });
    return finish(reverb(out, R, { wet: 0.2, size: 0.7 }), R, 0.65);
  },
  /** One coin landing in the wallet (pitched up for each coin in a row). */
  coinTick() {
    const out = buffer(0.3, R);
    tone(out, R, 0, midi(91), { seconds: 0.25, gain: 0.4, decay: 0.09, bell: true });
    noise(out, R, 0, 0.02, { gain: 0.08, cutoff: 8000, highpass: 3000, decay: 0.006, seed: 4 });
    return finish(out, R, 0.55);
  },
  /** A crumbling tile falls apart: a handful of little stone grains. */
  crumble() {
    const out = buffer(0.6, R);
    const random = seeded(5);
    for (let g = 0; g < 14; g++) {
      noise(out, R, random() * 0.3, 0.08, { gain: 0.25 + random() * 0.2, cutoff: 1200 + random() * 2500, highpass: 200, decay: 0.012 + random() * 0.02, seed: 10 + g });
    }
    glide(out, R, 0, 90, 50, 0.35, { gain: 0.3, release: 0.3 });
    return finish(lowpass(out, R, 5000), R, 0.6);
  },
  /** Teleport: a rising shimmer. */
  teleport() {
    const out = buffer(0.9, R);
    glide(out, R, 0, 300, 1400, 0.45, { gain: 0.3, attack: 0.05, release: 0.15, wobble: 0.02 });
    glide(out, R, 0.03, 600, 2800, 0.42, { gain: 0.12, attack: 0.05, release: 0.15, wobble: 0.03 });
    [0, 4, 7, 12].forEach((step, i) => tone(out, R, 0.12 + i * 0.07, midi(84 + step), { seconds: 0.4, gain: 0.12, decay: 0.15, bell: true }));
    return finish(reverb(out, R, { wet: 0.35, size: 0.9 }), R, 0.6);
  },
  /** A button is pressed and the bridges flip. */
  switch() {
    const out = buffer(0.6, R);
    noise(out, R, 0, 0.02, { gain: 0.4, cutoff: 6000, highpass: 1500, decay: 0.004, seed: 6 });
    glide(out, R, 0, 220, 160, 0.08, { gain: 0.45, release: 0.06 });
    tone(out, R, 0.05, midi(72), { seconds: 0.3, gain: 0.25, decay: 0.12 });
    tone(out, R, 0.13, midi(79), { seconds: 0.4, gain: 0.25, decay: 0.16 });
    return finish(reverb(out, R, { wet: 0.18, size: 0.6 }), R, 0.6);
  },
  /** A platform carries the block: a soft sliding whoosh. */
  platform() {
    const out = buffer(0.7, R);
    const random = seeded(7);
    let low = 0;
    add(out, R, 0, 0.65, (t) => {
      const cutoff = 300 + 900 * Math.sin(Math.PI * (t / 0.65));
      low += (1 - Math.exp((-TAU * cutoff) / R)) * (random() * 2 - 1 - low);
      return low * 0.5 * Math.sin(Math.PI * (t / 0.65));
    });
    glide(out, R, 0, 120, 140, 0.6, { gain: 0.15, attack: 0.1, release: 0.2 });
    return finish(out, R, 0.5);
  },
  /** Falling off the board: a soft descending whistle. */
  fall() {
    const out = buffer(0.9, R);
    glide(out, R, 0, 700, 140, 0.75, { gain: 0.3, attack: 0.02, release: 0.3, wobble: 0.015 });
    noise(out, R, 0, 0.7, { gain: 0.12, cutoff: 700, attack: 0.1, decay: 0.3, seed: 8 });
    return finish(reverb(out, R, { wet: 0.2, size: 0.7 }), R, 0.55);
  },
  /** Level complete: a bright kalimba arpeggio that blooms into a chord. */
  win() {
    const out = buffer(2.6, R);
    const notes = [72, 76, 79, 84, 88, 91];
    notes.forEach((n, i) => tone(out, R, i * 0.085, midi(n), { seconds: 1.6, gain: 0.22, decay: 0.45, bell: true }));
    [60, 64, 67, 72].forEach((n) =>
      add(out, R, 0.45, 2, (t) => Math.sin(TAU * midi(n) * t) * 0.07 * Math.min(1, t / 0.25) * Math.exp(-t / 0.9)),
    );
    return finish(reverb(out, R, { wet: 0.35, size: 1 }), R, 0.75);
  },
  /** A soft tap for menu buttons. */
  tap() {
    const out = buffer(0.1, R);
    glide(out, R, 0, 900, 600, 0.05, { gain: 0.4, attack: 0.001, release: 0.04 });
    return finish(out, R, 0.35);
  },
  /** A hint appears: a gentle magic chime. */
  hint() {
    const out = buffer(1.1, R);
    tone(out, R, 0, midi(79), { seconds: 0.8, gain: 0.25, decay: 0.3, bell: true });
    tone(out, R, 0.11, midi(86), { seconds: 0.9, gain: 0.25, decay: 0.35, bell: true });
    return finish(reverb(out, R, { wet: 0.35, size: 0.9 }), R, 0.55);
  },
  /** Daily gift claimed: a sparkling cascade. */
  gift() {
    const out = buffer(1.8, R);
    const notes = [84, 88, 91, 96, 91, 96, 100];
    notes.forEach((n, i) => tone(out, R, i * 0.07, midi(n), { seconds: 0.8, gain: 0.2, decay: 0.3, bell: true }));
    return finish(reverb(out, R, { wet: 0.4, size: 1 }), R, 0.7);
  },
  /** Something bought: a short shower of coins. */
  purchase() {
    const out = buffer(1.2, R);
    const random = seeded(9);
    for (let i = 0; i < 7; i++) {
      tone(out, R, i * 0.055 + random() * 0.02, midi(86 + Math.floor(random() * 10)), { seconds: 0.4, gain: 0.18, decay: 0.15, bell: true });
    }
    return finish(reverb(out, R, { wet: 0.25, size: 0.7 }), R, 0.65);
  },
};

// ---------- music: a calm, seamlessly looping kalimba piece ----------

function music() {
  const rate = MUSIC_RATE;
  const bpm = 76;
  const beat = 60 / bpm;
  const bars = 16;
  const loop = bars * 4 * beat;
  // Render the loop plus a tail, then fold the tail onto the start so the loop is seamless.
  const out = buffer(loop + 4, rate);
  const random = seeded(42);

  // Cmaj7 – Am7 – Fmaj7 – G6, two bars each, twice.
  const chords = [
    [48, [60, 64, 67, 71]],
    [45, [57, 60, 64, 67]],
    [41, [57, 60, 64, 65]],
    [43, [55, 59, 62, 64]],
  ];
  const pentatonic = [72, 74, 76, 79, 81, 84, 86, 88];

  for (let bar = 0; bar < bars; bar++) {
    const [bass, chord] = chords[Math.floor(bar / 2) % chords.length];
    const barStart = bar * 4 * beat;
    // Warm pad, swelling in and out over two bars.
    if (bar % 2 === 0) {
      for (const n of chord) {
        const f = midi(n);
        add(out, rate, barStart, 8 * beat + 1.5, (t) => {
          const swell = Math.min(1, t / 1.2) * Math.min(1, Math.max(0, (8 * beat + 1.5 - t) / 1.5));
          const v = Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2.003 * t) + 0.5 * Math.sin(TAU * f * 0.998 * t);
          return v * 0.035 * swell;
        });
      }
    }
    // Soft bass on beats 1 and 3.
    for (const b of [0, 2]) tone(out, rate, barStart + b * beat, midi(bass), { seconds: 2 * beat, gain: 0.16, attack: 0.02, decay: 0.7 });
    // Music-box arpeggio of the chord in eighths, very quiet.
    for (let e = 0; e < 8; e++) {
      if (random() < 0.25) continue;
      const n = chord[(e + bar) % chord.length] + 12;
      tone(out, rate, barStart + e * (beat / 2), midi(n), { seconds: 0.8, gain: 0.045, decay: 0.25, bell: true });
    }
    // Kalimba melody: a gentle random walk on the pentatonic scale, with rests.
    let index = 2 + Math.floor(random() * 3);
    for (let q = 0; q < 4; q++) {
      if (random() < 0.35) continue;
      index = Math.max(0, Math.min(pentatonic.length - 1, index + Math.floor(random() * 5) - 2));
      const offset = random() < 0.3 ? beat / 2 : 0;
      tone(out, rate, barStart + q * beat + offset, midi(pentatonic[index]), { seconds: 1.4, gain: 0.11, decay: 0.5, bell: true });
    }
  }

  const wet = reverb(lowpass(out, rate, 5000), rate, { wet: 0.32, size: 1.1, damping: 0.45 });
  const length = Math.floor(loop * rate);
  const looped = new Float32Array(length);
  for (let i = 0; i < wet.length; i++) looped[i % length] += wet[i];
  return finish(looped, rate, 0.7, 0);
}

mkdirSync(OUT, { recursive: true });
for (const [name, make] of Object.entries(sfx)) {
  writeFileSync(join(OUT, `${name}.wav`), wav(make(), SFX_RATE));
}
writeFileSync(join(OUT, 'music.wav'), wav(music(), MUSIC_RATE));
console.log(`wrote ${Object.keys(sfx).length} sound effects and music to ${OUT}`);

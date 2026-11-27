// GRAVY RUN — all sound is synthesised with WebAudio: two oscillators at
// most, one pre-generated noise buffer, everything starts after the first
// keypress. Shot mode never creates audio at all, so it stays silent.
import { makeRng } from './rng.js';

let audio = null;
let noiseBuf = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function ensureAudio() {
  if (muted || audio) return audio;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio = new AC();
  const len = audio.sampleRate * 0.5;
  noiseBuf = audio.createBuffer(1, len, audio.sampleRate);
  const data = noiseBuf.getChannelData(0);
  const rng = makeRng(20261127);
  for (let i = 0; i < len; i += 1) data[i] = rng() * 2 - 1;
  return audio;
}

export function unlockAudio() {
  const ac = ensureAudio();
  if (ac && ac.state === 'suspended') ac.resume();
}

function tone(freq0, freq1, dur, type, gain, when) {
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain, when, sweepTo) {
  const ac = ensureAudio();
  if (!ac || !noiseBuf) return;
  const t0 = ac.currentTime + (when || 0);
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

// One cue per game event. Names match the plan's sound table.
export function sfx(name) {
  if (muted) return;
  switch (name) {
    case 'corn':
      tone(880, 880, 0.05, 'sine', 0.25, 0);
      tone(1320, 1320, 0.07, 'sine', 0.22, 0.05);
      break;
    case 'spotted':
      tone(330, 660, 0.35, 'sawtooth', 0.18, 0);
      noise(0.35, 3000, 0.08, 0);
      break;
    case 'lunge':
      noise(0.2, 1200, 0.2, 0, 300);
      break;
    case 'hit':
      noise(0.12, 900, 0.3, 0);
      tone(70, 50, 0.12, 'sine', 0.4, 0);
      break;
    case 'caught':
      tone(400, 80, 0.9, 'sawtooth', 0.25, 0);
      break;
    case 'escaped':
      tone(523, 523, 0.16, 'triangle', 0.25, 0);
      tone(659, 659, 0.16, 'triangle', 0.25, 0.16);
      tone(784, 784, 0.16, 'triangle', 0.25, 0.32);
      tone(200, 800, 0.4, 'sine', 0.12, 0);
      break;
    default:
      break;
  }
}

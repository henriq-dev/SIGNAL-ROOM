// Áudio: faixa do lobby (arquivo) + ambiente do quarto (zumbido, chuva, trovão) e efeitos.
// Tudo no quarto é gerado por código com Web Audio, então não precisa de arquivos extras.
import { boot, lobbyAudio, volume } from './dom.js';

lobbyAudio.volume = Number(volume.value);

let audioCtx = null;
let humGain = null;
let rainGain = null;
let rumbleGain = null;
let noiseBuffer = null;
let thunderTimer = null;

// Intensidade relativa de cada camada em relação ao volume geral (0 a 1).
const LEVEL = { hum: 0.08, rain: 0.06, rumble: 0.04 };
const vol = () => Number(volume.value);
const isMuted = () => lobbyAudio.muted;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// Ruído branco de 2 s, criado uma vez e reaproveitado (chuva, trovão, estalos).
function getNoise(ctx) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

// Tom simples com envelope: base de quase todos os efeitos.
function tone(ctx, { type = 'triangle', from, to = from, start = 0, dur = 0.1, gain = 0.25 }) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
  g.gain.setValueAtTime(vol() * gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Rajada de ruído filtrada (estalo elétrico, sopro de porta, trovão).
function noiseBurst(ctx, { filter = 'lowpass', freq = 800, start = 0, attack = 0.005, dur = 0.2, gain = 0.2 }) {
  const t = ctx.currentTime + start;
  const src = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = getNoise(ctx);
  f.type = filter;
  f.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol() * gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

export function playClickTone(freq = 320) {
  if (isMuted()) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  tone(ctx, { from: freq, to: freq * 1.4, dur: 0.09 });
}

// Efeitos nomeados: cada um é uma receita pequena com tom e/ou ruído.
const SFX = {
  pickup: ctx => {
    tone(ctx, { from: 520, to: 700, dur: 0.08 });
    tone(ctx, { from: 780, to: 1040, start: 0.08, dur: 0.12 });
  },
  cable: ctx => {
    noiseBurst(ctx, { filter: 'highpass', freq: 2500, dur: 0.18, gain: 0.3 });
    tone(ctx, { type: 'sawtooth', from: 90, to: 360, dur: 0.22, gain: 0.12 });
  },
  'cable-off': ctx => {
    noiseBurst(ctx, { filter: 'bandpass', freq: 1200, dur: 0.12, gain: 0.2 });
    tone(ctx, { type: 'sawtooth', from: 300, to: 70, dur: 0.2, gain: 0.1 });
  },
  seat: ctx => {
    tone(ctx, { type: 'square', from: 180, to: 120, dur: 0.07, gain: 0.18 });
    tone(ctx, { from: 520, to: 520, start: 0.09, dur: 0.12, gain: 0.2 });
  },
  install: ctx => {
    noiseBurst(ctx, { filter: 'lowpass', freq: 600, dur: 0.12, gain: 0.3 });
    [440, 554, 659].forEach((f, i) => tone(ctx, { from: f, start: 0.12 + i * 0.09, dur: 0.14, gain: 0.18 }));
  },
  unlock: ctx => {
    [392, 494, 587, 784].forEach((f, i) => tone(ctx, { type: 'sine', from: f, start: i * 0.1, dur: 0.22, gain: 0.22 }));
  },
  error: ctx => {
    tone(ctx, { type: 'sawtooth', from: 150, to: 90, dur: 0.22, gain: 0.2 });
  },
  locked: ctx => {
    tone(ctx, { type: 'square', from: 130, to: 120, dur: 0.06, gain: 0.18 });
    tone(ctx, { type: 'square', from: 130, to: 120, start: 0.1, dur: 0.06, gain: 0.18 });
  },
  door: ctx => {
    noiseBurst(ctx, { filter: 'lowpass', freq: 400, attack: 0.05, dur: 0.9, gain: 0.35 });
    tone(ctx, { type: 'sawtooth', from: 110, to: 60, dur: 0.8, gain: 0.1 });
  },
  epilogue: ctx => {
    [262, 330, 392, 523, 659].forEach((f, i) => tone(ctx, { type: 'sine', from: f, start: i * 0.18, dur: 0.9, gain: 0.2 }));
  },
};

export function playSfx(name) {
  if (isMuted() || !SFX[name]) return;
  const ctx = ensureAudioContext();
  if (ctx) SFX[name](ctx);
}

// Chuva: ruído em loop (chiado agudo) + camada grave (rumor distante).
function startRain(ctx) {
  if (rainGain) return;
  const layer = (type, freq, q) => {
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = getNoise(ctx);
    src.loop = true;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start();
    return g;
  };
  rainGain = layer('bandpass', 2200, 0.5);
  rumbleGain = layer('lowpass', 320, 0.7);
}

// Trovão distante em intervalos aleatórios (25 a 55 s), só enquanto o ambiente toca.
function scheduleThunder() {
  clearTimeout(thunderTimer);
  thunderTimer = setTimeout(() => {
    const ctx = audioCtx;
    if (ctx && !isMuted() && rainGain && rainGain.gain.value > 0) {
      noiseBurst(ctx, { filter: 'lowpass', freq: 160, attack: 0.5, dur: 3.2, gain: 0.5 });
    }
    scheduleThunder();
  }, 25000 + Math.random() * 30000);
}

function applyAmbientLevels() {
  if (humGain) humGain.gain.value = vol() * LEVEL.hum;
  if (rainGain) rainGain.gain.value = vol() * LEVEL.rain;
  if (rumbleGain) rumbleGain.gain.value = vol() * LEVEL.rumble;
}

export function startRoomHum() {
  if (isMuted()) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (!humGain) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    humGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 58;
    filter.type = 'lowpass';
    filter.frequency.value = 140;
    osc.connect(filter).connect(humGain).connect(ctx.destination);
    osc.start();
  }
  startRain(ctx);
  applyAmbientLevels();
  scheduleThunder();
}

export function stopRoomHum() {
  clearTimeout(thunderTimer);
  for (const g of [humGain, rainGain, rumbleGain]) if (g) g.gain.value = 0;
}

export function playLobby() {
  stopRoomHum();
  if (!boot.classList.contains('hidden') && !isMuted()) {
    lobbyAudio.play().catch(() => {});
  }
}

// Liga os controles de volume, silêncio e o início da música no menu.
export function initAudio() {
  volume.addEventListener('input', () => {
    lobbyAudio.volume = vol();
    if (!isMuted() && boot.classList.contains('hidden')) applyAmbientLevels();
  });

  document.querySelector('#mute').addEventListener('change', e => {
    lobbyAudio.muted = e.target.checked;
    if (lobbyAudio.muted) {
      lobbyAudio.pause();
      stopRoomHum();
    } else if (boot.classList.contains('hidden')) {
      startRoomHum();
    } else {
      playLobby();
    }
  });
  boot.addEventListener('pointerdown', playLobby);
  boot.addEventListener('keydown', playLobby);
}

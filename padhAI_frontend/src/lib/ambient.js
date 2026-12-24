// Background sound for focus sessions. It is made in the browser, so there is nothing
// to download and it works offline.
export const SOUNDS = [
  { value: 'off', label: 'Off' },
  { value: 'rain', label: 'Rain' },
  { value: 'waves', label: 'Waves' },
  { value: 'hum', label: 'Hum' },
];

const SECONDS = 12;
let context;
let playing = null;
let previewTimer;

// Noise that ends where it starts, so the loop has no click
const noiseBuffer = (deep) => {
  const rate = context.sampleRate;
  const length = rate * SECONDS;
  const fade = rate;
  const raw = new Float32Array(length + fade);
  let last = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = deep ? (last + 0.02 * white) / 1.02 : white;
    raw[i] = deep ? last * 3.5 : last;
  }
  const buffer = context.createBuffer(1, length, rate);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const mix = i / fade;
    out[i] = i < fade ? raw[i] * Math.sqrt(mix) + raw[length + i] * Math.sqrt(1 - mix) : raw[i];
  }
  return buffer;
};

const filter = (type, frequency) => {
  const node = context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  return node;
};

const build = (kind, output) => {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer(kind !== 'rain');
  source.loop = true;
  const nodes = [source];
  if (kind === 'rain') {
    const level = context.createGain();
    level.gain.value = 0.16;
    source.connect(filter('highpass', 500)).connect(filter('lowpass', 5200)).connect(level).connect(output);
  } else if (kind === 'waves') {
    const swell = context.createGain();
    swell.gain.value = 0.55;
    const slow = context.createOscillator();
    const depth = context.createGain();
    slow.frequency.value = 0.09;
    depth.gain.value = 0.4;
    slow.connect(depth).connect(swell.gain);
    slow.start();
    nodes.push(slow);
    source.connect(filter('lowpass', 900)).connect(swell).connect(output);
  } else {
    source.connect(filter('lowpass', 320)).connect(output);
  }
  source.start();
  return nodes;
};

export const stopSound = () => {
  clearTimeout(previewTimer);
  if (!playing) return;
  const { nodes, volume } = playing;
  playing = null;
  volume.gain.setTargetAtTime(0, context.currentTime, 0.25);
  setTimeout(() => {
    nodes.forEach((node) => node.stop());
    volume.disconnect();
  }, 1500);
};

export const playSound = (kind, level) => {
  if (!kind || kind === 'off') return stopSound();
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    // Browsers only allow sound after a click, for example when a page is reloaded mid-session
    if (context.state === 'suspended') {
      context.resume();
      window.addEventListener('pointerdown', () => context.resume(), { once: true });
    }
    if (playing?.kind !== kind) {
      stopSound();
      const volume = context.createGain();
      volume.gain.value = 0;
      volume.connect(context.destination);
      playing = { kind, volume, nodes: build(kind, volume) };
    }
    clearTimeout(previewTimer);
    playing.volume.gain.setTargetAtTime(level, context.currentTime, 0.4);
  } catch { /* sound is optional */ }
  return undefined;
};

// A few seconds of the sound, to choose one before starting
export const previewSound = (kind, level) => {
  playSound(kind, level);
  if (kind !== 'off') previewTimer = setTimeout(stopSound, 4000);
};

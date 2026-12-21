export type AmbientChannel = 'rain' | 'breeze' | 'waves';

let audioCtx: AudioContext | null = null;
let rainNodes: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

interface ChannelNode {
  source: AudioBufferSourceNode;
  gain: GainNode;
  lfo?: OscillatorNode;
}
const ambientChannels: Partial<Record<AmbientChannel, ChannelNode>> = {};

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/**
 * Plays a calm, harmonic offline chime for prayer/habit/medication reminders.
 */
export function playGentleChime(): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm serene triad

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.16);

    gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 1.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.16);
    osc.stop(now + idx * 0.16 + 1.15);
  });
}

function createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
  const bufferSize = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0;

  if (type === 'brown') {
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.4;
    }
  } else {
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = output[i];
      output[i] *= 0.85;
    }
  }
  return buffer;
}

/**
 * Sets volume (0..1) for an offline synthesized ambient sound channel.
 * Passing 0 gracefully fades out and stops that channel.
 */
export function setAmbientChannelVolume(channel: AmbientChannel, volume: number): boolean {
  const clamped = Math.max(0, Math.min(1, volume));
  if (clamped <= 0.01) {
    stopAmbientChannel(channel);
    return true;
  }

  const ctx = getContext();
  if (!ctx) return false;

  const existing = ambientChannels[channel];
  const scale = channel === 'waves' ? 0.16 : channel === 'breeze' ? 0.13 : 0.18;
  const targetGain = clamped * scale;

  if (existing) {
    existing.gain.gain.cancelScheduledValues(ctx.currentTime);
    existing.gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.18);
    return true;
  }

  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, channel === 'waves' ? 'brown' : 'pink');
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.65);

  let lfo: OscillatorNode | undefined;

  if (channel === 'rain') {
    filter.type = 'bandpass';
    filter.frequency.value = 980;
    filter.Q.value = 0.6;
  } else if (channel === 'breeze') {
    filter.type = 'bandpass';
    filter.frequency.value = 390;
    filter.Q.value = 1.4;
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.13; // slow gentle dawn breeze sweep
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
  } else {
    // Calm rhythmic sea waves
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11; // ~9s calm wave swell
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
  }

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  ambientChannels[channel] = { source, gain, lfo };
  return true;
}

export function stopAmbientChannel(channel: AmbientChannel): void {
  const node = ambientChannels[channel];
  if (!node || !audioCtx) return;
  try {
    node.gain.gain.cancelScheduledValues(audioCtx.currentTime);
    node.gain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.25);
    const oldSrc = node.source;
    const oldLfo = node.lfo;
    setTimeout(() => {
      try {
        oldSrc.stop();
        oldSrc.disconnect();
        oldLfo?.stop();
        oldLfo?.disconnect();
      } catch {
        // ignore
      }
    }, 300);
  } catch {
    // ignore
  }
  delete ambientChannels[channel];
}

export function stopAllAmbientChannels(): void {
  stopAmbientChannel('rain');
  stopAmbientChannel('breeze');
  stopAmbientChannel('waves');
}

/**
 * Soft synthesized gentle rain ambience (100% offline, zero external MP3 needed).
 */
export function startGentleRain(): boolean {
  const ctx = getContext();
  if (!ctx) return false;
  if (rainNodes) return true;

  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, 'pink');
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 950;
  filter.Q.value = 0.6;

  const gain = ctx.createGain();
  gain.gain.value = 0.001;
  gain.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 0.8);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start();

  rainNodes = { source, gain };
  return true;
}

export function stopGentleRain(): void {
  if (!rainNodes || !audioCtx) return;
  try {
    rainNodes.gain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.25);
    const old = rainNodes.source;
    setTimeout(() => {
      try {
        old.stop();
        old.disconnect();
      } catch {
        // ignore
      }
    }, 300);
  } catch {
    // ignore
  }
  rainNodes = null;
}

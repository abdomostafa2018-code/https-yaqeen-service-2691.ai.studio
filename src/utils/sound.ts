export type AmbientChannel = 'rain' | 'breeze' | 'waves';

let audioCtx: AudioContext | null = null;
let rainNodes: { source: AudioBufferSourceNode; gain: GainNode; volume: number } | null = null;
let adhanSynthTimer: number | null = null;
let adhanSynthNodes: OscillatorNode[] = [];
let adhanSynthGain: GainNode | null = null;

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
 * Unlocks Web Audio immediately inside a user gesture (critical for iOS Safari / Android Chrome).
 */
export function unlockAudioEngine(): void {
  const ctx = getContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => undefined);
  }
  try {
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // ignore
  }
}

/**
 * Plays a crisp, soothing tactile bead click for the Electronic Tasbeeh (100% offline).
 */
export function playTasbihClick(isCompletion = false): void {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (isCompletion) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.7);
    });
    return;
  }

  // Soft wooden bead click
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.24, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/**
 * Plays a calm, harmonic offline chime for prayer/habit/medication reminders.
 */
export function playGentleChime(volume = 0.85): void {
  const ctx = getContext();
  if (!ctx) return;
  const volScale = Math.max(0.05, Math.min(1, volume)) * 0.16;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm serene triad

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + idx * 0.16);

    gain.gain.setValueAtTime(0.0001, now + idx * 0.16);
    gain.gain.exponentialRampToValueAtTime(volScale, now + idx * 0.16 + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 1.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + idx * 0.16);
    osc.stop(now + idx * 0.16 + 1.15);
  });
}

/**
 * Plays a serene, recognizable offline synthesized call-to-prayer chime melody
 * tailored subtly to the selected muezzin maqam — works 100% offline with ZERO internet!
 */
export function playOfflineAdhanTone(
  voiceId: 'makkah' | 'madinah' | 'egypt' | 'fajr-alafasy',
  volume = 0.85,
  onEnded?: () => void
): () => void {
  stopOfflineAdhanTone();
  const ctx = getContext();
  if (!ctx) {
    onEnded?.();
    return () => undefined;
  }

  const master = ctx.createGain();
  master.gain.value = Math.max(0.05, Math.min(1, volume)) * 0.24;
  master.connect(ctx.destination);
  adhanSynthGain = master;

  // Inspired Hijaz/Rast contemplative resonant melodic intervals per voice
  const patterns: Record<typeof voiceId, { freq: number; dur: number; gap: number }[]> = {
    makkah: [
      { freq: 293.66, dur: 1.1, gap: 0.12 }, // D4
      { freq: 311.13, dur: 0.7, gap: 0.1 },  // Eb4
      { freq: 369.99, dur: 1.25, gap: 0.15 }, // F#4
      { freq: 392.0, dur: 1.4, gap: 0.2 },   // G4
      { freq: 369.99, dur: 0.9, gap: 0.1 },
      { freq: 311.13, dur: 0.9, gap: 0.1 },
      { freq: 293.66, dur: 1.8, gap: 0.25 },
      { freq: 392.0, dur: 1.1, gap: 0.12 },
      { freq: 440.0, dur: 1.5, gap: 0.18 },
      { freq: 392.0, dur: 1.0, gap: 0.1 },
      { freq: 369.99, dur: 1.0, gap: 0.12 },
      { freq: 293.66, dur: 2.2, gap: 0.1 },
    ],
    madinah: [
      { freq: 261.63, dur: 1.1, gap: 0.12 }, // C4
      { freq: 293.66, dur: 0.8, gap: 0.1 },
      { freq: 329.63, dur: 1.2, gap: 0.12 },
      { freq: 349.23, dur: 1.5, gap: 0.2 },
      { freq: 329.63, dur: 0.9, gap: 0.1 },
      { freq: 293.66, dur: 1.1, gap: 0.15 },
      { freq: 261.63, dur: 1.8, gap: 0.2 },
      { freq: 392.0, dur: 1.2, gap: 0.15 },
      { freq: 349.23, dur: 1.1, gap: 0.1 },
      { freq: 329.63, dur: 1.1, gap: 0.12 },
      { freq: 261.63, dur: 2.2, gap: 0.1 },
    ],
    egypt: [
      { freq: 293.66, dur: 1.0, gap: 0.1 },
      { freq: 329.63, dur: 0.9, gap: 0.1 },
      { freq: 392.0, dur: 1.4, gap: 0.18 },
      { freq: 440.0, dur: 1.2, gap: 0.14 },
      { freq: 392.0, dur: 1.0, gap: 0.12 },
      { freq: 349.23, dur: 1.0, gap: 0.12 },
      { freq: 329.63, dur: 1.1, gap: 0.12 },
      { freq: 293.66, dur: 2.1, gap: 0.1 },
    ],
    'fajr-alafasy': [
      { freq: 246.94, dur: 1.3, gap: 0.16 }, // Soft Dawn B3
      { freq: 293.66, dur: 1.1, gap: 0.12 },
      { freq: 329.63, dur: 1.5, gap: 0.2 },
      { freq: 293.66, dur: 1.0, gap: 0.12 },
      { freq: 246.94, dur: 1.7, gap: 0.24 },
      { freq: 329.63, dur: 1.2, gap: 0.15 },
      { freq: 369.99, dur: 1.5, gap: 0.2 },
      { freq: 329.63, dur: 1.1, gap: 0.12 },
      { freq: 246.94, dur: 2.4, gap: 0.1 },
    ],
  };

  const seq = patterns[voiceId] ?? patterns.makkah;
  let offset = ctx.currentTime + 0.05;
  const created: OscillatorNode[] = [];

  seq.forEach((step) => {
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const noteGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(step.freq, offset);
    harm.type = 'sine';
    harm.frequency.setValueAtTime(step.freq * 2, offset);

    const harmGain = ctx.createGain();
    harmGain.gain.value = 0.22;

    filter.type = 'lowpass';
    filter.frequency.value = 1100;

    noteGain.gain.setValueAtTime(0.0001, offset);
    noteGain.gain.linearRampToValueAtTime(0.75, offset + 0.14);
    noteGain.gain.setValueAtTime(0.68, offset + Math.max(0.2, step.dur - 0.22));
    noteGain.gain.exponentialRampToValueAtTime(0.0001, offset + step.dur);

    osc.connect(filter);
    harm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(master);

    osc.start(offset);
    harm.start(offset);
    osc.stop(offset + step.dur + 0.05);
    harm.stop(offset + step.dur + 0.05);

    created.push(osc, harm);
    offset += step.dur + step.gap;
  });

  adhanSynthNodes = created;
  const totalMs = Math.max(1000, Math.round((offset - ctx.currentTime) * 1000));
  adhanSynthTimer = window.setTimeout(() => {
    stopOfflineAdhanTone();
    onEnded?.();
  }, totalMs);

  return stopOfflineAdhanTone;
}

export function setOfflineAdhanVolume(volume: number): void {
  if (adhanSynthGain && audioCtx) {
    adhanSynthGain.gain.setTargetAtTime(Math.max(0.05, Math.min(1, volume)) * 0.24, audioCtx.currentTime, 0.08);
  }
}

export function stopOfflineAdhanTone(): void {
  if (adhanSynthTimer !== null) {
    window.clearTimeout(adhanSynthTimer);
    adhanSynthTimer = null;
  }
  adhanSynthNodes.forEach((n) => {
    try {
      n.stop();
      n.disconnect();
    } catch {
      // ignore
    }
  });
  adhanSynthNodes = [];
  if (adhanSynthGain) {
    try {
      adhanSynthGain.disconnect();
    } catch {
      // ignore
    }
    adhanSynthGain = null;
  }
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
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => undefined);
  }

  const existing = ambientChannels[channel];
  const scale = channel === 'waves' ? 0.22 : channel === 'breeze' ? 0.18 : 0.26;
  const targetGain = clamped * scale;

  if (existing) {
    existing.gain.gain.cancelScheduledValues(ctx.currentTime);
    existing.gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.12);
    return true;
  }

  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, channel === 'waves' ? 'brown' : 'pink');
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.35);

  let lfo: OscillatorNode | undefined;

  if (channel === 'rain') {
    filter.type = 'bandpass';
    filter.frequency.value = 980;
    filter.Q.value = 0.55;
  } else if (channel === 'breeze') {
    filter.type = 'bandpass';
    filter.frequency.value = 390;
    filter.Q.value = 1.4;
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.13;
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
  } else {
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.7;
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.11;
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
    node.gain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.2);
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
    }, 250);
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
 * Instant synthesized gentle rain ambience (100% offline, starts immediately on first click).
 */
export function startGentleRain(volume = 0.8): boolean {
  const ctx = getContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => undefined);
  }
  const target = Math.max(0.05, Math.min(1, volume)) * 0.28;

  if (rainNodes) {
    rainNodes.gain.gain.cancelScheduledValues(ctx.currentTime);
    rainNodes.gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.12);
    rainNodes.volume = volume;
    return true;
  }

  const source = ctx.createBufferSource();
  source.buffer = createNoiseBuffer(ctx, 'pink');
  source.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 920;
  filter.Q.value = 0.55;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(target, ctx.currentTime + 0.35);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(0);

  rainNodes = { source, gain, volume };
  return true;
}

export function setGentleRainVolume(volume: number): void {
  if (!rainNodes || !audioCtx) return;
  const target = Math.max(0.01, Math.min(1, volume)) * 0.28;
  rainNodes.gain.gain.setTargetAtTime(target, audioCtx.currentTime, 0.08);
  rainNodes.volume = volume;
}

export function stopGentleRain(): void {
  if (!rainNodes || !audioCtx) return;
  try {
    rainNodes.gain.gain.cancelScheduledValues(audioCtx.currentTime);
    rainNodes.gain.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.18);
    const old = rainNodes.source;
    setTimeout(() => {
      try {
        old.stop();
        old.disconnect();
      } catch {
        // ignore
      }
    }, 220);
  } catch {
    // ignore
  }
  rainNodes = null;
}

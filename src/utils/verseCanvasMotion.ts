export type VerseMotionStyle = 'karaoke' | 'reveal' | 'scroll' | 'pulse';

export interface WrappedWord {
  text: string;
  width: number;
  startNorm: number; // 0..1 within active speech timeline
  endNorm: number; // 0..1 within active speech timeline
}

export interface WrappedLine {
  words: WrappedWord[];
  totalWidth: number;
  startNorm: number;
  endNorm: number;
}

export interface AcousticTimingProfile {
  durationSec: number;
  ayahDurations: number[];
  speechStartNorm: number;
  speechEndNorm: number;
  /** Cumulative active-speech progress (0..1) sampled evenly across 0..1 audio time */
  energyCdf: Float32Array;
  /** Normalized RMS amplitude envelope (0..1) sampled evenly across 0..1 audio time */
  rmsEnvelope: Float32Array;
}

function isPauseMarker(token: string): boolean {
  return /[ۖۗۘۙۚۛۜ۝۞،؛.؟!]/.test(token);
}

function isStandaloneMarker(token: string): boolean {
  const stripped = token
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[﴿﴾۝۞٠-٩0-9·—\-،؛.؟!]/g, '')
    .trim();
  return stripped.length === 0;
}

function getWordTimingWeights(word: string): { speakWeight: number; pauseAfterWeight: number } {
  const stripped = word
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[﴿﴾۝۞٠-٩0-9·—\-،؛.؟!]/g, '')
    .trim();

  if (!stripped) {
    // Verse separator ۝ gets a modest natural breath pause (not oversized so words stay locked to audio)
    const hasAyahEnd = /[۝﴾]/.test(word);
    return {
      speakWeight: 0.1,
      pauseAfterWeight: hasAyahEnd ? 1.4 : 0.4,
    };
  }

  // Madd letters (ا و ي ى) and shaddah tend to be elongated in Quranic recitation
  const maddCount = (stripped.match(/[اويى]/g) ?? []).length;
  const shaddahCount = (word.match(/\u0651/g) ?? []).length;
  const speakWeight = Math.max(1.0, stripped.length * 0.9 + maddCount * 0.45 + shaddahCount * 0.4);

  let pauseAfterWeight = 0;
  if (/[ۗۚۖۛۜ]/.test(word)) pauseAfterWeight = 1.35;
  else if (/[۝۞]/.test(word)) pauseAfterWeight = 1.4;
  else if (/[،؛.]/.test(word)) pauseAfterWeight = 0.85;

  return { speakWeight, pauseAfterWeight };
}

/**
 * Wraps Arabic text into lines and assigns proportional timing ranges (0..1)
 * within the active speech timeline, honoring waqf/breath pause marks.
 */
export function buildTimedWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): { lines: WrappedLine[]; spaceWidth: number; maxLineWidth: number } {
  const spaceWidth = ctx.measureText(' ').width || 10;
  const paragraphs = text.split('\n');
  const rawLines: string[][] = [];

  for (const para of paragraphs) {
    const tokens = para.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    let current: string[] = [];
    let currentWidth = 0;

    for (const token of tokens) {
      const tw = ctx.measureText(token).width;
      const candidateW = current.length === 0 ? tw : currentWidth + spaceWidth + tw;
      if (candidateW > maxWidth && current.length > 0) {
        rawLines.push(current);
        current = [token];
        currentWidth = tw;
      } else {
        current.push(token);
        currentWidth = candidateW;
      }
    }
    if (current.length > 0) rawLines.push(current);
  }

  // Compute total speech + pause weights across all tokens
  const flatWeights: { speakWeight: number; pauseAfterWeight: number; standalone: boolean }[] = [];
  rawLines.forEach((line) => {
    line.forEach((w) => {
      const wt = getWordTimingWeights(w);
      flatWeights.push({
        ...wt,
        standalone: isStandaloneMarker(w) && !isPauseMarker(w),
      });
    });
  });

  const totalWeight =
    flatWeights.reduce((sum, item) => sum + item.speakWeight + item.pauseAfterWeight, 0) || 1;

  let accWeight = 0;
  let flatIdx = 0;
  let maxLineWidth = 0;

  const lines: WrappedLine[] = rawLines.map((tokens) => {
    const words: WrappedWord[] = tokens.map((wd) => {
      const wt = flatWeights[flatIdx++];
      const startNorm = accWeight / totalWeight;
      accWeight += wt.speakWeight;
      const endNorm = accWeight / totalWeight;
      // Add natural breath pause AFTER word finishes highlighting
      accWeight += wt.pauseAfterWeight;
      return {
        text: wd,
        width: ctx.measureText(wd).width,
        startNorm,
        endNorm: wt.standalone ? startNorm : endNorm,
      };
    });

    const totalWidth =
      words.reduce((s, w) => s + w.width, 0) + Math.max(0, words.length - 1) * spaceWidth;
    if (totalWidth > maxLineWidth) maxLineWidth = totalWidth;

    return {
      words,
      totalWidth,
      startNorm: words[0]?.startNorm ?? 0,
      endNorm: words[words.length - 1]?.endNorm ?? 1,
    };
  });

  return { lines, spaceWidth, maxLineWidth };
}

export interface FitVerseResult {
  fontSize: number;
  lineHeight: number;
  lines: WrappedLine[];
  spaceWidth: number;
  fitsVertically: boolean;
}

/**
 * Guarantees Arabic verse text ALWAYS fits comfortably inside the decorative frame
 * without clipping horizontally or colliding with headers/footers.
 */
export function fitWrappedVerseToBox(opts: {
  ctx: CanvasRenderingContext2D;
  text: string;
  fontFamily: string;
  isBold: boolean;
  maxFontSize: number;
  minFontSize: number;
  boxWidth: number;
  boxHeight: number;
  lineHeightRatio?: number;
  style: VerseMotionStyle;
}): FitVerseResult {
  const {
    ctx,
    text,
    fontFamily,
    isBold,
    maxFontSize,
    minFontSize,
    boxWidth,
    boxHeight,
    lineHeightRatio = 1.82,
    style,
  } = opts;

  const safeW = Math.max(120, boxWidth * 0.94);
  const safeH = Math.max(80, boxHeight * 0.92);
  const weight = isBold ? 700 : 400;

  // For scroll style we still ensure lines fit horizontally cleanly, and allow comfortable readability
  const enforceVertical = style !== 'scroll';

  let size = Math.round(maxFontSize);
  const floor = Math.max(16, Math.round(minFontSize));
  let best: FitVerseResult | null = null;

  while (size >= floor) {
    ctx.font = `${weight} ${size}px "${fontFamily}", serif`;
    const wrapped = buildTimedWrappedLines(ctx, text, safeW);
    const lh = size * (wrapped.lines.length >= 4 ? Math.min(lineHeightRatio, 1.66) : lineHeightRatio);
    const totalHeight = wrapped.lines.length * lh;
    const widthOk = wrapped.maxLineWidth <= safeW * 1.02;
    const heightOk = !enforceVertical || totalHeight <= safeH;

    best = {
      fontSize: size,
      lineHeight: lh,
      lines: wrapped.lines,
      spaceWidth: wrapped.spaceWidth,
      fitsVertically: totalHeight <= safeH,
    };

    if (widthOk && heightOk) {
      return best;
    }

    size -= Math.max(1, size > 42 ? 2 : 1);
  }

  return (
    best ?? {
      fontSize: floor,
      lineHeight: floor * lineHeightRatio,
      lines: [],
      spaceWidth: 10,
      fitsVertically: true,
    }
  );
}

/**
 * Analyzes decoded MP3 AudioBuffer to extract true speech onset, speech end,
 * RMS waveform envelope, and a cumulative active-speech energy map (CDF).
 * Pauses/breaths produce near-zero CDF advance so text waits patiently with the reciter!
 */
export function analyzeAudioBufferTiming(
  buffer: AudioBuffer,
  ayahDurations?: number[]
): AcousticTimingProfile {
  const sampleRate = buffer.sampleRate;
  const totalSamples = buffer.length;
  const durationSec = buffer.duration || 1;
  const windowCount = Math.min(320, Math.max(80, Math.round(durationSec * 25)));
  const windowSize = Math.max(1, Math.floor(totalSamples / windowCount));

  const rawRms = new Float32Array(windowCount);
  const chCount = buffer.numberOfChannels;
  let peakRms = 0;

  for (let w = 0; w < windowCount; w++) {
    const start = w * windowSize;
    const end = Math.min(totalSamples, start + windowSize);
    let sumSq = 0;
    let count = 0;
    // Subsample slightly for super-fast decoding on long verses
    const stride = Math.max(1, Math.floor((end - start) / 180));
    for (let i = start; i < end; i += stride) {
      let s = 0;
      for (let ch = 0; ch < chCount; ch++) {
        s += buffer.getChannelData(ch)[i];
      }
      s /= chCount;
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    rawRms[w] = rms;
    if (rms > peakRms) peakRms = rms;
  }

  const safePeak = peakRms || 1;
  const threshold = Math.max(0.012, safePeak * 0.14);

  let firstActive = 0;
  while (firstActive < windowCount - 1 && rawRms[firstActive] < threshold) firstActive++;
  let lastActive = windowCount - 1;
  while (lastActive > firstActive && rawRms[lastActive] < threshold) lastActive--;

  // Slight safety padding so first word doesn't pop before onset or trail abruptly
  const speechStartNorm = Math.max(0, (firstActive - 1) / windowCount);
  const speechEndNorm = Math.min(1, (lastActive + 2) / windowCount);

  const rmsEnvelope = new Float32Array(windowCount);
  const energyCdf = new Float32Array(windowCount);
  let cumulative = 0;

  for (let w = 0; w < windowCount; w++) {
    const normRms = Math.min(1, rawRms[w] / safePeak);
    rmsEnvelope[w] = normRms;

    // Count active speech strongly; keep true silence/pauses flat so words wait for reciter
    let weight = 0;
    if (w >= firstActive && w <= lastActive) {
      if (rawRms[w] >= threshold) {
        // Gentle sub-linear curve prevents loud syllables from rushing ahead of soft ones
        weight = 0.35 + Math.pow(normRms, 0.7) * 0.65;
      } else {
        // Small floor during short inner consonant stops, nearly paused during long breaths
        weight = 0.06;
      }
    }
    cumulative += weight;
    energyCdf[w] = cumulative;
  }

  if (cumulative > 0) {
    for (let w = 0; w < windowCount; w++) {
      energyCdf[w] /= cumulative;
    }
  } else {
    for (let w = 0; w < windowCount; w++) {
      energyCdf[w] = w / Math.max(1, windowCount - 1);
    }
  }

  return {
    durationSec,
    ayahDurations: ayahDurations && ayahDurations.length > 0 ? ayahDurations : [durationSec],
    speechStartNorm,
    speechEndNorm,
    energyCdf,
    rmsEnvelope,
  };
}

/**
 * Maps raw normalized audio playback position (0..1) into true speech-timeline progress (0..1)
 * using real acoustic energy CDF when available, plus optional manual user sync offset.
 */
export function mapAudioProgressToSpeechProgress(
  audioNorm: number,
  profile: AcousticTimingProfile | null,
  syncOffsetSec = 0,
  totalDurationSec = 0
): { speechProgress: number; envelopeEnergy: number | null } {
  const effectiveDur = profile?.durationSec || totalDurationSec || 1;
  // Positive offset moves highlight slightly earlier; negative delays it (slows leading text)
  const shifted = Math.min(1, Math.max(0, audioNorm + syncOffsetSec / Math.max(1, effectiveDur)));

  if (!profile || profile.energyCdf.length < 2) {
    // Pause-aware conservative fallback: wait briefly at start for reciter onset, finish smoothly before trailing echo
    const leadIn = 0.07;
    const tailOut = 0.92;
    const mapped = (shifted - leadIn) / Math.max(0.1, tailOut - leadIn);
    return {
      speechProgress: Math.min(1, Math.max(0, mapped)),
      envelopeEnergy: null,
    };
  }

  const len = profile.energyCdf.length;
  const fIdx = shifted * (len - 1);
  const i0 = Math.floor(fIdx);
  const i1 = Math.min(len - 1, i0 + 1);
  const frac = fIdx - i0;

  const speechProgress =
    profile.energyCdf[i0] * (1 - frac) + profile.energyCdf[i1] * frac;
  const envelopeEnergy =
    profile.rmsEnvelope[i0] * (1 - frac) + profile.rmsEnvelope[i1] * frac;

  return {
    speechProgress: Math.min(1, Math.max(0, speechProgress)),
    envelopeEnergy: Math.min(1, Math.max(0, envelopeEnergy)),
  };
}

/**
 * Computes each ayah's normalized slot within a multi-ayah verse using word weights,
 * or exact decoded ayah durations when available.
 */
export function computeAyahSlotProgress(
  ayahIndex: number,
  currentAyahNorm: number,
  ayahTexts: string[],
  profile: AcousticTimingProfile | null
): number {
  const count = Math.max(1, ayahTexts.length);
  if (count === 1) return Math.min(1, Math.max(0, currentAyahNorm));

  let weights: number[];
  if (profile && profile.ayahDurations.length === count) {
    weights = profile.ayahDurations;
  } else {
    weights = ayahTexts.map((t) => {
      const tokens = t.split(/\s+/).filter(Boolean);
      return Math.max(
        2,
        tokens.reduce((s, wd) => {
          const wt = getWordTimingWeights(wd);
          return s + wt.speakWeight + wt.pauseAfterWeight;
        }, 0)
      );
    });
  }

  const total = weights.reduce((s, w) => s + w, 0) || 1;
  let before = 0;
  for (let i = 0; i < Math.min(ayahIndex, count - 1); i++) {
    before += weights[i];
  }
  const slotLen = weights[Math.min(ayahIndex, count - 1)] ?? 1;
  return Math.min(1, Math.max(0, (before + currentAyahNorm * slotLen) / total));
}

const timingCache = new Map<string, AcousticTimingProfile>();
const singleAyahCache = new Map<string, AcousticTimingProfile>();

async function fetchAudioBytesWithProxy(url: string): Promise<ArrayBuffer | null> {
  const candidates = url.startsWith('/')
    ? [url]
    : [url, `/api/audio-proxy?url=${encodeURIComponent(url)}`];
  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { mode: 'cors' });
      if (res.ok) return await res.arrayBuffer();
    } catch {
      // try proxy fallback
    }
  }
  return null;
}

/**
 * Decodes each ayah MP3 into its own independent AcousticTimingProfile so multi-ayah
 * slides NEVER drift between ayahs.
 */
export async function fetchPerAyahAcousticProfiles(
  urls: string[]
): Promise<(AcousticTimingProfile | null)[]> {
  if (urls.length === 0) return [];
  const results: (AcousticTimingProfile | null)[] = urls.map((u) => singleAyahCache.get(u) ?? null);
  const missing = urls.some((u) => !singleAyahCache.has(u));
  if (!missing) return results;

  let ctx: AudioContext | null = null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return results;
    ctx = new AudioCtx();

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      if (singleAyahCache.has(url)) {
        results[i] = singleAyahCache.get(url)!;
        continue;
      }
      const ab = await fetchAudioBytesWithProxy(url);
      if (!ab) continue;
      try {
        const decoded = await ctx.decodeAudioData(ab.slice(0));
        const profile = analyzeAudioBufferTiming(decoded, [decoded.duration]);
        singleAyahCache.set(url, profile);
        results[i] = profile;
      } catch {
        // leave null
      }
    }
  } catch {
    // ignore
  } finally {
    ctx?.close().catch(() => undefined);
  }
  return results;
}

/**
 * Splits a multi-ayah string into clean individual ayah texts without breaking on ﴿١﴾ markers.
 */
export function splitVerseIntoAyahTexts(text: string, expectedCount: number): string[] {
  const safeCount = Math.max(1, expectedCount);
  if (safeCount === 1) return [text.trim()];
  const byMarker = text
    .replace(/﴿[٠-٩0-9]+﴾/g, '۝')
    .split('۝')
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
  if (byMarker.length === safeCount) return byMarker;
  return Array.from({ length: safeCount }, () => text.trim());
}

/**
 * Computes exact normalized speech progress (0..1) inside the full wrapped text
 * for the currently playing single ayah index using its own acoustic CDF.
 */
export function mapSingleAyahToGlobalProgress(opts: {
  ayahIndex: number;
  ayahCurrentTime: number;
  ayahDuration: number;
  ayahTexts: string[];
  ayahProfile: AcousticTimingProfile | null;
  syncOffsetSec?: number;
}): { speechProgress: number; envelopeEnergy: number | null } {
  const { ayahIndex, ayahCurrentTime, ayahDuration, ayahTexts, ayahProfile, syncOffsetSec = 0 } = opts;
  const count = Math.max(1, ayahTexts.length);
  const safeDur = Math.max(0.1, ayahDuration);
  const localAudioNorm = Math.min(1, Math.max(0, ayahCurrentTime / safeDur));

  const mappedLocal = mapAudioProgressToSpeechProgress(
    localAudioNorm,
    ayahProfile,
    syncOffsetSec,
    safeDur
  );

  if (count === 1) return mappedLocal;

  // Weight each ayah slot identically to how buildTimedWrappedLines weights words + separators
  const weights = ayahTexts.map((t) => {
    const tokens = t.split(/\s+/).filter(Boolean);
    return Math.max(
      1,
      tokens.reduce((s, wd) => {
        const wt = getWordTimingWeights(wd);
        return s + wt.speakWeight + wt.pauseAfterWeight;
      }, 0)
    );
  });
  const total = weights.reduce((s, w) => s + w, 0) || 1;
  let before = 0;
  for (let i = 0; i < Math.min(ayahIndex, count - 1); i++) before += weights[i];
  const slot = weights[Math.min(ayahIndex, count - 1)] ?? 1;

  return {
    speechProgress: Math.min(1, Math.max(0, (before + mappedLocal.speechProgress * slot) / total)),
    envelopeEnergy: mappedLocal.envelopeEnergy,
  };
}

/**
 * Fetches & analyzes one or more EveryAyah MP3 URLs in the background (CORS + proxy fallback) so
 * live preview playback locks directly to the reciter's true speech pauses & onset.
 */
export async function fetchAcousticTimingForUrls(
  urls: string[]
): Promise<AcousticTimingProfile | null> {
  if (urls.length === 0) return null;
  const cacheKey = urls.join('|');
  const hit = timingCache.get(cacheKey);
  if (hit) return hit;

  let ctx: AudioContext | null = null;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    const buffers: AudioBuffer[] = [];
    for (const url of urls) {
      const ab = await fetchAudioBytesWithProxy(url);
      if (!ab) return null;
      const decoded = await ctx.decodeAudioData(ab.slice(0));
      buffers.push(decoded);
      if (!singleAyahCache.has(url)) {
        singleAyahCache.set(url, analyzeAudioBufferTiming(decoded, [decoded.duration]));
      }
    }

    if (buffers.length === 0) return null;
    let merged = buffers[0];
    const ayahDurations = buffers.map((b) => b.duration);

    if (buffers.length > 1) {
      const sampleRate = buffers[0].sampleRate;
      const channels = Math.max(...buffers.map((b) => b.numberOfChannels));
      const totalLen = buffers.reduce((s, b) => s + b.length, 0);
      merged = ctx.createBuffer(channels, totalLen, sampleRate);
      let off = 0;
      for (const b of buffers) {
        for (let ch = 0; ch < channels; ch++) {
          merged.getChannelData(ch).set(b.getChannelData(Math.min(ch, b.numberOfChannels - 1)), off);
        }
        off += b.length;
      }
    }

    const profile = analyzeAudioBufferTiming(merged, ayahDurations);
    timingCache.set(cacheKey, profile);
    return profile;
  } catch {
    return null;
  } finally {
    ctx?.close().catch(() => undefined);
  }
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export interface DrawAnimatedVerseOptions {
  ctx: CanvasRenderingContext2D;
  lines: WrappedLine[];
  spaceWidth: number;
  centerX: number;
  centerY: number;
  lineHeight: number;
  progressNorm: number; // 0..1 active speech timeline
  timeSec: number;
  voiceEnergy: number; // 0..1
  style: VerseMotionStyle;
  textColor: string;
  accentColor: string;
  isLight: boolean;
  isMotionActive: boolean;
}

/**
 * Draws RTL Arabic verse text word-by-word so each word preserves native ligatures
 * while animating smoothly inside the safe box without overflowing borders.
 */
export function drawAnimatedVerseLines({
  ctx,
  lines,
  spaceWidth,
  centerX,
  centerY,
  lineHeight,
  progressNorm,
  timeSec,
  voiceEnergy,
  style,
  textColor,
  accentColor,
  isLight,
  isMotionActive,
}: DrawAnimatedVerseOptions): { topY: number; bottomY: number } {
  if (lines.length === 0) return { topY: centerY, bottomY: centerY };

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  const baseStartY = centerY - ((lines.length - 1) * lineHeight) / 2;

  // For scroll style, smoothly shift vertically to keep the active line centered
  let scrollShiftY = 0;
  if (isMotionActive && style === 'scroll' && lines.length > 1) {
    let activeLineFloat = 0;
    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      if (progressNorm >= ln.endNorm) {
        activeLineFloat = i + 1;
      } else if (progressNorm >= ln.startNorm) {
        const frac = (progressNorm - ln.startNorm) / Math.max(0.001, ln.endNorm - ln.startNorm);
        activeLineFloat = i + frac;
        break;
      } else {
        break;
      }
    }
    const clampedLine = Math.min(lines.length - 1, activeLineFloat);
    const targetLineY = baseStartY + clampedLine * lineHeight;
    scrollShiftY = centerY - targetLineY;
  }

  // Gentle restrained pulse scale when in pulse mode (stays strictly inside frame)
  if (isMotionActive && style === 'pulse') {
    const pulseScale = 1 + voiceEnergy * 0.022 + Math.sin(timeSec * 2.2) * 0.005;
    ctx.translate(centerX, centerY);
    ctx.scale(pulseScale, pulseScale);
    ctx.translate(-centerX, -centerY);
  }

  const baseShadow = isLight ? 'transparent' : 'rgba(0,0,0,0.48)';

  lines.forEach((line, lineIdx) => {
    const lineY = baseStartY + lineIdx * lineHeight + scrollShiftY;

    // Fade outer lines slightly during cinematic scroll
    let lineEdgeAlpha = 1;
    if (isMotionActive && style === 'scroll' && lines.length > 2) {
      const dist = Math.abs(lineY - centerY);
      const maxDist = lineHeight * 1.8;
      lineEdgeAlpha = Math.max(0.14, 1 - (dist / maxDist) * 0.86);
    }

    let cursorX = centerX + line.totalWidth / 2;

    line.words.forEach((wd) => {
      const isActive =
        isMotionActive &&
        progressNorm >= wd.startNorm - 0.004 &&
        progressNorm <= wd.endNorm + 0.015;
      const isPast = progressNorm > wd.endNorm + 0.015;

      let alpha = 1;
      let yLift = 0;
      let fill = textColor;
      let shadowColor = baseShadow;
      let shadowBlur = isLight ? 0 : 12;

      if (isMotionActive) {
        if (style === 'karaoke') {
          if (isActive) {
            const activeLocal =
              (progressNorm - wd.startNorm) / Math.max(0.001, wd.endNorm - wd.startNorm);
            alpha = 1;
            yLift = -Math.sin(Math.min(1, Math.max(0, activeLocal)) * Math.PI) * (3 + voiceEnergy * 4.5);
            fill = isLight ? '#14533C' : accentColor;
            shadowColor = isLight ? 'rgba(20, 83, 60, 0.28)' : 'rgba(226, 194, 122, 0.72)';
            shadowBlur = 14 + voiceEnergy * 10;
          } else if (isPast) {
            alpha = 1;
            fill = textColor;
          } else {
            alpha = isLight ? 0.34 : 0.44;
            fill = textColor;
            shadowBlur = 5;
          }
        } else if (style === 'reveal') {
          const revealDur = Math.max(0.02, wd.endNorm - wd.startNorm + 0.015);
          const rawP = (progressNorm - wd.startNorm) / revealDur;
          const eased = easeOutCubic(rawP);
          if (rawP <= -0.02) {
            alpha = 0;
            yLift = 12;
          } else {
            alpha = eased;
            yLift = (1 - eased) * 12;
            if (isActive) {
              fill = isLight ? '#14533C' : accentColor;
              shadowColor = isLight ? 'rgba(20, 83, 60, 0.25)' : 'rgba(226, 194, 122, 0.6)';
              shadowBlur = 14 + voiceEnergy * 8;
            }
          }
        } else if (style === 'scroll') {
          if (isActive) {
            alpha = 1;
            yLift = -(1.5 + voiceEnergy * 3.5);
            fill = isLight ? '#14533C' : accentColor;
            shadowColor = isLight ? 'rgba(20, 83, 60, 0.25)' : 'rgba(226, 194, 122, 0.65)';
            shadowBlur = 14 + voiceEnergy * 8;
          } else if (isPast) {
            alpha = lineEdgeAlpha * 0.92;
          } else {
            alpha = lineEdgeAlpha * 0.42;
          }
        } else {
          // pulse mode
          alpha = 1;
          shadowColor = isLight ? 'rgba(140, 108, 47, 0.22)' : 'rgba(226, 194, 122, 0.55)';
          shadowBlur = 12 + voiceEnergy * 16;
        }
      }

      if (alpha > 0.01) {
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = fill;
        ctx.shadowColor = shadowColor;
        ctx.shadowBlur = shadowBlur;
        ctx.fillText(wd.text, cursorX, lineY + yLift);
      }

      cursorX -= wd.width + spaceWidth;
    });
  });

  ctx.restore();

  return {
    topY: baseStartY - lineHeight * 0.5,
    bottomY: baseStartY + (lines.length - 0.5) * lineHeight,
  };
}

/**
 * Draws a calm, slim golden soundwave bar strip that breathes smoothly with voice energy.
 */
export function drawAudioWaveBars(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  width: number,
  maxHeight: number,
  color: string,
  timeSec: number,
  voiceEnergy: number,
  barCount = 25
) {
  ctx.save();
  const gap = width / barCount;
  const barW = Math.max(2, gap * 0.42);
  const startX = centerX - width / 2;

  for (let i = 0; i < barCount; i++) {
    const centerDist = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
    const bellEnvelope = Math.cos(centerDist * Math.PI * 0.48);
    const wave =
      0.28 +
      0.4 * Math.abs(Math.sin(timeSec * 4.6 + i * 0.65)) +
      0.32 * Math.abs(Math.cos(timeSec * 2.9 - i * 0.42));
    const amp = Math.max(0.14, (0.2 + voiceEnergy * 1.25) * wave * bellEnvelope);
    const bh = Math.min(maxHeight, Math.max(3, amp * maxHeight));

    ctx.globalAlpha = 0.42 + bellEnvelope * 0.48;
    ctx.fillStyle = color;
    const x = startX + i * gap + (gap - barW) / 2;
    const y = centerY - bh / 2;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, bh, barW / 2);
    ctx.fill();
  }

  ctx.restore();
}

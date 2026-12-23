import yaqeenLogoUrl from '../assets/images/yaqeen_logo_mark_1797841386479.jpg';

export interface SaveCardImageOptions {
  text: string;
  source?: string;
  title?: string;
  subtitle?: string;
  filename?: string;
}

const FONT_FAMILY = "'Amiri', 'Cairo', 'Tajawal', 'Segoe UI', Tahoma, sans-serif";
const SANS_FAMILY = "'Cairo', 'Tajawal', 'Segoe UI', Tahoma, sans-serif";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapRtlLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function sanitizeFilename(input: string): string {
  const cleaned = input
    .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'yaqeen-card';
}

export async function saveCardAsImage({
  text,
  source,
  title = 'يقين',
  subtitle,
  filename,
}: SaveCardImageOptions): Promise<boolean> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 800)),
      ]);
    }

    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    // Background rich emerald-forest gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#042a22');
    bgGrad.addColorStop(0.45, '#063d31');
    bgGrad.addColorStop(1, '#021b16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle radial golden light from top-center
    const glow = ctx.createRadialGradient(width / 2, 260, 40, width / 2, 260, 620);
    glow.addColorStop(0, 'rgba(212, 175, 55, 0.22)');
    glow.addColorStop(0.5, 'rgba(20, 120, 92, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    // Subtle bottom radial glow
    const bottomGlow = ctx.createRadialGradient(width / 2, height - 120, 20, width / 2, height - 120, 520);
    bottomGlow.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
    bottomGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 0, width, height);

    // Subtle geometric lattice dots
    ctx.save();
    ctx.fillStyle = 'rgba(234, 198, 102, 0.045)';
    for (let y = 70; y < height - 50; y += 64) {
      for (let x = 70; x < width - 50; x += 64) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Outer & inner ornate gold borders
    ctx.strokeStyle = 'rgba(218, 180, 72, 0.55)';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 42, 42, width - 84, height - 84, 34);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(218, 180, 72, 0.24)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 58, 58, width - 116, height - 116, 26);
    ctx.stroke();

    // Corner gold diamonds
    const corners: [number, number][] = [
      [58, 58],
      [width - 58, 58],
      [58, height - 58],
      [width - 58, height - 58],
    ];
    ctx.fillStyle = '#d4af37';
    for (const [cx, cy] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }

    // Center RTL drawing config
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Header badge / title pill
    const badgeLabel = title.trim() || 'يقين';
    ctx.font = `700 30px ${SANS_FAMILY}`;
    const badgeMetrics = ctx.measureText(badgeLabel);
    const badgeW = Math.min(width - 220, Math.max(220, badgeMetrics.width + 90));
    const badgeH = 62;
    const badgeX = (width - badgeW) / 2;
    const badgeY = 104;

    drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 31);
    ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f3d98b';
    ctx.fillText(badgeLabel, width / 2, badgeY + badgeH / 2 + 1);

    // Optional subtitle under pill
    let contentTopY = 215;
    if (subtitle && subtitle.trim()) {
      ctx.font = `600 26px ${SANS_FAMILY}`;
      ctx.fillStyle = 'rgba(212, 232, 224, 0.85)';
      ctx.fillText(subtitle.trim(), width / 2, 204);
      contentTopY = 250;
    }

    // Decorative gold divider above text
    const divGrad = ctx.createLinearGradient(width / 2 - 210, 0, width / 2 + 210, 0);
    divGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
    divGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.8)');
    divGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = divGrad;
    ctx.fillRect(width / 2 - 210, contentTopY, 420, 2.5);

    // Main content panel area
    const textAreaTop = contentTopY + 34;
    const textAreaBottom = source ? 1055 : 1125;
    const textAreaHeight = textAreaBottom - textAreaTop;
    const maxTextWidth = width - 200;

    // Auto-fit font size so long hadiths/duas never clip or overflow
    const cleanText = text.trim();
    const candidateSizes = [54, 48, 44, 40, 36, 33, 30, 27, 24, 22];
    let chosenSize = 22;
    let lines: string[] = [];
    let lineHeight = 36;

    for (const sz of candidateSizes) {
      ctx.font = `700 ${sz}px ${FONT_FAMILY}`;
      const wrapped = wrapRtlLines(ctx, cleanText, maxTextWidth);
      const lh = Math.round(sz * 1.62);
      const totalH = wrapped.reduce((acc, ln) => acc + (ln === '' ? Math.round(lh * 0.45) : lh), 0);
      if (totalH <= textAreaHeight - 24) {
        chosenSize = sz;
        lines = wrapped;
        lineHeight = lh;
        break;
      }
      chosenSize = sz;
      lines = wrapped;
      lineHeight = lh;
    }

    // Clip gracefully if text is extraordinarily long
    ctx.save();
    ctx.beginPath();
    ctx.rect(86, textAreaTop, width - 172, textAreaHeight);
    ctx.clip();

    ctx.font = `700 ${chosenSize}px ${FONT_FAMILY}`;
    ctx.fillStyle = '#fdfbf3';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;

    const totalTextH = lines.reduce(
      (acc, ln) => acc + (ln === '' ? Math.round(lineHeight * 0.45) : lineHeight),
      0
    );
    let cursorY = textAreaTop + Math.max(lineHeight / 2, (textAreaHeight - totalTextH) / 2 + lineHeight / 2);

    for (const ln of lines) {
      if (ln === '') {
        cursorY += Math.round(lineHeight * 0.45);
        continue;
      }
      ctx.fillText(ln, width / 2, cursorY);
      cursorY += lineHeight;
    }
    ctx.restore();

    // Source line
    if (source && source.trim()) {
      ctx.fillStyle = divGrad;
      ctx.fillRect(width / 2 - 140, 1076, 280, 2);

      ctx.font = `600 28px ${SANS_FAMILY}`;
      ctx.fillStyle = '#f0d47e';
      const srcLines = wrapRtlLines(ctx, source.trim(), width - 220).slice(0, 2);
      srcLines.forEach((sLine, idx) => {
        ctx.fillText(sLine, width / 2, 1116 + idx * 38);
      });
    }

    // Footer bar with Yaqeen logo + name
    const footerY = 1228;
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(110, 1172);
    ctx.lineTo(width - 110, 1172);
    ctx.stroke();

    const logo = await loadImage(yaqeenLogoUrl);
    const logoSize = 68;
    const brandBlockCenterX = width / 2;

    if (logo) {
      const logoX = brandBlockCenterX + 86;
      const logoY = footerY - logoSize / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(logoX, footerY, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo, logoX - logoSize / 2, logoY, logoSize, logoSize);
      ctx.restore();

      ctx.strokeStyle = '#d4af37';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(logoX, footerY, logoSize / 2 + 1, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = 'right';
    ctx.font = `800 32px ${SANS_FAMILY}`;
    ctx.fillStyle = '#f3d98b';
    ctx.fillText('يقين', brandBlockCenterX + 34, footerY - 12);

    ctx.font = `500 22px ${SANS_FAMILY}`;
    ctx.fillStyle = 'rgba(218, 236, 229, 0.8)';
    ctx.fillText('منصة دينية إسلامية شاملة', brandBlockCenterX + 34, footerY + 20);

    // Subtle tagline left side inside footer
    ctx.textAlign = 'left';
    ctx.font = `500 20px ${SANS_FAMILY}`;
    ctx.fillStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.fillText('صدقة جارية لوجه الله', 110, footerY + 4);

    // Trigger PNG download
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${sanitizeFilename(filename || title || 'yaqeen')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    return true;
  } catch (err) {
    console.error('Failed to save card image:', err);
    return false;
  }
}

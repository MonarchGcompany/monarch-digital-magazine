import { MANDATORY_DISCLAIMER } from '../types/editorial';
import {
  INSTAGRAM_FORMAT_SPECS,
  type InstagramFormat,
  type VisualLayer,
  type VisualSlide,
} from '../types/studio';
import { isSafeMediaUrl } from './urlSafety';

export interface ExportValidationResult {
  valid: boolean;
  errors: string[];
}

interface TextBox {
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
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
  return lines.length > 0 ? lines : [''];
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!url || !isSafeMediaUrl(url)) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    const timer = window.setTimeout(() => resolve(null), 5000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function boxesOverlap(a: TextBox, b: TextBox): boolean {
  const margin = 4;
  return !(
    a.x2 - margin <= b.x1 ||
    b.x2 - margin <= a.x1 ||
    a.y2 - margin <= b.y1 ||
    b.y2 - margin <= a.y1
  );
}

/**
 * Validates that mandatory RPG disclaimer exists, no text clips outside the canvas,
 * and no visible text layers overlap each other.
 */
export function validateSlideForExport(
  slide: VisualSlide,
  format: InstagramFormat
): ExportValidationResult {
  const errors: string[] = [];
  const spec = INSTAGRAM_FORMAT_SPECS[format];
  const W = spec.width;
  const H = spec.height;

  // 1. Mandatory disclaimer check
  if (!slide.disclaimer || !MANDATORY_DISCLAIMER.includes('REVISTA DIGITAL FICTÍCIA')) {
    errors.push('O aviso obrigatório RPG está ausente.');
  }
  if (slide.disclaimer.fontSize < 14) {
    errors.push('O tamanho do aviso obrigatório RPG está pequeno demais para leitura no celular.');
  }

  // 2. Measure text boxes on an offscreen canvas
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { valid: false, errors: ['Canvas 2D indisponível neste navegador.'] };
  }

  const boxes: TextBox[] = [];

  for (const layer of slide.layers) {
    if (!layer.visible || layer.type === 'image' || layer.type === 'line') continue;
    const text = layer.type === 'logo' ? layer.text || 'MONARCH' : layer.text;
    if (!text.trim()) continue;

    const fontFace =
      layer.fontFamily === 'serif'
        ? '"Cormorant Garamond", Georgia, serif'
        : '"Plus Jakarta Sans", system-ui, sans-serif';
    ctx.font = `${layer.italic ? 'italic ' : ''}500 ${layer.fontSize}px ${fontFace}`;

    const boxW = (layer.width / 100) * W;
    const lines = wrapLines(ctx, text, Math.max(80, boxW));
    const lineHeight = layer.fontSize * 1.18;
    const totalH = lines.length * lineHeight;

    const x1 = (layer.x / 100) * W;
    const y1 = (layer.y / 100) * H;
    const x2 = x1 + boxW;
    const y2 = y1 + totalH;

    if (x1 < -4 || y1 < -4 || x2 > W + 4 || y2 > H + 4) {
      errors.push(`A camada "${layer.label}" está cortada fora dos limites do canvas.`);
    }

    boxes.push({ label: layer.label, x1, y1, x2, y2 });
  }

  // Disclaimer reserved box
  const discFont = Math.max(14, slide.disclaimer.fontSize);
  const discH = discFont * 2.2;
  const discY =
    slide.disclaimer.position === 'top-center' ? 24 : H - discH - 24;
  boxes.push({
    label: 'Aviso obrigatório RPG',
    x1: 36,
    y1: discY,
    x2: W - 36,
    y2: discY + discH,
  });

  // 3. Overlap check
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      if (boxesOverlap(boxes[i], boxes[j])) {
        errors.push(
          `Sobreposição detectada entre "${boxes[i].label}" e "${boxes[j].label}".`
        );
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export async function exportSlideToDataUrl(
  slide: VisualSlide,
  format: InstagramFormat,
  mimeType: 'image/png' | 'image/jpeg'
): Promise<{ dataUrl: string; validation: ExportValidationResult }> {
  const validation = validateSlideForExport(slide, format);
  if (!validation.valid) {
    return { dataUrl: '', validation };
  }

  const spec = INSTAGRAM_FORMAT_SPECS[format];
  const W = spec.width;
  const H = spec.height;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      dataUrl: '',
      validation: { valid: false, errors: ['Canvas 2D indisponível.'] },
    };
  }

  // Background
  ctx.fillStyle = slide.backgroundColor || '#0B0B0B';
  ctx.fillRect(0, 0, W, H);

  // Render layers in order
  for (const layer of slide.layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));

    const x = (layer.x / 100) * W;
    const y = (layer.y / 100) * H;
    const w = (layer.width / 100) * W;
    const h = (layer.height / 100) * H;

    if (layer.type === 'image' && layer.imageUrl) {
      const img = await loadImage(layer.imageUrl);
      if (img) {
        const zoom = layer.zoom ?? 1;
        const imgRatio = img.width / img.height;
        const boxRatio = w / h;
        let drawW = w;
        let drawH = h;
        if (imgRatio > boxRatio) {
          drawH = h * zoom;
          drawW = drawH * imgRatio;
        } else {
          drawW = w * zoom;
          drawH = drawW / imgRatio;
        }
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
      }
    } else if (layer.type === 'line') {
      ctx.fillStyle = layer.color || '#967B4F';
      ctx.fillRect(x, y, w, Math.max(2, layer.fontSize / 12));
    } else {
      drawTextLayer(ctx, layer, x, y, w);
    }

    ctx.restore();
  }

  // Always draw non-removable mandatory RPG disclaimer badge last
  drawDisclaimerBadge(ctx, slide, W, H);

  try {
    const dataUrl =
      mimeType === 'image/jpeg'
        ? canvas.toDataURL('image/jpeg', 0.94)
        : canvas.toDataURL('image/png');
    return { dataUrl, validation: { valid: true, errors: [] } };
  } catch {
    return {
      dataUrl: '',
      validation: {
        valid: false,
        errors: [
          'A imagem externa bloqueou a exportação CORS no navegador. Utilize imagens hospedadas no mesmo domínio ou com CORS habilitado.',
        ],
      },
    };
  }
}

function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: VisualLayer,
  x: number,
  y: number,
  w: number
) {
  const fontFace =
    layer.fontFamily === 'serif'
      ? '"Cormorant Garamond", Georgia, serif'
      : '"Plus Jakarta Sans", system-ui, sans-serif';
  ctx.font = `${layer.italic ? 'italic ' : ''}500 ${layer.fontSize}px ${fontFace}`;
  ctx.fillStyle = layer.color || '#F7F5F0';
  ctx.textBaseline = 'top';
  ctx.textAlign = layer.align;

  const lines = wrapLines(ctx, layer.text || '', Math.max(80, w));
  const lineHeight = layer.fontSize * 1.18;
  const anchorX =
    layer.align === 'center' ? x + w / 2 : layer.align === 'right' ? x + w : x;

  lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, y + idx * lineHeight);
  });
}

function drawDisclaimerBadge(
  ctx: CanvasRenderingContext2D,
  slide: VisualSlide,
  W: number,
  H: number
) {
  const disc = slide.disclaimer;
  const fontSize = Math.max(14, disc.fontSize);
  ctx.save();
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const textWidth = ctx.measureText(MANDATORY_DISCLAIMER).width;
  const padX = 22;
  const padY = 12;
  const badgeW = Math.min(W - 48, textWidth + padX * 2);
  const badgeH = fontSize + padY * 2;

  let bx = (W - badgeW) / 2;
  let by = H - badgeH - 28;
  if (disc.position === 'top-center') by = 28;
  if (disc.position === 'bottom-left') bx = 28;
  if (disc.position === 'bottom-right') bx = W - badgeW - 28;

  ctx.fillStyle = disc.backgroundColor || 'rgba(11,11,11,0.82)';
  ctx.fillRect(bx, by, badgeW, badgeH);
  ctx.fillStyle = disc.textColor || '#F7F5F0';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(
    MANDATORY_DISCLAIMER,
    bx + badgeW / 2,
    by + badgeH / 2,
    badgeW - 20
  );
  ctx.restore();
}

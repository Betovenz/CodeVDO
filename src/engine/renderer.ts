import {
  EasingType,
  Keyframe,
  VideoClip,
  VideoSpec,
} from '../types/video';

export interface RenderedClipBounds {
  clipId: string;
  trackId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MediaCache {
  images: Map<string, HTMLImageElement>;
  videos: Map<string, HTMLVideoElement>;
  audios: Map<string, HTMLAudioElement>;
}

export function applyEasing(t: number, easing: EasingType = 'easeOut'): number {
  const clamped = Math.max(0, Math.min(1, t));
  switch (easing) {
    case 'linear':
      return clamped;
    case 'easeIn':
      return clamped * clamped * clamped;
    case 'easeOut':
      return 1 - Math.pow(1 - clamped, 3);
    case 'easeInOut':
      return clamped < 0.5
        ? 4 * clamped * clamped * clamped
        : 1 - Math.pow(-2 * clamped + 2, 3) / 2;
    case 'spring': {
      const c4 = (2 * Math.PI) / 3;
      return clamped === 0
        ? 0
        : clamped === 1
        ? 1
        : Math.pow(2, -10 * clamped) * Math.sin((clamped * 10 - 0.75) * c4) + 1;
    }
    case 'bounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      let x = clamped;
      if (x < 1 / d1) {
        return n1 * x * x;
      } else if (x < 2 / d1) {
        return n1 * (x -= 1.5 / d1) * x + 0.75;
      } else if (x < 2.5 / d1) {
        return n1 * (x -= 2.25 / d1) * x + 0.9375;
      } else {
        return n1 * (x -= 2.625 / d1) * x + 0.984375;
      }
    }
    default:
      return clamped;
  }
}

interface ComputedTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  opacity: number;
  width?: number;
  height?: number;
  textProgress: number;
  glitchOffset: number;
}

function computeClipTransform(clip: VideoClip, localTime: number): ComputedTransform {
  let x = clip.x;
  let y = clip.y;
  let scale = clip.scale ?? 1;
  let rotation = clip.rotation ?? 0;
  let opacity = clip.opacity ?? 1;
  let width = clip.width;
  let height = clip.height;
  let textProgress = 1;
  let glitchOffset = 0;

  // Apply continuous camera zoom/pan effect if set
  if (clip.zoomEffect && clip.zoomEffect !== 'none') {
    const progress = applyEasing(localTime / Math.max(0.1, clip.duration), 'easeInOut');
    switch (clip.zoomEffect) {
      case 'zoomIn':
        scale *= 1 + 0.28 * progress;
        break;
      case 'zoomOut':
        scale *= 1.28 - 0.28 * progress;
        break;
      case 'panLeft':
        scale *= 1.22;
        x += (0.5 - progress) * 140;
        break;
      case 'panRight':
        scale *= 1.22;
        x += (progress - 0.5) * 140;
        break;
      case 'panUp':
        scale *= 1.22;
        y += (0.5 - progress) * 180;
        break;
      case 'kenBurns':
        scale *= 1.05 + 0.22 * progress;
        x += (0.5 - progress) * 70;
        y += (0.5 - progress) * 50;
        break;
    }
  }

  // Apply keyframes if defined
  if (clip.keyframes && clip.keyframes.length > 0) {
    const sorted = [...clip.keyframes].sort((a, b) => a.time - b.time);
    x = interpolateKeyframeProp(sorted, localTime, 'x', x);
    y = interpolateKeyframeProp(sorted, localTime, 'y', y);
    scale = interpolateKeyframeProp(sorted, localTime, 'scale', scale);
    rotation = interpolateKeyframeProp(sorted, localTime, 'rotation', rotation);
    opacity = interpolateKeyframeProp(sorted, localTime, 'opacity', opacity);
    if (width !== undefined) width = interpolateKeyframeProp(sorted, localTime, 'width', width);
    if (height !== undefined) height = interpolateKeyframeProp(sorted, localTime, 'height', height);
  }

  const transDur = Math.min(clip.transitionDuration ?? 0.35, clip.duration * 0.45);

  // Enter transition
  if (clip.enter && clip.enter !== 'none' && transDur > 0 && localTime < transDur) {
    const rawP = localTime / transDur;
    const p = applyEasing(rawP, clip.enter === 'scaleUp' ? 'spring' : 'easeOut');
    const inv = 1 - p;

    switch (clip.enter) {
      case 'fade':
        opacity *= p;
        break;
      case 'slideUp':
        opacity *= p;
        y += inv * 70;
        break;
      case 'slideDown':
        opacity *= p;
        y -= inv * 70;
        break;
      case 'slideLeft':
        opacity *= p;
        x += inv * 100;
        break;
      case 'slideRight':
        opacity *= p;
        x -= inv * 100;
        break;
      case 'scaleUp':
        opacity *= Math.min(1, rawP * 2.5);
        scale *= 0.45 + 0.55 * p;
        break;
      case 'typewriter':
        textProgress = Math.max(0, Math.min(1, localTime / Math.max(0.4, clip.duration * 0.65)));
        break;
      case 'glitch':
        opacity *= Math.min(1, rawP * 2.5);
        glitchOffset = Math.sin(localTime * 90) * inv * 18;
        break;
    }
  } else if (clip.enter === 'typewriter') {
    textProgress = Math.max(0, Math.min(1, localTime / Math.max(0.4, clip.duration * 0.65)));
  }

  // Exit transition
  const timeRemaining = clip.duration - localTime;
  if (clip.exit && clip.exit !== 'none' && transDur > 0 && timeRemaining < transDur) {
    const rawP = Math.max(0, timeRemaining / transDur);
    const p = applyEasing(rawP, 'easeIn');
    const inv = 1 - p;

    switch (clip.exit) {
      case 'fade':
        opacity *= p;
        break;
      case 'slideUp':
        opacity *= p;
        y -= inv * 65;
        break;
      case 'slideDown':
        opacity *= p;
        y += inv * 65;
        break;
      case 'slideLeft':
        opacity *= p;
        x -= inv * 90;
        break;
      case 'slideRight':
        opacity *= p;
        x += inv * 90;
        break;
      case 'scaleUp':
        opacity *= p;
        scale *= 0.5 + 0.5 * p;
        break;
      case 'glitch':
        opacity *= p;
        glitchOffset = Math.cos(localTime * 110) * inv * 20;
        break;
    }
  }

  return {
    x,
    y,
    scale,
    rotation,
    opacity: Math.max(0, Math.min(1, opacity)),
    width,
    height,
    textProgress,
    glitchOffset,
  };
}

function interpolateKeyframeProp(
  keyframes: Keyframe[],
  localTime: number,
  prop: keyof Omit<Keyframe, 'time' | 'easing'>,
  fallback: number
): number {
  const relevant = keyframes.filter((k) => k[prop] !== undefined);
  if (relevant.length === 0) return fallback;
  if (localTime <= relevant[0].time) return relevant[0][prop] as number;
  if (localTime >= relevant[relevant.length - 1].time) {
    return relevant[relevant.length - 1][prop] as number;
  }

  for (let i = 0; i < relevant.length - 1; i++) {
    const curr = relevant[i];
    const next = relevant[i + 1];
    if (localTime >= curr.time && localTime <= next.time) {
      const span = Math.max(0.0001, next.time - curr.time);
      const t = (localTime - curr.time) / span;
      const eased = applyEasing(t, next.easing || 'easeInOut');
      const v0 = curr[prop] as number;
      const v1 = next[prop] as number;
      return v0 + (v1 - v0) * eased;
    }
  }
  return fallback;
}

function fillStyleFromColorString(
  ctx: CanvasRenderingContext2D,
  colorStr: string | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallback = '#ffffff'
): string | CanvasGradient {
  if (!colorStr) return fallback;
  if (colorStr.startsWith('linear-gradient')) {
    const colors = colorStr.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g);
    if (colors && colors.length >= 2) {
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      colors.forEach((c, idx) => {
        grad.addColorStop(idx / (colors.length - 1), c);
      });
      return grad;
    }
  }
  if (colorStr.startsWith('radial-gradient')) {
    const colors = colorStr.match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]+\)/g);
    if (colors && colors.length >= 2) {
      const cx = x + w / 2;
      const cy = y + h / 2;
      const r = Math.max(w, h) * 0.65;
      const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, r);
      colors.forEach((c, idx) => {
        grad.addColorStop(idx / (colors.length - 1), c);
      });
      return grad;
    }
  }
  return colorStr;
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  spec: VideoSpec,
  timeSec: number,
  mediaCache?: MediaCache,
  selectedClipId?: string | null,
  showHudSelection = true
): RenderedClipBounds[] {
  const { width, height, background, gridOverlay } = spec.meta;
  const boundsList: RenderedClipBounds[] = [];

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background
  ctx.fillStyle = fillStyleFromColorString(ctx, background, 0, 0, width, height, '#070a14');
  ctx.fillRect(0, 0, width, height);

  // 2. Optional Studio Grid Overlay
  if (gridOverlay) {
    drawStudioGrid(ctx, width, height, timeSec);
  }

  // 3. Render Tracks in order (bottom to top)
  for (const track of spec.tracks) {
    if (track.hidden) continue;

    for (const clip of track.clips) {
      if (timeSec < clip.start || timeSec > clip.start + clip.duration) {
        continue;
      }

      if (clip.type === 'audio') {
        continue;
      }

      const localTime = timeSec - clip.start;
      const tf = computeClipTransform(clip, localTime);
      if (tf.opacity <= 0.001) continue;

      ctx.save();
      ctx.globalAlpha = tf.opacity;

      // Apply CSS-like canvas filters if specified
      const filters: string[] = [];
      if (clip.filter?.blur) filters.push(`blur(${clip.filter.blur}px)`);
      if (clip.filter?.brightness) filters.push(`brightness(${clip.filter.brightness}%)`);
      if (clip.filter?.contrast) filters.push(`contrast(${clip.filter.contrast}%)`);
      if (clip.filter?.grayscale) filters.push(`grayscale(${clip.filter.grayscale}%)`);
      if (clip.filter?.hueRotate) filters.push(`hue-rotate(${clip.filter.hueRotate}deg)`);
      if (filters.length > 0) {
        ctx.filter = filters.join(' ');
      }

      if (clip.filter?.glowColor) {
        ctx.shadowColor = clip.filter.glowColor;
        ctx.shadowBlur = clip.filter.glowBlur ?? 28;
      }

      ctx.translate(tf.x + tf.glitchOffset, tf.y);
      if (tf.rotation !== 0) {
        ctx.rotate((tf.rotation * Math.PI) / 180);
      }
      if (tf.scale !== 1) {
        ctx.scale(tf.scale, tf.scale);
      }

      let boxW = tf.width ?? 300;
      let boxH = tf.height ?? 120;

      switch (clip.type) {
        case 'particles': {
          boxW = tf.width ?? width;
          boxH = tf.height ?? height;
          drawParticlesClip(ctx, clip, localTime, boxW, boxH);
          break;
        }
        case 'ui-card': {
          boxW = tf.width ?? width * 0.92;
          boxH = tf.height ?? height * 0.78;
          drawUiCardClip(ctx, clip, localTime, boxW, boxH);
          break;
        }
        case 'shape': {
          boxW = tf.width ?? 400;
          boxH = tf.height ?? 240;
          drawShapeClip(ctx, clip, localTime, boxW, boxH);
          break;
        }
        case 'text': {
          const dims = drawTextClip(ctx, clip, tf.textProgress);
          boxW = dims.w;
          boxH = dims.h;
          break;
        }
        case 'subtitle': {
          const dims = drawSubtitleClip(ctx, clip, width, tf.textProgress);
          boxW = dims.w;
          boxH = dims.h;
          break;
        }
        case 'code': {
          boxW = tf.width ?? 920;
          boxH = tf.height ?? 440;
          drawCodeWindowClip(ctx, clip, localTime, boxW, boxH);
          break;
        }
        case 'counter': {
          boxW = tf.width ?? 420;
          boxH = tf.height ?? 190;
          drawCounterClip(ctx, clip, localTime, boxW, boxH);
          break;
        }
        case 'waveform': {
          boxW = tf.width ?? 640;
          boxH = tf.height ?? 140;
          drawWaveformClip(ctx, clip, timeSec, boxW, boxH);
          break;
        }
        case 'image':
        case 'video': {
          boxW = tf.width ?? width;
          boxH = tf.height ?? height;
          drawMediaClip(ctx, clip, localTime, boxW, boxH, spec, mediaCache);
          break;
        }
      }

      ctx.restore();

      const finalW = boxW * tf.scale;
      const finalH = boxH * tf.scale;
      const b: RenderedClipBounds = {
        clipId: clip.id,
        trackId: track.id,
        x: tf.x - finalW / 2,
        y: tf.y - finalH / 2,
        width: finalW,
        height: finalH,
      };
      boundsList.push(b);

      if (showHudSelection && selectedClipId === clip.id) {
        ctx.save();
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(b.x - 6, b.y - 6, b.width + 12, b.height + 12);

        ctx.setLineDash([]);
        ctx.fillStyle = '#818cf8';
        const corners = [
          [b.x - 6, b.y - 6],
          [b.x + b.width + 6, b.y - 6],
          [b.x - 6, b.y + b.height + 6],
          [b.x + b.width + 6, b.y + b.height + 6],
        ];
        for (const [cx, cy] of corners) {
          ctx.fillRect(cx - 5, cy - 5, 10, 10);
        }
        ctx.restore();
      }
    }
  }

  ctx.restore();
  return boundsList;
}

/**
 * Parses inline color segments like "{#fb923c:Shopee} {#ffffff:อยู่ใช่ไหม?}"
 */
interface ColoredSegment {
  text: string;
  color?: string;
}

function parseColoredSegments(line: string): ColoredSegment[] {
  const segments: ColoredSegment[] = [];
  const regex = /\{(#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: line.slice(lastIndex, match.index) });
    }
    segments.push({ color: match[1], text: match[2] });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < line.length) {
    segments.push({ text: line.slice(lastIndex) });
  }
  return segments.length > 0 ? segments : [{ text: line }];
}

function drawTextClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  textProgress: number
): { w: number; h: number } {
  const rawText = (clip.text ?? 'Sample Text').replace(/\\n/g, '\n');
  const fontSize = clip.fontSize ?? 64;
  const fontWeight = clip.fontWeight ?? 900;
  const fontFamily = clip.fontFamily ?? '"Kanit", "Prompt", "Inter", system-ui, sans-serif';
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';

  const lines = rawText.split('\n');
  const lineHeight = fontSize * 1.26;

  // Measure plain text width of each line
  const parsedLines = lines.map((line) => {
    const segs = parseColoredSegments(line);
    const totalW = segs.reduce((acc, s) => acc + ctx.measureText(s.text).width, 0);
    return { segs, totalW };
  });

  const maxLineW = Math.max(40, ...parsedLines.map((l) => l.totalW));
  const padX = clip.padding !== undefined ? clip.padding * 1.4 : clip.background ? 32 : 14;
  const padY = clip.padding !== undefined ? clip.padding : clip.background ? 18 : 10;
  const boxW = clip.width ?? maxLineW + padX * 2;
  const boxH = clip.height ?? lines.length * lineHeight + padY * 2;

  if (clip.background) {
    ctx.save();
    ctx.fillStyle = fillStyleFromColorString(
      ctx,
      clip.background,
      -boxW / 2,
      -boxH / 2,
      boxW,
      boxH,
      '#1e293b'
    );
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, clip.borderRadius ?? 18);
    ctx.fill();

    if (clip.borderColor) {
      ctx.strokeStyle = clip.borderColor;
      ctx.lineWidth = clip.borderWidth ?? 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  const defaultColor = clip.color || '#ffffff';
  const strokeColor = clip.textStrokeColor;
  const strokeWidth = clip.textStrokeWidth ?? (strokeColor ? Math.max(10, Math.round(fontSize * 0.22)) : 0);

  const startY = -((lines.length - 1) * lineHeight) / 2;

  parsedLines.forEach(({ segs, totalW }, lineIdx) => {
    const y = startY + lineIdx * lineHeight;
    let startX = -totalW / 2;
    if (clip.textAlign === 'left') startX = -boxW / 2 + padX;
    if (clip.textAlign === 'right') startX = boxW / 2 - padX - totalW;

    ctx.textAlign = 'left';

    // 1. Draw Heavy TikTok/Reels Stroke Pass first so outlines never overlap inner fills
    if (strokeColor && strokeWidth > 0) {
      let cursorX = startX;
      ctx.save();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.miterLimit = 2;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 5;

      for (const seg of segs) {
        const vis =
          textProgress < 1
            ? seg.text.slice(0, Math.ceil(seg.text.length * textProgress))
            : seg.text;
        ctx.strokeText(vis, cursorX, y);
        cursorX += ctx.measureText(seg.text).width;
      }
      ctx.restore();
    }

    // 2. Draw Colored Fill Pass
    let cursorX = startX;
    for (const seg of segs) {
      const vis =
        textProgress < 1
          ? seg.text.slice(0, Math.ceil(seg.text.length * textProgress))
          : seg.text;
      ctx.fillStyle = seg.color || defaultColor;
      ctx.fillText(vis, cursorX, y);
      cursorX += ctx.measureText(seg.text).width;
    }
  });

  return { w: boxW, h: boxH };
}

function drawSubtitleClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  canvasWidth: number,
  textProgress: number
): { w: number; h: number } {
  const rawText = (clip.text ?? '').replace(/\\n/g, '\n');
  const fontSize = clip.fontSize ?? 42;
  const fontWeight = clip.fontWeight ?? 700;
  const fontFamily = clip.fontFamily ?? '"Kanit", "Prompt", "Inter", system-ui, sans-serif';
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;

  // Auto-wrap long subtitle lines to fit within 86% of canvasWidth
  const maxWrapW = canvasWidth * 0.84;
  const rawParagraphs = rawText.split('\n');
  const wrappedLines: string[] = [];

  for (const para of rawParagraphs) {
    if (ctx.measureText(para).width <= maxWrapW) {
      wrappedLines.push(para);
    } else {
      const words = para.split(' ');
      if (words.length > 1) {
        let current = '';
        for (const w of words) {
          const test = current ? `${current} ${w}` : w;
          if (ctx.measureText(test).width > maxWrapW && current) {
            wrappedLines.push(current);
            current = w;
          } else {
            current = test;
          }
        }
        if (current) wrappedLines.push(current);
      } else {
        // Thai string without spaces: split near midpoint
        const mid = Math.ceil(para.length / 2);
        wrappedLines.push(para.slice(0, mid), para.slice(mid));
      }
    }
  }

  return drawTextClip(
    ctx,
    {
      ...clip,
      text: wrappedLines.join('\n'),
      fontSize,
      fontWeight,
      background: clip.background ?? 'rgba(9, 13, 22, 0.82)',
      color: clip.color ?? '#ffffff',
      textStrokeColor: clip.textStrokeColor ?? '#000000',
      textStrokeWidth: clip.textStrokeWidth ?? 8,
      borderRadius: clip.borderRadius ?? 20,
      padding: clip.padding ?? 18,
      borderColor: clip.borderColor ?? 'rgba(253, 224, 71, 0.45)',
      borderWidth: clip.borderWidth ?? 2,
    },
    textProgress
  );
}

/**
 * Renders a realistic Software / App Screen Recording UI Card (like Shopee Tax Tool)
 * so users can preview and generate App Promo videos even before uploading screenshots!
 */
function drawUiCardClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  localTime: number,
  w: number,
  h: number
) {
  const halfW = w / 2;
  const halfH = h / 2;
  const variant = clip.uiVariant || 'dashboard';
  const title = clip.uiTitle || 'Shopee Tax Tool';
  const subtitle = clip.uiSubtitle || 'สร้างเอกสารหลายชุดอัตโนมัติ';

  ctx.save();
  // Soft drop shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, clip.borderRadius ?? 24);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, clip.borderRadius ?? 24);
  ctx.clip();

  // Top App Header Bar
  const headerH = 82;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-halfW, -halfH, w, headerH);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-halfW, -halfH + headerH);
  ctx.lineTo(halfW, -halfH + headerH);
  ctx.stroke();

  // App Icon + Title + Ready Badge
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.roundRect(-halfW + 32, -halfH + 18, 46, 46, 12);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 28px "Kanit", "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, -halfW + 94, -halfH + 41);

  const titleW = ctx.measureText(title).width;
  ctx.fillStyle = '#dcfce7';
  ctx.beginPath();
  ctx.roundRect(-halfW + 108 + titleW, -halfH + 24, 118, 34, 999);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.font = '700 18px "Kanit", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('พร้อมใช้งาน', -halfW + 108 + titleW + 59, -halfH + 41);

  const bodyTop = -halfH + headerH + 28;
  const contentLeft = -halfW + 36;
  const contentW = w - 72;

  if (variant === 'invoice') {
    // Invoice / Tax Document Preview Table
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(contentLeft, bodyTop, 220, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 20px "Kanit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ใบกำกับภาษี / ใบเสร็จ', contentLeft + 110, bodyTop + 24);

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(contentLeft + 234, bodyTop, 160, 48, 12);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillText('หัก ณ ที่จ่าย', contentLeft + 314, bodyTop + 24);

    // Document paper box
    const docY = bodyTop + 68;
    const docH = h - headerH - 125;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(contentLeft, docY, contentW, docH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 26px "Kanit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tax Invoice / Receipt (Original)', 0, docY + 46);

    // Table header
    const tableY = docY + 95;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(contentLeft + 24, tableY, contentW - 48, 48);
    ctx.strokeRect(contentLeft + 24, tableY, contentW - 48, 220);

    ctx.fillStyle = '#475569';
    ctx.font = '700 18px "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Description', contentLeft + 44, tableY + 24);
    ctx.textAlign = 'right';
    ctx.fillText('Amount (THB)', contentLeft + contentW - 44, tableY + 24);

    const rows = [
      ['Shopee Affiliate Commission', '1,260.18'],
      ['VAT 7%', '88.21'],
      ['Withholding Tax (3%)', '-37.81'],
      ['Net Total Amount', '1,310.58'],
    ];
    rows.forEach(([desc, amt], idx) => {
      const ry = tableY + 75 + idx * 42;
      ctx.fillStyle = idx === 3 ? '#0f172a' : '#334155';
      ctx.font = idx === 3 ? '800 20px "Inter", sans-serif' : '500 18px "Inter", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(desc, contentLeft + 44, ry);
      ctx.textAlign = 'right';
      ctx.fillText(amt, contentLeft + contentW - 44, ry);
    });
  } else if (variant === 'explorer') {
    // Windows Explorer PDF Output List
    ctx.fillStyle = '#0f172a';
    ctx.font = '700 22px "Kanit", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('📁 This PC > Downloads > Shopee_Tax_Output_PDF', contentLeft, bodyTop + 20);

    const files = [
      { name: 'ใบเสร็จรับเงิน_ME001.pdf', date: '10/25/2026 12:05 PM', active: false },
      { name: 'ใบเสร็จรับเงิน_ME002.pdf', date: '10/25/2026 12:05 PM', active: false },
      { name: 'ใบเสร็จรับเงิน_ME003.pdf', date: '10/25/2026 12:05 PM', active: false },
      { name: 'ใบเสร็จรับเงิน_ME004.pdf', date: '10/25/2026 12:05 PM', active: true },
      { name: 'ใบหักณที่จ่าย_MR004.pdf', date: '10/25/2026 12:05 PM', active: true },
      { name: 'สรุปยอดภาษี_ประจำเดือน.xlsx', date: '10/25/2026 12:05 PM', active: false },
    ];

    files.forEach((f, idx) => {
      const fy = bodyTop + 60 + idx * 66;
      ctx.fillStyle = f.active ? '#dbeafe' : '#ffffff';
      ctx.strokeStyle = f.active ? '#60a5fa' : '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(contentLeft, fy, contentW, 54, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.roundRect(contentLeft + 16, fy + 12, 30, 30, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PDF', contentLeft + 31, fy + 27);

      ctx.fillStyle = '#0f172a';
      ctx.font = '600 20px "Kanit", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(f.name, contentLeft + 62, fy + 27);

      ctx.fillStyle = '#64748b';
      ctx.font = '500 16px "Inter", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(f.date, contentLeft + contentW - 20, fy + 27);
    });
  } else {
    // Dashboard / Auto-Run Cards View
    ctx.fillStyle = '#64748b';
    ctx.font = '600 18px "Kanit", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('เอกสารภาษี • ระบบจัดการอัตโนมัติ', contentLeft, bodyTop + 10);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 32px "Kanit", sans-serif';
    ctx.fillText(subtitle, contentLeft, bodyTop + 50);

    // Folder Input Box
    const boxY = bodyTop + 88;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(contentLeft, boxY, contentW, 130, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(contentLeft + 20, boxY + 20, contentW - 40, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText('C:/Users/Downloads/Shopee_Tax_2026_Batch', contentLeft + 36, boxY + 42);

    // Search Button + Status Pill
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(contentLeft + 20, boxY + 76, 130, 38, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px "Kanit", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ค้นหาไฟล์', contentLeft + 85, boxY + 95);

    ctx.fillStyle = '#f0fdf4';
    ctx.strokeStyle = '#86efac';
    ctx.beginPath();
    ctx.roundRect(contentLeft + 166, boxY + 76, contentW - 186, 38, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#166534';
    ctx.textAlign = 'left';
    ctx.fillText('✓ พบ 9 ชุดเอกสาร - พร้อมรันเลขใบกำกับภาษีอัตโนมัติ', contentLeft + 184, boxY + 95);

    // Auto-run document cards
    for (let cIdx = 0; cIdx < 2; cIdx++) {
      const cardY = boxY + 152 + cIdx * 155;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(contentLeft, cardY, contentW, 138, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 22px "Kanit", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`การ์ด ${cIdx + 1} • ชุดเอกสาร #0${cIdx + 1}`, contentLeft + 24, cardY + 34);

      ctx.fillStyle = '#dcfce7';
      ctx.beginPath();
      ctx.roundRect(contentLeft + 270, cardY + 18, 74, 30, 999);
      ctx.fill();
      ctx.fillStyle = '#15803d';
      ctx.font = '700 15px "Kanit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('พร้อม', contentLeft + 307, cardY + 33);

      // Running number field
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#94a3b8';
      ctx.beginPath();
      ctx.roundRect(contentLeft + 24, cardY + 66, contentW - 48, 50, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ME00${cIdx + 1}  —  ยอดสุทธิ ${(1346.71 + cIdx * 147.3).toFixed(2)} บาท`, contentLeft + 42, cardY + 91);
    }
  }

  // Animated Mouse Cursor clicking across the UI
  const cursorX = Math.sin(localTime * 2.2) * (w * 0.18);
  const cursorY = Math.cos(localTime * 1.7) * (h * 0.15);
  drawAnimatedCursor(ctx, cursorX, cursorY, localTime);

  ctx.restore();

  // Outer card border
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, clip.borderRadius ?? 24);
  ctx.stroke();
}

function drawAnimatedCursor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  localTime: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Click ripple ring
  const pulse = (localTime * 1.8) % 1;
  if (pulse < 0.45) {
    const r = 12 + pulse * 65;
    ctx.strokeStyle = `rgba(37, 99, 235, ${1 - pulse / 0.45})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Pointer arrow
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 32);
  ctx.lineTo(9, 24);
  ctx.lineTo(16, 38);
  ctx.lineTo(22, 35);
  ctx.lineTo(15, 21);
  ctx.lineTo(26, 21);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStudioGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number
) {
  ctx.save();
  ctx.strokeStyle = 'rgba(99, 102, 241, 0.08)';
  ctx.lineWidth = 1;
  const step = 60;
  const offset = (timeSec * 12) % step;

  for (let x = offset; x < width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = offset; y < height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticlesClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  localTime: number,
  w: number,
  h: number
) {
  const count = clip.bars ?? 42;
  const speed = clip.speed ?? 1;
  const accent = clip.accentColor || '#6366f1';
  const halfW = w / 2;
  const halfH = h / 2;

  const pts: Array<{ x: number; y: number; r: number }> = [];
  for (let i = 0; i < count; i++) {
    const seed1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const seed2 = Math.cos(i * 45.164 + 12.345) * 23421.6312;
    const fx = seed1 - Math.floor(seed1);
    const fy = seed2 - Math.floor(seed2);

    const px = ((fx * w + localTime * 38 * speed * (i % 2 === 0 ? 1 : -0.7)) % w + w) % w - halfW;
    const py = ((fy * h - localTime * 28 * speed * (0.5 + (i % 5) * 0.2)) % h + h) % h - halfH;
    const r = 2 + (i % 4) * 1.3;
    pts.push({ x: px, y: py, r });
  }

  ctx.strokeStyle = accent;
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const dx = pts[i].x - pts[j].x;
      const dy = pts[i].y - pts[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 180) {
        ctx.save();
        ctx.globalAlpha *= (1 - dist / 180) * 0.28;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  ctx.fillStyle = accent;
  for (const p of pts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShapeClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  localTime: number,
  w: number,
  h: number
) {
  const halfW = w / 2;
  const halfH = h / 2;
  const radius = clip.borderRadius ?? (clip.shapeType === 'pill' ? Math.min(w, h) / 2 : 20);
  const fill = fillStyleFromColorString(
    ctx,
    clip.fill || clip.background,
    -halfW,
    -halfH,
    w,
    h,
    'rgba(30, 41, 59, 0.75)'
  );

  if (clip.shapeType === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    if (clip.fill || clip.background) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (clip.stroke) {
      ctx.strokeStyle = clip.stroke;
      ctx.lineWidth = clip.strokeWidth ?? 3;
      ctx.stroke();
    }
    return;
  }

  if (clip.shapeType === 'ring') {
    const r = Math.min(w, h) / 2;
    const progress = Math.min(1, localTime / Math.max(0.2, clip.duration * 0.8));
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = clip.strokeWidth ?? 12;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = clip.stroke || clip.accentColor || '#6366f1';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * applyEasing(progress, 'easeOut'));
    ctx.stroke();
    return;
  }

  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, radius);
  if (clip.fill || clip.background) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (clip.stroke || clip.borderColor) {
    ctx.strokeStyle = clip.stroke || clip.borderColor!;
    ctx.lineWidth = clip.strokeWidth ?? clip.borderWidth ?? 2;
    ctx.stroke();
  }
}

function drawCodeWindowClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  localTime: number,
  w: number,
  h: number
) {
  const halfW = w / 2;
  const halfH = h / 2;
  const radius = clip.borderRadius ?? 18;

  const isMatrix = clip.theme === 'matrix';
  const isDracula = clip.theme === 'dracula';
  const bg = isMatrix ? '#041208' : isDracula ? '#1e1f29' : '#0b1020';
  const headerBg = isMatrix ? '#072210' : isDracula ? '#282a36' : '#131b31';
  const borderCol = isMatrix ? '#10b981' : isDracula ? '#bd93f9' : '#334155';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, radius);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, radius);
  ctx.clip();

  const headerH = 44;
  ctx.fillStyle = headerBg;
  ctx.fillRect(-halfW, -halfH, w, headerH);

  const dots = ['#ef4444', '#f59e0b', '#10b981'];
  dots.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(-halfW + 24 + i * 20, -halfH + headerH / 2, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clip.windowTitle || 'video-script.vdo', 0, -halfH + headerH / 2);

  const rawCode =
    clip.code ||
    `@video "CodeVDO" 1920x1080 60fps\ntrack "Hero" {\n  clip text "Video is Code" from=0s for=5s\n}`;
  const isTypewriter = clip.typewriter ?? true;
  const typeDur = Math.max(0.6, clip.duration * 0.72);
  const progress = isTypewriter ? Math.min(1, localTime / typeDur) : 1;
  const visibleChars = Math.floor(rawCode.length * progress);
  const visibleCode = rawCode.slice(0, visibleChars);

  const fontSize = clip.fontSize ?? 21;
  const lineHeight = fontSize * 1.52;
  ctx.font = `500 ${fontSize}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const codeLines = visibleCode.split('\n');
  const startX = -halfW + 26;
  const startY = -halfH + headerH + 22;

  codeLines.forEach((line, idx) => {
    const lineNum = idx + 1;
    const y = startY + idx * lineHeight;

    if (clip.highlightLines && clip.highlightLines.includes(lineNum)) {
      ctx.fillStyle = 'rgba(99, 102, 241, 0.16)';
      ctx.fillRect(-halfW, y - 3, w, lineHeight);
    }

    ctx.fillStyle = '#475569';
    ctx.fillText(String(lineNum).padStart(2, ' '), startX, y);

    drawSyntaxColoredLine(ctx, line, startX + fontSize * 2.4, y, isMatrix);
  });

  if (isTypewriter && (progress < 1 || Math.floor(localTime * 2.5) % 2 === 0)) {
    const lastLine = codeLines[codeLines.length - 1] || '';
    const cursorX = startX + fontSize * 2.4 + ctx.measureText(lastLine).width + 3;
    const cursorY = startY + (codeLines.length - 1) * lineHeight;
    ctx.fillStyle = isMatrix ? '#10b981' : '#818cf8';
    ctx.fillRect(cursorX, cursorY + 2, Math.max(9, fontSize * 0.48), fontSize + 2);
  }

  ctx.restore();

  ctx.strokeStyle = clip.borderColor || borderCol;
  ctx.lineWidth = clip.borderWidth ?? 1.5;
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, radius);
  ctx.stroke();
}

function drawSyntaxColoredLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  isMatrix: boolean
) {
  if (line.trim().startsWith('#') || line.trim().startsWith('//')) {
    ctx.fillStyle = '#64748b';
    ctx.fillText(line, x, y);
    return;
  }

  const tokenRegex =
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(@\w+|\b(?:track|clip|const|let|function|return|export|import|from|for|at|size|enter|exit|bg|color|text|code|shape|counter|waveform|particles|true|false)\b)|(\b\d+(?:\.\d+)?(?:s|fps|px|x\d+)?\b)|([^\s"']+|\s+)/g;

  let cursorX = x;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(line)) !== null) {
    const token = match[0];
    if (match[1]) {
      ctx.fillStyle = isMatrix ? '#86efac' : '#34d399';
    } else if (match[2]) {
      ctx.fillStyle = token.startsWith('@')
        ? '#f472b6'
        : isMatrix
        ? '#4ade80'
        : '#818cf8';
    } else if (match[3]) {
      ctx.fillStyle = '#fbbf24';
    } else {
      ctx.fillStyle = '#e2e8f0';
    }
    ctx.fillText(token, cursorX, y);
    cursorX += ctx.measureText(token).width;
  }
}

function drawCounterClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  localTime: number,
  w: number,
  h: number
) {
  const halfW = w / 2;
  const halfH = h / 2;

  ctx.fillStyle = fillStyleFromColorString(
    ctx,
    clip.background,
    -halfW,
    -halfH,
    w,
    h,
    'rgba(15, 23, 42, 0.85)'
  );
  ctx.beginPath();
  ctx.roundRect(-halfW, -halfH, w, h, clip.borderRadius ?? 20);
  ctx.fill();

  ctx.strokeStyle = clip.borderColor || 'rgba(99, 102, 241, 0.35)';
  ctx.lineWidth = clip.borderWidth ?? 2;
  ctx.stroke();

  const fromVal = clip.fromValue ?? 0;
  const toVal = clip.toValue ?? 100;
  const progress = applyEasing(
    Math.min(1, localTime / Math.max(0.3, clip.duration * 0.75)),
    'easeOut'
  );
  const currentVal = fromVal + (toVal - fromVal) * progress;
  const decimals = clip.decimals ?? 0;
  const formatted = `${clip.prefix || ''}${currentVal.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}${clip.suffix || ''}`;

  const fontSize = clip.fontSize ?? 58;
  ctx.font = `800 ${fontSize}px "Kanit", "Inter", system-ui, sans-serif`;
  ctx.fillStyle = clip.color || '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatted, 0, clip.label ? -18 : 0);

  if (clip.label) {
    ctx.font = `600 ${Math.round(fontSize * 0.34)}px "Kanit", "Inter", system-ui, sans-serif`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(clip.label.toUpperCase(), 0, fontSize * 0.48);
  }

  const barW = w - 48;
  const barY = halfH - 20;
  ctx.fillStyle = 'rgba(51, 65, 85, 0.6)';
  ctx.beginPath();
  ctx.roundRect(-barW / 2, barY, barW, 6, 3);
  ctx.fill();

  ctx.fillStyle = clip.accentColor || '#6366f1';
  ctx.beginPath();
  ctx.roundRect(-barW / 2, barY, Math.max(6, barW * progress), 6, 3);
  ctx.fill();
}

function drawWaveformClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  timeSec: number,
  w: number,
  h: number
) {
  const bars = clip.bars ?? 36;
  const speed = clip.speed ?? 1;
  const halfW = w / 2;
  const gap = 5;
  const barWidth = Math.max(3, (w - gap * (bars - 1)) / bars);

  ctx.fillStyle = fillStyleFromColorString(
    ctx,
    clip.accentColor || clip.color,
    -halfW,
    -h / 2,
    w,
    h,
    '#6366f1'
  );

  for (let i = 0; i < bars; i++) {
    const norm = i / bars;
    const centerWeight = 1 - Math.abs(norm - 0.5) * 1.4;
    const wave1 = Math.sin(timeSec * 8 * speed + i * 0.45);
    const wave2 = Math.cos(timeSec * 5.3 * speed - i * 0.7);
    const amp = Math.max(
      0.12,
      Math.min(1, (0.45 + 0.3 * wave1 + 0.25 * wave2) * Math.max(0.25, centerWeight))
    );
    const barH = amp * h;
    const x = -halfW + i * (barWidth + gap);
    ctx.beginPath();
    ctx.roundRect(x, -barH / 2, barWidth, barH, barWidth / 2);
    ctx.fill();
  }
}

function drawMediaClip(
  ctx: CanvasRenderingContext2D,
  clip: VideoClip,
  _localTime: number,
  w: number,
  h: number,
  spec: VideoSpec,
  mediaCache?: MediaCache
) {
  const halfW = w / 2;
  const halfH = h / 2;
  const radius = clip.borderRadius ?? 0;

  ctx.save();
  ctx.beginPath();
  if (radius > 0) {
    ctx.roundRect(-halfW, -halfH, w, h, radius);
  } else {
    ctx.rect(-halfW, -halfH, w, h);
  }
  ctx.clip();

  const asset = spec.assets?.find((a) => a.id === clip.assetId);
  const key = clip.assetId || clip.src || '';

  let drawn = false;
  if (clip.type === 'image' && mediaCache?.images.has(key)) {
    const img = mediaCache.images.get(key)!;
    if (img.complete && img.naturalWidth > 0) {
      drawMediaWithFit(ctx, img, img.naturalWidth, img.naturalHeight, -halfW, -halfH, w, h, clip.objectFit);
      drawn = true;
    }
  } else if (clip.type === 'video' && mediaCache?.videos.has(key)) {
    const vid = mediaCache.videos.get(key)!;
    if (vid.readyState >= 2) {
      drawMediaWithFit(ctx, vid, vid.videoWidth || w, vid.videoHeight || h, -halfW, -halfH, w, h, clip.objectFit);
      drawn = true;
    }
  }

  if (!drawn) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-halfW, -halfH, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 22px "Kanit", "Inter", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      asset ? `Media: ${asset.name}` : `Media (${clip.type}): ${key || 'No source'}`,
      0,
      0
    );
  }

  ctx.restore();

  if (clip.borderColor) {
    ctx.strokeStyle = clip.borderColor;
    ctx.lineWidth = clip.borderWidth ?? 2;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, w, h, radius);
    ctx.stroke();
  }
}

function drawMediaWithFit(
  ctx: CanvasRenderingContext2D,
  elem: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  dstX: number,
  dstY: number,
  dstW: number,
  dstH: number,
  fit: 'cover' | 'contain' = 'cover'
) {
  if (!srcW || !srcH) {
    ctx.drawImage(elem, dstX, dstY, dstW, dstH);
    return;
  }
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  let drawW = dstW;
  let drawH = dstH;
  if (fit === 'cover') {
    if (srcRatio > dstRatio) {
      drawH = dstH;
      drawW = dstH * srcRatio;
    } else {
      drawW = dstW;
      drawH = dstW / srcRatio;
    }
  } else {
    if (srcRatio > dstRatio) {
      drawW = dstW;
      drawH = dstW / srcRatio;
    } else {
      drawH = dstH;
      drawW = dstH * srcRatio;
    }
  }

  const offsetX = dstX + (dstW - drawW) / 2;
  const offsetY = dstY + (dstH - drawH) / 2;
  ctx.drawImage(elem, offsetX, offsetY, drawW, drawH);
}

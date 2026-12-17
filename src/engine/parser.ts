import yaml from 'js-yaml';
import {
  CodeFormat,
  ParseResult,
  VideoClip,
  VideoSpec,
  VideoTrack,
  ClipType,
  TransitionPreset,
  ZoomPreset,
} from '../types/video';

export function serializeSpec(spec: VideoSpec, format: CodeFormat): string {
  if (format === 'json') {
    return JSON.stringify(spec, null, 2);
  }
  if (format === 'yaml') {
    return yaml.dump(spec, {
      indent: 2,
      lineWidth: 100,
      noRefs: true,
    });
  }
  return serializeToVdoDsl(spec);
}

export function parseCode(code: string, format: CodeFormat): ParseResult {
  try {
    if (!code.trim()) {
      return { spec: null, error: 'Code is empty' };
    }
    if (format === 'json') {
      const raw = JSON.parse(code);
      return validateAndNormalizeSpec(raw);
    }
    if (format === 'yaml') {
      const raw = yaml.load(code);
      return validateAndNormalizeSpec(raw);
    }
    return parseVdoDsl(code);
  } catch (err: any) {
    let line: number | undefined;
    const msg = err?.message || String(err);
    const matchLine = msg.match(/line\s+(\d+)/i) || msg.match(/position\s+(\d+)/i);
    if (matchLine) {
      line = parseInt(matchLine[1], 10);
    }
    return {
      spec: null,
      error: msg,
      line,
    };
  }
}

function validateAndNormalizeSpec(raw: any): ParseResult {
  if (!raw || typeof raw !== 'object') {
    return { spec: null, error: 'Root document must be an object with "meta" and "tracks".' };
  }
  const meta = raw.meta || {};
  const normalizedMeta = {
    title: String(meta.title ?? 'Untitled Video'),
    width: Math.max(200, Math.min(3840, Number(meta.width) || 1920)),
    height: Math.max(200, Math.min(3840, Number(meta.height) || 1080)),
    fps: Math.max(12, Math.min(120, Number(meta.fps) || 30)),
    duration: Math.max(1, Math.min(600, Number(meta.duration) || 10)),
    background: String(meta.background ?? '#070a14'),
    gridOverlay: Boolean(meta.gridOverlay ?? false),
  };

  if (!Array.isArray(raw.tracks)) {
    return { spec: null, error: 'Document must contain a "tracks" array.' };
  }

  const tracks: VideoTrack[] = raw.tracks.map((t: any, tIdx: number) => ({
    id: String(t.id || `track-${tIdx + 1}`),
    name: String(t.name || `Track ${tIdx + 1}`),
    locked: Boolean(t.locked),
    hidden: Boolean(t.hidden),
    clips: Array.isArray(t.clips)
      ? t.clips.map((c: any, cIdx: number): VideoClip => ({
          id: String(c.id || `clip-${tIdx + 1}-${cIdx + 1}`),
          name: c.name ? String(c.name) : undefined,
          type: (c.type as ClipType) || 'text',
          start: Math.max(0, Number(c.start) || 0),
          duration: Math.max(0.1, Number(c.duration) || 3),
          x: Number(c.x ?? normalizedMeta.width / 2),
          y: Number(c.y ?? normalizedMeta.height / 2),
          width: c.width !== undefined ? Number(c.width) : undefined,
          height: c.height !== undefined ? Number(c.height) : undefined,
          opacity: c.opacity !== undefined ? Number(c.opacity) : 1,
          scale: c.scale !== undefined ? Number(c.scale) : 1,
          rotation: c.rotation !== undefined ? Number(c.rotation) : 0,
          enter: (c.enter as TransitionPreset) || 'none',
          exit: (c.exit as TransitionPreset) || 'none',
          transitionDuration: c.transitionDuration !== undefined ? Number(c.transitionDuration) : 0.35,
          zoomEffect: (c.zoomEffect as ZoomPreset) || 'none',
          text: c.text !== undefined ? String(c.text) : undefined,
          fontSize: c.fontSize !== undefined ? Number(c.fontSize) : undefined,
          fontWeight: c.fontWeight !== undefined ? c.fontWeight : undefined,
          fontFamily: c.fontFamily !== undefined ? String(c.fontFamily) : undefined,
          color: c.color !== undefined ? String(c.color) : undefined,
          textStrokeColor: c.textStrokeColor !== undefined ? String(c.textStrokeColor) : undefined,
          textStrokeWidth: c.textStrokeWidth !== undefined ? Number(c.textStrokeWidth) : undefined,
          textAlign: c.textAlign || 'center',
          background: c.background !== undefined ? String(c.background) : undefined,
          padding: c.padding !== undefined ? Number(c.padding) : undefined,
          borderRadius: c.borderRadius !== undefined ? Number(c.borderRadius) : undefined,
          borderColor: c.borderColor !== undefined ? String(c.borderColor) : undefined,
          borderWidth: c.borderWidth !== undefined ? Number(c.borderWidth) : undefined,
          code: c.code !== undefined ? String(c.code) : undefined,
          language: c.language !== undefined ? String(c.language) : undefined,
          windowTitle: c.windowTitle !== undefined ? String(c.windowTitle) : undefined,
          typewriter: c.typewriter !== undefined ? Boolean(c.typewriter) : undefined,
          highlightLines: Array.isArray(c.highlightLines) ? c.highlightLines.map(Number) : undefined,
          theme: c.theme || 'dark',
          uiVariant: c.uiVariant || 'dashboard',
          uiTitle: c.uiTitle !== undefined ? String(c.uiTitle) : undefined,
          uiSubtitle: c.uiSubtitle !== undefined ? String(c.uiSubtitle) : undefined,
          shapeType: c.shapeType || 'rect',
          fill: c.fill !== undefined ? String(c.fill) : undefined,
          stroke: c.stroke !== undefined ? String(c.stroke) : undefined,
          strokeWidth: c.strokeWidth !== undefined ? Number(c.strokeWidth) : undefined,
          fromValue: c.fromValue !== undefined ? Number(c.fromValue) : undefined,
          toValue: c.toValue !== undefined ? Number(c.toValue) : undefined,
          decimals: c.decimals !== undefined ? Number(c.decimals) : undefined,
          prefix: c.prefix !== undefined ? String(c.prefix) : undefined,
          suffix: c.suffix !== undefined ? String(c.suffix) : undefined,
          label: c.label !== undefined ? String(c.label) : undefined,
          bars: c.bars !== undefined ? Number(c.bars) : undefined,
          speed: c.speed !== undefined ? Number(c.speed) : undefined,
          accentColor: c.accentColor !== undefined ? String(c.accentColor) : undefined,
          assetId: c.assetId !== undefined ? String(c.assetId) : undefined,
          src: c.src !== undefined ? String(c.src) : undefined,
          trimStart: c.trimStart !== undefined ? Number(c.trimStart) : undefined,
          objectFit: c.objectFit || 'cover',
          volume: c.volume !== undefined ? Number(c.volume) : 1,
          voiceName: c.voiceName !== undefined ? String(c.voiceName) : undefined,
          voiceText: c.voiceText !== undefined ? String(c.voiceText) : undefined,
          filter: c.filter ? { ...c.filter } : undefined,
          keyframes: Array.isArray(c.keyframes) ? c.keyframes : undefined,
        }))
      : [],
  }));

  return {
    spec: {
      meta: normalizedMeta,
      assets: Array.isArray(raw.assets) ? raw.assets : [],
      tracks,
    },
    error: null,
  };
}

/**
 * Serializes a VideoSpec into human-friendly VDO Declarative DSL (.vdo)
 */
function serializeToVdoDsl(spec: VideoSpec): string {
  const lines: string[] = [];
  const { meta } = spec;
  lines.push(`# CodeVDO Declarative Script (.vdo)`);
  lines.push(`# Edit timestamps, captions, zoom effects, or click "Auto-Generate" to remix media!`);
  lines.push(
    `@video ${JSON.stringify(meta.title)} ${meta.width}x${meta.height} ${meta.fps}fps ${meta.duration}s bg=${JSON.stringify(meta.background)}${meta.gridOverlay ? ' grid=true' : ''}`
  );
  lines.push('');

  if (spec.assets && spec.assets.length > 0) {
    for (const asset of spec.assets) {
      lines.push(
        `@asset ${JSON.stringify(asset.id)} type=${asset.type} name=${JSON.stringify(asset.name)} url=${JSON.stringify(asset.url)}`
      );
    }
    lines.push('');
  }

  for (const track of spec.tracks) {
    const flags: string[] = [];
    if (track.hidden) flags.push('hidden=true');
    if (track.locked) flags.push('locked=true');
    lines.push(`track ${JSON.stringify(track.name)}${flags.length ? ' ' + flags.join(' ') : ''} {`);

    for (const clip of track.clips) {
      const kv: string[] = [];
      kv.push(`id=${JSON.stringify(clip.id)}`);
      const primaryLabel =
        clip.type === 'text' || clip.type === 'subtitle'
          ? clip.text || clip.name || 'Text'
          : clip.type === 'audio'
          ? clip.voiceText || clip.name || clip.id
          : clip.name || clip.uiTitle || clip.windowTitle || clip.label || clip.id;

      kv.push(`from=${round2(clip.start)}s`);
      kv.push(`for=${round2(clip.duration)}s`);
      kv.push(`at=(${Math.round(clip.x)},${Math.round(clip.y)})`);

      if (clip.width !== undefined && clip.height !== undefined) {
        kv.push(`size=${Math.round(clip.width)}x${Math.round(clip.height)}`);
      }
      if (clip.fontSize !== undefined) kv.push(`fontSize=${clip.fontSize}`);
      if (clip.fontWeight !== undefined) kv.push(`weight=${JSON.stringify(String(clip.fontWeight))}`);
      if (clip.color) kv.push(`color=${JSON.stringify(clip.color)}`);
      if (clip.textStrokeColor) kv.push(`strokeColor=${JSON.stringify(clip.textStrokeColor)}`);
      if (clip.textStrokeWidth !== undefined) kv.push(`strokeSize=${clip.textStrokeWidth}`);
      if (clip.background) kv.push(`bg=${JSON.stringify(clip.background)}`);
      if (clip.fill) kv.push(`fill=${JSON.stringify(clip.fill)}`);
      if (clip.stroke) kv.push(`stroke=${JSON.stringify(clip.stroke)}`);
      if (clip.strokeWidth !== undefined) kv.push(`strokeWidth=${clip.strokeWidth}`);
      if (clip.shapeType && clip.type === 'shape') kv.push(`shape=${clip.shapeType}`);
      if (clip.uiVariant && clip.type === 'ui-card') kv.push(`variant=${clip.uiVariant}`);
      if (clip.uiTitle) kv.push(`uiTitle=${JSON.stringify(clip.uiTitle)}`);
      if (clip.uiSubtitle) kv.push(`uiSub=${JSON.stringify(clip.uiSubtitle)}`);
      if (clip.borderRadius !== undefined) kv.push(`radius=${clip.borderRadius}`);
      if (clip.padding !== undefined) kv.push(`padding=${clip.padding}`);
      if (clip.borderColor) kv.push(`borderColor=${JSON.stringify(clip.borderColor)}`);
      if (clip.borderWidth !== undefined) kv.push(`borderWidth=${clip.borderWidth}`);
      if (clip.opacity !== undefined && clip.opacity !== 1) kv.push(`opacity=${round2(clip.opacity)}`);
      if (clip.scale !== undefined && clip.scale !== 1) kv.push(`scale=${round2(clip.scale)}`);
      if (clip.rotation) kv.push(`rotate=${round2(clip.rotation)}`);
      if (clip.enter && clip.enter !== 'none') kv.push(`enter=${clip.enter}`);
      if (clip.exit && clip.exit !== 'none') kv.push(`exit=${clip.exit}`);
      if (clip.zoomEffect && clip.zoomEffect !== 'none') kv.push(`zoom=${clip.zoomEffect}`);
      if (clip.trimStart) kv.push(`trim=${round2(clip.trimStart)}s`);
      if (clip.windowTitle) kv.push(`title=${JSON.stringify(clip.windowTitle)}`);
      if (clip.theme && clip.type === 'code') kv.push(`theme=${clip.theme}`);
      if (clip.typewriter !== undefined) kv.push(`typewriter=${clip.typewriter}`);
      if (clip.fromValue !== undefined) kv.push(`fromVal=${clip.fromValue}`);
      if (clip.toValue !== undefined) kv.push(`toVal=${clip.toValue}`);
      if (clip.decimals !== undefined) kv.push(`decimals=${clip.decimals}`);
      if (clip.prefix) kv.push(`prefix=${JSON.stringify(clip.prefix)}`);
      if (clip.suffix) kv.push(`suffix=${JSON.stringify(clip.suffix)}`);
      if (clip.label) kv.push(`label=${JSON.stringify(clip.label)}`);
      if (clip.bars !== undefined) kv.push(`bars=${clip.bars}`);
      if (clip.speed !== undefined) kv.push(`speed=${clip.speed}`);
      if (clip.accentColor) kv.push(`accent=${JSON.stringify(clip.accentColor)}`);
      if (clip.assetId) kv.push(`asset=${JSON.stringify(clip.assetId)}`);
      if (clip.src) kv.push(`src=${JSON.stringify(clip.src)}`);
      if (clip.voiceName) kv.push(`voice=${JSON.stringify(clip.voiceName)}`);
      if (clip.volume !== undefined && clip.volume !== 1) kv.push(`vol=${round2(clip.volume)}`);
      if (clip.filter?.glowColor) kv.push(`glow=${JSON.stringify(clip.filter.glowColor)}`);
      if (clip.filter?.blur) kv.push(`blur=${clip.filter.blur}`);
      if (clip.keyframes && clip.keyframes.length > 0) {
        kv.push(`keyframes=${JSON.stringify(clip.keyframes)}`);
      }

      if (clip.type === 'code' && clip.code !== undefined) {
        lines.push(`  clip ${clip.type} ${JSON.stringify(primaryLabel)} ${kv.join(' ')} <<<`);
        lines.push(clip.code);
        lines.push(`  >>>`);
      } else {
        lines.push(`  clip ${clip.type} ${JSON.stringify(primaryLabel)} ${kv.join(' ')}`);
      }
    }

    lines.push(`}`);
    lines.push('');
  }

  return lines.join('\n');
}

function parseVdoDsl(code: string): ParseResult {
  const lines = code.split(/\r?\n/);
  const spec: VideoSpec = {
    meta: {
      title: 'CodeVDO Project',
      width: 1920,
      height: 1080,
      fps: 30,
      duration: 10,
      background: '#070a14',
      gridOverlay: false,
    },
    assets: [],
    tracks: [],
  };

  let currentTrack: VideoTrack | null = null;
  let multilineClip: VideoClip | null = null;
  let multilineBuffer: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (multilineClip) {
      if (trimmed === '>>>') {
        multilineClip.code = multilineBuffer.join('\n');
        multilineClip = null;
        multilineBuffer = [];
      } else {
        multilineBuffer.push(rawLine);
      }
      continue;
    }

    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) {
      continue;
    }

    if (trimmed.startsWith('@video')) {
      const titleMatch = trimmed.match(/@video\s+"([^"]*)"/);
      if (titleMatch) spec.meta.title = titleMatch[1];

      const resMatch = trimmed.match(/(\d{3,4})x(\d{3,4})/);
      if (resMatch) {
        spec.meta.width = parseInt(resMatch[1], 10);
        spec.meta.height = parseInt(resMatch[2], 10);
      }

      const fpsMatch = trimmed.match(/(\d+)\s*fps/);
      if (fpsMatch) spec.meta.fps = parseInt(fpsMatch[1], 10);

      const durMatch = trimmed.match(/(\d+(?:\.\d+)?)\s*s(?:\s|$)/);
      if (durMatch) spec.meta.duration = parseFloat(durMatch[1]);

      const attrs = parseKeyValPairs(trimmed);
      if (attrs.bg) spec.meta.background = String(attrs.bg);
      if (attrs.grid !== undefined) spec.meta.gridOverlay = attrs.grid === 'true' || attrs.grid === true;
      continue;
    }

    if (trimmed.startsWith('@asset')) {
      const idMatch = trimmed.match(/@asset\s+"([^"]+)"/);
      const attrs = parseKeyValPairs(trimmed);
      if (idMatch && attrs.url) {
        spec.assets!.push({
          id: idMatch[1],
          type: (attrs.type as any) || 'video',
          name: String(attrs.name || idMatch[1]),
          url: String(attrs.url),
        });
      }
      continue;
    }

    if (trimmed.startsWith('track ')) {
      const nameMatch = trimmed.match(/^track\s+"([^"]+)"/);
      const trackName = nameMatch ? nameMatch[1] : `Track ${spec.tracks.length + 1}`;
      const attrs = parseKeyValPairs(trimmed);
      currentTrack = {
        id: String(attrs.id || `track-${spec.tracks.length + 1}`),
        name: trackName,
        hidden: attrs.hidden === 'true' || attrs.hidden === true,
        locked: attrs.locked === 'true' || attrs.locked === true,
        clips: [],
      };
      spec.tracks.push(currentTrack);
      continue;
    }

    if (trimmed === '}') {
      currentTrack = null;
      continue;
    }

    if (trimmed.startsWith('clip ')) {
      if (!currentTrack) {
        currentTrack = {
          id: 'track-1',
          name: 'Main Track',
          clips: [],
        };
        spec.tracks.push(currentTrack);
      }

      const headerMatch = trimmed.match(/^clip\s+([\w-]+)\s+"((?:[^"\\]|\\.)*)"\s*(.*)$/);
      if (!headerMatch) {
        return {
          spec: null,
          error: `Syntax error on line ${i + 1}: Expected 'clip <type> "<label>" ...'`,
          line: i + 1,
        };
      }

      const clipType = headerMatch[1] as ClipType;
      const primaryText = JSON.parse(`"${headerMatch[2]}"`);
      let rest = headerMatch[3].trim();
      const hasCodeBlock = rest.endsWith('<<<');
      if (hasCodeBlock) {
        rest = rest.slice(0, -3).trim();
      }

      const attrs = parseKeyValPairs(rest);

      let x = spec.meta.width / 2;
      let y = spec.meta.height / 2;
      const atMatch = rest.match(/at=\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
      if (atMatch) {
        x = parseFloat(atMatch[1]);
        y = parseFloat(atMatch[2]);
      }

      let width: number | undefined;
      let height: number | undefined;
      const sizeMatch = rest.match(/size=(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)/);
      if (sizeMatch) {
        width = parseFloat(sizeMatch[1]);
        height = parseFloat(sizeMatch[2]);
      }

      const clip: VideoClip = {
        id: String(attrs.id || `clip-${currentTrack.clips.length + 1}-${i}`),
        name:
          clipType === 'text' || clipType === 'subtitle'
            ? undefined
            : primaryText,
        type: clipType,
        text:
          clipType === 'text' || clipType === 'subtitle'
            ? primaryText
            : undefined,
        voiceText: clipType === 'audio' ? primaryText : undefined,
        voiceName: attrs.voice ? String(attrs.voice) : undefined,
        volume: attrs.vol !== undefined ? Number(attrs.vol) : 1,
        start: parseTimeVal(attrs.from, 0),
        duration: parseTimeVal(attrs.for, 3),
        x,
        y,
        width,
        height,
        fontSize: attrs.fontSize !== undefined ? Number(attrs.fontSize) : undefined,
        fontWeight: attrs.weight !== undefined ? attrs.weight : undefined,
        color: attrs.color ? String(attrs.color) : undefined,
        textStrokeColor: attrs.strokeColor ? String(attrs.strokeColor) : undefined,
        textStrokeWidth: attrs.strokeSize !== undefined ? Number(attrs.strokeSize) : undefined,
        background: attrs.bg ? String(attrs.bg) : undefined,
        fill: attrs.fill ? String(attrs.fill) : undefined,
        stroke: attrs.stroke ? String(attrs.stroke) : undefined,
        strokeWidth: attrs.strokeWidth !== undefined ? Number(attrs.strokeWidth) : undefined,
        shapeType: (attrs.shape as any) || 'rect',
        uiVariant: (attrs.variant as any) || 'dashboard',
        uiTitle: attrs.uiTitle ? String(attrs.uiTitle) : clipType === 'ui-card' ? primaryText : undefined,
        uiSubtitle: attrs.uiSub ? String(attrs.uiSub) : undefined,
        borderRadius: attrs.radius !== undefined ? Number(attrs.radius) : undefined,
        padding: attrs.padding !== undefined ? Number(attrs.padding) : undefined,
        borderColor: attrs.borderColor ? String(attrs.borderColor) : undefined,
        borderWidth: attrs.borderWidth !== undefined ? Number(attrs.borderWidth) : undefined,
        opacity: attrs.opacity !== undefined ? Number(attrs.opacity) : 1,
        scale: attrs.scale !== undefined ? Number(attrs.scale) : 1,
        rotation: attrs.rotate !== undefined ? Number(attrs.rotate) : 0,
        enter: (attrs.enter as TransitionPreset) || 'none',
        exit: (attrs.exit as TransitionPreset) || 'none',
        zoomEffect: (attrs.zoom as ZoomPreset) || 'none',
        trimStart: attrs.trim !== undefined ? parseTimeVal(attrs.trim, 0) : undefined,
        windowTitle: attrs.title ? String(attrs.title) : clipType === 'code' ? primaryText : undefined,
        theme: (attrs.theme as any) || 'dark',
        typewriter: attrs.typewriter !== undefined ? attrs.typewriter === 'true' || attrs.typewriter === true : true,
        fromValue: attrs.fromVal !== undefined ? Number(attrs.fromVal) : undefined,
        toValue: attrs.toVal !== undefined ? Number(attrs.toValue) : undefined,
        decimals: attrs.decimals !== undefined ? Number(attrs.decimals) : undefined,
        prefix: attrs.prefix !== undefined ? String(attrs.prefix) : undefined,
        suffix: attrs.suffix !== undefined ? String(attrs.suffix) : undefined,
        label: attrs.label !== undefined ? String(attrs.label) : clipType === 'counter' ? primaryText : undefined,
        bars: attrs.bars !== undefined ? Number(attrs.bars) : undefined,
        speed: attrs.speed !== undefined ? Number(attrs.speed) : undefined,
        accentColor: attrs.accent ? String(attrs.accent) : undefined,
        assetId: attrs.asset ? String(attrs.asset) : undefined,
        src: attrs.src ? String(attrs.src) : undefined,
      };

      if (attrs.glow || attrs.blur) {
        clip.filter = {
          glowColor: attrs.glow ? String(attrs.glow) : undefined,
          glowBlur: 24,
          blur: attrs.blur !== undefined ? Number(attrs.blur) : undefined,
        };
      }

      if (attrs.keyframes && typeof attrs.keyframes === 'string') {
        try {
          clip.keyframes = JSON.parse(attrs.keyframes);
        } catch {
          // ignore
        }
      }

      currentTrack.clips.push(clip);

      if (hasCodeBlock) {
        multilineClip = clip;
        multilineBuffer = [];
      }
      continue;
    }
  }

  return validateAndNormalizeSpec(spec);
}

function parseKeyValPairs(str: string): Record<string, any> {
  const result: Record<string, any> = {};
  const regex = /(\w+)=(?:"((?:[^"\\]|\\.)*)"|(\[[^\]]*\])|([^\s]+))/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(str)) !== null) {
    const key = match[1];
    if (match[2] !== undefined) {
      try {
        result[key] = JSON.parse(`"${match[2]}"`);
      } catch {
        result[key] = match[2];
      }
    } else if (match[3] !== undefined) {
      result[key] = match[3];
    } else if (match[4] !== undefined) {
      result[key] = match[4];
    }
  }
  return result;
}

function parseTimeVal(val: any, fallback: number): number {
  if (val === undefined || val === null) return fallback;
  const s = String(val).replace(/s$/i, '');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : fallback;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

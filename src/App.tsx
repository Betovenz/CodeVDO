import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clapperboard,
  Dices,
  Download,
  FolderOpen,
  Maximize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Upload,
  Wand2,
} from 'lucide-react';
import {
  ClipType,
  CodeFormat,
  VideoAsset,
  VideoClip,
  VideoSpec,
  ZoomPreset,
} from './types/video';
import { PROJECT_TEMPLATES } from './data/templates';
import { parseCode, serializeSpec } from './engine/parser';
import {
  MediaCache,
  RenderedClipBounds,
  renderFrame,
} from './engine/renderer';
import { generateAutoVideoSpec } from './engine/autoGenerator';
import { CodeEditorPane } from './components/CodeEditorPane';
import { TimelinePane } from './components/TimelinePane';
import { ExportModal } from './components/ExportModal';
import { AutoContentModal } from './components/AutoContentModal';
import { getInitialLang, saveLang, UI_TEXT, UiLang } from './i18n';

export function App() {
  const defaultSpec = PROJECT_TEMPLATES[0].spec;
  const [format, setFormat] = useState<CodeFormat>('vdo');
  const [code, setCode] = useState<string>(() =>
    serializeSpec(defaultSpec, 'vdo')
  );
  const [spec, setSpec] = useState<VideoSpec>(defaultSpec);
  const [activeStyleId, setActiveStyleId] = useState<string>('shopee-app-promo');
  const [parseError, setParseError] = useState<string | null>(null);
  const [errorLine, setErrorLine] = useState<number | undefined>(undefined);

  // Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [loop, setLoop] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showAutoModal, setShowAutoModal] = useState<boolean>(false);
  const [lang, setLang] = useState<UiLang>(() => getInitialLang());
  const t = UI_TEXT[lang];

  const handleToggleLang = (next: UiLang) => {
    setLang(next);
    saveLang(next);
  };

  // Canvas & interactive drag refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boundsRef = useRef<RenderedClipBounds[]>([]);
  const mediaCacheRef = useRef<MediaCache>({
    images: new Map(),
    videos: new Map(),
    audios: new Map(),
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [canvasDrag, setCanvasDrag] = useState<{
    clipId: string;
    startCanvasX: number;
    startCanvasY: number;
    initialClipX: number;
    initialClipY: number;
  } | null>(null);

  // Handle code changes from editor
  const handleCodeChange = useCallback(
    (nextCode: string) => {
      setCode(nextCode);
      const res = parseCode(nextCode, format);
      if (res.spec) {
        setSpec(res.spec);
        setParseError(null);
        setErrorLine(undefined);
      } else {
        setParseError(res.error);
        setErrorLine(res.line);
      }
    },
    [format]
  );

  // Switch between VDO DSL, YAML, and JSON
  const handleFormatChange = (nextFormat: CodeFormat) => {
    if (nextFormat === format) return;
    const serialized = serializeSpec(spec, nextFormat);
    setFormat(nextFormat);
    setCode(serialized);
    setParseError(null);
    setErrorLine(undefined);
  };

  // Helper to update spec and re-serialize into code editor
  const applySpecMutation = useCallback(
    (mutator: (prev: VideoSpec) => VideoSpec) => {
      setSpec((prev) => {
        const next = mutator(prev);
        setCode(serializeSpec(next, format));
        setParseError(null);
        setErrorLine(undefined);
        return next;
      });
    },
    [format]
  );

  // Sync media elements when spec.assets changes
  useEffect(() => {
    const cache = mediaCacheRef.current;
    for (const asset of spec.assets || []) {
      if (asset.type === 'image' && !cache.images.has(asset.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = asset.url;
        cache.images.set(asset.id, img);
      } else if (asset.type === 'video' && !cache.videos.has(asset.id)) {
        const vid = document.createElement('video');
        vid.crossOrigin = 'anonymous';
        vid.src = asset.url;
        vid.muted = true;
        vid.playsInline = true;
        vid.preload = 'auto';
        vid.load();
        cache.videos.set(asset.id, vid);
      } else if (asset.type === 'audio' && !cache.audios.has(asset.id)) {
        const aud = new Audio();
        aud.crossOrigin = 'anonymous';
        aud.src = asset.url;
        aud.preload = 'auto';
        aud.load();
        cache.audios.set(asset.id, aud);
      }
    }
  }, [spec.assets]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId: number;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = ((now - lastTs) / 1000) * playbackRate;
      lastTs = now;

      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= spec.meta.duration) {
          if (loop) {
            return next % spec.meta.duration;
          } else {
            setIsPlaying(false);
            return spec.meta.duration;
          }
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackRate, loop, spec.meta.duration]);

  // Render current frame to Canvas whenever currentTime, spec, or selectedClipId changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sync any playing video & audio assets for preview
    const activeAudioIds = new Set<string>();
    for (const track of spec.tracks) {
      if (track.hidden) continue;
      for (const clip of track.clips) {
        if (
          clip.type === 'video' &&
          currentTime >= clip.start &&
          currentTime <= clip.start + clip.duration
        ) {
          const key = clip.assetId || clip.src || '';
          const vid = mediaCacheRef.current.videos.get(key);
          if (vid && vid.readyState >= 2) {
            const target =
              ((clip.trimStart || 0) + (currentTime - clip.start)) %
              Math.max(1, vid.duration || 10);
            if (Math.abs(vid.currentTime - target) > 0.15) {
              vid.currentTime = target;
            }
          }
        } else if (
          clip.type === 'audio' &&
          currentTime >= clip.start &&
          currentTime < clip.start + clip.duration
        ) {
          const key = clip.assetId || clip.src || '';
          activeAudioIds.add(key);
          const aud = mediaCacheRef.current.audios.get(key);
          if (aud) {
            aud.volume = Math.max(0, Math.min(1, clip.volume ?? 1));
            aud.playbackRate = playbackRate;
            const target = (clip.trimStart || 0) + (currentTime - clip.start);
            if (isPlaying) {
              if (Math.abs(aud.currentTime - target) > 0.28) {
                aud.currentTime = target;
              }
              if (aud.paused) {
                aud.play().catch(() => {});
              }
            } else {
              if (!aud.paused) aud.pause();
            }
          }
        }
      }
    }

    // Pause any audio assets that are no longer within active clip range
    mediaCacheRef.current.audios.forEach((aud, key) => {
      if (!activeAudioIds.has(key) && !aud.paused) {
        aud.pause();
      }
    });

    boundsRef.current = renderFrame(
      ctx,
      spec,
      currentTime,
      mediaCacheRef.current,
      selectedClipId,
      true
    );
  }, [spec, currentTime, selectedClipId, isPlaying, playbackRate]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTime((t) => Math.max(0, t - 1 / spec.meta.fps));
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTime((t) =>
          Math.min(spec.meta.duration, t + 1 / spec.meta.fps)
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [spec.meta.fps, spec.meta.duration]);

  // Update a specific clip by ID
  const handleUpdateClip = useCallback(
    (clipId: string, updater: (clip: VideoClip) => VideoClip) => {
      applySpecMutation((prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) => (c.id === clipId ? updater(c) : c)),
        })),
      }));
    },
    [applySpecMutation]
  );

  const handleDeleteClip = useCallback(
    (clipId: string) => {
      setSelectedClipId(null);
      applySpecMutation((prev) => ({
        ...prev,
        tracks: prev.tracks.map((t) => ({
          ...t,
          clips: t.clips.filter((c) => c.id !== clipId),
        })),
      }));
    },
    [applySpecMutation]
  );

  const handleAddClipSnippet = (type: ClipType) => {
    const id = `${type}-${Math.floor(100 + Math.random() * 900)}`;
    const start = Math.round(currentTime * 10) / 10;
    const duration = Math.min(4, Math.max(1.5, spec.meta.duration - start));
    const cx = Math.round(spec.meta.width / 2);
    const cy = Math.round(spec.meta.height / 2);

    let newClip: VideoClip = {
      id,
      type,
      start,
      duration,
      x: cx,
      y: cy,
      enter: 'scaleUp',
      exit: 'fade',
    };

    if (type === 'text') {
      newClip = {
        ...newClip,
        text: 'ข้อความใหม่\n{#fb923c:ไฮไลท์สีส้ม}',
        fontSize: 68,
        fontWeight: 900,
        color: '#fde047',
        textStrokeColor: '#000000',
        textStrokeWidth: 18,
      };
    } else if (type === 'subtitle') {
      newClip = {
        ...newClip,
        y: Math.round(spec.meta.height * 0.84),
        text: 'คำบรรยายซับไตเติลด้านล่าง อ่านง่ายชัดเจน',
        fontSize: 40,
        fontWeight: 700,
        color: '#ffffff',
        textStrokeColor: '#000000',
        textStrokeWidth: 8,
        background: 'rgba(9, 13, 22, 0.84)',
        borderColor: 'rgba(253, 224, 71, 0.45)',
        borderWidth: 2,
        borderRadius: 20,
        padding: 18,
        enter: 'fade',
        exit: 'fade',
      };
    } else if (type === 'code') {
      newClip = {
        ...newClip,
        windowTitle: 'snippet.ts',
        width: Math.min(860, spec.meta.width - 100),
        height: 360,
        theme: 'dark',
        typewriter: true,
        fontSize: 22,
        code: `const video = createVideo({\n  resolution: "1080p",\n  fps: 60,\n  codeDriven: true\n});`,
      };
    } else if (type === 'counter') {
      newClip = {
        ...newClip,
        name: 'Metric Counter',
        width: 460,
        height: 200,
        fromValue: 0,
        toValue: 100,
        suffix: '%',
        label: 'Automated Pipeline',
        color: '#38bdf8',
        accentColor: '#0284c7',
      };
    } else if (type === 'waveform') {
      newClip = {
        ...newClip,
        name: 'Audio Visualizer',
        width: 600,
        height: 150,
        bars: 32,
        speed: 1.4,
        accentColor: '#ec4899',
      };
    } else if (type === 'shape') {
      newClip = {
        ...newClip,
        name: 'Card Frame',
        shapeType: 'rect',
        width: 500,
        height: 260,
        fill: 'rgba(30, 41, 59, 0.75)',
        stroke: '#6366f1',
        strokeWidth: 3,
        borderRadius: 24,
      };
    }

    applySpecMutation((prev) => {
      const tracks = [...prev.tracks];
      if (tracks.length === 0) {
        tracks.push({ id: 'track-1', name: 'Main Track', clips: [newClip] });
      } else {
        const targetIdx = tracks.length - 1;
        tracks[targetIdx] = {
          ...tracks[targetIdx],
          clips: [...tracks[targetIdx].clips, newClip],
        };
      }
      return { ...prev, tracks };
    });

    setSelectedClipId(id);
  };

  // 1-Click Randomize / Shuffle current project cuts & camera zoom
  const handleQuickShuffle = () => {
    const zooms: ZoomPreset[] = [
      'zoomIn',
      'panUp',
      'panLeft',
      'panRight',
      'zoomOut',
      'kenBurns',
    ];
    const uiVariants: Array<'invoice' | 'dashboard' | 'explorer'> = [
      'invoice',
      'dashboard',
      'explorer',
    ];

    applySpecMutation((prev) => {
      const pool = prev.assets || [];
      return {
        ...prev,
        tracks: prev.tracks.map((track) => ({
          ...track,
          clips: track.clips.map((clip) => {
            if (
              clip.type === 'image' ||
              clip.type === 'video' ||
              clip.type === 'ui-card'
            ) {
              const randomZoom =
                zooms[Math.floor(Math.random() * zooms.length)];
              if (pool.length > 0 && (clip.type === 'image' || clip.type === 'video' || clip.type === 'ui-card')) {
                const picked = pool[Math.floor(Math.random() * pool.length)];
                return {
                  ...clip,
                  type: picked.type === 'video' ? 'video' : 'image',
                  assetId: picked.id,
                  name: picked.name,
                  zoomEffect: randomZoom,
                  trimStart:
                    picked.type === 'video'
                      ? Math.floor(Math.random() * 5) * 1.5
                      : 0,
                };
              }
              return {
                ...clip,
                zoomEffect: randomZoom,
                uiVariant:
                  clip.type === 'ui-card'
                    ? uiVariants[Math.floor(Math.random() * uiVariants.length)]
                    : clip.uiVariant,
              };
            }
            return clip;
          }),
        })),
      };
    });
    setCurrentTime(0);
    setIsPlaying(true);
  };

  // Interactive Canvas Click & Drag to reposition clips in code
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = spec.meta.width / rect.width;
    const scaleY = spec.meta.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    const bounds = [...boundsRef.current].reverse();
    const hit = bounds.find(
      (b) =>
        pt.x >= b.x &&
        pt.x <= b.x + b.width &&
        pt.y >= b.y &&
        pt.y <= b.y + b.height
    );

    if (hit) {
      setSelectedClipId(hit.clipId);
      let clipObj: VideoClip | undefined;
      let isLocked = false;
      for (const t of spec.tracks) {
        const c = t.clips.find((item) => item.id === hit.clipId);
        if (c) {
          clipObj = c;
          isLocked = Boolean(t.locked);
          break;
        }
      }
      if (clipObj && !isLocked && clipObj.type !== 'particles') {
        setCanvasDrag({
          clipId: clipObj.id,
          startCanvasX: pt.x,
          startCanvasY: pt.y,
          initialClipX: clipObj.x,
          initialClipY: clipObj.y,
        });
      }
    } else {
      setSelectedClipId(null);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasDrag) return;
    const pt = getCanvasCoords(e);
    const dx = pt.x - canvasDrag.startCanvasX;
    const dy = pt.y - canvasDrag.startCanvasY;
    const nextX = Math.round(canvasDrag.initialClipX + dx);
    const nextY = Math.round(canvasDrag.initialClipY + dy);

    handleUpdateClip(canvasDrag.clipId, (c) => ({
      ...c,
      x: nextX,
      y: nextY,
    }));
  };

  const handleCanvasMouseUp = () => {
    setCanvasDrag(null);
  };

  // Batch media upload handler: if user selects multiple photos/videos, auto-sequence them with active style!
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const uploadedAssets: VideoAsset[] = [];
    Array.from(files).forEach((file, idx) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) return;
      const url = URL.createObjectURL(file);
      uploadedAssets.push({
        id: `asset-${Date.now().toString().slice(-4)}-${idx + 1}`,
        name: file.name,
        type: isVideo ? 'video' : 'image',
        url,
      });
    });

    if (uploadedAssets.length > 0) {
      const combinedAssets = [...(spec.assets || []), ...uploadedAssets];
      const nextSpec = generateAutoVideoSpec({
        styleId: activeStyleId,
        assets: combinedAssets,
        randomizeOrder: true,
        aspectRatio:
          spec.meta.width === 1920
            ? '16:9'
            : spec.meta.height === 1920
            ? '9:16'
            : '1:1',
      });
      setSpec(nextSpec);
      setCode(serializeSpec(nextSpec, format));
      setCurrentTime(0);
      setIsPlaying(true);
    }
    e.target.value = '';
  };

  const handleSelectTemplate = (templateId: string) => {
    const found = PROJECT_TEMPLATES.find((t) => t.id === templateId);
    if (!found) return;
    setActiveStyleId(templateId);
    const cloned: VideoSpec = JSON.parse(JSON.stringify(found.spec));
    setSpec(cloned);
    setCode(serializeSpec(cloned, format));
    setParseError(null);
    setErrorLine(undefined);
    setCurrentTime(0);
    setSelectedClipId(null);
    setIsPlaying(true);
  };

  const handleChangeAspectRatio = (w: number, h: number) => {
    applySpecMutation((prev) => {
      const scaleX = w / prev.meta.width;
      const scaleY = h / prev.meta.height;
      return {
        ...prev,
        meta: {
          ...prev.meta,
          width: w,
          height: h,
        },
        tracks: prev.tracks.map((t) => ({
          ...t,
          clips: t.clips.map((c) => ({
            ...c,
            x: Math.round(c.x * scaleX),
            y: Math.round(c.y * scaleY),
            width: c.width ? Math.round(c.width * scaleX) : undefined,
            height: c.height ? Math.round(c.height * scaleY) : undefined,
          })),
        })),
      };
    });
  };

  const currentFrame = Math.floor(currentTime * spec.meta.fps);
  const totalFrames = Math.ceil(spec.meta.duration * spec.meta.fps);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Studio Header */}
      <header className="h-14 px-4 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between shrink-0 gap-2">
        {/* Brand */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Clapperboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white">
                CodeVDO
              </span>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Auto Video is Code
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden xl:block">
              {t.subtitle}
            </p>
          </div>
        </div>

        {/* Center Controls: Style Template Selector & Auto-Generator */}
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-800">
            <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-xs text-slate-400 hidden md:inline">{t.styleLabel}</span>
            <select
              value={activeStyleId}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-200 focus:outline-none cursor-pointer"
            >
              {PROJECT_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id} className="bg-slate-900">
                  {t.name} ({t.badge})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowAutoModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-pink-500/20 hover:from-amber-500/30 hover:to-pink-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition shrink-0"
            title={t.autoWizardTitle}
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.autoWizard}</span>
          </button>

          <button
            onClick={handleQuickShuffle}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold transition shrink-0"
            title={t.shuffleCutsTitle}
          >
            <Dices className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">{t.shuffleCuts}</span>
          </button>

          <div className="hidden lg:flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => handleChangeAspectRatio(1080, 1920)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition ${
                spec.meta.width === 1080 && spec.meta.height === 1920
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              9:16 Reel
            </button>
            <button
              onClick={() => handleChangeAspectRatio(1920, 1080)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition ${
                spec.meta.width === 1920 && spec.meta.height === 1080
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              16:9 HD
            </button>
            <button
              onClick={() => handleChangeAspectRatio(1080, 1080)}
              className={`px-2 py-1 rounded-lg text-xs font-medium transition ${
                spec.meta.width === 1080 && spec.meta.height === 1080
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1:1
            </button>
          </div>
        </div>

        {/* Right Actions: Language Toggle, Batch Upload Media & Export Video */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-[11px] font-bold">
            <button
              onClick={() => handleToggleLang('th')}
              className={`px-2 py-1 rounded-md transition ${lang === 'th' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              TH
            </button>
            <button
              onClick={() => handleToggleLang('en')}
              className={`px-2 py-1 rounded-md transition ${lang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
            >
              ENG
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="video/*,image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-xs font-semibold text-slate-200 border border-slate-700/80 transition"
            title={t.uploadMediaTitle}
          >
            <Upload className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">{t.uploadMedia}</span>
          </button>

          <button
            onClick={() => {
              setIsPlaying(false);
              setShowExportModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition"
          >
            <Download className="w-4 h-4" />
            <span>{t.exportVideo}</span>
          </button>
        </div>
      </header>

      {/* Main Middle Section: Code Editor (Left) + Live Video Canvas (Right) */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left: Declarative Code Editor & Inspector */}
        <div className="w-[46%] min-w-[380px] max-w-[760px] h-full">
          <CodeEditorPane
            code={code}
            format={format}
            error={parseError}
            errorLine={errorLine}
            spec={spec}
            selectedClipId={selectedClipId}
            currentTime={currentTime}
            onChangeCode={handleCodeChange}
            onChangeFormat={handleFormatChange}
            onAddClipSnippet={handleAddClipSnippet}
            onUpdateClip={handleUpdateClip}
            onDeleteClip={handleDeleteClip}
          />
        </div>

        {/* Right: Interactive Video Preview Stage */}
        <div className="flex-1 flex flex-col h-full bg-[#05070e] overflow-hidden">
          {/* Canvas Viewport */}
          <div className="flex-1 relative flex items-center justify-center p-5 overflow-hidden">
            <div
              style={{
                aspectRatio: `${spec.meta.width} / ${spec.meta.height}`,
              }}
              className="relative max-w-full max-h-full shadow-2xl rounded-lg overflow-hidden ring-1 ring-slate-800 bg-black flex items-center justify-center"
            >
              <canvas
                ref={canvasRef}
                width={spec.meta.width}
                height={spec.meta.height}
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={handleCanvasMouseUp}
                className="w-full h-full object-contain cursor-crosshair"
              />
            </div>

            {/* Floating helper badge */}
            <div className="absolute top-3 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 border border-slate-800 text-[11px] text-slate-400 pointer-events-none">
              <Maximize2 className="w-3 h-3 text-indigo-400" />
              <span>Drag captions/clips on canvas to reposition</span>
            </div>
          </div>

          {/* Transport & Playback Bar */}
          <div className="h-12 px-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTime(0);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Restart (0s)"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTime((t) => Math.max(0, t - 1 / spec.meta.fps));
                }}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Previous Frame (Left Arrow)"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-600/30 transition mx-1"
                title="Play / Pause (Space)"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTime((t) =>
                    Math.min(spec.meta.duration, t + 1 / spec.meta.fps)
                  );
                }}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
                title="Next Frame (Right Arrow)"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                onClick={() => setLoop((l) => !l)}
                className={`p-1.5 rounded-lg transition ${
                  loop
                    ? 'bg-indigo-500/20 text-indigo-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
                title="Toggle Loop"
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>

            {/* Timecode Readout */}
            <div className="flex items-center gap-3 font-mono text-xs">
              <div className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-slate-200">
                <span className="text-indigo-400 font-bold">
                  {currentTime.toFixed(2)}s
                </span>{' '}
                <span className="text-slate-600">/</span>{' '}
                <span>{spec.meta.duration.toFixed(2)}s</span>
              </div>
              <div className="hidden sm:block text-slate-400">
                Frame <span className="text-slate-200">{currentFrame}</span> /{' '}
                {totalFrames}
              </div>
            </div>

            {/* Playback Speed */}
            <div className="flex items-center gap-1">
              {[0.5, 1, 1.5, 2].map((rate) => (
                <button
                  key={rate}
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-2 py-1 rounded text-xs font-mono transition ${
                    playbackRate === rate
                      ? 'bg-slate-800 text-indigo-300 font-bold'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Two-Way Synced Multi-Track Timeline */}
      <div className="h-52 shrink-0">
        <TimelinePane
          spec={spec}
          currentTime={currentTime}
          selectedClipId={selectedClipId}
          onSeek={(t) => setCurrentTime(t)}
          onSelectClip={(id) => setSelectedClipId(id)}
          onUpdateClip={handleUpdateClip}
          onToggleTrackHidden={(trackId) =>
            applySpecMutation((prev) => ({
              ...prev,
              tracks: prev.tracks.map((t) =>
                t.id === trackId ? { ...t, hidden: !t.hidden } : t
              ),
            }))
          }
          onToggleTrackLocked={(trackId) =>
            applySpecMutation((prev) => ({
              ...prev,
              tracks: prev.tracks.map((t) =>
                t.id === trackId ? { ...t, locked: !t.locked } : t
              ),
            }))
          }
          onAddTrack={() =>
            applySpecMutation((prev) => ({
              ...prev,
              tracks: [
                ...prev.tracks,
                {
                  id: `track-${prev.tracks.length + 1}`,
                  name: `Layer ${prev.tracks.length + 1}`,
                  clips: [],
                },
              ],
            }))
          }
        />
      </div>

      {/* Auto Content Generator Wizard Modal */}
      {showAutoModal && (
        <AutoContentModal
          existingAssets={spec.assets || []}
          onApplyGeneratedSpec={(generatedSpec, styleId) => {
            setActiveStyleId(styleId);
            setSpec(generatedSpec);
            setCode(serializeSpec(generatedSpec, format));
            setParseError(null);
            setErrorLine(undefined);
            setCurrentTime(0);
            setSelectedClipId(null);
            setIsPlaying(true);
          }}
          onClose={() => setShowAutoModal(false)}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          spec={spec}
          mediaCache={mediaCacheRef.current}
          onClose={() => setShowExportModal(false)}
        />
      )}
    </div>
  );
}
export default App;

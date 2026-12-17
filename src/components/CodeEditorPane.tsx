import React, { useRef } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  FileCode,
  FileJson,
  Plus,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Subtitles,
  Terminal,
  Activity,
  Hash,
  Square,
} from 'lucide-react';
import {
  ClipType,
  CodeFormat,
  TransitionPreset,
  VideoClip,
  VideoSpec,
  ZoomPreset,
} from '../types/video';

interface CodeEditorPaneProps {
  code: string;
  format: CodeFormat;
  error: string | null;
  errorLine?: number;
  spec: VideoSpec;
  selectedClipId: string | null;
  currentTime: number;
  onChangeCode: (newCode: string) => void;
  onChangeFormat: (newFormat: CodeFormat) => void;
  onAddClipSnippet: (type: ClipType) => void;
  onUpdateClip: (clipId: string, updater: (clip: VideoClip) => VideoClip) => void;
  onDeleteClip: (clipId: string) => void;
}

export const CodeEditorPane: React.FC<CodeEditorPaneProps> = ({
  code,
  format,
  error,
  errorLine,
  spec,
  selectedClipId,
  onChangeCode,
  onChangeFormat,
  onAddClipSnippet,
  onUpdateClip,
  onDeleteClip,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = React.useState<'code' | 'inspector'>('code');

  const lines = code.split('\n');

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.substring(0, start) + '  ' + code.substring(end);
      onChangeCode(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  // Find selected clip object
  let selectedClip: VideoClip | null = null;
  for (const t of spec.tracks) {
    const found = t.clips.find((c) => c.id === selectedClipId);
    if (found) {
      selectedClip = found;
      break;
    }
  }

  // Auto-scroll code editor to selected clip when selectedClipId changes
  React.useEffect(() => {
    if (!selectedClipId || !textareaRef.current) return;
    const idx = lines.findIndex((line) => line.includes(selectedClipId));
    if (idx !== -1) {
      const targetScroll = Math.max(0, (idx - 3) * 24);
      textareaRef.current.scrollTop = targetScroll;
      if (gutterRef.current) {
        gutterRef.current.scrollTop = targetScroll;
      }
    }
  }, [selectedClipId]);

  return (
    <div className="flex flex-col h-full bg-slate-950 border-r border-slate-800/80 select-none">
      {/* Format & Mode Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800">
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => {
              setActiveTab('code');
              onChangeFormat('vdo');
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              activeTab === 'code' && format === 'vdo'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Declarative Video DSL (.vdo)"
          >
            <Sparkles className="w-3.5 h-3.5" />
            VDO DSL
          </button>
          <button
            onClick={() => {
              setActiveTab('code');
              onChangeFormat('yaml');
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              activeTab === 'code' && format === 'yaml'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Declarative YAML"
          >
            <FileCode className="w-3.5 h-3.5" />
            YAML
          </button>
          <button
            onClick={() => {
              setActiveTab('code');
              onChangeFormat('json');
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition ${
              activeTab === 'code' && format === 'json'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
            title="Declarative JSON"
          >
            <FileJson className="w-3.5 h-3.5" />
            JSON
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab(activeTab === 'inspector' ? 'code' : 'inspector')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition ${
              activeTab === 'inspector'
                ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/50'
                : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Inspector
            {selectedClip && (
              <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            )}
          </button>
        </div>
      </div>

      {/* Quick Insert Snippet Bar */}
      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/50 border-b border-slate-800/80 overflow-x-auto">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
          <Plus className="w-3 h-3" /> Insert:
        </span>
        <button
          onClick={() => onAddClipSnippet('text')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Type className="w-3 h-3 text-indigo-400" />
          Text
        </button>
        <button
          onClick={() => onAddClipSnippet('subtitle')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Subtitles className="w-3 h-3 text-yellow-400" />
          Subtitle
        </button>
        <button
          onClick={() => onAddClipSnippet('code')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Terminal className="w-3 h-3 text-emerald-400" />
          Code Block
        </button>
        <button
          onClick={() => onAddClipSnippet('counter')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Hash className="w-3 h-3 text-amber-400" />
          Counter
        </button>
        <button
          onClick={() => onAddClipSnippet('waveform')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Activity className="w-3 h-3 text-pink-400" />
          Waveform
        </button>
        <button
          onClick={() => onAddClipSnippet('shape')}
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800/80 hover:bg-indigo-600/30 hover:text-indigo-200 text-slate-300 text-xs font-medium border border-slate-700/70 transition shrink-0"
        >
          <Square className="w-3 h-3 text-sky-400" />
          Shape
        </button>
      </div>

      {/* Main Content Area: Code Editor OR Clip Inspector */}
      {activeTab === 'code' ? (
        <div className="relative flex-1 flex overflow-hidden bg-[#070a12]">
          {/* Line Numbers Gutter */}
          <div
            ref={gutterRef}
            className="w-12 h-full shrink-0 py-3 bg-slate-950/90 border-r border-slate-800/70 text-right pr-3 font-mono text-xs leading-6 text-slate-600 overflow-hidden select-none"
          >
            {lines.map((lineText, idx) => {
              const ln = idx + 1;
              const isErr = errorLine === ln;
              const isSelectedClipLine =
                Boolean(selectedClipId) && lineText.includes(selectedClipId!);
              return (
                <div
                  key={ln}
                  className={
                    isErr
                      ? 'bg-red-500/20 text-red-400 font-bold -mr-3 pr-3'
                      : isSelectedClipLine
                      ? 'bg-indigo-500/30 text-indigo-300 font-bold -mr-3 pr-3'
                      : undefined
                  }
                >
                  {ln}
                </div>
              );
            })}
          </div>

          {/* Monospace Code Editor Textarea */}
          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            className="code-editor flex-1 p-3 bg-transparent text-slate-100 font-mono text-[13px] leading-6 focus:outline-none resize-none overflow-auto whitespace-pre selection:bg-indigo-500/40"
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-950">
          {!selectedClip ? (
            <div className="text-center py-12 px-4 border border-dashed border-slate-800 rounded-xl">
              <Code2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-300">No Clip Selected</p>
              <p className="text-xs text-slate-500 mt-1">
                Click any element on the Video Canvas or Timeline to inspect and modify its properties (updates code automatically).
              </p>
              <button
                onClick={() => setActiveTab('code')}
                className="mt-4 px-3 py-1.5 rounded-lg bg-indigo-600/20 text-indigo-300 text-xs font-medium hover:bg-indigo-600/30 transition"
              >
                Back to Code Editor
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                    {selectedClip.type}
                  </span>
                  <h3 className="text-sm font-semibold text-white mt-1">
                    {selectedClip.text || selectedClip.name || selectedClip.windowTitle || selectedClip.id}
                  </h3>
                </div>
                <button
                  onClick={() => onDeleteClip(selectedClip!.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-red-400 text-xs font-medium transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>

              {/* Timing & Position */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Start Time (s)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={selectedClip.start}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        start: Math.max(0, parseFloat(e.target.value) || 0),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Duration (s)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.2"
                    value={selectedClip.duration}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        duration: Math.max(0.2, parseFloat(e.target.value) || 1),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">X Position (px)</label>
                  <input
                    type="number"
                    step="5"
                    value={Math.round(selectedClip.x)}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        x: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Y Position (px)</label>
                  <input
                    type="number"
                    step="5"
                    value={Math.round(selectedClip.y)}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        y: parseFloat(e.target.value) || 0,
                      }))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Transitions & Camera Zoom */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Enter Transition</label>
                  <select
                    value={selectedClip.enter || 'none'}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        enter: e.target.value as TransitionPreset,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white"
                  >
                    <option value="none">None</option>
                    <option value="fade">Fade In</option>
                    <option value="slideUp">Slide Up</option>
                    <option value="slideDown">Slide Down</option>
                    <option value="slideLeft">Slide Left</option>
                    <option value="slideRight">Slide Right</option>
                    <option value="scaleUp">Scale Spring</option>
                    <option value="typewriter">Typewriter</option>
                    <option value="glitch">Cyber Glitch</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Exit Transition</label>
                  <select
                    value={selectedClip.exit || 'none'}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        exit: e.target.value as TransitionPreset,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white"
                  >
                    <option value="none">None</option>
                    <option value="fade">Fade Out</option>
                    <option value="slideUp">Slide Up</option>
                    <option value="slideDown">Slide Down</option>
                    <option value="scaleUp">Scale Down</option>
                    <option value="glitch">Cyber Glitch</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Camera Zoom/Pan</label>
                  <select
                    value={selectedClip.zoomEffect || 'none'}
                    onChange={(e) =>
                      onUpdateClip(selectedClip!.id, (c) => ({
                        ...c,
                        zoomEffect: e.target.value as ZoomPreset,
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white"
                  >
                    <option value="none">Static</option>
                    <option value="zoomIn">Zoom In</option>
                    <option value="zoomOut">Zoom Out</option>
                    <option value="panUp">Pan Up (Scroll)</option>
                    <option value="panLeft">Pan Left</option>
                    <option value="panRight">Pan Right</option>
                    <option value="kenBurns">Ken Burns</option>
                  </select>
                </div>
              </div>

              {/* Type-specific fields */}
              {(selectedClip.type === 'text' || selectedClip.type === 'subtitle') && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      1-Click Caption Style Preset
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        onClick={() =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            color: '#fde047',
                            textStrokeColor: '#000000',
                            textStrokeWidth: 18,
                            background: undefined,
                            enter: 'scaleUp',
                          }))
                        }
                        className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-yellow-300"
                      >
                        🔥 TikTok Yellow + Heavy Black Stroke
                      </button>
                      <button
                        onClick={() =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            color: '#fb923c',
                            textStrokeColor: '#000000',
                            textStrokeWidth: 18,
                            background: undefined,
                            enter: 'scaleUp',
                          }))
                        }
                        className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-orange-400"
                      >
                        🧡 Shopee Orange + Black Stroke
                      </button>
                      <button
                        onClick={() =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            color: '#ffffff',
                            textStrokeColor: '#000000',
                            textStrokeWidth: 14,
                            background: 'rgba(15, 23, 42, 0.85)',
                            borderColor: '#6366f1',
                            borderRadius: 20,
                            padding: 18,
                          }))
                        }
                        className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-indigo-300"
                      >
                        💬 Boxed Subtitle Pill
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Text Content (Tip: use {'{#fb923c:word}'} for multi-color words)
                    </label>
                    <textarea
                      rows={2}
                      value={selectedClip.text || ''}
                      onChange={(e) =>
                        onUpdateClip(selectedClip!.id, (c) => ({
                          ...c,
                          text: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Font Size</label>
                      <input
                        type="number"
                        value={selectedClip.fontSize ?? 64}
                        onChange={(e) =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            fontSize: parseInt(e.target.value, 10) || 40,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Main Text Color</label>
                      <input
                        type="text"
                        value={selectedClip.color || '#fde047'}
                        onChange={(e) =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            color: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Outline Stroke Color</label>
                      <input
                        type="text"
                        value={selectedClip.textStrokeColor || ''}
                        placeholder="#000000"
                        onChange={(e) =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            textStrokeColor: e.target.value || undefined,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Outline Thickness (px)</label>
                      <input
                        type="number"
                        value={selectedClip.textStrokeWidth ?? 16}
                        onChange={(e) =>
                          onUpdateClip(selectedClip!.id, (c) => ({
                            ...c,
                            textStrokeWidth: parseInt(e.target.value, 10) || 0,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {selectedClip.type === 'code' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Window Title</label>
                    <input
                      type="text"
                      value={selectedClip.windowTitle || ''}
                      onChange={(e) =>
                        onUpdateClip(selectedClip!.id, (c) => ({
                          ...c,
                          windowTitle: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Code Snippet</label>
                    <textarea
                      rows={5}
                      value={selectedClip.code || ''}
                      onChange={(e) =>
                        onUpdateClip(selectedClip!.id, (c) => ({
                          ...c,
                          code: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Status Footer: Live Compilation Status */}
      <div
        className={`flex items-center justify-between px-3 py-1.5 text-xs border-t ${
          error
            ? 'bg-red-950/60 border-red-800/70 text-red-300'
            : 'bg-slate-900/90 border-slate-800 text-slate-400'
        }`}
      >
        <div className="flex items-center gap-2 truncate">
          {error ? (
            <>
              <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span className="truncate font-mono text-[11px]">{error}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-[11px]">
                Live AST Compiled • {spec.tracks.reduce((acc, t) => acc + t.clips.length, 0)} clips across {spec.tracks.length} tracks
              </span>
            </>
          )}
        </div>
        <span className="text-[11px] font-mono text-slate-500 shrink-0 ml-2">
          {spec.meta.width}×{spec.meta.height} @ {spec.meta.fps}fps
        </span>
      </div>
    </div>
  );
};

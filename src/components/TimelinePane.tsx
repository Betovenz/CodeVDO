import React, { useRef, useState } from 'react';
import {
  Eye,
  EyeOff,
  Layers,
  Lock,
  Plus,
  Unlock,
} from 'lucide-react';
import { ClipType, VideoClip, VideoSpec } from '../types/video';

interface TimelinePaneProps {
  spec: VideoSpec;
  currentTime: number;
  selectedClipId: string | null;
  onSeek: (timeSec: number) => void;
  onSelectClip: (clipId: string | null) => void;
  onUpdateClip: (clipId: string, updater: (clip: VideoClip) => VideoClip) => void;
  onToggleTrackHidden: (trackId: string) => void;
  onToggleTrackLocked: (trackId: string) => void;
  onAddTrack: () => void;
}

const CLIP_COLORS: Record<ClipType, string> = {
  text: 'bg-indigo-600/80 border-indigo-400 text-indigo-50',
  subtitle: 'bg-yellow-600/80 border-yellow-400 text-yellow-50',
  audio: 'bg-rose-600/80 border-rose-400 text-rose-50',
  code: 'bg-emerald-600/80 border-emerald-400 text-emerald-50',
  counter: 'bg-amber-600/80 border-amber-400 text-amber-50',
  waveform: 'bg-pink-600/80 border-pink-400 text-pink-50',
  shape: 'bg-sky-600/80 border-sky-400 text-sky-50',
  particles: 'bg-purple-600/80 border-purple-400 text-purple-50',
  video: 'bg-blue-600/80 border-blue-400 text-blue-50',
  image: 'bg-teal-600/80 border-teal-400 text-teal-50',
  'ui-card': 'bg-cyan-600/80 border-cyan-400 text-cyan-50',
};

export const TimelinePane: React.FC<TimelinePaneProps> = ({
  spec,
  currentTime,
  selectedClipId,
  onSeek,
  onSelectClip,
  onUpdateClip,
  onToggleTrackHidden,
  onToggleTrackLocked,
  onAddTrack,
}) => {
  const rulerRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<{
    type: 'scrub' | 'move-clip' | 'resize-clip';
    clipId?: string;
    startX: number;
    initialStart: number;
    initialDuration: number;
  } | null>(null);

  const duration = Math.max(1, spec.meta.duration);

  const clientXToTime = (clientX: number): number => {
    if (!rulerRef.current) return 0;
    const rect = rulerRef.current.getBoundingClientRect();
    const relX = Math.max(0, Math.min(rect.width, clientX - rect.left));
    return (relX / rect.width) * duration;
  };

  const handleRulerMouseDown = (e: React.MouseEvent) => {
    const t = clientXToTime(e.clientX);
    onSeek(t);
    setDragState({
      type: 'scrub',
      startX: e.clientX,
      initialStart: t,
      initialDuration: 0,
    });
  };

  const handleClipMouseDown = (
    e: React.MouseEvent,
    clip: VideoClip,
    locked: boolean,
    mode: 'move-clip' | 'resize-clip'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    if (locked) return;
    setDragState({
      type: mode,
      clipId: clip.id,
      startX: e.clientX,
      initialStart: clip.start,
      initialDuration: clip.duration,
    });
  };

  React.useEffect(() => {
    if (!dragState) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!rulerRef.current) return;
      const rect = rulerRef.current.getBoundingClientRect();
      const deltaPx = e.clientX - dragState.startX;
      const deltaTime = (deltaPx / Math.max(1, rect.width)) * duration;

      if (dragState.type === 'scrub') {
        onSeek(clientXToTime(e.clientX));
      } else if (dragState.type === 'move-clip' && dragState.clipId) {
        const nextStart = Math.max(
          0,
          Math.min(duration - 0.2, Math.round((dragState.initialStart + deltaTime) * 20) / 20)
        );
        onUpdateClip(dragState.clipId, (c) => ({ ...c, start: nextStart }));
      } else if (dragState.type === 'resize-clip' && dragState.clipId) {
        const nextDur = Math.max(
          0.2,
          Math.min(
            duration - dragState.initialStart,
            Math.round((dragState.initialDuration + deltaTime) * 20) / 20
          )
        );
        onUpdateClip(dragState.clipId, (c) => ({ ...c, duration: nextDur }));
      }
    };

    const handleMouseUp = () => {
      setDragState(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, duration, onSeek, onUpdateClip]);

  const ticks: number[] = [];
  const step = duration <= 12 ? 1 : duration <= 30 ? 2 : 5;
  for (let s = 0; s <= duration; s += step) {
    ticks.push(s);
  }

  const playheadPercent = Math.max(0, Math.min(100, (currentTime / duration) * 100));

  return (
    <div className="flex flex-col h-full bg-slate-950 border-t border-slate-800 select-none">
      {/* Timeline Header */}
      <div className="flex items-center h-8 bg-slate-900/90 border-b border-slate-800">
        <div className="w-48 px-3 flex items-center justify-between border-r border-slate-800 shrink-0">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Timeline Tracks
          </span>
          <button
            onClick={onAddTrack}
            className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-indigo-600/30 text-slate-300 hover:text-indigo-200 text-[11px] font-medium transition"
            title="Add new track to code"
          >
            <Plus className="w-3 h-3" /> Track
          </button>
        </div>

        {/* Time Ruler */}
        <div
          ref={rulerRef}
          onMouseDown={handleRulerMouseDown}
          className="relative flex-1 h-full cursor-pointer overflow-hidden bg-slate-950/60"
        >
          {ticks.map((sec) => {
            const leftPct = (sec / duration) * 100;
            return (
              <div
                key={sec}
                style={{ left: `${leftPct}%` }}
                className="absolute top-0 bottom-0 flex flex-col justify-end pb-1 pointer-events-none"
              >
                <div className="h-2.5 border-l border-slate-700" />
                <span className="text-[10px] font-mono text-slate-500 pl-1 leading-none">
                  {sec}s
                </span>
              </div>
            );
          })}

          {/* Playhead Cap */}
          <div
            style={{ left: `${playheadPercent}%` }}
            className="absolute top-0 bottom-0 w-0.5 bg-rose-500 pointer-events-none z-20"
          >
            <div className="w-3 h-3 -ml-[5px] bg-rose-500 rotate-45 rounded-[2px] shadow" />
          </div>
        </div>
      </div>

      {/* Tracks Area */}
      <div className="flex-1 overflow-y-auto relative">
        {spec.tracks.map((track) => (
          <div
            key={track.id}
            className="flex items-center h-11 border-b border-slate-900/90 hover:bg-slate-900/30 transition"
          >
            {/* Track Sidebar */}
            <div className="w-48 h-full px-3 flex items-center justify-between border-r border-slate-800/80 bg-slate-900/40 shrink-0">
              <span
                className={`text-xs font-medium truncate ${
                  track.hidden ? 'text-slate-600 line-through' : 'text-slate-300'
                }`}
              >
                {track.name}
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onToggleTrackHidden(track.id)}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                  title={track.hidden ? 'Show Track' : 'Hide Track'}
                >
                  {track.hidden ? (
                    <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  onClick={() => onToggleTrackLocked(track.id)}
                  className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200"
                  title={track.locked ? 'Unlock Track' : 'Lock Track'}
                >
                  {track.locked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Track Clips Lane */}
            <div
              onClick={() => onSelectClip(null)}
              className="relative flex-1 h-full bg-slate-950/40 overflow-hidden"
            >
              {track.clips.map((clip) => {
                const leftPct = (clip.start / duration) * 100;
                const widthPct = Math.max(1.5, (clip.duration / duration) * 100);
                const isSelected = clip.id === selectedClipId;
                const colorClass = CLIP_COLORS[clip.type] || CLIP_COLORS.text;
                const label =
                  clip.text ||
                  clip.voiceText ||
                  clip.name ||
                  clip.windowTitle ||
                  clip.label ||
                  clip.type;

                return (
                  <div
                    key={clip.id}
                    style={{
                      left: `${leftPct}%`,
                      width: `${widthPct}%`,
                    }}
                    onMouseDown={(e) =>
                      handleClipMouseDown(e, clip, Boolean(track.locked), 'move-clip')
                    }
                    className={`group absolute top-1.5 bottom-1.5 rounded-md border px-2 flex items-center justify-between cursor-grab active:cursor-grabbing transition-shadow overflow-hidden ${colorClass} ${
                      isSelected
                        ? 'ring-2 ring-white shadow-lg z-10'
                        : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <span className="text-[10px] font-bold uppercase opacity-75 px-1 rounded bg-black/25">
                        {clip.type}
                      </span>
                      <span className="text-xs font-medium truncate">{label}</span>
                    </div>

                    {/* Right edge resize handle */}
                    {!track.locked && (
                      <div
                        onMouseDown={(e) =>
                          handleClipMouseDown(e, clip, Boolean(track.locked), 'resize-clip')
                        }
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize bg-white/0 hover:bg-white/40 transition"
                        title="Drag to resize clip duration"
                      />
                    )}
                  </div>
                );
              })}

              {/* Playhead vertical line across track */}
              <div
                style={{ left: `${playheadPercent}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500/80 pointer-events-none z-20"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { VideoSpec } from '../types/video';
import { MediaCache } from '../engine/renderer';
import {
  ExportFormat,
  ExportProgress,
  exportVideoToBlob,
} from '../engine/exporter';

interface ExportModalProps {
  spec: VideoSpec;
  mediaCache: MediaCache;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  spec,
  mediaCache,
  onClose,
}) => {
  const [format, setFormat] = useState<ExportFormat>('mp4');
  const [scale, setScale] = useState<number>(1);
  const [bitrateMbps, setBitrateMbps] = useState<number>(12);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [resultFilename, setResultFilename] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isRendering =
    progress?.status === 'preparing' ||
    progress?.status === 'rendering' ||
    progress?.status === 'muxing';

  const startExport = async () => {
    setErrorMsg(null);
    if (resultUrl) {
      URL.revokeObjectURL(resultUrl);
      setResultUrl(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { blob, filename } = await exportVideoToBlob(spec, mediaCache, {
        format,
        scale,
        bitrateMbps,
        onProgress: (p) => setProgress(p),
        signal: controller.signal,
      });

      const url = URL.createObjectURL(blob);
      setResultUrl(url);
      setResultFilename(filename);

      // Automatically trigger browser download
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err: any) {
      setErrorMsg(err?.message || String(err));
      setProgress(null);
    }
  };

  const handleCancel = () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    onClose();
  };

  const outW = Math.round(spec.meta.width * scale);
  const outH = Math.round(spec.meta.height * scale);
  const totalFrames = Math.ceil(spec.meta.duration * spec.meta.fps);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Film className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Render & Export Video
              </h2>
              <p className="text-xs text-slate-400">
                Compile declarative code to frame-accurate MP4 or WebM
              </p>
            </div>
          </div>
          <button
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {!isRendering && !resultUrl && (
            <>
              {/* Container Format */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                  Output Format
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setFormat('mp4')}
                    className={`p-3 rounded-xl border text-left transition ${
                      format === 'mp4'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">MP4 (H.264)</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-300">
                        Recommended
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Offline deterministic WebCodecs hardware encode
                    </p>
                  </button>

                  <button
                    onClick={() => setFormat('webm')}
                    className={`p-3 rounded-xl border text-left transition ${
                      format === 'webm'
                        ? 'bg-indigo-600/20 border-indigo-500 text-white'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">WebM (VP9)</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        Web Stream
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Real-time stream capture for web & browsers
                    </p>
                  </button>
                </div>
              </div>

              {/* Resolution & Quality */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Resolution Scale
                  </label>
                  <select
                    value={scale}
                    onChange={(e) => setScale(parseFloat(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value={1}>
                      100% ({spec.meta.width}×{spec.meta.height})
                    </option>
                    <option value={0.75}>
                      75% ({Math.round(spec.meta.width * 0.75)}×
                      {Math.round(spec.meta.height * 0.75)})
                    </option>
                    <option value={0.5}>
                      50% ({Math.round(spec.meta.width * 0.5)}×
                      {Math.round(spec.meta.height * 0.5)})
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Video Bitrate
                  </label>
                  <select
                    value={bitrateMbps}
                    onChange={(e) => setBitrateMbps(parseInt(e.target.value, 10))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value={8}>Standard (8 Mbps)</option>
                    <option value={12}>High Quality (12 Mbps)</option>
                    <option value={20}>Ultra Studio (20 Mbps)</option>
                  </select>
                </div>
              </div>

              {/* Project Summary Pill */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/90 flex items-center justify-between text-xs text-slate-400">
                <div>
                  <span className="text-slate-200 font-semibold">{spec.meta.title}</span>
                  <div className="mt-0.5">
                    {outW}×{outH} • {spec.meta.fps} FPS • {spec.meta.duration}s ({totalFrames} frames)
                  </div>
                </div>
                <Sparkles className="w-5 h-5 text-indigo-400" />
              </div>
            </>
          )}

          {/* Rendering Progress */}
          {isRendering && progress && (
            <div className="py-6 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-white flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                  {progress.message || 'Rendering video...'}
                </span>
                <span className="font-mono font-bold text-indigo-400">
                  {progress.percent}%
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                <div
                  style={{ width: `${progress.percent}%` }}
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-150"
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>
                  Frame {progress.currentFrame} / {progress.totalFrames}
                </span>
                <span>
                  Speed: {progress.fpsSpeed.toFixed(1)} fps •{' '}
                  {(progress.elapsedMs / 1000).toFixed(1)}s elapsed
                </span>
              </div>
            </div>
          )}

          {/* Completed View with Video Preview */}
          {resultUrl && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5" />
                <span>Rendered {resultFilename} successfully!</span>
              </div>

              <div className="rounded-xl overflow-hidden bg-black border border-slate-800 max-h-64 flex items-center justify-center">
                <video
                  src={resultUrl}
                  controls
                  autoPlay
                  loop
                  className="max-h-60 w-auto"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setResultUrl(null);
                    setProgress(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
                >
                  Render Another
                </button>
                <a
                  href={resultUrl}
                  download={resultFilename}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-lg shadow-emerald-600/25 transition"
                >
                  <Download className="w-4 h-4" />
                  Download {resultFilename}
                </a>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-800 text-xs text-red-300">
              {errorMsg}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        {!resultUrl && (
          <div className="flex items-center justify-end gap-3 px-5 py-3.5 bg-slate-950/80 border-t border-slate-800">
            <button
              onClick={handleCancel}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition"
            >
              Cancel
            </button>
            {!isRendering && (
              <button
                onClick={startExport}
                className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition"
              >
                <Download className="w-4 h-4" />
                Start Render ({format.toUpperCase()})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

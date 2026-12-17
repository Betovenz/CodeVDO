import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { VideoClip, VideoSpec } from '../types/video';
import { MediaCache, renderFrame } from './renderer';

export type ExportFormat = 'mp4' | 'webm';

export interface ExportProgress {
  currentFrame: number;
  totalFrames: number;
  percent: number;
  elapsedMs: number;
  fpsSpeed: number;
  status: 'preparing' | 'rendering' | 'muxing' | 'completed' | 'error';
  message?: string;
}

export interface ExportOptions {
  format: ExportFormat;
  scale: number; // 1 = 100%, 0.75 = 75%, 0.5 = 50%
  bitrateMbps: number;
  onProgress: (p: ExportProgress) => void;
  signal?: AbortSignal;
}

export async function exportVideoToBlob(
  spec: VideoSpec,
  mediaCache: MediaCache,
  options: ExportOptions
): Promise<{ blob: Blob; filename: string; actualFormat: ExportFormat }> {
  const fps = spec.meta.fps || 30;
  const duration = spec.meta.duration || 10;
  const totalFrames = Math.max(1, Math.ceil(duration * fps));

  // H.264 requires dimensions to be multiples of 2
  const rawW = Math.round(spec.meta.width * options.scale);
  const rawH = Math.round(spec.meta.height * options.scale);
  const width = rawW % 2 === 0 ? rawW : rawW + 1;
  const height = rawH % 2 === 0 ? rawH : rawH + 1;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Could not initialize 2D rendering context for export.');
  }

  const canUseWebCodecsMp4 =
    options.format === 'mp4' &&
    typeof window !== 'undefined' &&
    'VideoEncoder' in window &&
    'VideoFrame' in window;

  if (canUseWebCodecsMp4) {
    try {
      const blob = await renderWithWebCodecsMp4(
        canvas,
        ctx,
        spec,
        mediaCache,
        width,
        height,
        fps,
        totalFrames,
        options
      );
      const safeTitle =
        spec.meta.title.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') ||
        'codevdo-export';
      return {
        blob,
        filename: `${safeTitle}.mp4`,
        actualFormat: 'mp4',
      };
    } catch (err) {
      console.warn('WebCodecs MP4 encode failed, falling back to MediaRecorder stream:', err);
    }
  }

  const { blob, ext } = await renderWithMediaRecorder(
    canvas,
    ctx,
    spec,
    mediaCache,
    width,
    height,
    fps,
    totalFrames,
    options
  );
  const safeTitle =
    spec.meta.title.replace(/[^a-z0-9-_]+/gi, '-').replace(/^-|-$/g, '') ||
    'codevdo-export';
  return {
    blob,
    filename: `${safeTitle}.${ext}`,
    actualFormat: ext,
  };
}

/**
 * Mixes all audio clips on non-hidden tracks into a single 48kHz stereo AudioBuffer
 */
async function mixTimelineAudio(
  spec: VideoSpec
): Promise<AudioBuffer | null> {
  const audioClips: Array<{ clip: VideoClip; url: string }> = [];
  for (const track of spec.tracks) {
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (clip.type === 'audio') {
        const asset = spec.assets?.find((a) => a.id === clip.assetId);
        const url = asset?.url || clip.src;
        if (url) {
          audioClips.push({ clip, url });
        }
      }
    }
  }

  if (audioClips.length === 0) return null;

  const sampleRate = 48000;
  const totalSamples = Math.ceil(spec.meta.duration * sampleRate);
  const offlineCtx = new OfflineAudioContext(2, totalSamples, sampleRate);

  for (const { clip, url } of audioClips) {
    try {
      const res = await fetch(url);
      const arrayBuf = await res.arrayBuffer();
      const decoded = await offlineCtx.decodeAudioData(arrayBuf);
      const source = offlineCtx.createBufferSource();
      source.buffer = decoded;

      const gain = offlineCtx.createGain();
      gain.gain.value = clip.volume ?? 1;
      source.connect(gain);
      gain.connect(offlineCtx.destination);

      source.start(Math.max(0, clip.start), clip.trimStart || 0, clip.duration);
    } catch (e) {
      console.warn('Failed to decode audio clip for export:', e);
    }
  }

  return await offlineCtx.startRendering();
}

async function renderWithWebCodecsMp4(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  spec: VideoSpec,
  mediaCache: MediaCache,
  width: number,
  height: number,
  fps: number,
  totalFrames: number,
  options: ExportOptions
): Promise<Blob> {
  const startTime = performance.now();
  options.onProgress({
    currentFrame: 0,
    totalFrames,
    percent: 0,
    elapsedMs: 0,
    fpsSpeed: 0,
    status: 'preparing',
    message: 'Configuring WebCodecs H.264 MP4 Encoder...',
  });

  const pixels = width * height;
  const candidateCodecs =
    pixels > 1920 * 1080
      ? ['avc1.640033', 'avc1.640032', 'avc1.4d0032', 'avc1.42002a']
      : pixels > 1280 * 720
      ? ['avc1.640028', 'avc1.4d0028', 'avc1.420028', 'avc1.42001f']
      : ['avc1.42001f', 'avc1.4d001f', 'avc1.64001f'];

  let selectedCodec = '';
  for (const c of candidateCodecs) {
    try {
      const support = await VideoEncoder.isConfigSupported({
        codec: c,
        width,
        height,
        bitrate: Math.round(options.bitrateMbps * 1_000_000),
        framerate: fps,
      });
      if (support.supported) {
        selectedCodec = c;
        break;
      }
    } catch {
      // try next
    }
  }

  if (!selectedCodec) {
    throw new Error('No supported H.264 WebCodecs profile found on this browser.');
  }

  // Check if we have mixed audio and if AudioEncoder AAC is supported
  const mixedAudio = await mixTimelineAudio(spec);
  let canEncodeAac = false;
  if (mixedAudio && 'AudioEncoder' in window && 'AudioData' in window) {
    try {
      const audioSupport = await (window as any).AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: mixedAudio.sampleRate,
        numberOfChannels: mixedAudio.numberOfChannels,
        bitrate: 128_000,
      });
      canEncodeAac = Boolean(audioSupport?.supported);
    } catch {
      canEncodeAac = false;
    }
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    ...(canEncodeAac && mixedAudio
      ? {
          audio: {
            codec: 'aac',
            sampleRate: mixedAudio.sampleRate,
            numberOfChannels: mixedAudio.numberOfChannels,
          },
        }
      : {}),
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (e) => {
      encoderError = e instanceof Error ? e : new Error(String(e));
    },
  });

  encoder.configure({
    codec: selectedCodec,
    width,
    height,
    bitrate: Math.round(options.bitrateMbps * 1_000_000),
    framerate: fps,
  });

  const scaleX = width / spec.meta.width;
  const scaleY = height / spec.meta.height;

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (options.signal?.aborted) {
      encoder.close();
      throw new Error('Export cancelled by user.');
    }
    if (encoderError) {
      throw encoderError;
    }

    const timeSec = frameIdx / fps;
    await syncVideoAssetsForExport(spec, mediaCache, timeSec);

    ctx.save();
    ctx.scale(scaleX, scaleY);
    renderFrame(ctx, spec, timeSec, mediaCache, null, false);
    ctx.restore();

    const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
    const durationUs = Math.round(1_000_000 / fps);
    const videoFrame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: durationUs,
    });

    const isKeyFrame = frameIdx % (fps * 2) === 0;
    encoder.encode(videoFrame, { keyFrame: isKeyFrame });
    videoFrame.close();

    if (encoder.encodeQueueSize > 12) {
      await encoder.flush();
    }

    if (frameIdx % 2 === 0 || frameIdx === totalFrames - 1) {
      const elapsedMs = performance.now() - startTime;
      const fpsSpeed = elapsedMs > 0 ? ((frameIdx + 1) / elapsedMs) * 1000 : 0;
      options.onProgress({
        currentFrame: frameIdx + 1,
        totalFrames,
        percent: Math.round(((frameIdx + 1) / totalFrames) * 95),
        elapsedMs,
        fpsSpeed,
        status: 'rendering',
        message: `Encoding frame ${frameIdx + 1} of ${totalFrames} (H.264 MP4)...`,
      });
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  // Encode AI Voiceover audio track if available
  if (canEncodeAac && mixedAudio) {
    options.onProgress({
      currentFrame: totalFrames,
      totalFrames,
      percent: 97,
      elapsedMs: performance.now() - startTime,
      fpsSpeed: 0,
      status: 'muxing',
      message: 'Encoding Google AI Voiceover audio track (AAC)...',
    });

    const AudioEncoderClass = (window as any).AudioEncoder;
    const AudioDataClass = (window as any).AudioData;
    const audioEncoder = new AudioEncoderClass({
      output: (chunk: any, meta: any) => muxer.addAudioChunk(chunk, meta),
      error: (e: any) => console.warn('AudioEncoder error:', e),
    });

    audioEncoder.configure({
      codec: 'mp4a.40.2',
      sampleRate: mixedAudio.sampleRate,
      numberOfChannels: mixedAudio.numberOfChannels,
      bitrate: 128_000,
    });

    const ch0 = mixedAudio.getChannelData(0);
    const ch1 =
      mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : ch0;
    const chunkFrames = 1024;

    for (let offset = 0; offset < mixedAudio.length; offset += chunkFrames) {
      const len = Math.min(chunkFrames, mixedAudio.length - offset);
      const planar = new Float32Array(len * 2);
      planar.set(ch0.subarray(offset, offset + len), 0);
      planar.set(ch1.subarray(offset, offset + len), len);

      const audioData = new AudioDataClass({
        format: 'f32-planar',
        sampleRate: mixedAudio.sampleRate,
        numberOfFrames: len,
        numberOfChannels: 2,
        timestamp: Math.round((offset / mixedAudio.sampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }

    await audioEncoder.flush();
    audioEncoder.close();
  }

  options.onProgress({
    currentFrame: totalFrames,
    totalFrames,
    percent: 99,
    elapsedMs: performance.now() - startTime,
    fpsSpeed: 0,
    status: 'muxing',
    message: 'Finalizing MP4 container...',
  });

  await encoder.flush();
  encoder.close();
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: 'video/mp4' });
  options.onProgress({
    currentFrame: totalFrames,
    totalFrames,
    percent: 100,
    elapsedMs: performance.now() - startTime,
    fpsSpeed: 0,
    status: 'completed',
    message: 'MP4 Video export complete!',
  });

  return blob;
}

async function renderWithMediaRecorder(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  spec: VideoSpec,
  mediaCache: MediaCache,
  width: number,
  height: number,
  fps: number,
  totalFrames: number,
  options: ExportOptions
): Promise<{ blob: Blob; ext: ExportFormat }> {
  const startTime = performance.now();
  const mimeCandidates =
    options.format === 'mp4'
      ? [
          'video/mp4;codecs=avc1',
          'video/mp4',
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
        ]
      : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];

  let chosenMime = 'video/webm';
  for (const m of mimeCandidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)) {
      chosenMime = m;
      break;
    }
  }

  const ext: ExportFormat = chosenMime.includes('mp4') ? 'mp4' : 'webm';
  const stream = canvas.captureStream(fps);

  // Mix any timeline audio into the MediaStream
  const mixedAudio = await mixTimelineAudio(spec);
  let audioCtx: AudioContext | null = null;
  if (mixedAudio) {
    try {
      audioCtx = new AudioContext();
      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createBufferSource();
      source.buffer = mixedAudio;
      source.connect(dest);
      source.start(0);
      dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
    } catch (e) {
      console.warn('Could not attach audio stream to MediaRecorder:', e);
    }
  }

  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: Math.round(options.bitrateMbps * 1_000_000),
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      resolve(new Blob(chunks, { type: chosenMime }));
    };
    recorder.onerror = (e) => reject(e);
  });

  recorder.start(100);

  const scaleX = width / spec.meta.width;
  const scaleY = height / spec.meta.height;
  const frameIntervalMs = 1000 / fps;

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (options.signal?.aborted) {
      recorder.stop();
      throw new Error('Export cancelled by user.');
    }

    const timeSec = frameIdx / fps;
    await syncVideoAssetsForExport(spec, mediaCache, timeSec);

    ctx.save();
    ctx.scale(scaleX, scaleY);
    renderFrame(ctx, spec, timeSec, mediaCache, null, false);
    ctx.restore();

    const elapsedMs = performance.now() - startTime;
    const fpsSpeed = elapsedMs > 0 ? ((frameIdx + 1) / elapsedMs) * 1000 : fps;

    options.onProgress({
      currentFrame: frameIdx + 1,
      totalFrames,
      percent: Math.round(((frameIdx + 1) / totalFrames) * 100),
      elapsedMs,
      fpsSpeed,
      status: 'rendering',
      message: `Recording frame ${frameIdx + 1} of ${totalFrames} (${ext.toUpperCase()})...`,
    });

    await new Promise((r) => setTimeout(r, frameIntervalMs));
  }

  recorder.stop();
  const blob = await stopPromise;

  options.onProgress({
    currentFrame: totalFrames,
    totalFrames,
    percent: 100,
    elapsedMs: performance.now() - startTime,
    fpsSpeed: fps,
    status: 'completed',
    message: `${ext.toUpperCase()} Video export complete!`,
  });

  return { blob, ext };
}

async function syncVideoAssetsForExport(
  spec: VideoSpec,
  mediaCache: MediaCache,
  timeSec: number
): Promise<void> {
  const promises: Promise<void>[] = [];
  for (const track of spec.tracks) {
    if (track.hidden) continue;
    for (const clip of track.clips) {
      if (
        clip.type === 'video' &&
        timeSec >= clip.start &&
        timeSec <= clip.start + clip.duration
      ) {
        const key = clip.assetId || clip.src || '';
        const vid = mediaCache.videos.get(key);
        if (vid && vid.readyState >= 1) {
          const targetTime =
            ((clip.trimStart || 0) + (timeSec - clip.start)) %
            Math.max(1, vid.duration || 10);
          if (Math.abs(vid.currentTime - targetTime) > 0.04) {
            promises.push(
              new Promise<void>((resolve) => {
                const onSeeked = () => {
                  vid.removeEventListener('seeked', onSeeked);
                  resolve();
                };
                vid.addEventListener('seeked', onSeeked);
                vid.currentTime = Math.min(vid.duration || targetTime, targetTime);
                setTimeout(() => {
                  vid.removeEventListener('seeked', onSeeked);
                  resolve();
                }, 120);
              })
            );
          }
        }
      }
    }
  }
  if (promises.length > 0) {
    await Promise.all(promises);
  }
}

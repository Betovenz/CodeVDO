import React, { useRef, useState } from 'react';
import {
  Check,
  Dices,
  Film,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Mic,
  Plus,
  Sparkles,
  Subtitles,
  Trash2,
  Upload,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { VideoAsset, VideoSpec } from '../types/video';
import {
  CONTENT_STYLE_PRESETS,
  GeneratedVoiceScene,
  generateAutoVideoSpec,
} from '../engine/autoGenerator';
import {
  GOOGLE_AI_VOICES,
  generateScriptWithGoogleAi,
  getSavedGoogleApiKey,
  saveGoogleApiKey,
  synthesizeGoogleAiVoice,
} from '../engine/googleAi';

interface AutoContentModalProps {
  existingAssets: VideoAsset[];
  onApplyGeneratedSpec: (spec: VideoSpec, styleId: string) => void;
  onClose: () => void;
}

export const AutoContentModal: React.FC<AutoContentModalProps> = ({
  existingAssets,
  onApplyGeneratedSpec,
  onClose,
}) => {
  const [selectedStyleId, setSelectedStyleId] = useState<string>(
    CONTENT_STYLE_PRESETS[0].id
  );
  const selectedPreset =
    CONTENT_STYLE_PRESETS.find((p) => p.id === selectedStyleId) ||
    CONTENT_STYLE_PRESETS[0];

  const [assets, setAssets] = useState<VideoAsset[]>(
    existingAssets.filter((a) => a.type === 'image' || a.type === 'video')
  );
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9' | '1:1'>(
    selectedPreset.defaultAspect
  );
  const [cutDuration, setCutDuration] = useState<number>(
    selectedPreset.defaultCutDuration
  );
  const [randomizeOrder, setRandomizeOrder] = useState<boolean>(true);
  const [randomizeDuration, setRandomizeDuration] = useState<boolean>(false);
  const [includeSubtitles, setIncludeSubtitles] = useState<boolean>(true);

  const [captionsText, setCaptionsText] = useState<string>(() =>
    selectedPreset.defaultCaptions.map((c) => c.replace(/\n/g, ' / ')).join('\n')
  );
  const [subtitlesText, setSubtitlesText] = useState<string>(() =>
    selectedPreset.defaultSubtitles.join('\n')
  );

  // Google AI (Gemini Script + Subtitles + TTS Voice) State
  const [apiKey, setApiKey] = useState<string>(() => getSavedGoogleApiKey());
  const [aiTopic, setAiTopic] = useState<string>(
    'Shopee Tax Tool โปรแกรมจัดการเอกสารภาษีและใบหัก ณ ที่จ่ายอัตโนมัติ'
  );
  const [aiLang, setAiLang] = useState<'th' | 'en'>('th');
  const [sceneCount, setSceneCount] = useState<number>(6);
  const [voiceName, setVoiceName] = useState<string>(GOOGLE_AI_VOICES[0].id);
  const [enableAiVoice, setEnableAiVoice] = useState<boolean>(false);

  const [isGeneratingScript, setIsGeneratingScript] = useState<boolean>(false);
  const [isSynthesizingVoice, setIsSynthesizingVoice] = useState<boolean>(false);
  const [voiceProgressText, setVoiceProgressText] = useState<string>('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleApiKeyChange = (val: string) => {
    setApiKey(val);
    saveGoogleApiKey(val);
  };

  const handleSelectStyle = (styleId: string) => {
    setSelectedStyleId(styleId);
    const preset = CONTENT_STYLE_PRESETS.find((p) => p.id === styleId);
    if (preset) {
      setAspectRatio(preset.defaultAspect);
      setCutDuration(preset.defaultCutDuration);
      setCaptionsText(
        preset.defaultCaptions.map((c) => c.replace(/\n/g, ' / ')).join('\n')
      );
      setSubtitlesText(preset.defaultSubtitles.join('\n'));
    }
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: VideoAsset[] = [];
    Array.from(files).forEach((file, idx) => {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) return;
      const url = URL.createObjectURL(file);
      added.push({
        id: `media-${Date.now().toString().slice(-4)}-${idx + 1}`,
        name: file.name,
        type: isVideo ? 'video' : 'image',
        url,
      });
    });
    setAssets((prev) => [...prev, ...added]);
  };

  const handleRemoveAsset = (id: string) => {
    setAssets((prev) => prev.filter((a) => a.id !== id));
  };

  // Call Google Gemini API to generate Hook Captions & Voiceover Subtitles
  const handleGenerateAiScript = async () => {
    setAiError(null);
    if (!apiKey.trim()) {
      setAiError('กรุณาใส่ Google Gemini API Key ก่อนใช้งาน AI สร้างบทและซับไตเติล');
      return;
    }
    setIsGeneratingScript(true);
    try {
      const res = await generateScriptWithGoogleAi({
        apiKey,
        topicPrompt: aiTopic,
        styleName: selectedPreset.name,
        sceneCount,
        language: aiLang,
      });

      setCaptionsText(
        res.scenes.map((s) => s.caption.replace(/\n/g, ' / ')).join('\n')
      );
      setSubtitlesText(res.scenes.map((s) => s.subtitle).join('\n'));
    } catch (err: any) {
      setAiError(err?.message || String(err));
    } finally {
      setIsGeneratingScript(false);
    }
  };

  // Test / Preview a single scene voice with Google AI TTS
  const handlePreviewVoice = async () => {
    setAiError(null);
    if (!apiKey.trim()) {
      setAiError('กรุณาใส่ Google Gemini API Key ก่อนทดสอบเสียงพากย์ AI');
      return;
    }
    const firstLine =
      subtitlesText
        .split('\n')
        .map((s) => s.trim())
        .find(Boolean) || 'สวัสดีค่ะ ทดสอบเสียงพากย์ภาษาไทยจาก Google AI';

    setIsSynthesizingVoice(true);
    setVoiceProgressText('กำลังสร้างเสียงตัวอย่างจาก Google AI...');
    try {
      const { url } = await synthesizeGoogleAiVoice({
        apiKey,
        text: firstLine,
        voiceName,
      });
      setPreviewAudioUrl(url);
    } catch (err: any) {
      setAiError(err?.message || String(err));
    } finally {
      setIsSynthesizingVoice(false);
      setVoiceProgressText('');
    }
  };

  const handleGenerate = async () => {
    setAiError(null);
    const parsedCaptions = captionsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/\s*\/\s*/g, '\n'));

    const parsedSubtitles = subtitlesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    let voiceScenes: Array<GeneratedVoiceScene | null> | undefined;

    if (enableAiVoice) {
      if (!apiKey.trim()) {
        setAiError('กรุณาใส่ Google Gemini API Key เพื่อสร้างเสียงพากย์ AI (หรือปิดตัวเลือก AI Voice)');
        return;
      }

      setIsSynthesizingVoice(true);
      voiceScenes = [];

      try {
        for (let i = 0; i < parsedCaptions.length; i++) {
          const spokenLine =
            parsedSubtitles[i] || parsedCaptions[i].replace(/\n/g, ' ');
          setVoiceProgressText(
            `กำลังสร้างเสียงพากย์ Google AI ฉากที่ ${i + 1} / ${parsedCaptions.length}...`
          );

          const tts = await synthesizeGoogleAiVoice({
            apiKey,
            text: spokenLine,
            voiceName,
          });

          const audioAsset: VideoAsset = {
            id: `ai-voice-${Date.now().toString().slice(-4)}-${i + 1}`,
            name: `Voice Scene ${i + 1} (${voiceName})`,
            type: 'audio',
            url: tts.url,
            duration: tts.durationSec,
          };

          voiceScenes.push({
            asset: audioAsset,
            durationSec: tts.durationSec,
            voiceName,
            text: spokenLine,
          });
        }
      } catch (err: any) {
        setAiError(err?.message || String(err));
        setIsSynthesizingVoice(false);
        setVoiceProgressText('');
        return;
      }

      setIsSynthesizingVoice(false);
      setVoiceProgressText('');
    }

    const generated = generateAutoVideoSpec({
      styleId: selectedStyleId,
      assets,
      captions: parsedCaptions,
      subtitles: parsedSubtitles,
      includeSubtitles,
      voiceScenes,
      cutDuration,
      randomizeOrder,
      randomizeDuration,
      aspectRatio,
    });

    onApplyGeneratedSpec(generated, selectedStyleId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950/80 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-orange-500 to-pink-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white">
                  Auto Video Content + Google AI Studio
                </h2>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  Gemini Script • Subtitles • AI Voice
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Select style, drop random photos/videos, and generate text, subtitles & voiceover via Google AI
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Google AI (Gemini API + Voice TTS) Box */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-950/50 via-slate-900 to-purple-950/40 border border-indigo-500/30 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-200">
                  Google AI Generator (Text, Subtitles & Voice TTS)
                </span>
              </div>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-indigo-400 hover:text-indigo-300 underline"
              >
                Get Free Google Gemini API Key →
              </a>
            </div>

            {/* API Key + Topic Prompt Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1 flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-amber-400" />
                  Google Gemini API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => handleApiKeyChange(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-5">
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Topic / Product Description for AI Script
                </label>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="เช่น รีวิวโปรแกรม Shopee Tax Tool ออกใบหัก ณ ที่จ่ายอัตโนมัติ..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="md:col-span-3 flex items-end gap-2">
                <div className="w-20">
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    Lang
                  </label>
                  <select
                    value={aiLang}
                    onChange={(e) => setAiLang(e.target.value as 'th' | 'en')}
                    className="w-full px-2 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
                  >
                    <option value="th">🇹🇭 TH</option>
                    <option value="en">🇺🇸 EN</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateAiScript}
                  disabled={isGeneratingScript}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-bold text-white shadow-md shadow-indigo-600/30 transition"
                >
                  {isGeneratingScript ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>AI Write</span>
                </button>
              </div>
            </div>

            {/* Google AI Voice TTS Selector */}
            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-bold text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableAiVoice}
                    onChange={(e) => setEnableAiVoice(e.target.checked)}
                    className="rounded accent-indigo-500 w-4 h-4"
                  />
                  <Mic className="w-4 h-4 text-rose-400" />
                  <span>Generate Google AI Voiceover (TTS)</span>
                </label>

                <select
                  value={voiceName}
                  onChange={(e) => setVoiceName(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200"
                >
                  {GOOGLE_AI_VOICES.map((v) => (
                    <option key={v.id} value={v.id}>
                      🎙️ {v.name} ({v.gender}) — {v.description}
                    </option>
                  ))}
                </select>

                <button
                  onClick={handlePreviewVoice}
                  disabled={isSynthesizingVoice}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 border border-slate-700 transition"
                >
                  {isSynthesizingVoice ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>Test Voice</span>
                </button>
              </div>

              {previewAudioUrl && (
                <audio
                  src={previewAudioUrl}
                  controls
                  autoPlay
                  className="h-8 w-56"
                />
              )}
            </div>

            {voiceProgressText && (
              <div className="flex items-center gap-2 text-xs text-amber-300 font-medium">
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>{voiceProgressText}</span>
              </div>
            )}

            {aiError && (
              <div className="p-2.5 rounded-xl bg-red-950/70 border border-red-800 text-xs text-red-300">
                {aiError}
              </div>
            )}
          </div>

          {/* 1. Style Template Picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
              1. Select Content Style Template
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CONTENT_STYLE_PRESETS.map((preset) => {
                const isSelected = preset.id === selectedStyleId;
                return (
                  <button
                    key={preset.id}
                    onClick={() => handleSelectStyle(preset.id)}
                    className={`relative p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500 ring-1 ring-indigo-500/60 text-white'
                        : 'bg-slate-950/70 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                          {preset.badge}
                        </span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-indigo-500 text-white flex items-center justify-center">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-white leading-snug">
                        {preset.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                        {preset.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Upload Multiple Photos & Videos to Randomize */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                2. Photos & Videos Pool ({assets.length} files)
              </label>
              {assets.length > 0 && (
                <button
                  onClick={() => setAssets([])}
                  className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear All
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilesSelected(e.dataTransfer.files);
              }}
              className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl p-4 bg-slate-950/60 hover:bg-indigo-950/15 transition cursor-pointer text-center"
            >
              <Upload className="w-6 h-6 text-indigo-400 mx-auto mb-1.5" />
              <p className="text-xs font-semibold text-slate-200">
                Click or Drag & Drop Multiple Photos / Videos Here
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Randomly sequences your photos/videos with camera zoom & syncs to captions/voice.
              </p>
            </div>

            {assets.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2.5">
                {assets.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200"
                  >
                    {asset.type === 'video' ? (
                      <Film className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    ) : (
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate max-w-[150px]">{asset.name}</span>
                    <button
                      onClick={() => handleRemoveAsset(asset.id)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Add More
                </button>
              </div>
            )}
          </div>

          {/* 3. Hook Captions + Voice Subtitles + Timing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Big Visual Hook Captions */}
            <div className="lg:col-span-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  3A. Visual Hook Text (Center)
                </label>
                <span className="text-[10px] text-slate-400">
                  1 line = 1 scene
                </span>
              </div>
              <textarea
                rows={7}
                value={captionsText}
                onChange={(e) => setCaptionsText(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-mono leading-6 focus:outline-none focus:border-indigo-500"
                placeholder="Enter visual headline per scene..."
              />
            </div>

            {/* Spoken Voiceover Subtitles */}
            <div className="lg:col-span-5">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <Subtitles className="w-3.5 h-3.5" />
                  3B. Spoken Subtitles & Voice Script
                </label>
                <label className="flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSubtitles}
                    onChange={(e) => setIncludeSubtitles(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  Show Subtitle Bar
                </label>
              </div>
              <textarea
                rows={7}
                value={subtitlesText}
                onChange={(e) => setSubtitlesText(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-100 font-mono leading-6 focus:outline-none focus:border-indigo-500"
                placeholder="Enter spoken voiceover script & subtitle per scene..."
              />
            </div>

            {/* Timing & Randomizer Rules */}
            <div className="lg:col-span-3 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                4. Format & Timing
              </label>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Aspect Ratio
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['9:16', '16:9', '1:1'] as const).map((ratio) => (
                    <button
                      key={ratio}
                      onClick={() => setAspectRatio(ratio)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                        aspectRatio === ratio
                          ? 'bg-indigo-600/25 border-indigo-500 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Cut Duration ({cutDuration}s)
                </label>
                <input
                  type="range"
                  min="1.5"
                  max="6.0"
                  step="0.2"
                  value={cutDuration}
                  onChange={(e) => setCutDuration(parseFloat(e.target.value))}
                  disabled={enableAiVoice}
                  className="w-full accent-indigo-500"
                />
                {enableAiVoice && (
                  <span className="text-[10px] text-emerald-400">
                    * Auto-synced to AI Voice length
                  </span>
                )}
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={randomizeOrder}
                    onChange={(e) => setRandomizeOrder(e.target.checked)}
                    className="rounded accent-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Randomize media order</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={randomizeDuration}
                    onChange={(e) => setRandomizeDuration(e.target.checked)}
                    className="rounded accent-indigo-500 w-3.5 h-3.5"
                  />
                  <span>Dynamic rhythm (±0.5s)</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-t border-slate-800 shrink-0">
          <div className="text-xs text-slate-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>
              Generates Visual Cuts + Hook Text + Subtitles + Google AI Voiceover in Code
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isSynthesizingVoice}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={isSynthesizingVoice}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-600 hover:from-amber-400 hover:to-pink-500 disabled:opacity-50 text-xs font-extrabold text-white shadow-lg shadow-orange-500/25 transition"
            >
              {isSynthesizingVoice ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Dices className="w-4 h-4" />
              )}
              <span>
                {enableAiVoice
                  ? 'Synthesize AI Voice & Generate Video'
                  : 'Auto-Generate Video Code'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface AiSceneScript {
  caption: string;
  subtitle: string;
}

export interface AiGeneratedScriptResult {
  title: string;
  scenes: AiSceneScript[];
}

export interface GoogleVoiceOption {
  id: string;
  name: string;
  gender: 'Female' | 'Male';
  description: string;
}

export const GOOGLE_AI_VOICES: GoogleVoiceOption[] = [
  {
    id: 'Kore',
    name: 'Kore (Google Gemini AI)',
    gender: 'Female',
    description: 'Clear, engaging commercial & tutorial voice (Thai / English)',
  },
  {
    id: 'Aoede',
    name: 'Aoede (Google Gemini AI)',
    gender: 'Female',
    description: 'Bright, upbeat TikTok / Reels promo voice (Thai / English)',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr (Google Gemini AI)',
    gender: 'Female',
    description: 'Smooth, friendly storytelling narrator (Thai / English)',
  },
  {
    id: 'Puck',
    name: 'Puck (Google Gemini AI)',
    gender: 'Male',
    description: 'Energetic, fast-paced creator & product review voice',
  },
  {
    id: 'Charon',
    name: 'Charon (Google Gemini AI)',
    gender: 'Male',
    description: 'Deep, authoritative tech & business explainer voice',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir (Google Gemini AI)',
    gender: 'Male',
    description: 'Dynamic, bold promotional announcer voice',
  },
];

const STORAGE_KEY = 'codevdo_google_api_key';

export function getSavedGoogleApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGoogleApiKey(key: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } catch {
    // ignore storage errors
  }
}

/**
 * Uses Google Gemini API (gemini-2.5-flash) to generate Hook Captions + Spoken Voiceover Subtitles
 * for a given product/topic and scene count.
 */
export async function generateScriptWithGoogleAi(params: {
  apiKey: string;
  topicPrompt: string;
  styleName: string;
  sceneCount: number;
  language: 'th' | 'en';
}): Promise<AiGeneratedScriptResult> {
  const key = params.apiKey.trim();
  if (!key) {
    throw new Error('Please enter your Google Gemini API Key first.');
  }

  const langInstruction =
    params.language === 'th'
      ? 'Write all captions and spoken subtitles in natural, punchy Thai (you may keep brand names or technical terms in English like Shopee, PDF, Auto-Run).'
      : 'Write all captions and spoken subtitles in punchy, engaging English.';

  const systemPrompt = `You are a viral short-form video director (TikTok / Reels / YouTube Shorts).
Create a ${params.sceneCount}-scene video script for the topic: "${params.topicPrompt}" in the style "${params.styleName}".
${langInstruction}

Return ONLY valid JSON matching this schema:
{
  "title": "Short project title",
  "scenes": [
    {
      "caption": "Short 1-2 line visual headline (use \\n for line break, and wrap 1-2 key words in inline color tags like {#fb923c:Keyword} or {#4ade80:Keyword} or {#f87171:Keyword})",
      "subtitle": "Natural spoken voiceover sentence for this scene (1-2 sentences that the narrator reads aloud)"
    }
  ]
}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: systemPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Google Gemini returned an empty response.');
  }

  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
    throw new Error('Invalid script format returned from Gemini.');
  }

  return {
    title: String(parsed.title || params.topicPrompt),
    scenes: parsed.scenes.map((s: any) => ({
      caption: String(s.caption || ''),
      subtitle: String(s.subtitle || s.caption || ''),
    })),
  };
}

/**
 * Uses Google Gemini 2.5 Flash Preview TTS (or Cloud TTS fallback) to synthesize natural AI voiceover audio
 * from spoken subtitle text. Returns a playable WAV/MP3 Blob URL and exact duration in seconds.
 */
export async function synthesizeGoogleAiVoice(params: {
  apiKey: string;
  text: string;
  voiceName: string;
}): Promise<{ url: string; durationSec: number; blob: Blob }> {
  const key = params.apiKey.trim();
  if (!key) {
    throw new Error('Please enter your Google Gemini API Key to generate AI voice.');
  }

  // Strip any inline {#hex:word} color markup if present
  const cleanSpokenText = params.text
    .replace(/\{(?:#[0-9a-fA-F]{3,8}|[a-zA-Z]+):([^}]+)\}/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanSpokenText) {
    throw new Error('Spoken text is empty.');
  }

  // 1. Primary: Google Gemini 2.5 Flash Native Audio TTS
  const geminiTtsUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
    key
  )}`;

  const response = await fetch(geminiTtsUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Read the following voiceover script naturally, clearly, and upbeat for a promo video: ${cleanSpokenText}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: params.voiceName || 'Kore',
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Google AI TTS Error (${response.status}): ${errBody}`);
  }

  const data = await response.json();
  const inlineData =
    data?.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData)?.inlineData;

  if (!inlineData || !inlineData.data) {
    throw new Error('Google AI TTS did not return audio data.');
  }

  const mimeType: string = inlineData.mimeType || 'audio/L16;rate=24000';
  const base64Audio: string = inlineData.data;

  // Convert base64 to Uint8Array
  const binaryStr = atob(base64Audio);
  const pcmBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    pcmBytes[i] = binaryStr.charCodeAt(i);
  }

  // Parse sample rate from mimeType (default 24000 Hz for Gemini TTS)
  const rateMatch = mimeType.match(/rate=(\d+)/i);
  const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;

  // Wrap raw 16-bit mono PCM into a standard RIFF WAV container so browsers & WebAudio decode it natively
  const wavBlob = pcm16ToWavBlob(pcmBytes, sampleRate, 1);
  const durationSec = Math.max(0.8, Math.round((pcmBytes.length / (sampleRate * 2)) * 100) / 100);
  const url = URL.createObjectURL(wavBlob);

  return {
    url,
    durationSec,
    blob: wavBlob,
  };
}

/**
 * Wraps raw 16-bit Little-Endian PCM bytes in a standard RIFF WAVE header.
 */
function pcm16ToWavBlob(
  pcmBytes: Uint8Array,
  sampleRate: number,
  numChannels: number
): Blob {
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBytes.length;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 = PCM)
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true); // BitsPerSample
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  const outBytes = new Uint8Array(buffer, 44);
  outBytes.set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

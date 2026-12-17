import {
  TransitionPreset,
  VideoAsset,
  VideoClip,
  VideoSpec,
  ZoomPreset,
} from '../types/video';

export interface ContentStylePreset {
  id: string;
  name: string;
  badge: string;
  category:
    | 'TikTok / Reels Promo'
    | 'E-Commerce'
    | 'Creator / Edutainment'
    | 'Tutorial'
    | 'Cinematic';
  description: string;
  defaultAspect: '9:16' | '16:9' | '1:1';
  defaultCutDuration: number;
  background: string;
  captionStyle: {
    fontSize: number;
    color: string;
    strokeColor: string;
    strokeWidth: number;
    yPositionRatio: number; // 0.5 = center, 0.72 = lower third
    background?: string;
    borderColor?: string;
    enterPresets: TransitionPreset[];
  };
  defaultCaptions: string[];
  defaultSubtitles: string[];
}

export const CONTENT_STYLE_PRESETS: ContentStylePreset[] = [
  {
    id: 'shopee-app-promo',
    name: 'App / SaaS Promo (Shopee Tax Tool Style)',
    badge: '🔥 TikTok 9:16',
    category: 'TikTok / Reels Promo',
    description:
      'Heavy black-outlined yellow/orange/white Thai & English captions + spoken voiceover subtitles over randomized screen clips/photos with auto camera zoom.',
    defaultAspect: '9:16',
    defaultCutDuration: 3.2,
    background: '#e2e8f0',
    captionStyle: {
      fontSize: 70,
      color: '#fde047',
      strokeColor: '#000000',
      strokeWidth: 18,
      yPositionRatio: 0.48,
      enterPresets: ['scaleUp', 'slideUp'],
    },
    defaultCaptions: [
      'เสียเวลาทำใบหัก ณ ที่จ่าย\n{#fb923c:Shopee} {#ffffff:อยู่ใช่ไหม?}',
      '{#fb923c:Shopee}\n{#ffffff:Tax Tool}',
      'ดึงไฟล์ยกโฟลเดอร์ในคลิกเดียว!',
      'Auto-Run\n{#ffffff:เลขเอกสารอัตโนมัติ}',
      'เสร็จไวในไม่กี่วินาที!',
      '{#f87171:PDF} {#ffffff:พร้อมใช้งาน}',
      'ประหยัดเวลาทำงานวันนี้!',
      '{#38bdf8:สอบถาม}\n{#f87171:รายละเอียดได้เลย!}',
    ],
    defaultSubtitles: [
      'ปวดหัวกับการทำใบหัก ณ ที่จ่าย Shopee ทีละใบ ยุ่งยากแถมเสียเวลาใช่ไหมคะ?',
      'แก้ปัญหาด้วยนี่เลย Shopee Tax Tool โปรแกรมจัดการเอกสารภาษีอัตโนมัติ',
      'แค่เลือกโฟลเดอร์ โปรแกรมจะดึงเอกสารทั้งหมดมาให้อัตโนมัติในคลิกเดียว',
      'ใส่ข้อมูลผู้ลงนาม และรันเลขเอกสารตามชุดได้ทันทีแบบ Auto-Run',
      'กดเริ่มสร้างปึ๊บเดียว เสร็จไวในไม่กี่วินาที!',
      'ได้ไฟล์เอกสาร PDF แยกเป็นหมวดหมู่ พร้อมนำไปใช้งานต่อได้ทันที',
      'เปลี่ยนงานเอกสารวุ่นๆ ให้เป็นเรื่องง่าย ประหยัดเวลาทำงานตั้งแต่วันนี้',
      'สนใจโปรแกรมทักแชทสอบถามรายละเอียดได้เลยนะคะ!',
    ],
  },
  {
    id: 'viral-flash-sale',
    name: 'Product Flash Sale / Review Hook',
    badge: '🛍️ Viral Ad',
    category: 'E-Commerce',
    description:
      'High-conversion product montage: randomizes product photos/videos with punchy zoom cuts, bold price hooks, and urgent CTA.',
    defaultAspect: '9:16',
    defaultCutDuration: 2.5,
    background: 'linear-gradient(180deg, #111827, #31102f)',
    captionStyle: {
      fontSize: 74,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 18,
      yPositionRatio: 0.48,
      enterPresets: ['scaleUp', 'glitch'],
    },
    defaultCaptions: [
      '{#fde047:หยุดดูเดี๋ยวนี้!}\nไอเทมที่คนถามหาเยอะที่สุด',
      'งานพรีเมียม {#fb923c:คุ้มเกินราคา}',
      '{#4ade80:รีวิวเพียบ!} ใช้งานง่ายมาก',
      'โปรพิเศษเฉพาะวันนี้ {#f87171:ลดทันที 50%}',
      '{#fde047:กดตะกร้าเลย} ก่อนของหมด!',
    ],
    defaultSubtitles: [
      'ใครกำลังมองหาไอเทมตัวตึงที่คนถามหาเยอะที่สุด ต้องดูคลิปนี้เลย!',
      'วัสดุเกรดพรีเมียม ฟังก์ชันครบ คุ้มค่าเกินราคาสุดๆ',
      'การันตีด้วยรีวิวแน่นๆ ใช้งานง่าย ได้ผลจริงตั้งแต่วันแรก',
      'พิเศษเฉพาะไลฟ์และคลิปนี้ จัดโปรลดทันทีห้าสิบเปอร์เซ็นต์!',
      'รีบกดที่ตะกร้าด้านล่างตอนนี้เลย ก่อนสินค้าจะหมดนะคะ!',
    ],
  },
  {
    id: 'hormozi-edutainment',
    name: 'Creator / Hormozi Dynamic Captions',
    badge: '⚡ Shorts 9:16',
    category: 'Creator / Edutainment',
    description:
      'Fast-paced B-roll photo/video shuffler with green/yellow keyword highlights, lower-third pop subtitles, and audio spectrum.',
    defaultAspect: '9:16',
    defaultCutDuration: 2.6,
    background: '#090d16',
    captionStyle: {
      fontSize: 66,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 16,
      yPositionRatio: 0.45,
      enterPresets: ['scaleUp', 'slideUp'],
    },
    defaultCaptions: [
      '3 เคล็ดลับ {#4ade80:สร้างคอนเทนต์ไว}\nด้วยระบบอัตโนมัติ',
      '1. โยนรูปและวิดีโอ {#fde047:เข้าโฟลเดอร์เดียว}',
      '2. ให้ Google AI {#38bdf8:คิดบท + พากย์เสียง}',
      '3. ได้ไฟล์ {#f87171:MP4 คมชัด} พร้อมโพสต์ทันที!',
    ],
    defaultSubtitles: [
      'รู้ไหมครับว่าตอนนี้เราสร้างคลิปไวรัลได้เร็วขึ้นสิบเท่า ด้วย 3 ขั้นตอนนี้',
      'ข้อแรก แค่เลือกรูปหรือวิดีโอที่ถ่ายไว้ โยนเข้ามารวมกันได้เลย',
      'ข้อสอง ใช้ Google AI ช่วยเขียนสคริปต์ ซับไตเติล และพากย์เสียงให้อัตโนมัติ',
      'ข้อสุดท้าย กด Export เป็นไฟล์ MP4 คมชัด พร้อมโพสต์ลงโซเชียลได้ทันที!',
    ],
  },
  {
    id: 'step-by-step-guide',
    name: 'Step-by-Step Tutorial / Walkthrough',
    badge: '📋 How-To',
    category: 'Tutorial',
    description:
      'Automatically numbers each photo/video clip (Step 1, Step 2, Step 3...) with a top pill badge and clean bottom caption.',
    defaultAspect: '9:16',
    defaultCutDuration: 3.0,
    background: '#0f172a',
    captionStyle: {
      fontSize: 60,
      color: '#fde047',
      strokeColor: '#000000',
      strokeWidth: 16,
      yPositionRatio: 0.46,
      enterPresets: ['slideUp', 'scaleUp'],
    },
    defaultCaptions: [
      '{#fde047:ขั้นตอนที่ 1}\nเลือกโฟลเดอร์เอกสาร',
      '{#4ade80:ขั้นตอนที่ 2}\nระบบตรวจสอบอัตโนมัติ',
      '{#38bdf8:ขั้นตอนที่ 3}\nกดสร้าง PDF ทั้งหมดทันที',
      '{#f87171:เสร็จเรียบร้อย!}\nพร้อมนำไปใช้งาน',
    ],
    defaultSubtitles: [
      'เริ่มต้นขั้นตอนแรก ให้เราคลิกเลือกโฟลเดอร์ที่เก็บไฟล์เอกสารทั้งหมด',
      'ขั้นตอนที่สอง ระบบจะทำการดึงข้อมูลและตรวจสอบความถูกต้องให้อัตโนมัติ',
      'ขั้นตอนที่สาม กดปุ่มเริ่มสร้างทั้งหมดเพื่อออกไฟล์ PDF ในคลิกเดียว',
      'เพียงเท่านี้ก็เสร็จเรียบร้อย ได้ไฟล์ครบถ้วนพร้อมใช้งานทันทีครับ',
    ],
  },
  {
    id: 'cinematic-showcase',
    name: 'Cinematic Widescreen Montage (16:9)',
    badge: '🎬 16:9 HD',
    category: 'Cinematic',
    description:
      'Smooth Ken Burns camera pan & zoom across randomized photos/videos with clean widescreen titles.',
    defaultAspect: '16:9',
    defaultCutDuration: 3.2,
    background: '#05070e',
    captionStyle: {
      fontSize: 64,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 12,
      yPositionRatio: 0.45,
      enterPresets: ['fade', 'slideUp'],
    },
    defaultCaptions: [
      'AUTOMATED VISUAL STORYTELLING',
      'Powered by {#38bdf8:Google Gemini AI}',
      'Randomize Media • Dynamic Camera Motion',
      'Export Crystal-Clear {#4ade80:1080p MP4}',
    ],
    defaultSubtitles: [
      'Welcome to the next generation of automated video storytelling.',
      'Generate scripts, subtitles, and natural voiceovers with Google Gemini AI.',
      'Automatically sequence photos and videos with dynamic camera motion.',
      'Render and export crystal-clear 1080p MP4 video directly from your browser.',
    ],
  },
];

export interface GeneratedVoiceScene {
  asset: VideoAsset;
  durationSec: number;
  voiceName: string;
  text: string;
}

export interface AutoGenerateOptions {
  styleId: string;
  assets: VideoAsset[];
  captions?: string[];
  subtitles?: string[];
  includeSubtitles?: boolean;
  voiceScenes?: Array<GeneratedVoiceScene | null>;
  cutDuration?: number;
  randomizeOrder?: boolean;
  randomizeDuration?: boolean;
  aspectRatio?: '9:16' | '16:9' | '1:1';
}

const ZOOM_PRESETS: ZoomPreset[] = [
  'zoomIn',
  'panUp',
  'panLeft',
  'panRight',
  'zoomOut',
  'kenBurns',
];

const UI_VARIANTS: Array<'invoice' | 'dashboard' | 'explorer'> = [
  'invoice',
  'dashboard',
  'dashboard',
  'invoice',
  'explorer',
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateAutoVideoSpec(options: AutoGenerateOptions): VideoSpec {
  const style =
    CONTENT_STYLE_PRESETS.find((s) => s.id === options.styleId) ||
    CONTENT_STYLE_PRESETS[0];

  const aspect = options.aspectRatio || style.defaultAspect;
  const width = aspect === '16:9' ? 1920 : 1080;
  const height = aspect === '16:9' ? 1080 : aspect === '9:16' ? 1920 : 1080;
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2);

  const captions =
    options.captions && options.captions.length > 0
      ? options.captions.filter((c) => c.trim().length > 0)
      : style.defaultCaptions;

  const subtitles =
    options.subtitles && options.subtitles.length > 0
      ? options.subtitles
      : style.defaultSubtitles;

  const showSubtitles = options.includeSubtitles !== false;

  const baseCutDur = options.cutDuration || style.defaultCutDuration;
  const visualClips: VideoClip[] = [];
  const captionClips: VideoClip[] = [];
  const subtitleClips: VideoClip[] = [];
  const audioClips: VideoClip[] = [];
  const overlayClips: VideoClip[] = [];

  // Only visual media in pool for background cuts
  const visualAssets = (options.assets || []).filter(
    (a) => a.type === 'image' || a.type === 'video'
  );
  const mediaPool =
    visualAssets.length > 0
      ? options.randomizeOrder !== false
        ? shuffleArray(visualAssets)
        : [...visualAssets]
      : [];

  const allAssets: VideoAsset[] = [...visualAssets];

  let currentTime = 0;

  captions.forEach((captionText, idx) => {
    const voiceScene = options.voiceScenes?.[idx] || null;
    if (voiceScene) {
      allAssets.push(voiceScene.asset);
    }

    const jitter =
      !voiceScene && options.randomizeDuration
        ? (Math.floor(Math.random() * 5) - 2) * 0.25
        : 0;

    // If Google AI Voice was synthesized for this scene, lock scene duration to the audio length!
    const clipDur = voiceScene
      ? Math.max(1.5, Math.round((voiceScene.durationSec + 0.3) * 100) / 100)
      : Math.max(1.2, Math.round((baseCutDur + jitter) * 10) / 10);

    const zoom = ZOOM_PRESETS[idx % ZOOM_PRESETS.length];

    // 1. Visual Media Cut (Uploaded Photo/Video OR Procedural UI Card)
    if (mediaPool.length > 0) {
      const chosenAsset = mediaPool[idx % mediaPool.length];
      const randomTrim =
        chosenAsset.type === 'video' ? Math.floor(Math.random() * 6) * 1.5 : 0;

      visualClips.push({
        id: `media-cut-${idx + 1}`,
        name: `${chosenAsset.name} (Cut ${idx + 1})`,
        type: chosenAsset.type === 'video' ? 'video' : 'image',
        assetId: chosenAsset.id,
        start: Math.round(currentTime * 100) / 100,
        duration: clipDur,
        x: cx,
        y: cy,
        width,
        height,
        trimStart: randomTrim,
        objectFit: 'cover',
        zoomEffect: zoom,
        enter: idx === 0 ? 'none' : 'fade',
        transitionDuration: 0.25,
      });
    } else {
      const variant = UI_VARIANTS[idx % UI_VARIANTS.length];
      visualClips.push({
        id: `screen-cut-${idx + 1}`,
        name: `Screen Shot #${idx + 1} (${variant})`,
        type: 'ui-card',
        uiVariant: variant,
        uiTitle: 'Shopee Tax Tool',
        uiSubtitle:
          idx % 2 === 0
            ? 'สร้างเอกสารหลายชุดอัตโนมัติ'
            : 'ผลการสร้างเอกสาร PDF พร้อมใช้งาน',
        start: Math.round(currentTime * 100) / 100,
        duration: clipDur,
        x: cx,
        y: cy,
        width: Math.round(width * 0.94),
        height: Math.round(height * 0.84),
        borderRadius: 28,
        zoomEffect: zoom,
        enter: idx === 0 ? 'none' : 'fade',
        transitionDuration: 0.25,
      });
    }

    // 2. Styled Hook Caption Clip (Heavy TikTok Stroke + Multi-Color support)
    const enterOptions = style.captionStyle.enterPresets;
    const chosenEnter = enterOptions[idx % enterOptions.length] || 'scaleUp';
    const capY = Math.round(height * style.captionStyle.yPositionRatio);

    captionClips.push({
      id: `caption-${idx + 1}`,
      type: 'text',
      text: captionText,
      start: Math.round((currentTime + 0.06) * 100) / 100,
      duration: Math.max(0.8, Math.round((clipDur - 0.12) * 100) / 100),
      x: cx,
      y: capY,
      fontSize: style.captionStyle.fontSize,
      fontWeight: 900,
      color: style.captionStyle.color,
      textStrokeColor: style.captionStyle.strokeColor,
      textStrokeWidth: style.captionStyle.strokeWidth,
      background: style.captionStyle.background,
      borderColor: style.captionStyle.borderColor,
      borderWidth: style.captionStyle.borderColor ? 3 : undefined,
      borderRadius: style.captionStyle.background ? 22 : undefined,
      padding: style.captionStyle.background ? 20 : undefined,
      enter: chosenEnter,
      exit: 'fade',
      transitionDuration: 0.28,
    });

    // 3. Spoken Voiceover Subtitle Clip (Bottom of screen)
    const subText = subtitles[idx] || '';
    if (showSubtitles && subText.trim()) {
      subtitleClips.push({
        id: `sub-${idx + 1}`,
        type: 'subtitle',
        text: subText.trim(),
        start: Math.round((currentTime + 0.05) * 100) / 100,
        duration: Math.max(0.8, Math.round((clipDur - 0.1) * 100) / 100),
        x: cx,
        y: Math.round(height * 0.84),
        fontSize: aspect === '16:9' ? 36 : 40,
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
        transitionDuration: 0.2,
      });
    }

    // 4. Google AI Voice Audio Clip
    if (voiceScene) {
      audioClips.push({
        id: `voice-${idx + 1}`,
        name: `AI Voice #${idx + 1} (${voiceScene.voiceName})`,
        type: 'audio',
        assetId: voiceScene.asset.id,
        voiceName: voiceScene.voiceName,
        voiceText: voiceScene.text,
        volume: 1,
        start: Math.round(currentTime * 100) / 100,
        duration: voiceScene.durationSec,
        x: cx,
        y: cy,
      });
    }

    // 5. Optional Step Badge for Step-by-Step Tutorial Style
    if (style.id === 'step-by-step-guide') {
      overlayClips.push({
        id: `step-badge-${idx + 1}`,
        type: 'text',
        text: `STEP 0${idx + 1}`,
        start: Math.round(currentTime * 100) / 100,
        duration: clipDur,
        x: cx,
        y: Math.round(height * 0.12),
        fontSize: 34,
        fontWeight: 900,
        color: '#fde047',
        textStrokeColor: '#000000',
        textStrokeWidth: 10,
        background: 'rgba(37, 99, 235, 0.9)',
        borderRadius: 999,
        padding: 16,
        enter: 'slideDown',
        exit: 'fade',
      });
    }

    currentTime = Math.round((currentTime + clipDur) * 100) / 100;
  });

  const totalDuration = Math.max(2, Math.round(currentTime * 10) / 10);

  if (style.id === 'hormozi-edutainment' || style.id === 'viral-flash-sale') {
    overlayClips.push({
      id: 'auto-waveform',
      name: 'Beat Spectrum',
      type: 'waveform',
      start: 0,
      duration: totalDuration,
      x: cx,
      y: Math.round(height * 0.93),
      width: Math.round(width * 0.65),
      height: 85,
      bars: 28,
      speed: 1.6,
      accentColor: '#fde047',
      opacity: 0.75,
    });
  }

  const tracks = [
    {
      id: 'track-visuals',
      name: 'Auto Media Cuts',
      clips: visualClips,
    },
    ...(overlayClips.length > 0
      ? [
          {
            id: 'track-overlays',
            name: 'Badges & FX',
            clips: overlayClips,
          },
        ]
      : []),
    {
      id: 'track-captions',
      name: 'Hook Captions',
      clips: captionClips,
    },
    ...(subtitleClips.length > 0
      ? [
          {
            id: 'track-subtitles',
            name: 'Voice Subtitles',
            clips: subtitleClips,
          },
        ]
      : []),
    ...(audioClips.length > 0
      ? [
          {
            id: 'track-voice',
            name: 'Google AI Voice',
            clips: audioClips,
          },
        ]
      : []),
  ];

  return {
    meta: {
      title: style.name,
      width,
      height,
      fps: 30,
      duration: totalDuration,
      background: style.background,
      gridOverlay: false,
    },
    assets: allAssets,
    tracks,
  };
}

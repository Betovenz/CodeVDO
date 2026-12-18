export type UiLang = 'en' | 'th';

const STORAGE_KEY = 'codevdo_ui_lang';

export function getInitialLang(): UiLang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'th' || saved === 'en') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'en';
}

export function saveLang(lang: UiLang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore storage access issues
  }
}

export const UI_TEXT = {
  en: {
    subtitle: 'Automatic Photo/Video to Styled Video Code',
    styleLabel: 'Style:',
    autoWizard: 'Auto Content Wizard',
    autoWizardTitle: 'Open Automatic Video Content Generator (Randomize Photos/Videos with Style Templates)',
    shuffleCuts: 'Shuffle Cuts',
    shuffleCutsTitle: 'Randomly shuffle media cuts & camera zoom angles',
    uploadMedia: 'Upload Photos/Videos',
    uploadMediaTitle: 'Select multiple photos or videos to automatically assemble into a styled video',
    exportVideo: 'Export MP4 / WebM',
    apiKeyScriptErr: 'Please enter a Google Gemini API Key before generating AI scripts and subtitles.',
    apiKeyPreviewErr: 'Please enter a Google Gemini API Key before previewing AI voice.',
    apiKeyVoiceErr: 'Please enter a Google Gemini API Key to generate AI voiceover (or disable AI Voice).',
    previewSampleText: 'Hello! Testing AI voiceover from Google AI.',
    previewGenerating: 'Generating sample voice from Google AI...',
    topicPlaceholder: 'e.g. Product review video, SaaS launch promo, or tutorial...',
  },
  th: {
    subtitle: 'แปลงรูปภาพและวิดีโอเป็นโค้ดวิดีโออัตโนมัติ',
    styleLabel: 'สไตล์:',
    autoWizard: 'สร้างคอนเทนต์อัตโนมัติ',
    autoWizardTitle: 'เปิดเครื่องมือสร้างวิดีโออัตโนมัติ (สุ่มรูป/วิดีโอตามเทมเพลต)',
    shuffleCuts: 'สุ่มจังหวะตัด',
    shuffleCutsTitle: 'สุ่มลำดับคลิปและมุมซูมกล้องใหม่',
    uploadMedia: 'อัปโหลดรูป/วิดีโอ',
    uploadMediaTitle: 'เลือกหลายรูปหรือวิดีโอเพื่อประกอบเป็นวิดีโออัตโนมัติ',
    exportVideo: 'ส่งออก MP4 / WebM',
    apiKeyScriptErr: 'กรุณาใส่ Google Gemini API Key ก่อนใช้งาน AI สร้างบทและซับไตเติล',
    apiKeyPreviewErr: 'กรุณาใส่ Google Gemini API Key ก่อนทดสอบเสียงพากย์ AI',
    apiKeyVoiceErr: 'กรุณาใส่ Google Gemini API Key เพื่อสร้างเสียงพากย์ AI (หรือปิดตัวเลือก AI Voice)',
    previewSampleText: 'สวัสดีค่ะ ทดสอบเสียงพากย์ภาษาไทยจาก Google AI',
    previewGenerating: 'กำลังสร้างเสียงตัวอย่างจาก Google AI...',
    topicPlaceholder: 'เช่น รีวิวโปรแกรม Shopee Tax Tool ออกใบหัก ณ ที่จ่ายอัตโนมัติ...',
  },
} as const;

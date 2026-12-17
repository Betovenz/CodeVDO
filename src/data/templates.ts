import { VideoSpec } from '../types/video';
import { generateAutoVideoSpec } from '../engine/autoGenerator';

export interface ProjectTemplate {
  id: string;
  name: string;
  badge: string;
  description: string;
  spec: VideoSpec;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'shopee-app-promo',
    name: 'App Promo (Shopee Tax Tool Style)',
    badge: '🔥 TikTok 9:16',
    description:
      'Vertical 9:16 SaaS/App promo with heavy black-outlined Thai/EN captions and auto-zoom screen cuts.',
    spec: generateAutoVideoSpec({
      styleId: 'shopee-app-promo',
      assets: [],
      randomizeOrder: false,
    }),
  },
  {
    id: 'viral-flash-sale',
    name: 'Product Flash Sale / Review Ad',
    badge: '🛍️ 9:16 Viral',
    description:
      'High-energy e-commerce promo with bold outlined hooks, zoom cuts, and beat spectrum.',
    spec: generateAutoVideoSpec({
      styleId: 'viral-flash-sale',
      assets: [],
      randomizeOrder: false,
    }),
  },
  {
    id: 'hormozi-edutainment',
    name: 'Creator / Hormozi Dynamic Subtitles',
    badge: '⚡ 9:16 Shorts',
    description:
      'Fast-paced creator reel with colored keyword highlights and lower-third pop captions.',
    spec: generateAutoVideoSpec({
      styleId: 'hormozi-edutainment',
      assets: [],
      randomizeOrder: false,
    }),
  },
  {
    id: 'step-by-step-guide',
    name: 'Step-by-Step How-To Walkthrough',
    badge: '📋 Tutorial',
    description:
      'Numbered step badges (STEP 01, 02...) with smooth camera zoom and bottom captions.',
    spec: generateAutoVideoSpec({
      styleId: 'step-by-step-guide',
      assets: [],
      randomizeOrder: false,
    }),
  },
  {
    id: 'launch-promo',
    name: 'CodeVDO Developer Launch Promo',
    badge: '16:9 HD',
    description: 'Kinetic typography, live animated code window, counters, and audio spectrum.',
    spec: {
      meta: {
        title: 'CodeVDO Launch Promo',
        width: 1920,
        height: 1080,
        fps: 30,
        duration: 10,
        background: 'linear-gradient(135deg, #060913, #131633)',
        gridOverlay: true,
      },
      assets: [],
      tracks: [
        {
          id: 'track-bg',
          name: 'Background FX',
          clips: [
            {
              id: 'bg-particles',
              name: 'Neural Mesh',
              type: 'particles',
              start: 0,
              duration: 10,
              x: 960,
              y: 540,
              width: 1920,
              height: 1080,
              bars: 44,
              speed: 1.1,
              accentColor: '#6366f1',
              opacity: 0.45,
            },
          ],
        },
        {
          id: 'track-hero',
          name: 'Hero Titles',
          clips: [
            {
              id: 'badge-1',
              type: 'text',
              text: '⚡ DECLARATIVE VIDEO ENGINE',
              start: 0.1,
              duration: 4.4,
              x: 960,
              y: 120,
              fontSize: 22,
              fontWeight: 700,
              color: '#a5b4fc',
              background: 'rgba(79, 70, 229, 0.22)',
              borderColor: '#6366f1',
              borderWidth: 2,
              borderRadius: 999,
              padding: 12,
              enter: 'slideDown',
              exit: 'fade',
            },
            {
              id: 'title-main',
              type: 'text',
              text: 'VIDEO IS CODE.',
              start: 0.25,
              duration: 4.3,
              x: 960,
              y: 230,
              fontSize: 88,
              fontWeight: 800,
              color: '#ffffff',
              enter: 'slideUp',
              exit: 'slideUp',
              filter: {
                glowColor: '#6366f1',
                glowBlur: 32,
              },
            },
            {
              id: 'title-outro',
              type: 'text',
              text: 'Version Control. Automate. Render MP4.',
              start: 4.7,
              duration: 5.2,
              x: 960,
              y: 185,
              fontSize: 58,
              fontWeight: 800,
              color: '#38bdf8',
              enter: 'scaleUp',
              exit: 'fade',
              filter: {
                glowColor: '#0284c7',
                glowBlur: 24,
              },
            },
          ],
        },
        {
          id: 'track-code',
          name: 'Code Stage',
          clips: [
            {
              id: 'code-demo',
              name: 'Live DSL Script',
              type: 'code',
              start: 0.5,
              duration: 9.2,
              x: 610,
              y: 620,
              width: 1020,
              height: 490,
              windowTitle: 'promo.vdo — CodeVDO Studio',
              theme: 'dark',
              fontSize: 21,
              typewriter: true,
              enter: 'scaleUp',
              exit: 'fade',
              code: `# Define your video declaratively in code\n@video "Launch Promo" 1920x1080 60fps 10s\n\ntrack "Main Stage" {\n  clip text "VIDEO IS CODE" from=0.2s for=4.5s\n    at=(960, 230) fontSize=88 enter=slideUp\n\n  clip counter "Render Speed" from=1.2s for=8s\n    toVal=100 suffix="%" enter=scaleUp\n}`,
            },
          ],
        },
        {
          id: 'track-widgets',
          name: 'HUD & Metrics',
          clips: [
            {
              id: 'metric-fps',
              name: 'Deterministic FPS',
              type: 'counter',
              start: 1.0,
              duration: 8.7,
              x: 1490,
              y: 480,
              width: 560,
              height: 210,
              fromValue: 0,
              toValue: 60,
              decimals: 0,
              suffix: ' FPS',
              label: 'Frame-Accurate WebCodecs Export',
              color: '#34d399',
              accentColor: '#10b981',
              enter: 'slideLeft',
              exit: 'fade',
            },
            {
              id: 'audio-wave',
              name: 'Synth Spectrum',
              type: 'waveform',
              start: 1.4,
              duration: 8.3,
              x: 1490,
              y: 740,
              width: 560,
              height: 150,
              bars: 34,
              speed: 1.3,
              accentColor: 'linear-gradient(90deg, #6366f1, #ec4899)',
              enter: 'fade',
              exit: 'fade',
            },
          ],
        },
      ],
    },
  },
];

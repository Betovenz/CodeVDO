export type EasingType =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'spring'
  | 'bounce';

export type TransitionPreset =
  | 'none'
  | 'fade'
  | 'slideUp'
  | 'slideDown'
  | 'slideLeft'
  | 'slideRight'
  | 'scaleUp'
  | 'typewriter'
  | 'glitch';

export type ZoomPreset =
  | 'none'
  | 'zoomIn'
  | 'zoomOut'
  | 'panLeft'
  | 'panRight'
  | 'panUp'
  | 'kenBurns';

export type ClipType =
  | 'text'
  | 'subtitle'
  | 'audio'
  | 'code'
  | 'shape'
  | 'counter'
  | 'waveform'
  | 'image'
  | 'video'
  | 'particles'
  | 'ui-card';

export interface Keyframe {
  /** Time offset in seconds relative to the start of the clip (0 to clip.duration) */
  time: number;
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
  opacity?: number;
  width?: number;
  height?: number;
  easing?: EasingType;
}

export interface ClipFilter {
  blur?: number;
  brightness?: number;
  contrast?: number;
  grayscale?: number;
  hueRotate?: number;
  glowColor?: string;
  glowBlur?: number;
}

export interface VideoClip {
  id: string;
  name?: string;
  type: ClipType;
  start: number; // seconds
  duration: number; // seconds
  x: number; // center X in canvas coordinates
  y: number; // center Y in canvas coordinates
  width?: number;
  height?: number;
  opacity?: number;
  scale?: number;
  rotation?: number; // degrees

  // Transitions & Camera Motion
  enter?: TransitionPreset;
  exit?: TransitionPreset;
  transitionDuration?: number; // seconds, default 0.35
  zoomEffect?: ZoomPreset;

  // Text & Subtitle properties (supports inline {#hex:text} color tags & heavy stroke)
  text?: string;
  fontSize?: number;
  fontWeight?: string | number;
  fontFamily?: string;
  color?: string;
  textStrokeColor?: string;
  textStrokeWidth?: number;
  textAlign?: 'left' | 'center' | 'right';
  background?: string;
  padding?: number;
  borderRadius?: number;
  borderColor?: string;
  borderWidth?: number;

  // Audio / AI Voice properties (for type === 'audio')
  volume?: number; // 0 to 1
  voiceName?: string;
  voiceText?: string;

  // Code window properties (for type === 'code')
  code?: string;
  language?: string;
  windowTitle?: string;
  typewriter?: boolean;
  highlightLines?: number[];
  theme?: 'dark' | 'matrix' | 'dracula';

  // UI Screenshot Card simulation (for type === 'ui-card')
  uiVariant?: 'invoice' | 'dashboard' | 'folder' | 'cards' | 'modal' | 'explorer';
  uiTitle?: string;
  uiSubtitle?: string;

  // Shape properties (for type === 'shape')
  shapeType?: 'rect' | 'circle' | 'pill' | 'grid' | 'ring';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;

  // Counter properties (for type === 'counter')
  fromValue?: number;
  toValue?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label?: string;

  // Waveform / Particles properties
  bars?: number;
  speed?: number;
  accentColor?: string;

  // Media properties (for type === 'video' | 'image' | 'audio')
  assetId?: string;
  src?: string;
  trimStart?: number;
  objectFit?: 'cover' | 'contain';

  // Visual filters & keyframes
  filter?: ClipFilter;
  keyframes?: Keyframe[];
}

export interface VideoTrack {
  id: string;
  name: string;
  locked?: boolean;
  hidden?: boolean;
  clips: VideoClip[];
}

export interface VideoAsset {
  id: string;
  name: string;
  type: 'video' | 'image' | 'audio';
  url: string;
  duration?: number;
}

export interface VideoMeta {
  title: string;
  width: number;
  height: number;
  fps: number;
  duration: number;
  background: string;
  gridOverlay?: boolean;
}

export interface VideoSpec {
  meta: VideoMeta;
  assets?: VideoAsset[];
  tracks: VideoTrack[];
}

export type CodeFormat = 'json' | 'yaml' | 'vdo';

export interface ParseResult {
  spec: VideoSpec | null;
  error: string | null;
  line?: number;
}

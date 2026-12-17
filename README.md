# CodeVDO — Video is Code Studio 🎬💻

**CodeVDO** is a declarative, code-driven video editor where **Video is Code**. Every track, clip, animation, code walkthrough, audio visualizer, and transition is represented as human-readable code (`VDO DSL`, `YAML`, or `JSON`) synchronized two-way with a live HTML5 Canvas preview and multi-track timeline.

## ✨ Key Features

1. **Three Synced Declarative Formats (`VDO DSL`, `YAML`, `JSON`)**
   - Switch seamlessly between the concise `.vdo` Domain Specific Language, `YAML`, and `JSON` at any time.
   - Live AST validation with instant hot-reload at the current playhead frame.
2. **Two-Way Visual & Code Synchronization**
   - **Edit Code -> Updates Video & Timeline**: Change text, timestamps (`from=0.5s for=4s`), coordinates (`at=(960, 230)`), or animations (`enter=slideUp`).
   - **Drag on Canvas -> Updates Code**: Click and drag any element directly on the video preview canvas to update its `(x, y)` coordinates in your code automatically.
   - **Drag on Timeline -> Updates Code**: Move or resize clips on the multi-track timeline to update `start` and `duration` in the code.
3. **Built-in Programmable Clip Types**
   - `text`: Kinetic typography with neon glows, pill badges, and entrance/exit transitions (`slideUp`, `scaleUp`, `typewriter`, `glitch`, `fade`).
   - `code`: macOS/VSCode-style terminal window with syntax highlighting and live **typewriter code-typing animation**.
   - `counter`: Animated number/metric counters (`0 -> 60 FPS`, `100%`) with easing and progress bars.
   - `waveform`: Procedural frequency spectrum visualizer.
   - `particles`: Deterministic neural mesh / particle background.
   - `shape`: Rectangles, cards, circles, and animated progress rings.
   - `video` & `image`: Import local media files (`+ Import Media`) and composite them via code.
4. **Hardware-Accelerated MP4 & WebM Export**
   - Renders frame-by-frame deterministically using **WebCodecs (`VideoEncoder` H.264 + `mp4-muxer`)** or **WebM (`MediaRecorder`)** directly in the browser.

## 🚀 Getting Started

```bash
npm.cmd install
npm.cmd run dev
```

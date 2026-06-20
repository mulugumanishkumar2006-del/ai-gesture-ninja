# Gesture Ninja ⚔️ // Real-Time Gesture-Controlled Web Game

Gesture Ninja is a premium, futuristic, camera-controlled slicing game built entirely for the web. Moving your hand in front of the camera lets you sweep a glowing energy blade across the screen to slice objects. Folding your fingers or making signs unlocks high-tier neural abilities like slowing down time, charging shields, casting tornadoes, and regenerating integrity.

No browser extensions, external software installations, or downloads are required. The application initializes Google MediaPipe's WebAssembly model on mount and tracks hand gestures in real time.

---

## 🛠️ Technology Stack
- **Framework**: React (latest) + TypeScript + Vite
- **Styling**: Tailwind CSS v4 + Custom Cyberpunk Glow Filters
- **Animations**: Framer Motion (page transitions & HUD slides)
- **Computer Vision**: Google MediaPipe Tasks Vision (`HandLandmarker`) loaded via secure CDN
- **Synthesized Audio**: Web Audio API (real-time synthesizers for background music, sweeps, slices, and sub-bass explosions)
- **Game Engine**: Pure HTML5 Canvas rendering loop with `requestAnimationFrame`

---

## 🖐️ Hand Gestures & Neural Abilities
1. **Blade Slicing** // *Pointing Finger (☝️)*
   - Extend your index finger. Wave your hand to control the blade's sweep.
2. **Time Dilation** // *Open Palm (✋)*
   - Extend all five fingers. Matrix-style time dilation slows down falling objects by 70%.
3. **Plasma Shield** // *Closed Fist (✊)*
   - Curl all five fingers. Spawns an energy shield bubble around your blade cursor that absorbs explosive bomb damage. Drains energy in 4 seconds.
4. **Regenerate Integrity** // *Thumbs Up (👍)*
   - Make a thumbs up. When your healing bar is fully loaded (50 fruit slices), consumes the charge to restore 1 lost life.
5. **Hazard Skip** // *Thumbs Down (👎)*
   - Make a thumbs down. Instantly skips and vaporizes one active bomb on screen.
6. **Blade Boost** // *Pinch (👌)*
   - Touch index and thumb tips. Expands blade slicing thickness by 100% and grants a +50% score bonus.
7. **Double Combos** // *Victory Sign (✌️)*
   - Make a V/Peace sign. Doubles the bonus score multiplier on all sliced combos (3+ concurrent slices).
8. **Dash Warp** // *Swipes (💨)*
   - Flick your hand rapidly in any direction. Triggers a screen-clearing slash along the vector.
9. **Tornado Vortex** // *Circular Loop (🌀)*
   - Draw a circle in the air. Spawns a vacuum pull force at your cursor, pulling falling fruits towards the center.

---

## ⌨️ Accessibility Fallback (Keyboard & Mouse Controls)
For users without a camera, playing in low-light environments, or testing, the game provides a fully featured mouse emulator. Enable it in the **System Calibration** panel.
- **Move Mouse**: Swing energy blade
- **Left-Click**: Hold to Pinch (Blade Boost)
- **Right-Click**: Hold to Fist (Shield)
- **Spacebar**: Hold to Palm (Time Dilation)
- **H Key**: Trigger Thumbs Up (Heal)
- **D Key**: Trigger Thumbs Down (Vaporize Bomb)
- **V Key**: Hold for Victory (Double Combo)
- **C Key**: Trigger Circular Loop (Vortex)
- **Arrow Keys**: Swipe (Dash attacks)

---

## 📦 Local Installation Guide
Ensure you have Node.js installed (v18+ recommended).

1. Clone the project workspace.
2. Open terminal in the project directory.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Boot the Vite development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:5173` in your browser.

---

## 🚀 Production Deployment Guide

### Vercel
1. Install Vercel CLI: `npm install -g vercel`
2. Run deployment command:
   ```bash
   vercel
   ```
3. Set the build directory options:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

### Netlify
1. Build the production package locally:
   ```bash
   npm run build
   ```
   This generates a static HTML/JS/CSS bundle inside the `dist/` directory.
2. Drag-and-drop the `dist` folder into the Netlify Web Dashboard, or deploy via Netlify CLI:
   ```bash
   npm install -g netlify-cli
   netlify deploy --dir=dist --prod
   ```

---

## 📂 Architecture Structure
```text
gesture-ninja/
├── index.html                  # Main entrance point & SEO tags
├── vite.config.ts              # Vite configurations with Tailwind v4 compiling
├── src/
│   ├── main.tsx                # Mounts App component
│   ├── App.tsx                 # Core page routing and config state
│   ├── index.css               # Cyberpunk global layers & glow templates
│   ├── types/
│   │   ├── tracking.ts         # Coordinates and configuration interfaces
│   │   └── game.ts             # Game items, metrics, and levels
│   ├── tracking/
│   │   ├── HandTracker.ts      # MediaPipe Tasks Vision wrapper
│   │   ├── MotionSmoother.ts   # Landmark EMA filter
│   │   └── GestureAnalyzer.ts  # Mathematical pose and speed decoders
│   ├── game/
│   │   ├── GameObject.ts       # Physics vectors and canvas renderers for fruits
│   │   ├── Blade.ts            # Segment collision and trail drawers
│   │   ├── ParticleSystem.ts   # Splats, chimes, explosion particles
│   │   └── GameEngine.ts       # Central requestAnimationFrame tick runner
│   ├── services/
│   │   └── AudioService.ts     # Web Audio synthesizers (BGM sequencer + SFX)
│   ├── utils/
│   │   └── ScreenRecorder.ts   # MediaRecorder API canvas streams recorder
│   ├── hooks/
│   │   └── useWebcam.ts        # Webcam permission and stream binder
│   ├── pages/
│   │   ├── HomeScreen.tsx      # Main menu and settings
│   │   ├── GamePanel.tsx       # Live game canvas & skeleton hud
│   │   ├── TutorialPanel.tsx   # Neural posture sandbox checklists
│   │   └── StatsPanel.tsx      # Central Telemetry dashboard & badges
│   └── assets/                 # SVGs and static templates
```

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Volume2, VolumeX, Settings, BookOpen, BarChart3, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Difficulty } from '../types/game';

interface HomeScreenProps {
  onStartGame: (difficulty: Difficulty) => void;
  onNavigateToTutorial: () => void;
  onNavigateToStats: () => void;
  onOpenCalibration: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  highScore: number;
}

const GESTURE_TUTORIAL_SLIDES = [
  {
    title: "Blade Slicing",
    gesture: "Pointing Finger (☝️)",
    desc: "Extend your index finger. Wave your hand in front of the camera to sweep the glowing energy blade and slice objects.",
    color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/5",
    icon: "⚡"
  },
  {
    title: "Dilation (Matrix)",
    gesture: "Open Palm (✋)",
    desc: "Spread all fingers out. Dilates time, slowing down falling objects so you can orchestrate precise swipes.",
    color: "text-purple-400 border-purple-500/30 bg-purple-500/5",
    icon: "🪐"
  },
  {
    title: "Plasma Shield",
    gesture: "Closed Fist (✊)",
    desc: "Curl all fingers. Activates a glowing shield bubble around your cursor that absorbs explosive bomb damage.",
    color: "text-blue-400 border-blue-500/30 bg-blue-500/5",
    icon: "🛡️"
  },
  {
    title: "Regenerate Health",
    gesture: "Thumbs Up (👍)",
    desc: "Make a thumbs up. Consumes full slicing charge to instantly restore one lost life (max 3 lives).",
    color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/5",
    icon: "💖"
  },
  {
    title: "Hazard Skip",
    gesture: "Thumbs Down (👎)",
    desc: "Make a thumbs down. Instantly skip and vaporize one active bomb on screen (without losing points).",
    color: "text-rose-400 border-rose-500/30 bg-rose-500/5",
    icon: "💥"
  },
  {
    title: "Blade Boost",
    gesture: "Pinch (👌)",
    desc: "Touch your index and thumb tips. Expands the blade trail radius and grants bonus score points per slice.",
    color: "text-pink-400 border-pink-500/30 bg-pink-500/5",
    icon: "⚔️"
  },
  {
    title: "Double Combos",
    gesture: "Victory Sign (✌️)",
    desc: "Make a peace/V sign. Triggers double-multiplier bonus on combos (3+ concurrent object slices).",
    color: "text-amber-400 border-amber-500/30 bg-amber-500/5",
    icon: "🏆"
  },
  {
    title: "Dash Slashes",
    gesture: "Swipe Left/Right/Up/Down (💨)",
    desc: "Perform a rapid swipe. Triggers a warp speed dash attack, automatically slicing all objects in the vector path.",
    color: "text-fuchsia-400 border-fuchsia-500/30 bg-fuchsia-500/5",
    icon: "✨"
  },
  {
    title: "Tornado Vortex",
    gesture: "Circular Loop (🌀)",
    desc: "Draw a circle in the air. Generates a gravity vortex at your hand, vacuuming all objects in close to center.",
    color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/5",
    icon: "🌀"
  }
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartGame,
  onNavigateToTutorial,
  onNavigateToStats,
  onOpenCalibration,
  musicEnabled,
  onToggleMusic,
  sfxEnabled,
  onToggleSfx,
  highScore
}) => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [activeSlide, setActiveSlide] = useState(0);

  const nextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % GESTURE_TUTORIAL_SLIDES.length);
  };

  const prevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + GESTURE_TUTORIAL_SLIDES.length) % GESTURE_TUTORIAL_SLIDES.length);
  };

  const difficulties: { value: Difficulty; label: string; desc: string; color: string }[] = [
    { value: 'easy', label: 'EASY', desc: 'Slow speed, minor hazards', color: 'hover:border-cyan-500/50 text-cyan-400' },
    { value: 'medium', label: 'MEDIUM', desc: 'Balanced speed, typical gameplay', color: 'hover:border-purple-500/50 text-purple-400' },
    { value: 'hard', label: 'HARD', desc: 'Fast spawns, heavy hazards', color: 'hover:border-pink-500/50 text-pink-400' },
    { value: 'extreme', label: 'EXTREME', desc: 'Chaos! Bullet speed items', color: 'hover:border-red-500/50 text-red-500' }
  ];

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-6 overflow-hidden cyber-grid radial-glow-purple">
      
      {/* Background glow filters */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Futuristic Floating Header */}
      <motion.div 
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, type: 'spring' }}
        className="text-center z-10 mb-8"
      >
        <h1 className="text-6xl md:text-8xl font-black tracking-[0.25em] font-sans text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-500 neon-text-purple">
          GESTURE NINJA
        </h1>
        <p className="text-xs md:text-sm font-semibold tracking-[0.4em] text-cyan-400/80 mt-2 uppercase">
          Interactive Camera-Controlled Energy Blade
        </p>
      </motion.div>

      {/* Main Glass Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full max-w-6xl z-10 items-stretch">
        
        {/* Left Side: Game settings & launch */}
        <motion.div
          initial={{ x: -40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="lg:col-span-7 flex flex-col justify-between p-8 rounded-2xl glass-panel border-purple-500/20"
        >
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold tracking-widest text-purple-300">CORE OPERATION</h2>
              <div className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-xs font-mono text-purple-300">
                HIGH SCORE: <span className="text-white font-bold">{highScore}</span>
              </div>
            </div>

            {/* Difficulty Selector */}
            <div className="space-y-3 mb-8">
              <label className="text-xs font-semibold tracking-widest text-gray-400 uppercase">select level severity</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {difficulties.map((diff) => {
                  const active = selectedDifficulty === diff.value;
                  return (
                    <button
                      key={diff.value}
                      onClick={() => setSelectedDifficulty(diff.value)}
                      className={`relative flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all duration-300 ${
                        active 
                          ? 'border-purple-400 bg-purple-500/20 shadow-md shadow-purple-500/20 text-white font-bold' 
                          : 'border-purple-500/10 bg-purple-500/5 text-gray-400 hover:bg-purple-500/10'
                      }`}
                    >
                      <span className={`text-sm tracking-wider ${active ? '' : diff.color}`}>{diff.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-purple-400/70 italic mt-1.5">
                {difficulties.find(d => d.value === selectedDifficulty)?.desc}
              </p>
            </div>

            {/* Audio Settings Panel */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <button
                onClick={onToggleMusic}
                className="flex items-center gap-3 p-4 rounded-xl border border-purple-500/10 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-200"
              >
                {musicEnabled ? <Volume2 className="w-5 h-5 text-cyan-400" /> : <VolumeX className="w-5 h-5 text-gray-500" />}
                <div className="text-left">
                  <div className="text-xs font-medium text-gray-400">MUSIC</div>
                  <div className="text-sm font-bold text-white">{musicEnabled ? 'ACTIVE' : 'MUTED'}</div>
                </div>
              </button>

              <button
                onClick={onToggleSfx}
                className="flex items-center gap-3 p-4 rounded-xl border border-purple-500/10 bg-purple-500/5 hover:bg-purple-500/10 transition-all duration-200"
              >
                {sfxEnabled ? <Volume2 className="w-5 h-5 text-cyan-400" /> : <VolumeX className="w-5 h-5 text-gray-500" />}
                <div className="text-left">
                  <div className="text-xs font-medium text-gray-400">SOUND FX</div>
                  <div className="text-sm font-bold text-white">{sfxEnabled ? 'ACTIVE' : 'MUTED'}</div>
                </div>
              </button>
            </div>
          </div>

          {/* Large Start Button */}
          <button
            onClick={() => onStartGame(selectedDifficulty)}
            className="w-full py-5 rounded-xl bg-gradient-to-r from-cyan-500 via-purple-500 to-pink-500 text-black font-black tracking-widest text-lg hover:shadow-2xl hover:shadow-purple-500/30 transition-all duration-300 transform hover:scale-[1.01] flex items-center justify-center gap-3 cursor-pointer group"
          >
            <Play className="w-5 h-5 fill-current text-black group-hover:scale-110 transition-transform" />
            START NEON GAMEPLAY
          </button>
        </motion.div>

        {/* Right Side: Interactive Gesture Carousel */}
        <motion.div
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="lg:col-span-5 flex flex-col justify-between p-8 rounded-2xl glass-panel border-purple-500/20"
        >
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold tracking-widest text-purple-300">INTERFACE HANDBOOK</h2>
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <Info className="w-3.5 h-3.5" />
                <span>{activeSlide + 1} / {GESTURE_TUTORIAL_SLIDES.length}</span>
              </div>
            </div>

            {/* Carousel Item */}
            <div className="min-h-[220px] flex items-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSlide}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}
                  className={`w-full p-5 rounded-2xl border ${GESTURE_TUTORIAL_SLIDES[activeSlide].color} flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold tracking-wider">{GESTURE_TUTORIAL_SLIDES[activeSlide].title}</span>
                      <span className="text-xl">{GESTURE_TUTORIAL_SLIDES[activeSlide].icon}</span>
                    </div>
                    <div className="text-xs font-mono font-semibold opacity-85 mb-3">
                      GESTURE: {GESTURE_TUTORIAL_SLIDES[activeSlide].gesture}
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      {GESTURE_TUTORIAL_SLIDES[activeSlide].desc}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Carousel Navigation & Side Buttons */}
          <div className="space-y-6 mt-6">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={prevSlide}
                  className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/10 text-purple-300 hover:bg-purple-500/25 hover:text-white transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={nextSlide}
                  className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/10 text-purple-300 hover:bg-purple-500/25 hover:text-white transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-1.5">
                {GESTURE_TUTORIAL_SLIDES.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${i === activeSlide ? 'w-5 bg-purple-400' : 'w-1.5 bg-purple-950'}`}
                  />
                ))}
              </div>
            </div>

            {/* Utility Quick Nav Links */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={onNavigateToTutorial}
                className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-purple-500/5 border border-purple-500/10 text-purple-300 hover:bg-purple-500/15 hover:text-white transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Practice</span>
              </button>

              <button
                onClick={onNavigateToStats}
                className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-purple-500/5 border border-purple-500/10 text-purple-300 hover:bg-purple-500/15 hover:text-white transition-all cursor-pointer"
              >
                <BarChart3 className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Statistics</span>
              </button>

              <button
                onClick={onOpenCalibration}
                className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl bg-purple-500/5 border border-purple-500/10 text-purple-300 hover:bg-purple-500/15 hover:text-white transition-all cursor-pointer"
              >
                <Settings className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-wider">Configure</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Footer Info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.5 }}
        transition={{ delay: 0.6, duration: 1 }}
        className="mt-12 text-center text-[10px] font-mono tracking-widest text-gray-500 uppercase"
      >
        Antigravity Engine © 2026 // Powered by MediaPipe Vision
      </motion.div>
    </div>
  );
};

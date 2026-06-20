import React, { useState } from 'react';
import { SlidersHorizontal, X, RefreshCw, HelpCircle, Monitor, Sparkles } from 'lucide-react';
import type { TrackerConfig } from '../types/tracking';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: TrackerConfig;
  onSaveConfig: (newConfig: TrackerConfig) => void;
  useMouseFallback: boolean;
  onToggleMouseFallback: (enabled: boolean) => void;
  highContrast: boolean;
  onToggleHighContrast: (enabled: boolean) => void;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig,
  useMouseFallback,
  onToggleMouseFallback,
  highContrast,
  onToggleHighContrast,
}) => {
  const [smoothing, setSmoothing] = useState(config.smoothingFactor);
  const [pinch, setPinch] = useState(config.pinchThreshold);
  const [swipe, setSwipe] = useState(config.swipeMinVelocity);
  const [confidence, setConfidence] = useState(config.confidenceThreshold);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveConfig({
      ...config,
      smoothingFactor: smoothing,
      pinchThreshold: pinch,
      okThreshold: pinch, // match OK with pinch threshold
      swipeMinVelocity: swipe,
      confidenceThreshold: confidence,
    });
    onClose();
  };

  const handleReset = () => {
    setSmoothing(0.35);
    setPinch(0.035);
    setSwipe(0.6);
    setConfidence(0.5);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
      <div className="w-full max-w-lg overflow-hidden glass-panel border-purple-500/30 rounded-2xl neon-pulse-purple">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-purple-500/10">
          <div className="flex items-center gap-3">
            <SlidersHorizontal className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-bold tracking-wider text-purple-300">SYSTEM CALIBRATION</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-purple-500/10 text-purple-300 hover:bg-purple-500/25 hover:text-white transition-all duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Section: Tracking Parameters */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold tracking-widest text-purple-400 uppercase">Gesture Sensitivity</h3>

            {/* Smoothing Factor */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300 flex items-center gap-1.5">
                  Motion Smoothing
                  <span title="Higher values reduce jitter but add input latency.">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                </span>
                <span className="font-mono text-purple-300">{(1 - smoothing).toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.80"
                step="0.05"
                value={smoothing}
                onChange={(e) => setSmoothing(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg bg-purple-950 accent-purple-500 outline-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                <span>RESPONSIVE</span>
                <span>STABLE</span>
              </div>
            </div>

            {/* Pinch Threshold */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300 flex items-center gap-1.5">
                  Pinch Trigger Distance
                  <span title="Distance threshold between thumb and index tips to register pinch.">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                </span>
                <span className="font-mono text-purple-300">{pinch.toFixed(3)}</span>
              </div>
              <input
                type="range"
                min="0.020"
                max="0.060"
                step="0.005"
                value={pinch}
                onChange={(e) => setPinch(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg bg-purple-950 accent-purple-500 outline-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                <span>TIGHT (HARD)</span>
                <span>LOOSE (EASY)</span>
              </div>
            </div>

            {/* Swipe Min Velocity */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300 flex items-center gap-1.5">
                  Swipe Speed Trigger
                  <span title="Minimum hand velocity required to register a swipe dash attack.">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                </span>
                <span className="font-mono text-purple-300">{swipe.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="0.3"
                max="1.2"
                step="0.1"
                value={swipe}
                onChange={(e) => setSwipe(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg bg-purple-950 accent-purple-500 outline-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                <span>SENSITIVE</span>
                <span>DELIBERATE</span>
              </div>
            </div>

            {/* Hand Presence Confidence */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-300 flex items-center gap-1.5">
                  Min Detection Confidence
                  <span title="Threshold for camera tracking stability. Lower helps in dark rooms.">
                    <HelpCircle className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                </span>
                <span className="font-mono text-purple-300">{confidence.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.80"
                step="0.05"
                value={confidence}
                onChange={(e) => setConfidence(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-lg bg-purple-950 accent-purple-500 outline-none cursor-pointer"
              />
              <div className="flex justify-between text-xs text-gray-500 font-mono">
                <span>LOW LIGHT</span>
                <span>BRIGHT LIGHT</span>
              </div>
            </div>
          </div>

          <hr className="border-purple-500/10" />

          {/* Section: Device Options */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold tracking-widest text-purple-400 uppercase">Device & Accessibility</h3>

            {/* Mouse Fallback Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5 border border-purple-500/10">
              <div className="flex items-center gap-3">
                <Monitor className="w-5 h-5 text-purple-400" />
                <div>
                  <h4 className="text-sm font-medium text-gray-200">Mouse Fallback Mode</h4>
                  <p className="text-xs text-gray-500">Play using your mouse instead of a camera.</p>
                </div>
              </div>
              <button
                onClick={() => onToggleMouseFallback(!useMouseFallback)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                  useMouseFallback ? 'bg-purple-500' : 'bg-purple-950 border border-purple-500/30'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-300 ${
                    useMouseFallback ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* High Contrast Mode Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-500/5 border border-purple-500/10">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <div>
                  <h4 className="text-sm font-medium text-gray-200">High Contrast HUD</h4>
                  <p className="text-xs text-gray-500">Simplifies overlays for enhanced readability.</p>
                </div>
              </div>
              <button
                onClick={() => onToggleHighContrast(!highContrast)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-300 focus:outline-none ${
                  highContrast ? 'bg-purple-500' : 'bg-purple-950 border border-purple-500/30'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-300 ${
                    highContrast ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center p-6 border-t border-purple-500/10 bg-purple-500/[0.02]">
          <button
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition-colors duration-200"
          >
            <RefreshCw className="w-4 h-4" />
            Reset Defaults
          </button>
          
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-purple-300 bg-purple-500/10 rounded-xl hover:bg-purple-500/20 hover:text-white transition-all duration-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 text-sm font-medium text-black bg-purple-400 rounded-xl hover:bg-purple-300 hover:shadow-lg hover:shadow-purple-500/20 transition-all duration-200"
            >
              Apply Settings
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

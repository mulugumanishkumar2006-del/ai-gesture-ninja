import React, { useEffect, useRef, useState } from 'react';

import { Home, CheckCircle2, Circle, Eye, EyeOff } from 'lucide-react';
import { useWebcam } from '../hooks/useWebcam';
import { HandTracker } from '../tracking/HandTracker';
import { GestureAnalyzer } from '../tracking/GestureAnalyzer';
import type { GestureType, TrackerConfig } from '../types/tracking';

interface TutorialPanelProps {
  trackerConfig: TrackerConfig;
  onExit: () => void;
  useMouseFallback: boolean;
}

interface GestureChecklistItem {
  type: GestureType;
  name: string;
  emoji: string;
  actionDesc: string;
  completed: boolean;
}

export const TutorialPanel: React.FC<TutorialPanelProps> = ({
  trackerConfig,
  onExit,
  useMouseFallback,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // States
  const [gesture, setGesture] = useState<string>('none');
  const [handDetected, setHandDetected] = useState<boolean>(false);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);

  // Checklist
  const [checklist, setChecklist] = useState<GestureChecklistItem[]>([
    { type: 'pointing', name: 'Pointing Finger', emoji: '☝️', actionDesc: 'Extend index. Move to control blade.', completed: false },
    { type: 'closed_fist', name: 'Closed Fist', emoji: '✊', actionDesc: 'Curl all fingers. Activates Plasma Shield.', completed: false },
    { type: 'open_palm', name: 'Open Palm', emoji: '✋', actionDesc: 'Extend all fingers. Triggers Time Slow.', completed: false },
    { type: 'pinch', name: 'Pinch Finger', emoji: '👌', actionDesc: 'Index + Thumb tip. Activates Blade Boost.', completed: false },
    { type: 'victory', name: 'Victory Sign', emoji: '✌️', actionDesc: 'Index + Middle V. Activates Double Combo.', completed: false },
    { type: 'thumbs_up', name: 'Thumbs Up', emoji: '👍', actionDesc: 'Thumb up, others curled. Restores health.', completed: false },
    { type: 'thumbs_down', name: 'Thumbs Down', emoji: '👎', actionDesc: 'Thumb down. Skips dangerous bombs.', completed: false },
    { type: 'rock', name: 'Rock Sign', emoji: '🤘', actionDesc: 'Index + Pinky. Special shockwave.', completed: false },
    { type: 'ok', name: 'OK Sign', emoji: '👌', actionDesc: 'Thumb + Index circle. Spark shower.', completed: false },
  ]);

  const trackerRef = useRef<HandTracker | null>(null);
  const analyzerRef = useRef<GestureAnalyzer | null>(null);

  // Webcam stream hook
  useWebcam(videoRef, () => {
    if (trackerRef.current && videoRef.current && !useMouseFallback) {
      trackerRef.current.start(videoRef.current);
    }
  });

  useEffect(() => {
    analyzerRef.current = new GestureAnalyzer(trackerConfig);

    trackerRef.current = new HandTracker(trackerConfig, (landmarks, _handType, _confidence, _fps) => {
      const present = landmarks !== null;
      setHandDetected(present);

      if (showSkeleton) {
        drawSkeleton(landmarks);
      } else {
        clearSkeleton();
      }

      let activeGesture: GestureType = 'none';
      if (present && analyzerRef.current) {
        activeGesture = analyzerRef.current.analyze(landmarks);
      }
      setGesture(activeGesture);

      if (activeGesture !== 'none') {
        // Mark checklist item as complete
        setChecklist((prev) =>
          prev.map((item) =>
            item.type === activeGesture ? { ...item, completed: true } : item
          )
        );
      }
    });

    if (!useMouseFallback) {
      trackerRef.current.initialize().catch((e) => {
        console.error('Failed to initialize tracker:', e);
      });
    }

    return () => {
      if (trackerRef.current) {
        trackerRef.current.stop();
        trackerRef.current.destroy();
      }
    };
  }, [showSkeleton, useMouseFallback]);

  const drawSkeleton = (landmarks: any[] | null) => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!landmarks) return;

    // Draw connection lines
    ctx.strokeStyle = 'rgba(147, 51, 234, 0.6)';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#a855f7';

    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [9, 10], [10, 11], [11, 12],
      [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17]
    ];

    const mapCoord = (pt: any) => ({
      x: (1 - pt.x) * canvas.width,
      y: pt.y * canvas.height,
    });

    connections.forEach(([sIdx, eIdx]) => {
      const start = mapCoord(landmarks[sIdx]);
      const end = mapCoord(landmarks[eIdx]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    });

    // Draw points
    ctx.fillStyle = '#06b6d4';
    ctx.shadowColor = '#06b6d4';
    landmarks.forEach((pt) => {
      const mapped = mapCoord(pt);
      ctx.beginPath();
      ctx.arc(mapped.x, mapped.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  const clearSkeleton = () => {
    const canvas = overlayCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleResetChecklist = () => {
    setChecklist((prev) => prev.map((item) => ({ ...item, completed: false })));
  };

  const completionPct = Math.round(
    (checklist.filter((item) => item.completed).length / checklist.length) * 100
  );

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-between bg-[#04010a] p-4 overflow-hidden">
      
      {/* Top Header */}
      <div className="w-full max-w-6xl flex items-center justify-between p-4 glass-panel border-purple-500/10 rounded-2xl mb-4 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={onExit}
            className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-purple-300 hover:text-white transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            RETURN TO MENU
          </button>
          <div className="h-4 w-[1px] bg-purple-500/20" />
          <span className="text-xs font-mono font-semibold tracking-wider text-purple-400">
            TRAINING BAY
          </span>
        </div>

        {/* Progress Bar */}
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-gray-400">PROGRESS:</span>
          <div className="w-24 h-2 bg-purple-950 rounded-full overflow-hidden border border-purple-500/10">
            <div className="h-full bg-purple-500" style={{ width: `${completionPct}%` }} />
          </div>
          <span className="text-xs font-mono font-bold text-purple-300">{completionPct}%</span>
        </div>
      </div>

      {/* Main Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-6xl flex-grow items-stretch z-10">
        
        {/* Left Column: Checklist (Col 5) */}
        <div className="lg:col-span-5 rounded-2xl glass-panel border-purple-500/10 p-6 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold tracking-widest text-purple-300">NEURAL POSTURES</h2>
              <button
                onClick={handleResetChecklist}
                className="text-[10px] font-mono text-gray-500 hover:text-purple-400 transition-colors uppercase cursor-pointer"
              >
                Reset Tasks
              </button>
            </div>

            <div className="space-y-3">
              {checklist.map((item) => (
                <div
                  key={item.type}
                  className={`flex items-center justify-between p-3.5 rounded-xl border transition-all duration-300 ${
                    item.completed
                      ? 'bg-purple-500/15 border-purple-500/35 text-white shadow-inner shadow-purple-500/5'
                      : 'bg-purple-950/10 border-purple-500/5 text-gray-400'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{item.emoji}</span>
                    <div>
                      <h4 className="text-xs font-bold text-gray-200">{item.name}</h4>
                      <p className="text-[10px] text-gray-500 mt-0.5">{item.actionDesc}</p>
                    </div>
                  </div>
                  {item.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-purple-400 fill-purple-950/20" />
                  ) : (
                    <Circle className="w-5 h-5 text-purple-950/60" />
                  )}
                </div>
              ))}
            </div>
          </div>
          
          <div className="mt-6 p-4 rounded-xl bg-purple-500/5 border border-purple-500/10 text-xs text-gray-400 leading-relaxed font-mono">
            💡 <span className="text-purple-300 font-bold">Calibration Hint:</span> Position your hand about 1.5 - 3 feet away from the lens. Ensure the room has ambient lighting for tracking accuracy.
          </div>
        </div>

        {/* Right Column: Viewfinder (Col 7) */}
        <div className="lg:col-span-7 flex flex-col justify-between items-stretch rounded-2xl glass-panel-blue border-cyan-500/10 p-5 relative min-h-[450px]">
          
          {/* Main camera stream view */}
          <div className="relative flex-grow rounded-xl bg-black overflow-hidden flex items-center justify-center border border-cyan-950/40">
            {useMouseFallback ? (
              <div className="text-center p-6 space-y-2">
                <span className="text-3xl">💻</span>
                <p className="text-xs text-gray-500 font-mono">
                  MOUSE fallback enabled.<br />Click/press keys to test checklist states.
                </p>
              </div>
            ) : (
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1] opacity-60"
              />
            )}
            
            {/* Hologram Skeleton drawing layer */}
            <canvas
              ref={overlayCanvasRef}
              width={640}
              height={480}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10"
            />

            {/* Gesture Hud tag */}
            <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-black/80 border border-cyan-500/20 backdrop-blur-md flex justify-between items-center z-20">
              <div className="text-left font-mono">
                <div className="text-[9px] text-gray-400 uppercase tracking-widest">Active posturing</div>
                <div className="text-xl font-black text-cyan-400 uppercase tracking-wider">
                  {gesture.replace('_', ' ')}
                </div>
              </div>
              <span className="text-3xl">
                {gesture === 'open_palm' ? '✋' :
                 gesture === 'closed_fist' ? '✊' :
                 gesture === 'thumbs_up' ? '👍' :
                 gesture === 'thumbs_down' ? '👎' :
                 gesture === 'victory' ? '✌️' :
                 gesture === 'pointing' ? '☝️' :
                 gesture === 'pinch' ? '👌' :
                 gesture === 'rock' ? '🤘' :
                 gesture === 'ok' ? '👌' : '—'}
              </span>
            </div>
          </div>

          {/* Quick HUD controls */}
          <div className="flex justify-between items-center mt-4">
            <div className="flex items-center gap-1.5 text-xs text-gray-400 font-mono">
              <span className={`h-2 w-2 rounded-full ${handDetected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              <span>{handDetected ? 'TELEMETRY LOCKED' : 'SEARCHING FOR SENSOR'}</span>
            </div>

            <button
              onClick={() => setShowSkeleton(!showSkeleton)}
              className="flex items-center gap-1.5 text-xs text-purple-300 hover:text-white transition-colors cursor-pointer"
            >
              {showSkeleton ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showSkeleton ? 'HIDE SKELETON' : 'SHOW SKELETON'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

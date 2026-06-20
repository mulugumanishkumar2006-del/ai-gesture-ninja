import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Home, Video, VideoOff, Activity, Heart, AlertTriangle } from 'lucide-react';
import { useWebcam } from '../hooks/useWebcam';
import { HandTracker } from '../tracking/HandTracker';
import { GestureAnalyzer } from '../tracking/GestureAnalyzer';
import { GameEngine } from '../game/GameEngine';
import type { Difficulty, GameStats } from '../types/game';
import type { TrackerConfig } from '../types/tracking';
import { screenRecorder } from '../utils/ScreenRecorder';
import { audioService } from '../services/AudioService';

interface GamePanelProps {
  difficulty: Difficulty;
  trackerConfig: TrackerConfig;
  onExit: () => void;
  useMouseFallback: boolean;
  highContrast: boolean;
}

export const GamePanel: React.FC<GamePanelProps> = ({
  difficulty,
  trackerConfig,
  onExit,
  useMouseFallback,
  highContrast,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const gameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // States
  const [stats, setStats] = useState<GameStats | null>(null);
  const [gesture, setGesture] = useState<string>('none');
  const [trackingConfidence, setTrackingConfidence] = useState<number>(0);
  const [trackingFps, setTrackingFps] = useState<number>(0);
  const [handDetected, setHandDetected] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordBlob, setRecordBlob] = useState<Blob | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // References to engines
  const trackerRef = useRef<HandTracker | null>(null);
  const analyzerRef = useRef<GestureAnalyzer | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Webcam hook
  const { error: webcamError } = useWebcam(videoRef, () => {
    // When stream is ready, hook up the hand tracker
    if (trackerRef.current && videoRef.current && !useMouseFallback) {
      trackerRef.current.start(videoRef.current);
    }
  });

  // Initialize Engines
  useEffect(() => {
    // Save standard instance globally to bypass browser audio block
    (window as any).audioContextInstance = audioService;

    // 1. Initialize analyzer
    analyzerRef.current = new GestureAnalyzer(trackerConfig);

    // 2. Initialize tracker
    trackerRef.current = new HandTracker(trackerConfig, (landmarks, _handType, confidence, fps) => {
      // Hand Tracker callback
      const present = landmarks !== null;
      setHandDetected(present);
      setTrackingConfidence(Math.round(confidence * 100));
      setTrackingFps(fps);

      // Render hand skeleton on camera overlay canvas
      drawSkeletonOverlay(landmarks);

      // Analyze gesture
      let activeGesture = 'none';
      if (present && analyzerRef.current) {
        activeGesture = analyzerRef.current.analyze(landmarks);
      }
      setGesture(activeGesture);

      // Feed hand coords and active gesture to Game Engine
      if (engineRef.current && present && landmarks) {
        // Index TIP is landmark 8
        const indexTip = landmarks[8];
        engineRef.current.setHandData(indexTip.x, indexTip.y, true);
        engineRef.current.setGesture(activeGesture as any);
      } else if (engineRef.current) {
        engineRef.current.setHandData(0, 0, false);
        engineRef.current.setGesture('none');
      }
    });

    // Warm up the landmarker WASM/model asynchronously
    if (!useMouseFallback) {
      trackerRef.current.initialize().catch((err) => {
        console.error('Failed to initialize MediaPipe:', err);
        setCameraError('MediaPipe tracking files failed to load. Try checking connection or reload.');
      });
    }

    // 3. Initialize Game Engine on Canvas
    if (gameCanvasRef.current) {
      // Set logical buffer size separate from CSS presentation
      gameCanvasRef.current.width = 960;
      gameCanvasRef.current.height = 640;

      engineRef.current = new GameEngine(
        gameCanvasRef.current,
        difficulty,
        (updatedStats) => {
          setStats(updatedStats);
        },
        () => {
          setIsGameOver(true);
        }
      );

      engineRef.current.start();
      setStats(engineRef.current.stats);

      // Start rendering ticker
      const gameTick = (time: number) => {
        if (engineRef.current) {
          engineRef.current.tick(time);
        }
        animationFrameIdRef.current = requestAnimationFrame(gameTick);
      };
      animationFrameIdRef.current = requestAnimationFrame(gameTick);
    }

    return () => {
      // Cleanup
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      if (trackerRef.current) {
        trackerRef.current.stop();
        trackerRef.current.destroy();
      }
      if (engineRef.current) {
        engineRef.current.stop();
      }
      if (screenRecorder.isRecording) {
        screenRecorder.stop().catch(() => {});
      }
    };
  }, [difficulty, useMouseFallback]);

  // Handle configuration changes
  useEffect(() => {
    if (trackerRef.current) {
      trackerRef.current.setSmoothingFactor(trackerConfig.smoothingFactor);
      trackerRef.current.setConfidenceThreshold(trackerConfig.confidenceThreshold);
    }
  }, [trackerConfig]);

  // --- Mouse simulation mouse-move bind ---
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!useMouseFallback || !engineRef.current || !gameCanvasRef.current) return;

    // Translate client coords to canvas logical 960x640 resolution
    const rect = gameCanvasRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width);
    const y = ((e.clientY - rect.top) / rect.height);
    
    // Set simulated hand coord (1-x because engine flips hand input by default)
    engineRef.current.setHandData(1 - x, y, true);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!useMouseFallback || !engineRef.current) return;
    
    if (e.button === 0) {
      // Left Click = simulate Pinch (Power Blade)
      engineRef.current.setGesture('pinch');
      setGesture('pinch');
    } else if (e.button === 2) {
      // Right Click = simulate Fist (Shield)
      e.preventDefault();
      engineRef.current.setGesture('closed_fist');
      setGesture('closed_fist');
    }
  };

  const handleMouseUp = () => {
    if (!useMouseFallback || !engineRef.current) return;
    engineRef.current.setGesture('none');
    setGesture('none');
  };

  // Keyboard shortcut simulator for testing gestures in Mouse mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!useMouseFallback || !engineRef.current) return;
      
      if (e.key === 'Space' || e.code === 'Space') {
        e.preventDefault();
        engineRef.current.setGesture('open_palm'); // Space = Slow Motion
        setGesture('open_palm');
      } else if (e.key === 'h' || e.key === 'H') {
        engineRef.current.setGesture('thumbs_up'); // H = Heal
        setGesture('thumbs_up');
      } else if (e.key === 'd' || e.key === 'D') {
        engineRef.current.setGesture('thumbs_down'); // D = Thumbs Down (bomb skip)
        setGesture('thumbs_down');
      } else if (e.key === 'v' || e.key === 'V') {
        engineRef.current.setGesture('victory'); // V = Victory Double Combo
        setGesture('victory');
      } else if (e.key === 'c' || e.key === 'C') {
        engineRef.current.setGesture('circle'); // C = Tornado vortex
        setGesture('circle');
      } else if (e.key === 'ArrowLeft') {
        engineRef.current.setGesture('swipe_left');
        setGesture('swipe_left');
      } else if (e.key === 'ArrowRight') {
        engineRef.current.setGesture('swipe_right');
        setGesture('swipe_right');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!useMouseFallback || !engineRef.current) return;
      if (e.code === 'Space' || e.key === 'v' || e.key === 'V') {
        engineRef.current.setGesture('none');
        setGesture('none');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [useMouseFallback]);

  // --- Draw Skeleton on Cam Overlay ---
  const drawSkeletonOverlay = (landmarks: any[] | null) => {
    const canvas = cameraCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!landmarks) return;

    // Set connection lines style
    ctx.lineWidth = 2;
    ctx.strokeStyle = highContrast ? '#ffffff' : 'rgba(168, 85, 247, 0.7)';
    ctx.shadowBlur = highContrast ? 0 : 5;
    ctx.shadowColor = 'rgba(168, 85, 247, 1)';

    // Connections map (which points connect to which)
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4], // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8], // Index
      [9, 10], [10, 11], [11, 12],     // Middle
      [13, 14], [14, 15], [15, 16],    // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [5, 9], [9, 13], [13, 17]        // Palm boundary
    ];

    // Mirror horizontal rendering for natural look
    const mapCoord = (pt: any) => ({
      x: (1 - pt.x) * canvas.width,
      y: pt.y * canvas.height,
    });

    // Draw lines
    connections.forEach(([sIdx, eIdx]) => {
      const start = mapCoord(landmarks[sIdx]);
      const end = mapCoord(landmarks[eIdx]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    });

    // Draw joint dots
    ctx.fillStyle = highContrast ? '#ffff00' : '#06b6d4';
    ctx.shadowColor = '#06b6d4';
    landmarks.forEach((pt) => {
      const mapped = mapCoord(pt);
      ctx.beginPath();
      ctx.arc(mapped.x, mapped.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  // --- Buttons callbacks ---
  const handleTogglePause = () => {
    if (engineRef.current) {
      engineRef.current.togglePause();
      setIsPaused(engineRef.current.isPaused);
    }
  };

  const handleRestart = () => {
    setIsGameOver(false);
    setIsPaused(false);
    setRecordBlob(null);
    if (engineRef.current) {
      engineRef.current.start();
      setStats(engineRef.current.stats);
    }
  };

  const handleToggleRecording = async () => {
    if (isRecording) {
      try {
        const blob = await screenRecorder.stop();
        setRecordBlob(blob);
        setIsRecording(false);
      } catch (e) {
        console.error(e);
      }
    } else {
      if (gameCanvasRef.current) {
        try {
          screenRecorder.start(gameCanvasRef.current);
          setIsRecording(true);
          setRecordBlob(null);
        } catch (e) {
          alert('Screen recording not supported on this browser.');
        }
      }
    }
  };

  const handleDownloadVideo = () => {
    if (recordBlob) {
      screenRecorder.download(recordBlob);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-between bg-[#04010a] p-4 overflow-hidden">
      
      {/* Top HUD: Info Bar */}
      <div className="w-full max-w-6xl flex items-center justify-between p-4 glass-panel border-purple-500/10 rounded-2xl mb-4 z-10">
        <div className="flex items-center gap-4">
          <button
            onClick={onExit}
            className="flex items-center gap-1 text-xs font-bold tracking-wider text-purple-300 hover:text-white transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4" />
            MENU
          </button>
          
          <div className="h-4 w-[1px] bg-purple-500/20" />
          
          <div className="text-xs font-mono font-semibold tracking-wider text-purple-400">
            MODE: <span className="text-white uppercase font-bold">{difficulty}</span>
          </div>
        </div>

        {/* Floating Recording Banner */}
        {isRecording && (
          <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-[10px] font-bold text-red-400 animate-pulse">
            <span className="h-2 w-2 rounded-full bg-red-500" />
            REC GAMEPLAY
          </div>
        )}

        <div className="flex items-center gap-4 text-xs font-mono text-gray-400">
          <span>TIME: <span className="text-white font-bold">{formatTime(stats?.timePlayed || 0)}</span></span>
          <span className="hidden md:inline">SLICES: <span className="text-cyan-400 font-bold">{stats?.objectsSliced || 0}</span></span>
        </div>
      </div>

      {/* Main Core Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-6xl flex-grow items-stretch z-10">
        
        {/* Left Side: Slicing Canvas (Col 8) */}
        <div className="lg:col-span-8 flex flex-col items-center justify-center rounded-2xl glass-panel-blue border-cyan-500/10 relative overflow-hidden p-2 min-h-[400px]">
          <canvas
            ref={gameCanvasRef}
            onMouseMove={handleMouseMove}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onContextMenu={(e) => e.preventDefault()}
            className="w-full h-auto aspect-[3/2] rounded-xl bg-black cursor-crosshair border border-cyan-950/20 shadow-inner"
          />

          {/* Mouse mode tip overlay */}
          {useMouseFallback && !isGameOver && !isPaused && (
            <div className="absolute top-4 left-4 p-2.5 rounded-lg bg-black/60 backdrop-blur-sm border border-cyan-500/20 text-[10px] text-cyan-300 font-mono space-y-1 pointer-events-none max-w-xs">
              <div className="font-bold border-b border-cyan-500/10 pb-0.5 mb-1">ACCESSIBILITY fallback</div>
              <div>• Move mouse to swing blade.</div>
              <div>• Left-click to Pinch (Blade Boost).</div>
              <div>• Right-click to Fist (Shield).</div>
              <div>• Spacebar to Palm (Time Warp).</div>
            </div>
          )}

          {/* Game Over / Pause Overlays */}
          {isGameOver && (
            <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md p-8 rounded-2xl glass-panel border-red-500/20 space-y-6"
              >
                <AlertTriangle className="w-16 h-16 text-red-500 mx-auto animate-bounce" />
                <div>
                  <h2 className="text-4xl font-black text-red-500 tracking-wider">SYSTEM CORRUPTED</h2>
                  <p className="text-xs text-gray-400 tracking-widest uppercase mt-1">vital signs depleted</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-red-500/10 font-mono text-left">
                  <div>
                    <span className="text-gray-400 text-xs">FINAL SCORE:</span>
                    <div className="text-2xl font-bold text-white">{stats?.score}</div>
                  </div>
                  <div>
                    <span className="text-gray-400 text-xs">HIGH SCORE:</span>
                    <div className="text-2xl font-bold text-cyan-400">{stats?.highScore}</div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    onClick={handleRestart}
                    className="flex-grow py-3 rounded-xl bg-red-500 text-black font-bold tracking-wider hover:bg-red-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    REDEPLOY
                  </button>
                  <button
                    onClick={onExit}
                    className="px-6 py-3 rounded-xl bg-red-950/40 text-red-400 border border-red-500/20 font-bold hover:bg-red-900/30 transition-colors cursor-pointer"
                  >
                    EXIT
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {isPaused && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center">
              <div className="text-center space-y-4">
                <h3 className="text-3xl font-bold tracking-widest text-cyan-400">PAUSED</h3>
                <p className="text-xs text-gray-500 font-mono tracking-widest uppercase">Blade sequence suspended</p>
                <button
                  onClick={handleTogglePause}
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 text-black font-bold tracking-wider hover:bg-cyan-400 transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  RESUME LOOP
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Camera panel & Controls (Col 4) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-6">
          
          {/* Top Panel: Live Webcam Feedback */}
          <div className="relative rounded-2xl glass-panel border-purple-500/20 p-4 aspect-[4/3] flex flex-col justify-between overflow-hidden">
            
            {/* Webcam viewport */}
            <div className="absolute inset-0 z-0 bg-black flex items-center justify-center">
              {useMouseFallback ? (
                <div className="text-center p-6 space-y-2">
                  <VideoOff className="w-8 h-8 text-gray-600 mx-auto" />
                  <p className="text-xs text-gray-500 font-mono leading-relaxed">
                    MOUSE EMULATOR ACTIVATED.<br />Camera streams are bypassed.
                  </p>
                </div>
              ) : (cameraError || webcamError) ? (
                <div className="text-center p-6 space-y-2 z-20">
                  <VideoOff className="w-8 h-8 text-red-500 mx-auto" />
                  <p className="text-xs text-red-400 font-mono leading-relaxed">
                    {cameraError || webcamError}
                  </p>
                </div>
              ) : (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    className="w-full h-full object-cover opacity-35 scale-x-[-1]"
                  />
                  {/* Neon scanline overlay over camera */}
                  <div className="absolute inset-0 scanline scanline-light pointer-events-none" />
                </>
              )}
              
              {/* Skeleton Drawing Layer */}
              <canvas
                ref={cameraCanvasRef}
                width={320}
                height={240}
                className="absolute inset-0 w-full h-full object-cover z-10 pointer-events-none"
              />
            </div>

            {/* Overlay: Tracking stats */}
            <div className="relative z-20 flex justify-between items-start pointer-events-none">
              <div className="flex flex-col gap-1 text-[10px] font-mono text-gray-400 bg-black/60 p-2 rounded-lg border border-purple-500/10">
                <span className="flex items-center gap-1">
                  <span className={`h-1.5 w-1.5 rounded-full ${handDetected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                  {handDetected ? 'TRACK ACTIVE' : 'NO HAND'}
                </span>
                <span>CONF: {trackingConfidence}%</span>
                <span>FPS: {trackingFps}</span>
              </div>
              
              <div className="text-[10px] font-mono bg-black/60 p-2 rounded-lg border border-purple-500/10 text-purple-300">
                VISION CAM
              </div>
            </div>

            {/* Gesture feedback HUD */}
            <div className="relative z-20 w-full bg-black/75 border border-purple-500/20 rounded-xl p-3 flex justify-between items-center pointer-events-none">
              <div className="text-left">
                <div className="text-[9px] font-mono tracking-widest text-gray-400 uppercase">Recognized Pose</div>
                <div className="text-lg font-black tracking-wider text-purple-300 font-mono uppercase">
                  {gesture.replace('_', ' ')}
                </div>
              </div>
              <div className="text-2xl">
                {gesture === 'open_palm' ? '✋' :
                 gesture === 'closed_fist' ? '✊' :
                 gesture === 'thumbs_up' ? '👍' :
                 gesture === 'thumbs_down' ? '👎' :
                 gesture === 'victory' ? '✌️' :
                 gesture === 'pointing' ? '☝️' :
                 gesture === 'pinch' ? '👌' :
                 gesture === 'rock' ? '🤘' :
                 gesture === 'ok' ? '👌' : '—'}
              </div>
            </div>
          </div>

          {/* Middle Panel: Game Stats Panel */}
          <div className="rounded-2xl glass-panel border-purple-500/10 p-5 flex-grow flex flex-col justify-between min-h-[160px]">
            <div className="flex justify-between items-center border-b border-purple-500/10 pb-2 mb-3">
              <span className="text-xs font-bold tracking-widest text-purple-400">TELEMETRY</span>
              <Activity className="w-4 h-4 text-purple-400" />
            </div>

            <div className="space-y-2 font-mono text-xs">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">SCORE:</span>
                <span className="text-cyan-400 font-bold text-sm">{stats?.score || 0}</span>
              </div>
              
              {/* Health Hearts */}
              <div className="flex justify-between items-center">
                <span className="text-gray-400">INTEGRITY:</span>
                <div className="flex gap-1">
                  {[...Array(stats?.maxLives || 3)].map((_, i) => {
                    const active = (stats?.lives || 0) > i;
                    return (
                      <Heart
                        key={i}
                        className={`w-4 h-4 ${
                          active 
                            ? 'text-red-500 fill-red-500 filter drop-shadow-[0_0_2px_rgba(239,68,68,0.5)]' 
                            : 'text-gray-800'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Combo Multiplier Tracker */}
              <div className="flex justify-between items-center">
                <span className="text-gray-400">COMBO:</span>
                <span className="text-purple-300 font-bold">x{stats?.comboMultiplier || 1}</span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-400">HEAL STATUS:</span>
                <span className={`font-bold ${stats && stats.score >= 50 ? 'text-green-400 animate-pulse' : 'text-gray-500'}`}>
                  {stats && stats.score >= 50 ? 'CHARGE LOADED' : 'CHARGING'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Panel: Interactive Controls */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handleTogglePause}
              disabled={isGameOver}
              className="py-3 px-2.5 rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300 hover:bg-purple-500/25 hover:text-white transition-all duration-200 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
              {isPaused ? 'RESUME' : 'PAUSE'}
            </button>

            <button
              onClick={handleRestart}
              className="py-3 px-2.5 rounded-xl border border-purple-500/25 bg-purple-500/10 text-purple-300 hover:bg-purple-500/25 hover:text-white transition-all duration-200 flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              RESTART
            </button>

            {/* Screen Recording Controls */}
            <button
              onClick={handleToggleRecording}
              disabled={isGameOver}
              className={`col-span-2 py-3.5 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-bold transition-all duration-300 cursor-pointer disabled:opacity-50 ${
                isRecording 
                  ? 'bg-red-600 text-white hover:bg-red-500 neon-pulse-red animate-pulse' 
                  : 'bg-[#1b1030] text-purple-300 border border-purple-500/20 hover:bg-[#251842] hover:text-white'
              }`}
            >
              {isRecording ? <VideoOff className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              {isRecording ? 'STOP CAPTURE' : 'CAPTURE GAMEPLAY'}
            </button>

            {/* Download Video Option */}
            {recordBlob && (
              <button
                onClick={handleDownloadVideo}
                className="col-span-2 py-3 rounded-xl bg-green-500 text-black font-black text-xs tracking-wider hover:bg-green-400 hover:shadow-lg hover:shadow-green-500/20 transition-all cursor-pointer"
              >
                DOWNLOAD RECORDED WEBM
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

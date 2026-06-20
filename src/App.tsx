import { useState, useEffect } from 'react';
import { HomeScreen } from './pages/HomeScreen';
import { GamePanel } from './pages/GamePanel';
import { TutorialPanel } from './pages/TutorialPanel';
import { StatsPanel } from './pages/StatsPanel';
import { CalibrationModal } from './components/CalibrationModal';
import type { TrackerConfig } from './types/tracking';
import { audioService } from './services/AudioService';
import type { Difficulty, GamePage } from './types/game';

const DEFAULT_TRACKER_CONFIG: TrackerConfig = {
  confidenceThreshold: 0.5,
  smoothingFactor: 0.35,
  pinchThreshold: 0.035,
  okThreshold: 0.035,
  swipeMinVelocity: 0.6,
  swipeTimeWindow: 250,
  circleThreshold: 0.8,
  holdMaxVelocity: 0.06,
  holdDuration: 400,
  isTrackerEnabled: true,
};

function App() {
  const [page, setPage] = useState<GamePage>('home');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [highScore, setHighScore] = useState<number>(0);

  // Settings & configs
  const [trackerConfig, setTrackerConfig] = useState<TrackerConfig>(() => {
    const saved = localStorage.getItem('tracker_config');
    return saved ? JSON.parse(saved) : DEFAULT_TRACKER_CONFIG;
  });

  const [useMouseFallback, setUseMouseFallback] = useState<boolean>(() => {
    return localStorage.getItem('use_mouse_fallback') === 'true';
  });

  const [highContrast, setHighContrast] = useState<boolean>(() => {
    return localStorage.getItem('high_contrast') === 'true';
  });

  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);

  // Audio toggles
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('audio_music_enabled');
    return saved !== 'false'; // default to true
  });
  
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('audio_sfx_enabled');
    return saved !== 'false'; // default to true
  });

  // Load High Score on mount/difficulty change
  useEffect(() => {
    const score = localStorage.getItem(`highScore_${difficulty}`);
    setHighScore(score ? parseInt(score, 10) : 0);
  }, [difficulty]);

  // Synchronize audio settings to service
  useEffect(() => {
    audioService.setMute(false); // Make sure service level is unmuted
    audioService.setMusicVolume(musicEnabled ? 0.35 : 0);
    audioService.setSfxVolume(sfxEnabled ? 0.6 : 0);
  }, [musicEnabled, sfxEnabled]);

  // Global user interaction listener to resume AudioContext (browser policy)
  useEffect(() => {
    const handleGestureStart = () => {
      audioService.init();
      // Remove listener once initialized
      window.removeEventListener('click', handleGestureStart);
      window.removeEventListener('touchstart', handleGestureStart);
    };

    window.addEventListener('click', handleGestureStart);
    window.addEventListener('touchstart', handleGestureStart);
    return () => {
      window.removeEventListener('click', handleGestureStart);
      window.removeEventListener('touchstart', handleGestureStart);
    };
  }, []);

  const handleStartGame = (selectedDifficulty: Difficulty) => {
    audioService.playClick();
    setDifficulty(selectedDifficulty);
    setPage('game');
  };

  const handleSaveConfig = (newConfig: TrackerConfig) => {
    setTrackerConfig(newConfig);
    localStorage.setItem('tracker_config', JSON.stringify(newConfig));
  };

  const handleToggleMouseFallback = (enabled: boolean) => {
    setUseMouseFallback(enabled);
    localStorage.setItem('use_mouse_fallback', enabled ? 'true' : 'false');
  };

  const handleToggleHighContrast = (enabled: boolean) => {
    setHighContrast(enabled);
    localStorage.setItem('high_contrast', enabled ? 'true' : 'false');
  };

  const handleToggleMusic = () => {
    const nextVal = !musicEnabled;
    setMusicEnabled(nextVal);
    localStorage.setItem('audio_music_enabled', nextVal ? 'true' : 'false');
    // If playing, stop it immediately, else let panel handle it
    if (!nextVal) {
      audioService.setMusicVolume(0);
    } else {
      audioService.setMusicVolume(0.35);
    }
  };

  const handleToggleSfx = () => {
    const nextVal = !sfxEnabled;
    setSfxEnabled(nextVal);
    localStorage.setItem('audio_sfx_enabled', nextVal ? 'true' : 'false');
    audioService.setSfxVolume(nextVal ? 0.6 : 0);
    audioService.playClick();
  };

  return (
    <div className="w-full min-h-screen text-white bg-[#030008] font-sans selection:bg-purple-500/30 selection:text-white">
      {/* Route matching */}
      {page === 'home' && (
        <HomeScreen
          onStartGame={handleStartGame}
          onNavigateToTutorial={() => {
            audioService.playClick();
            setPage('tutorial');
          }}
          onNavigateToStats={() => {
            audioService.playClick();
            setPage('stats');
          }}
          onOpenCalibration={() => {
            audioService.playClick();
            setIsCalibrationOpen(true);
          }}
          musicEnabled={musicEnabled}
          onToggleMusic={handleToggleMusic}
          sfxEnabled={sfxEnabled}
          onToggleSfx={handleToggleSfx}
          highScore={highScore}
        />
      )}

      {page === 'game' && (
        <GamePanel
          difficulty={difficulty}
          trackerConfig={trackerConfig}
          useMouseFallback={useMouseFallback}
          highContrast={highContrast}
          onExit={() => {
            audioService.playClick();
            setPage('home');
          }}
        />
      )}

      {page === 'tutorial' && (
        <TutorialPanel
          trackerConfig={trackerConfig}
          useMouseFallback={useMouseFallback}
          onExit={() => {
            audioService.playClick();
            setPage('home');
          }}
        />
      )}

      {page === 'stats' && (
        <StatsPanel
          onExit={() => {
            audioService.playClick();
            setPage('home');
          }}
        />
      )}

      {/* Global Calibration Overlay modal */}
      <CalibrationModal
        isOpen={isCalibrationOpen}
        onClose={() => setIsCalibrationOpen(false)}
        config={trackerConfig}
        onSaveConfig={handleSaveConfig}
        useMouseFallback={useMouseFallback}
        onToggleMouseFallback={handleToggleMouseFallback}
        highContrast={highContrast}
        onToggleHighContrast={handleToggleHighContrast}
      />
    </div>
  );
}

export default App;

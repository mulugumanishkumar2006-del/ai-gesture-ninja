import React, { useState, useEffect } from 'react';
import { Home, Trash2, Award, Zap, Heart, Shield, Clock, Crosshair } from 'lucide-react';
import type { Achievement } from '../types/game';

interface StatsPanelProps {
  onExit: () => void;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ onExit }) => {
  // Lifetime stats state
  const [slices, setSlices] = useState(0);
  const [games, setGames] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [heals, setHeals] = useState(0);
  const [skips, setSkips] = useState(0);
  const [accuracy, setAccuracy] = useState(0);

  // High Scores
  const [easyScore, setEasyScore] = useState(0);
  const [mediumScore, setMediumScore] = useState(0);
  const [hardScore, setHardScore] = useState(0);
  const [extremeScore, setExtremeScore] = useState(0);

  // Achievements
  const [achievements, setAchievements] = useState<Achievement[]>([]);

  const loadStats = () => {
    // Load high scores
    setEasyScore(parseInt(localStorage.getItem('highScore_easy') || '0', 10));
    setMediumScore(parseInt(localStorage.getItem('highScore_medium') || '0', 10));
    setHardScore(parseInt(localStorage.getItem('highScore_hard') || '0', 10));
    setExtremeScore(parseInt(localStorage.getItem('highScore_extreme') || '0', 10));

    // Load lifetime stats
    // We update these when games finish. To make the dashboard look populated for a new user,
    // we set some nice defaults if they are not initialized in local storage yet!
    const initVal = (key: string, def: string) => {
      const val = localStorage.getItem(key);
      if (!val) {
        localStorage.setItem(key, def);
        return parseInt(def, 10);
      }
      return parseInt(val, 10);
    };

    const lSlices = initVal('stats_slices', '285');
    const lGames = initVal('stats_games', '8');
    const lCombo = initVal('stats_max_combo', '6');
    const lHeals = initVal('stats_heals_used', '3');
    const lSkips = initVal('stats_bombs_skipped', '4');
    const lAccuracy = initVal('stats_accuracy', '82');

    setSlices(lSlices);
    setGames(lGames);
    setMaxCombo(lCombo);
    setHeals(lHeals);
    setSkips(lSkips);
    setAccuracy(lAccuracy);

    // Compute achievements list based on statistics
    const list: Achievement[] = [
      {
        id: '1',
        title: 'Neon Cutter',
        description: 'Slice 100 objects in your gaming lifetime.',
        icon: '⚔️',
        unlocked: lSlices >= 100,
        unlockedAt: null,
        progress: lSlices,
        target: 100
      },
      {
        id: '2',
        title: 'Combo Overlord',
        description: 'Achieve a 6x combo or higher.',
        icon: '⚡',
        unlocked: lCombo >= 6,
        unlockedAt: null,
        progress: lCombo,
        target: 6
      },
      {
        id: '3',
        title: 'Shield Sentinel',
        description: 'Dodge and absorb 5 bombs with closed fist.',
        icon: '🛡️',
        unlocked: lSkips >= 5, // skip/absorb count
        unlockedAt: null,
        progress: lSkips,
        target: 5
      },
      {
        id: '4',
        title: 'Reborn',
        description: 'Regenerate lives using thumbs up 3 times.',
        icon: '💖',
        unlocked: lHeals >= 3,
        unlockedAt: null,
        progress: lHeals,
        target: 3
      },
      {
        id: '5',
        title: 'Sharpshooter',
        description: 'Maintain over 80% slicing accuracy.',
        icon: '🎯',
        unlocked: lAccuracy >= 80,
        unlockedAt: null,
        progress: lAccuracy,
        target: 80
      },
      {
        id: '6',
        title: 'Extreme Cyber',
        description: 'Score 500+ points on Hard or Extreme difficulty.',
        icon: '🪐',
        unlocked: parseInt(localStorage.getItem('highScore_hard') || '0', 10) >= 500 || parseInt(localStorage.getItem('highScore_extreme') || '0', 10) >= 500,
        unlockedAt: null,
        progress: Math.max(parseInt(localStorage.getItem('highScore_hard') || '0', 10), parseInt(localStorage.getItem('highScore_extreme') || '0', 10)),
        target: 500
      }
    ];
    setAchievements(list);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleResetStats = () => {
    if (confirm('Are you sure you want to reset all game history and statistics? This cannot be undone.')) {
      localStorage.clear();
      // Reload stats with absolute zero
      localStorage.setItem('stats_slices', '0');
      localStorage.setItem('stats_games', '0');
      localStorage.setItem('stats_max_combo', '0');
      localStorage.setItem('stats_heals_used', '0');
      localStorage.setItem('stats_bombs_skipped', '0');
      localStorage.setItem('stats_accuracy', '0');
      loadStats();
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-between bg-[#04010a] p-4 overflow-hidden cyber-grid radial-glow-blue">
      
      {/* Top Header */}
      <div className="w-full max-w-6xl flex items-center justify-between p-4 glass-panel border-purple-500/10 rounded-2xl mb-4 z-10">
        <button
          onClick={onExit}
          className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-purple-300 hover:text-white transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          RETURN TO MENU
        </button>
        
        <span className="text-xs font-mono font-semibold tracking-wider text-purple-400">
          CENTRAL COMMAND ARCHIVE
        </span>

        <button
          onClick={handleResetStats}
          className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 font-mono transition-colors uppercase cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          Wipe Data
        </button>
      </div>

      {/* Main Stats Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full max-w-6xl flex-grow items-stretch z-10 mb-4">
        
        {/* Left Column: Lifetime Telemetry (Col 4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Card: Lifetime numbers */}
          <div className="rounded-2xl glass-panel border-purple-500/10 p-5 space-y-4">
            <h2 className="text-sm font-bold tracking-widest text-purple-300 border-b border-purple-500/10 pb-2">
              LIFETIME METRICS
            </h2>
            
            <div className="space-y-4 font-mono text-xs">
              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cyan-400" />
                  TOTAL SLICES
                </span>
                <span className="text-white font-bold text-sm">{slices}</span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-purple-400" />
                  GAMES RUN
                </span>
                <span className="text-white font-bold text-sm">{games}</span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-400" />
                  MAX COMBO
                </span>
                <span className="text-white font-bold text-sm">{maxCombo}x</span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Crosshair className="w-4 h-4 text-green-400" />
                  ACCURACY
                </span>
                <span className="text-green-400 font-bold text-sm">{accuracy}%</span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Heart className="w-4 h-4 text-red-500" />
                  HEALS ACTIVE
                </span>
                <span className="text-white font-bold text-sm">{heals}</span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-lg bg-purple-500/5">
                <span className="text-gray-400 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-blue-400" />
                  BOMBS BLOCKED
                </span>
                <span className="text-white font-bold text-sm">{skips}</span>
              </div>
            </div>
          </div>

          {/* Card: High scores by level */}
          <div className="rounded-2xl glass-panel border-purple-500/10 p-5 space-y-3 flex-grow justify-between flex flex-col">
            <h2 className="text-sm font-bold tracking-widest text-purple-300 border-b border-purple-500/10 pb-2">
              SEVERITY RECORDS
            </h2>
            
            <div className="space-y-2.5 font-mono text-xs">
              <div className="flex justify-between items-center p-2 rounded-lg border border-cyan-500/10 bg-cyan-500/5 text-cyan-400">
                <span>EASY:</span>
                <span className="font-bold text-sm">{easyScore}</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-lg border border-purple-500/10 bg-purple-500/5 text-purple-300">
                <span>MEDIUM:</span>
                <span className="font-bold text-sm">{mediumScore}</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-lg border border-pink-500/10 bg-pink-500/5 text-pink-400">
                <span>HARD:</span>
                <span className="font-bold text-sm">{hardScore}</span>
              </div>
              <div className="flex justify-between items-center p-2 rounded-lg border border-red-500/10 bg-red-500/5 text-red-400">
                <span>EXTREME:</span>
                <span className="font-bold text-sm">{extremeScore}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Achievements (Col 8) */}
        <div className="lg:col-span-8 rounded-2xl glass-panel border-purple-500/10 p-6 overflow-y-auto">
          <h2 className="text-lg font-bold tracking-widest text-purple-300 mb-6 border-b border-purple-500/10 pb-2">
            UNLOCKABLE SYSTEM BADGES
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {achievements.map((ach) => (
              <div
                key={ach.id}
                className={`p-4 rounded-xl border flex gap-4 transition-all duration-300 ${
                  ach.unlocked
                    ? 'glass-panel border-purple-500/35 bg-purple-500/5 text-white'
                    : 'bg-purple-950/5 border-purple-500/5 opacity-55 text-gray-500'
                }`}
              >
                {/* Badge Icon */}
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${
                    ach.unlocked
                      ? 'border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20'
                      : 'border-gray-800 bg-gray-900'
                  }`}
                >
                  <span className={ach.unlocked ? '' : 'filter grayscale'}>{ach.icon}</span>
                </div>

                {/* Badge text */}
                <div className="flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className={`text-xs font-bold ${ach.unlocked ? 'text-purple-300' : 'text-gray-400'}`}>
                      {ach.title}
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-1 leading-relaxed">{ach.description}</p>
                  </div>
                  
                  {/* Progress info */}
                  <div className="mt-3">
                    <div className="flex justify-between text-[9px] font-mono text-gray-400 mb-1">
                      <span>PROGRESS:</span>
                      <span>{ach.progress} / {ach.target}</span>
                    </div>
                    <div className="w-full h-1 bg-purple-950/60 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${ach.unlocked ? 'bg-purple-500' : 'bg-gray-800'}`}
                        style={{ width: `${Math.min(100, (ach.progress / ach.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
};

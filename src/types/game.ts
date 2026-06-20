export type Difficulty = 'easy' | 'medium' | 'hard' | 'extreme';

export type GameObjectType =
  | 'fruit_watermelon'
  | 'fruit_apple'
  | 'fruit_banana'
  | 'fruit_orange'
  | 'fruit_strawberry'
  | 'energy_orb'
  | 'star'
  | 'coin'
  | 'bomb'
  | 'fireball'
  | 'ice_crystal'
  | 'magic_cube';

export type GameObjectRarity = 'common' | 'rare' | 'legendary';

export type GameObjectState = 'active' | 'sliced' | 'missed';

export interface LevelConfig {
  spawnInterval: number;       // ms between spawns
  minVelocityY: number;        // pixels per second (initial push upwards)
  maxVelocityY: number;
  minVelocityX: number;        // horizontal drift speed
  maxVelocityX: number;
  bombProbability: number;     // 0 to 1
  hazardProbability: number;   // fireball/ice_crystal
  rarityWeights: {
    common: number;
    rare: number;
    legendary: number;
  };
  speedMultiplier: number;     // overall game speed multiplier
  backgroundGlow: string;
}

export interface GameStats {
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  comboCount: number;
  maxCombo: number;
  comboMultiplier: number;
  objectsSliced: number;
  objectsSpawned: number;
  bombsHit: number;
  perfectSlices: number;
  healingUsed: number;
  bombsAvoided: number;
  timePlayed: number;          // seconds
}

export type GamePage = 'home' | 'game' | 'tutorial' | 'stats';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
  progress: number;
  target: number;
}

export interface BladeTrailPoint {
  x: number;
  y: number;
  time: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  gravity: number;
  glow?: boolean;
}

export interface SlicedPiece {
  id: string;
  type: GameObjectType;
  x: number;
  y: number;
  vx1: number;
  vy1: number;
  vx2: number;
  vy2: number;
  angle: number;
  rotationSpeed: number;
  scale: number;
  color: string;
  alpha: number;
  decay: number;
}

import { GameObject } from './GameObject';
import { Blade } from './Blade';
import { ParticleSystem } from './ParticleSystem';
import type { GameStats, Difficulty, LevelConfig } from '../types/game';
import type { GestureType } from '../types/tracking';
import { audioService } from '../services/AudioService';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  
  // Game Entities
  public objects: GameObject[] = [];
  public blade: Blade;
  public particles: ParticleSystem;
  
  // Gameplay parameters
  public stats: GameStats;
  private difficulty: Difficulty;
  private levelConfig: LevelConfig;
  
  // Controls & States
  public activeGesture: GestureType = 'none';
  public isPaused = false;
  public isGameOver = false;
  private lastTime = 0;
  private spawnTimer = 0;
  
  // Hand coordinate mapping
  private handX = 0;
  private handY = 0;
  private hasHand = false;
  private handMissingTimer = 0;

  // Slicing and Combo stats
  private comboTimer = 0;
  private comboDuration = 400; // ms window to register multiple hits
  private comboList: GameObject[] = [];

  // Special Gesture Ability states
  private timeScale = 1.0;
  private targetTimeScale = 1.0;
  
  private shieldEnergy = 100;
  private maxShieldEnergy = 100;
  private isShieldActive = false;
  
  private tornadoActive = false;
  private tornadoTimer = 0;
  private tornadoX = 0;
  private tornadoY = 0;
  
  private dashActive = false;
  private dashTimer = 0;
  private dashStartX = 0;
  private dashStartY = 0;
  private dashEndX = 0;
  private dashEndY = 0;

  private healCharge = 0;
  private maxHealCharge = 100; // Slices needed to charge
  
  // Screen shake on hit
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Callbacks
  private onStateUpdate: (stats: GameStats) => void;
  private onGameOverCallback: (score: number) => void;

  // Difficulty configs
  private static DIFFICULTY_CONFIGS: Record<Difficulty, LevelConfig> = {
    easy: {
      spawnInterval: 2200,
      minVelocityY: 180,
      maxVelocityY: 280,
      minVelocityX: -60,
      maxVelocityX: 60,
      bombProbability: 0.08,
      hazardProbability: 0.05,
      rarityWeights: { common: 90, rare: 8, legendary: 2 },
      speedMultiplier: 0.95,
      backgroundGlow: 'radial-glow-blue'
    },
    medium: {
      spawnInterval: 1700,
      minVelocityY: 220,
      maxVelocityY: 340,
      minVelocityX: -80,
      maxVelocityX: 80,
      bombProbability: 0.14,
      hazardProbability: 0.08,
      rarityWeights: { common: 80, rare: 15, legendary: 5 },
      speedMultiplier: 1.15,
      backgroundGlow: 'radial-glow-purple'
    },
    hard: {
      spawnInterval: 1200,
      minVelocityY: 260,
      maxVelocityY: 400,
      minVelocityX: -100,
      maxVelocityX: 100,
      bombProbability: 0.20,
      hazardProbability: 0.12,
      rarityWeights: { common: 70, rare: 22, legendary: 8 },
      speedMultiplier: 1.35,
      backgroundGlow: 'radial-glow-purple'
    },
    extreme: {
      spawnInterval: 800,
      minVelocityY: 300,
      maxVelocityY: 480,
      minVelocityX: -120,
      maxVelocityX: 120,
      bombProbability: 0.26,
      hazardProbability: 0.18,
      rarityWeights: { common: 55, rare: 30, legendary: 15 },
      speedMultiplier: 1.6,
      backgroundGlow: 'radial-glow-purple'
    }
  };

  constructor(
    canvas: HTMLCanvasElement,
    difficulty: Difficulty,
    onStateUpdate: (stats: GameStats) => void,
    onGameOver: (score: number) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not get 2D canvas context');
    this.ctx = context;
    
    this.difficulty = difficulty;
    this.levelConfig = GameEngine.DIFFICULTY_CONFIGS[difficulty];
    
    this.blade = new Blade();
    this.particles = new ParticleSystem();
    this.onStateUpdate = onStateUpdate;
    this.onGameOverCallback = onGameOver;
    
    const savedHighScore = localStorage.getItem(`highScore_${difficulty}`);
    
    this.stats = {
      score: 0,
      highScore: savedHighScore ? parseInt(savedHighScore, 10) : 0,
      lives: 3,
      maxLives: 3,
      comboCount: 0,
      maxCombo: 0,
      comboMultiplier: 1,
      objectsSliced: 0,
      objectsSpawned: 0,
      bombsHit: 0,
      perfectSlices: 0,
      healingUsed: 0,
      bombsAvoided: 0,
      timePlayed: 0
    };

    audioService.setBpm(
      difficulty === 'easy' ? 105 :
      difficulty === 'medium' ? 120 :
      difficulty === 'hard' ? 140 : 160
    );
  }

  public setHandData(x: number, y: number, present: boolean) {
    this.hasHand = present;
    if (present) {
      // Map normalized coordinates (0 to 1) to Canvas pixels
      // Mirror in X axis for natural gameplay
      this.handX = (1 - x) * this.canvas.width;
      this.handY = y * this.canvas.height;
    }
  }

  public setGesture(gesture: GestureType) {
    if (this.activeGesture !== gesture) {
      this.activeGesture = gesture;
      
      // Synthesis cues on gesture switch
      if (gesture === 'closed_fist') {
        audioService.playShieldActivate();
      } else if (gesture === 'thumbs_up' && this.healCharge >= 100 && this.stats.lives < this.stats.maxLives) {
        this.executeHealAbility();
      } else if (gesture === 'thumbs_down') {
        this.executeThumbsDownAbility();
      } else if (gesture === 'circle' && !this.tornadoActive) {
        this.executeTornadoAbility();
      } else if (
        (gesture === 'swipe_left' || gesture === 'swipe_right' || gesture === 'swipe_up' || gesture === 'swipe_down') &&
        !this.dashActive
      ) {
        this.executeDashAbility(gesture);
      }
    }
  }

  public start() {
    this.isPaused = false;
    this.isGameOver = false;
    this.objects = [];
    this.blade.clear();
    this.particles.clear();
    
    this.stats.score = 0;
    this.stats.lives = 3;
    this.stats.objectsSliced = 0;
    this.stats.objectsSpawned = 0;
    this.stats.bombsHit = 0;
    this.stats.perfectSlices = 0;
    this.stats.comboCount = 0;
    this.stats.maxCombo = 0;
    this.stats.healingUsed = 0;
    this.stats.bombsAvoided = 0;
    this.stats.timePlayed = 0;

    this.healCharge = 0;
    this.shieldEnergy = 100;
    this.timeScale = 1.0;
    this.targetTimeScale = 1.0;
    
    this.lastTime = performance.now();
    this.spawnTimer = 0;
    this.onStateUpdate({ ...this.stats });
    
    audioService.startMusic();
  }

  public togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      audioService.stopMusic();
    } else {
      audioService.startMusic();
      this.lastTime = performance.now();
    }
  }

  public stop() {
    audioService.stopMusic();
  }

  // --- Ability Executions ---

  private executeHealAbility() {
    this.stats.lives = Math.min(this.stats.maxLives, this.stats.lives + 1);
    this.healCharge = 0;
    this.stats.healingUsed++;
    audioService.playHeal();
    
    // Spawn green healing floating text
    this.particles.spawnFloatingText(this.handX, this.handY - 30, '+1 LIFE', '#10b981', true);
    
    // Green sparkle explosion
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 150;
      this.particles.particles.push({
        id: Math.random().toString(),
        x: this.handX,
        y: this.handY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color: '#10b981',
        size: 3 + Math.random() * 3,
        alpha: 1.0,
        decay: 1.0,
        gravity: -100, // float upwards
        glow: true
      });
    }
    
    this.onStateUpdate({ ...this.stats });
  }

  private executeThumbsDownAbility() {
    // Vaporize one bomb on screen
    const bombIndex = this.objects.findIndex(o => o.type === 'bomb' && o.state === 'active');
    if (bombIndex !== -1) {
      const bomb = this.objects[bombIndex];
      bomb.state = 'sliced'; // count as avoided
      this.stats.bombsAvoided++;
      
      audioService.playShieldHit();
      this.particles.spawnFloatingText(bomb.x, bomb.y, 'BOMB SKIP', '#ef4444');
      
      // Spark splash
      this.particles.spawnSparks(bomb.x, bomb.y, '#f43f5e');
      
      this.onStateUpdate({ ...this.stats });
    }
  }

  private executeTornadoAbility() {
    this.tornadoActive = true;
    this.tornadoTimer = 1.5; // 1.5 seconds of vortex
    this.tornadoX = this.handX;
    this.tornadoY = this.handY;
    audioService.playPowerUp();
    this.particles.spawnFloatingText(this.handX, this.handY, 'TORNADO VORTEX', '#a855f7', true);
  }

  private executeDashAbility(swipeGesture: GestureType) {
    this.dashActive = true;
    this.dashTimer = 0.35; // short quick dash
    this.dashStartX = this.handX;
    this.dashStartY = this.handY;
    
    // Set landing targets based on swipe direction
    const distance = 400;
    let dx = 0, dy = 0;
    if (swipeGesture === 'swipe_left') dx = -distance;
    else if (swipeGesture === 'swipe_right') dx = distance;
    else if (swipeGesture === 'swipe_up') dy = -distance;
    else if (swipeGesture === 'swipe_down') dy = distance;

    this.dashEndX = Math.max(50, Math.min(this.canvas.width - 50, this.handX + dx));
    this.dashEndY = Math.max(50, Math.min(this.canvas.height - 50, this.handY + dy));
    
    audioService.playSlice();
    this.particles.spawnDashWave(this.handX, this.handY, '#c084fc');
  }

  // --- Game Loop Update ---

  public tick(timestamp: number) {
    if (this.isPaused || this.isGameOver) {
      this.lastTime = timestamp;
      return;
    }

    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1); // cap dt to prevent breaks
    this.lastTime = timestamp;

    // Hand tracking presence timer (grace period)
    if (!this.hasHand) {
      this.handMissingTimer += dt;
    } else {
      this.handMissingTimer = 0;
    }

    const isHandMissingState = this.handMissingTimer > 0.8; // 800ms grace period before auto-pausing

    if (isHandMissingState) {
      // Keep rendering the background & objects frozen, but draw the overlay and skip logic ticks!
      this.drawFrame();
      this.drawHandMissingOverlay();
      return;
    }
    
    this.stats.timePlayed += dt;

    // Update screen shake
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
    }

    // 1. Handle dynamic gesture abilities
    this.updateAbilities(dt);

    // 2. Feed coordinates to blade trail
    if (this.hasHand && !this.dashActive) {
      this.blade.addPoint(this.handX, this.handY);
    } else if (this.dashActive) {
      // Blade follows the dash path
      const pct = 1.0 - (this.dashTimer / 0.35);
      const currentX = this.dashStartX + (this.dashEndX - this.dashStartX) * pct;
      const currentY = this.dashStartY + (this.dashEndY - this.dashStartY) * pct;
      this.blade.addPoint(currentX, currentY);
      
      // Auto move the hand pointer
      this.handX = currentX;
      this.handY = currentY;
    } else {
      this.blade.cleanOldPoints();
    }

    // 3. Spawn falling objects
    this.spawnTimer += dt * this.timeScale;
    const interval = this.levelConfig.spawnInterval / 1000;
    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      this.spawnWave();
    }

    // 4. Update Game Objects
    this.updateGameObjects(dt);

    // 5. Update Particle System & text
    this.particles.update(dt * this.timeScale);

    // 6. Draw frame
    this.drawFrame();
  }

  private updateAbilities(dt: number) {
    // Time Dilation: Open Palm slows time down
    if (this.activeGesture === 'open_palm') {
      this.targetTimeScale = 0.30; // 30% speed
    } else {
      this.targetTimeScale = 1.0;
    }
    // Smooth time transition
    this.timeScale += (this.targetTimeScale - this.timeScale) * dt * 5;

    // Shield Energy management
    if (this.activeGesture === 'closed_fist') {
      this.isShieldActive = true;
      this.shieldEnergy = Math.max(0, this.shieldEnergy - dt * 25); // drains shield in 4s
    } else {
      this.shieldEnergy = Math.min(this.maxShieldEnergy, this.shieldEnergy + dt * 10); // recharges slowly
      if (this.shieldEnergy < 10) {
        this.isShieldActive = false; // dead shield
      } else {
        this.isShieldActive = false;
      }
    }

    // Tornado updates
    if (this.tornadoActive) {
      this.tornadoTimer -= dt;
      if (this.tornadoTimer <= 0) {
        this.tornadoActive = false;
      } else {
        // Drag active objects towards the tornado center
        this.tornadoX = this.handX;
        this.tornadoY = this.handY;
        
        this.objects.forEach(obj => {
          if (obj.state !== 'active') return;
          const dx = this.tornadoX - obj.x;
          const dy = this.tornadoY - obj.y;
          const dist = Math.hypot(dx, dy);
          
          if (dist > 20 && dist < 350) {
            // Apply vacuum pull force
            const force = (350 - dist) * 1.5;
            obj.vx += (dx / dist) * force * dt;
            obj.vy += (dy / dist) * force * dt;
          }
        });

        // Spawn mini purple vortex particles
        if (Math.random() < 0.3) {
          const angle = Math.random() * Math.PI * 2;
          const radius = 60 + Math.random() * 80;
          this.particles.particles.push({
            id: Math.random().toString(),
            x: this.tornadoX + Math.cos(angle) * radius,
            y: this.tornadoY + Math.sin(angle) * radius,
            vx: -Math.cos(angle) * 120 + (Math.random() * 20 - 10),
            vy: -Math.sin(angle) * 120 + (Math.random() * 20 - 10),
            color: '#a855f7',
            size: 2 + Math.random() * 3,
            alpha: 0.8,
            decay: 1.2,
            gravity: 0,
            glow: true
          });
        }
      }
    }

    // Dash updates
    if (this.dashActive) {
      this.dashTimer -= dt;
      if (this.dashTimer <= 0) {
        this.dashActive = false;
      }
      
      // Auto slice everything on the dash path
      this.objects.forEach(obj => {
        if (obj.state !== 'active') return;
        // If object is close to the current dash/blade head position
        const dist = Math.hypot(obj.x - this.handX, obj.y - this.handY);
        if (dist <= obj.radius + 60) {
          this.sliceObject(obj);
        }
      });
    }

    // Update Combo tracker window
    if (this.comboTimer > 0) {
      this.comboTimer -= dt * 1000;
      if (this.comboTimer <= 0) {
        this.processComboResult();
      }
    }
  }

  private spawnWave() {
    const waveSize = this.difficulty === 'easy' ? 1 : 
                     this.difficulty === 'medium' ? 1 + Math.floor(Math.random() * 2) :
                     this.difficulty === 'hard' ? 2 + Math.floor(Math.random() * 2) : 
                     3 + Math.floor(Math.random() * 3); // 3-5 objects at once!

    for (let i = 0; i < waveSize; i++) {
      this.objects.push(new GameObject(this.canvas.width, this.levelConfig));
      this.stats.objectsSpawned++;
    }
  }

  private updateGameObjects(dt: number) {
    // Update objects
    this.objects.forEach(obj => {
      // Object physics tick (affected by slow-motion timeScale)
      obj.update(dt * this.timeScale);

      if (obj.state === 'active') {
        // 1. Blade slice check
        if (this.hasHand && this.blade.checkSlice(obj)) {
          this.sliceObject(obj);
        }

        // 2. Out of bounds check
        if (obj.isOutOfBounds(this.canvas.width, this.canvas.height)) {
          obj.state = 'missed';
          // Bombs falling off is fine, but fruits/items are a miss
          if (obj.type !== 'bomb' && obj.type !== 'fireball' && obj.type !== 'ice_crystal') {
            this.stats.lives--;
            audioService.playGameOver(); // sad beep
            this.triggerScreenShake(5, 0.15);
            
            // Red border flash indicator
            this.particles.spawnFloatingText(obj.x, this.canvas.height - 40, 'MISS', '#ef4444');
            
            if (this.stats.lives <= 0) {
              this.triggerGameOver();
            }
          }
        }
      }
    });

    // Remove inactive out of bounds objects
    this.objects = this.objects.filter(obj => obj.state === 'active');
  }

  private sliceObject(obj: GameObject) {
    obj.state = 'sliced';
    this.stats.objectsSliced++;
    this.healCharge = Math.min(this.maxHealCharge, this.healCharge + 2); // 50 slices to full charge

    // 1. Bomb slicing (Danger!)
    if (obj.type === 'bomb') {
      if (this.isShieldActive && this.shieldEnergy > 20) {
        // Shield absorbs the blast!
        this.shieldEnergy = Math.max(0, this.shieldEnergy - 40); // absorbs 40% energy
        audioService.playShieldHit();
        this.particles.spawnFloatingText(obj.x, obj.y, 'SHIELD BLOCK', '#3b82f6', true);
        this.particles.spawnSparks(obj.x, obj.y, '#3b82f6');
        this.triggerScreenShake(4, 0.1);
      } else {
        // Critical hit by bomb!
        this.stats.lives--;
        this.stats.score = Math.max(0, this.stats.score - 50);
        this.stats.bombsHit++;
        
        audioService.playExplosion();
        this.particles.spawnFloatingText(obj.x, obj.y, 'BOMB BLOCKED!', '#f43f5e', true);
        this.particles.spawnSparks(obj.x, obj.y, '#f43f5e');
        this.triggerScreenShake(18, 0.4);

        if (this.stats.lives <= 0) {
          this.triggerGameOver();
        }
      }
      this.onStateUpdate({ ...this.stats });
      return;
    }

    // 2. Slicing hazards
    if (obj.type === 'fireball') {
      // Deducts health but smaller blast
      this.stats.lives--;
      audioService.playExplosion();
      this.particles.spawnSparks(obj.x, obj.y, '#ea580c');
      this.particles.spawnFloatingText(obj.x, obj.y, 'BURNED!', '#ea580c');
      this.triggerScreenShake(8, 0.25);
      
      if (this.stats.lives <= 0) {
        this.triggerGameOver();
      }
      this.onStateUpdate({ ...this.stats });
      return;
    }

    if (obj.type === 'ice_crystal') {
      // Freeze matrix slow-motion
      audioService.playPowerUp();
      this.timeScale = 0.15; // instantaneous hard freeze slow motion!
      this.tornadoActive = true;
      this.tornadoTimer = 1.0;
      this.particles.spawnFloatingText(obj.x, obj.y, 'FROZEN IN TIME!', '#06b6d4', true);
      this.particles.spawnSparks(obj.x, obj.y, '#06b6d4');
      return;
    }

    // 3. Fruit Slicing & scoring
    let baseScore = 10;
    
    // Rarity multipliers
    if (obj.rarity === 'rare') baseScore = 25;
    else if (obj.rarity === 'legendary') baseScore = 50;

    // Special items
    if (obj.type === 'star') baseScore = 80;
    if (obj.type === 'coin') baseScore = 100;

    // Gesture status score modifiers
    if (this.activeGesture === 'pinch') {
      baseScore = Math.round(baseScore * 1.5); // Pinch power mode deals extra score
    }

    // Add to score
    this.stats.score += baseScore;
    
    // Synthesis sound cues
    audioService.playSlice();
    
    // Spawn halves splitting
    this.particles.spawnSlicePieces(obj.type, obj.x, obj.y, obj.radius, obj.color);
    
    // Juice / Sparks bursts
    this.particles.spawnJuiceSplash(obj.x, obj.y, obj.color);

    // Floating text indicator
    this.particles.spawnFloatingText(obj.x, obj.y, `+${baseScore}`, obj.color);

    // Track for combo counting
    this.comboList.push(obj);
    this.comboTimer = this.comboDuration; // reset/start timer

    this.onStateUpdate({ ...this.stats });
  }

  private processComboResult() {
    const hits = this.comboList.length;
    this.comboList = []; // reset

    if (hits >= 3) {
      // It's a combo!
      this.stats.comboCount++;
      let multiplier = hits;

      // Victory gesture yields DOUBLE multiplier!
      if (this.activeGesture === 'victory') {
        multiplier *= 2;
        audioService.playPowerUp();
        this.particles.spawnFloatingText(this.handX, this.handY - 50, 'COMBO DOUBLE!', '#fbbf24', true);
      }

      this.stats.comboMultiplier = multiplier;
      const comboBonus = hits * 10 * multiplier;
      this.stats.score += comboBonus;

      if (hits > this.stats.maxCombo) {
        this.stats.maxCombo = hits;
      }

      audioService.playCombo(hits);
      
      const averageX = this.handX;
      const averageY = this.handY;
      
      this.particles.spawnFloatingText(
        averageX,
        averageY - 20,
        `COMBO x${hits} (+${comboBonus})`,
        '#a855f7',
        true
      );

      this.onStateUpdate({ ...this.stats });
    }
  }

  private triggerScreenShake(intensity: number, duration: number) {
    this.shakeTimer = duration;
    this.shakeIntensity = intensity;
  }

  private triggerGameOver() {
    this.isGameOver = true;
    audioService.stopMusic();
    audioService.playGameOver();
    
    if (this.stats.score > this.stats.highScore) {
      this.stats.highScore = this.stats.score;
      localStorage.setItem(`highScore_${this.difficulty}`, this.stats.score.toString());
    }

    this.onGameOverCallback(this.stats.score);
  }

  // --- Drawing Frame ---

  private drawFrame() {
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Reset transform
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    
    // Clear canvas
    this.ctx.clearRect(0, 0, w, h);

    // Apply Screen Shake if active
    if (this.shakeTimer > 0) {
      const dx = (Math.random() - 0.5) * this.shakeIntensity;
      const dy = (Math.random() - 0.5) * this.shakeIntensity;
      this.ctx.translate(dx, dy);
    }

    // 1. Draw glowing grid trails
    this.ctx.fillStyle = '#030008';
    this.ctx.fillRect(0, 0, w, h);
    
    // 2. Draw Slow motion time distortion matrix visual overlay (purple scanlines)
    if (this.timeScale < 0.6) {
      const grad = this.ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(147, 51, 234, 0.05)');
      grad.addColorStop(1, 'rgba(147, 51, 234, 0.15)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, w, h);
      
      // Draw gridlines
      this.ctx.strokeStyle = 'rgba(168, 85, 247, 0.07)';
      this.ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 60) {
        this.ctx.beginPath();
        this.ctx.moveTo(x, 0);
        this.ctx.lineTo(x, h);
        this.ctx.stroke();
      }
      for (let y = 0; y < h; y += 60) {
        this.ctx.beginPath();
        this.ctx.moveTo(0, y);
        this.ctx.lineTo(w, y);
        this.ctx.stroke();
      }
    }

    // 3. Draw Game Objects
    this.objects.forEach(obj => obj.draw(this.ctx));

    // 4. Draw Particles and Half Slices
    this.particles.draw(this.ctx);

    // 5. Draw energy blade trail
    this.blade.draw(this.ctx, this.activeGesture);

    // 6. Draw HUD overlays directly on canvas for premium gaming feel
    this.drawHUDOnCanvas(w, h);
  }

  private drawHUDOnCanvas(w: number, h: number) {
    // Draw neon health bars, energy slots
    this.ctx.save();
    
    // Bottom left: Shield energy bar
    const barW = 150;
    const barH = 8;
    const barX = 30;
    const barY = h - 30;

    // Shield Label
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = 'bold 10px "Inter", sans-serif';
    this.ctx.fillText('SHIELD ENERGY', barX, barY - 6);

    // Background bar
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    this.ctx.fillRect(barX, barY, barW, barH);
    
    // Shield fill
    const shieldPct = this.shieldEnergy / this.maxShieldEnergy;
    const fillW = barW * shieldPct;
    
    const shieldGrad = this.ctx.createLinearGradient(barX, 0, barX + barW, 0);
    shieldGrad.addColorStop(0, '#2563eb');
    shieldGrad.addColorStop(1, '#3b82f6');
    this.ctx.fillStyle = shieldGrad;
    this.ctx.fillRect(barX, barY, fillW, barH);

    // Bottom right: Heal ability charge indicator
    const hBarX = w - 180;
    const hBarY = h - 30;

    // Heal Label
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.fillText(
      this.healCharge >= 100 ? 'HEAL READY (THUMBS UP)' : 'HEAL CHARGE', 
      hBarX, 
      hBarY - 6
    );

    // Background bar
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    this.ctx.fillRect(hBarX, hBarY, barW, barH);

    // Heal fill
    const healPct = this.healCharge / this.maxHealCharge;
    const hFillW = barW * healPct;
    
    const healGrad = this.ctx.createLinearGradient(hBarX, 0, hBarX + barW, 0);
    healGrad.addColorStop(0, '#059669');
    healGrad.addColorStop(1, '#10b981');
    this.ctx.fillStyle = this.healCharge >= 100 ? '#10b981' : healGrad;
    this.ctx.fillRect(hBarX, hBarY, hFillW, barH);

    // If fully charged, draw a glowing green pulsing aura around the heal bar
    if (this.healCharge >= 100) {
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = '#10b981';
      this.ctx.strokeStyle = '#10b981';
      this.ctx.lineWidth = 1.5;
      this.ctx.strokeRect(hBarX - 2, hBarY - 2, barW + 4, barH + 4);
    }

    this.ctx.restore();
  }

  private drawHandMissingOverlay() {
    const w = this.canvas.width;
    const h = this.canvas.height;

    this.ctx.save();
    
    // Draw semi-transparent dark purple mask
    this.ctx.fillStyle = 'rgba(10, 5, 20, 0.75)';
    this.ctx.fillRect(0, 0, w, h);

    // Draw scanning border box
    this.ctx.strokeStyle = '#c084fc';
    this.ctx.lineWidth = 1.5;
    this.ctx.shadowBlur = 10;
    this.ctx.shadowColor = '#c084fc';
    
    const boxW = 400;
    const boxH = 150;
    const boxX = (w - boxW) / 2;
    const boxY = (h - boxH) / 2;
    
    // Draw scanning frame corners
    const len = 20;
    this.ctx.beginPath();
    
    // Top-Left corner
    this.ctx.moveTo(boxX + len, boxY);
    this.ctx.lineTo(boxX, boxY);
    this.ctx.lineTo(boxX, boxY + len);
    
    // Top-Right corner
    this.ctx.moveTo(boxX + boxW - len, boxY);
    this.ctx.lineTo(boxX + boxW, boxY);
    this.ctx.lineTo(boxX + boxW, boxY + len);
    
    // Bottom-Left corner
    this.ctx.moveTo(boxX + len, boxY + boxH);
    this.ctx.lineTo(boxX, boxY + boxH);
    this.ctx.lineTo(boxX, boxY + boxH - len);
    
    // Bottom-Right corner
    this.ctx.moveTo(boxX + boxW - len, boxY + boxH);
    this.ctx.lineTo(boxX + boxW, boxY + boxH);
    this.ctx.lineTo(boxX + boxW, boxY + boxH - len);
    
    this.ctx.stroke();

    // Text: PLACE HAND IN FRONT OF CAMERA
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = 'bold 20px "Outfit", "Inter", sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    
    this.ctx.fillText('SENSOR OFFLINE', w / 2, h / 2 - 25);
    
    this.ctx.fillStyle = '#a855f7';
    this.ctx.font = 'bold 12px "Inter", sans-serif';
    this.ctx.shadowBlur = 0; // no text shadow for small fonts
    this.ctx.fillText('PLACE HAND IN VIEW TO INITIATE ENERGY BLADE', w / 2, h / 2 + 10);
    
    // Subtext for fallback
    this.ctx.fillStyle = '#94a3b8';
    this.ctx.font = '10px "Inter", sans-serif';
    this.ctx.fillText('(OR ENABLE MOUSE MODE IN CALIBRATION PANEL)', w / 2, h / 2 + 35);
    
    this.ctx.restore();
  }
}

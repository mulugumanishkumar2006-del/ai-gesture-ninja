import type { GameObjectType, GameObjectRarity, GameObjectState, LevelConfig } from '../types/game';

export class GameObject {
  public id: string;
  public type: GameObjectType;
  public rarity: GameObjectRarity;
  public state: GameObjectState = 'active';
  
  // Physics properties
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public radius: number;
  public gravity = 800; // pixels / sec^2
  public angle = 0;
  public rotationSpeed: number;
  
  // Aesthetics
  public color: string;
  public pulseFactor = 0;
  public pulseDir = 1;
  public fuseSparkTimer = 0;

  constructor(
    canvasWidth: number,
    difficulty: LevelConfig,
    forcedType?: GameObjectType
  ) {
    this.id = Math.random().toString(36).substring(2, 11);
    
    // 1. Determine type based on weighted probability
    if (forcedType) {
      this.type = forcedType;
    } else {
      this.type = this.determineRandomType(difficulty);
    }

    // 2. Assign rarity
    this.rarity = this.determineRarity(difficulty);

    // 3. Size and Physics based on type & rarity
    this.radius = this.determineBaseRadius();
    this.rotationSpeed = (Math.random() * 4 - 2) * difficulty.speedMultiplier;

    // Apply rarity modifiers (Legendary objects are smaller/faster)
    if (this.rarity === 'rare') {
      this.radius *= 0.9;
    } else if (this.rarity === 'legendary') {
      this.radius *= 0.8;
    }

    // Spawn location: toss from the bottom half, arc upward, or fall from the top
    // For standard Fruit Ninja arc, we spawn near the bottom and shoot upwards
    // The prompt says "Objects continuously fall from the top", let's spawn them at the top
    // but with varied physics, some fall straight down, some drift side to side.
    // Let's spawn them just above the top boundary [y = -radius]
    this.x = Math.random() * (canvasWidth - this.radius * 4) + this.radius * 2;
    this.y = -this.radius;

    // Fall velocities
    const speedScale = difficulty.speedMultiplier;
    this.vy = (Math.random() * (difficulty.maxVelocityY - difficulty.minVelocityY) + difficulty.minVelocityY) * speedScale;
    this.vx = (Math.random() * (difficulty.maxVelocityX - difficulty.minVelocityX) + difficulty.minVelocityX) * speedScale;
    
    // Gravity is positive (pulling downwards)
    this.gravity = 300 * speedScale; 

    // 4. Set theme colors
    this.color = this.getTypeColor();
  }

  private determineRandomType(difficulty: LevelConfig): GameObjectType {
    const rand = Math.random();
    
    // Bomb check
    if (rand < difficulty.bombProbability) {
      return 'bomb';
    }

    // Hazards (fireball, ice crystal)
    const afterBomb = rand - difficulty.bombProbability;
    if (afterBomb < difficulty.hazardProbability) {
      return Math.random() > 0.5 ? 'fireball' : 'ice_crystal';
    }

    // Powerups (star, coin, magic cube)
    const afterHazard = afterBomb - difficulty.hazardProbability;
    const powerupChance = 0.15;
    if (afterHazard < powerupChance) {
      const items: GameObjectType[] = ['star', 'coin', 'magic_cube'];
      return items[Math.floor(Math.random() * items.length)];
    }

    // Fruits
    const fruits: GameObjectType[] = [
      'fruit_watermelon',
      'fruit_apple',
      'fruit_banana',
      'fruit_orange',
      'fruit_strawberry',
    ];
    return fruits[Math.floor(Math.random() * fruits.length)];
  }

  private determineRarity(difficulty: LevelConfig): GameObjectRarity {
    if (this.type === 'bomb') return 'common';
    
    const rand = Math.random() * 100;
    const weights = difficulty.rarityWeights;

    if (rand < weights.legendary) return 'legendary';
    if (rand < weights.legendary + weights.rare) return 'rare';
    return 'common';
  }

  private determineBaseRadius(): number {
    switch (this.type) {
      case 'fruit_watermelon': return 42;
      case 'fruit_apple': return 32;
      case 'fruit_orange': return 32;
      case 'fruit_banana': return 35;
      case 'fruit_strawberry': return 26;
      case 'bomb': return 35;
      case 'fireball': return 32;
      case 'ice_crystal': return 30;
      case 'magic_cube': return 28;
      case 'star': return 28;
      case 'coin': return 25;
      case 'energy_orb': return 28;
      default: return 30;
    }
  }

  private getTypeColor(): string {
    if (this.rarity === 'legendary') return '#ec4899'; // Vibrant Pink
    if (this.rarity === 'rare') return '#a855f7';      // Purple

    switch (this.type) {
      case 'fruit_watermelon': return '#10b981'; // Green
      case 'fruit_apple': return '#ef4444';      // Red
      case 'fruit_orange': return '#f97316';     // Orange
      case 'fruit_banana': return '#eab308';     // Yellow
      case 'fruit_strawberry': return '#f43f5e';   // Rose Pink
      case 'bomb': return '#374151';             // Charcoal Gray
      case 'fireball': return '#f97316';         // Orange-Red
      case 'ice_crystal': return '#06b6d4';      // Cyan
      case 'magic_cube': return '#a855f7';       // Violet
      case 'star': return '#facc15';             // Yellow-Gold
      case 'coin': return '#fbbf24';             // Amber Gold
      case 'energy_orb': return '#3b82f6';       // Blue
      default: return '#ffffff';
    }
  }

  public update(dt: number) {
    // Apply gravity to downward velocity
    this.vy += this.gravity * dt;
    
    // Update coordinates
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    // Update rotation angle
    this.angle += this.rotationSpeed * dt;

    // Pulse animation factor (glows grow and shrink)
    this.pulseFactor += this.pulseDir * dt * 4;
    if (this.pulseFactor > 1) {
      this.pulseFactor = 1;
      this.pulseDir = -1;
    } else if (this.pulseFactor < 0) {
      this.pulseFactor = 0;
      this.pulseDir = 1;
    }

    // Bomb fuse timer
    if (this.type === 'bomb') {
      this.fuseSparkTimer += dt * 10;
    }
  }

  public isOutOfBounds(canvasWidth: number, canvasHeight: number): boolean {
    // If it falls off the bottom or exits sides
    return (
      this.y > canvasHeight + this.radius ||
      this.x < -this.radius * 2 ||
      this.x > canvasWidth + this.radius * 2
    );
  }

  public draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.angle);

    // Apply bloom glow effect
    ctx.shadowBlur = 10 + this.pulseFactor * 10;
    ctx.shadowColor = this.color;

    // Draw outline rings for rare/legendary items
    if (this.rarity === 'legendary') {
      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (this.rarity === 'rare') {
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw the main object
    switch (this.type) {
      case 'fruit_watermelon':
        this.drawWatermelon(ctx);
        break;
      case 'fruit_apple':
        this.drawApple(ctx);
        break;
      case 'fruit_orange':
        this.drawOrange(ctx);
        break;
      case 'fruit_banana':
        this.drawBanana(ctx);
        break;
      case 'fruit_strawberry':
        this.drawStrawberry(ctx);
        break;
      case 'bomb':
        this.drawBomb(ctx);
        break;
      case 'fireball':
        this.drawFireball(ctx);
        break;
      case 'ice_crystal':
        this.drawIceCrystal(ctx);
        break;
      case 'magic_cube':
        this.drawMagicCube(ctx);
        break;
      case 'star':
        this.drawStar(ctx);
        break;
      case 'coin':
        this.drawCoin(ctx);
        break;
      case 'energy_orb':
      default:
        this.drawEnergyOrb(ctx);
        break;
    }

    ctx.restore();
  }

  // --- Specialized Vector Renderers ---

  private drawWatermelon(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Rind (outer green)
    ctx.fillStyle = '#065f46';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Stripes (darker green)
    ctx.strokeStyle = '#022c22';
    ctx.lineWidth = 3;
    for (let i = -r + 8; i < r; i += 12) {
      ctx.beginPath();
      ctx.arc(i, 0, Math.sqrt(r * r - i * i), -Math.PI / 3, Math.PI / 3);
      ctx.stroke();
    }
    
    // Inner glow core
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
    grad.addColorStop(1, 'rgba(6, 95, 70, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawApple(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Apple lobes
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    // left lobe
    ctx.arc(-r * 0.25, 0, r * 0.8, 0, Math.PI * 2);
    // right lobe
    ctx.arc(r * 0.25, 0, r * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Stem
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.5);
    ctx.quadraticCurveTo(r * 0.2, -r * 1.0, r * 0.4, -r * 1.1);
    ctx.stroke();

    // Leaf
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.ellipse(r * 0.1, -r * 0.9, r * 0.2, r * 0.3, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawOrange(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Orange skin
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Segment separators (white lines)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.stroke();

    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 4) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle) * (r - 3), Math.sin(angle) * (r - 3));
      ctx.stroke();
    }
  }

  private drawBanana(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Crescent Yellow
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI / 4, (Math.PI * 5) / 4);
    ctx.arc(0, r * 0.3, r * 0.9, (Math.PI * 5) / 4, -Math.PI / 4, true);
    ctx.closePath();
    ctx.fill();

    // Brown tips
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(-r * 0.7, r * 0.7, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawStrawberry(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Heart shape body
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(0, r);
    ctx.bezierCurveTo(-r * 1.2, -r * 0.3, -r * 0.8, -r, 0, -r * 0.7);
    ctx.bezierCurveTo(r * 0.8, -r, r * 1.2, -r * 0.3, 0, r);
    ctx.fill();

    // Green leaves top
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(-r * 0.4, -r * 0.85);
    ctx.lineTo(-r * 0.2, -r * 0.6);
    ctx.lineTo(0, -r * 0.9);
    ctx.lineTo(r * 0.2, -r * 0.6);
    ctx.lineTo(r * 0.4, -r * 0.85);
    ctx.closePath();
    ctx.fill();

    // Yellow seeds
    ctx.fillStyle = '#fef08a';
    for (let i = -r * 0.5; i < r * 0.5; i += 8) {
      for (let j = -r * 0.3; j < r * 0.7; j += 10) {
        if (Math.abs(i) + j * 0.5 < r * 0.7) {
          ctx.fillRect(i, j, 1.5, 2.5);
        }
      }
    }
  }

  private drawBomb(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    
    // Fuse Cord
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    // Draw S curve fuse
    ctx.bezierCurveTo(r * 0.4, -r * 1.2, -r * 0.2, -r * 1.5, r * 0.5, -r * 1.7);
    ctx.stroke();

    // Sparks from fuse
    const sparkX = r * 0.5;
    const sparkY = -r * 1.7;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#fb923c';
    
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + this.fuseSparkTimer;
      const sSize = 3 + Math.sin(this.fuseSparkTimer * 2) * 1.5;
      ctx.fillRect(
        sparkX + Math.cos(angle) * 6 - sSize / 2,
        sparkY + Math.sin(angle) * 6 - sSize / 2,
        sSize,
        sSize
      );
    }

    // Bomb body
    ctx.shadowColor = '#3f3f46';
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
    grad.addColorStop(0, '#52525b');
    grad.addColorStop(0.7, '#18181b');
    grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad;
    
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Brass collar
    ctx.fillStyle = '#a16207';
    ctx.fillRect(-r * 0.3, -r * 0.95, r * 0.6, r * 0.25);
    
    // Skull or Caution icon (simple neon red cross)
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ef4444';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.35);
    ctx.lineTo(r * 0.35, r * 0.35);
    ctx.moveTo(r * 0.35, -r * 0.35);
    ctx.lineTo(-r * 0.35, r * 0.35);
    ctx.stroke();
  }

  private drawFireball(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Layered fiery circles
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.2, '#facc15'); // yellow
    grad.addColorStop(0.6, '#f97316'); // orange
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)'); // red fade
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Spiky fire flares
    ctx.fillStyle = '#ef4444';
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(angle - 0.2) * r, Math.sin(angle - 0.2) * r);
      ctx.lineTo(Math.cos(angle) * r * 1.3, Math.sin(angle) * r * 1.3);
      ctx.lineTo(Math.cos(angle + 0.2) * r, Math.sin(angle + 0.2) * r);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawIceCrystal(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Diamond shape
    ctx.fillStyle = 'rgba(6, 182, 212, 0.4)';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.7, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner details (star shapes)
    ctx.strokeStyle = '#e0f7fa';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7);
    ctx.lineTo(0, r * 0.7);
    ctx.moveTo(-r * 0.5, 0);
    ctx.lineTo(r * 0.5, 0);
    ctx.stroke();
  }

  private drawMagicCube(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Draw a rotating 3D looking wireframe cube
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(217, 70, 239, 0.15)';

    // Outer square
    ctx.beginPath();
    ctx.rect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
    ctx.fill();
    ctx.stroke();

    // Inner shifted square for 3D projection
    const offset = r * 0.35;
    ctx.beginPath();
    ctx.rect(-r * 0.6 + offset, -r * 0.6 + offset, r * 1.2, r * 1.2);
    ctx.stroke();

    // Connect corners
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.6);
    ctx.lineTo(-r * 0.6 + offset, -r * 0.6 + offset);

    ctx.moveTo(r * 0.6, -r * 0.6);
    ctx.lineTo(r * 0.6 + offset, -r * 0.6 + offset);

    ctx.moveTo(-r * 0.6, r * 0.6);
    ctx.lineTo(-r * 0.6 + offset, r * 0.6 + offset);

    ctx.moveTo(r * 0.6, r * 0.6);
    ctx.lineTo(r * 0.6 + offset, r * 0.6 + offset);
    ctx.stroke();
  }

  private drawStar(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    ctx.fillStyle = '#facc15';
    ctx.shadowColor = '#eab308';
    ctx.beginPath();
    
    // Draw a five-point star
    const spikes = 5;
    const outerRadius = r;
    const innerRadius = r * 0.45;
    let rot = (Math.PI / 2) * 3;
    const x = 0;
    const y = 0;
    const step = Math.PI / spikes;

    ctx.moveTo(x, y - outerRadius);
    for (let i = 0; i < spikes; i++) {
      let sx = x + Math.cos(rot) * outerRadius;
      let sy = y + Math.sin(rot) * outerRadius;
      ctx.lineTo(sx, sy);
      rot += step;

      sx = x + Math.cos(rot) * innerRadius;
      sy = y + Math.sin(rot) * innerRadius;
      ctx.lineTo(sx, sy);
      rot += step;
    }
    ctx.lineTo(x, y - outerRadius);
    ctx.closePath();
    ctx.fill();
  }

  private drawCoin(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Circular coin outline
    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.5, '#eab308');
    grad.addColorStop(1, '#854d0e');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner rim
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
    ctx.stroke();

    // Inner glyph (a diamond / gem shape)
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.4);
    ctx.lineTo(r * 0.3, 0);
    ctx.lineTo(0, r * 0.4);
    ctx.lineTo(-r * 0.3, 0);
    ctx.closePath();
    ctx.fill();
  }

  private drawEnergyOrb(ctx: CanvasRenderingContext2D) {
    const r = this.radius;
    // Cyber blue energy core
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.4, '#38bdf8');
    grad.addColorStop(0.8, '#0284c7');
    grad.addColorStop(1, 'rgba(2, 132, 199, 0)');
    
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

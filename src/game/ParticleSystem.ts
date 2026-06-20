import type { Particle, SlicedPiece, GameObjectType } from '../types/game';

interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  size: number;
  scale: number;
}

export class ParticleSystem {
  public particles: Particle[] = [];
  public slicedPieces: SlicedPiece[] = [];
  public floatingTexts: FloatingText[] = [];

  constructor() {}

  public update(dt: number) {
    // 1. Update general particles
    this.particles = this.particles.filter(p => {
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= p.decay * dt;
      return p.alpha > 0;
    });

    // 2. Update sliced pieces
    this.slicedPieces = this.slicedPieces.filter(piece => {
      // Piece 1 physics
      piece.vy1 += 400 * dt; // gravity
      piece.x += piece.vx1 * dt; // we use piece x,y for relative center or just update them individually
      
      // Let's make it simpler: update pieces individually or track their coordinates
      // Since they separate, it is easiest to give them their own coordinates:
      // In the types, SlicedPiece has x, y, and vx1/vy1, vx2/vy2. We can update:
      // piece.x += piece.vx1 * dt; // but we have two halves, let's track their separation.
      // A better way is to treat them as separate visual entities. Let's make SlicedPiece track:
      // piece.x1, piece.y1, piece.x2, piece.y2.
      // Let's modify our update logic so they fly apart.
      // We can update the horizontal separation and apply gravity to vertical movement.
      // Let's do that!
      piece.vy1 += 500 * dt;
      piece.vy2 += 500 * dt;
      
      // In the drawing, we will draw half 1 at (x + dx1, y + dy1) and half 2 at (x + dx2, y + dy2)
      // where dx1, dy1 are computed by integrating vx1, vy1.
      // Let's just store separation displacement:
      piece.x += piece.vx1 * dt; // center drifts
      piece.y += piece.vy1 * dt; // center falls
      
      piece.angle += piece.rotationSpeed * dt;
      piece.alpha -= piece.decay * dt;
      
      return piece.alpha > 0;
    });

    // 3. Update floating texts
    this.floatingTexts = this.floatingTexts.filter(t => {
      t.y += t.vy * dt;
      t.alpha -= 0.8 * dt;
      t.scale += 0.2 * dt;
      return t.alpha > 0;
    });
  }

  public draw(ctx: CanvasRenderingContext2D) {
    ctx.save();
    
    // Draw particles
    this.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      
      if (p.glow) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
      }
      
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw sliced pieces
    this.slicedPieces.forEach(piece => {
      ctx.save();
      ctx.globalAlpha = piece.alpha;
      ctx.shadowBlur = 8;
      ctx.shadowColor = piece.color;
      
      // We draw the two halves separating
      // Half 1 offsets: moves left/up
      ctx.save();
      // Translate to half 1 position
      // vx1/vx2 determine separation velocity
      const separation = (1.0 - piece.alpha) * 120; // grows as it decays
      
      ctx.translate(piece.x - separation, piece.y);
      ctx.rotate(piece.angle);
      this.drawHalfPiece(ctx, piece.type, piece.scale, piece.color, true);
      ctx.restore();

      // Half 2 offsets: moves right/down
      ctx.save();
      ctx.translate(piece.x + separation, piece.y);
      ctx.rotate(-piece.angle * 0.8);
      this.drawHalfPiece(ctx, piece.type, piece.scale, piece.color, false);
      ctx.restore();

      ctx.restore();
    });

    // Draw floating texts
    this.floatingTexts.forEach(t => {
      ctx.save();
      ctx.globalAlpha = t.alpha;
      ctx.fillStyle = t.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = t.color;
      ctx.font = `bold ${Math.round(t.size * t.scale)}px "Outfit", "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    });

    ctx.restore();
  }

  private drawHalfPiece(
    ctx: CanvasRenderingContext2D,
    type: GameObjectType,
    scale: number,
    color: string,
    isLeft: boolean
  ) {
    ctx.scale(scale, scale);
    
    // Draw a semi-circle representing the sliced half of the object
    const r = 30; // base size
    const startAngle = isLeft ? Math.PI / 2 : -Math.PI / 2;
    const endAngle = isLeft ? (3 * Math.PI) / 2 : Math.PI / 2;

    // Outer skin rind
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, r, startAngle, endAngle);
    ctx.closePath();
    ctx.fill();

    // Inner flesh details
    if (type === 'fruit_watermelon') {
      // Red flesh
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, r - 4, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();

      // Rind border (light green)
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, startAngle, endAngle);
      ctx.stroke();

      // Seed dots (black)
      ctx.fillStyle = '#000000';
      const dirMultiplier = isLeft ? -1 : 1;
      ctx.fillRect(dirMultiplier * 10, -8, 1.5, 2);
      ctx.fillRect(dirMultiplier * 14, 6, 1.5, 2);
      ctx.fillRect(dirMultiplier * 6, 10, 1.5, 2);
    } else if (type === 'fruit_apple') {
      // Cream-white flesh
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();

      // Seed in center
      ctx.fillStyle = '#78350f';
      const dirMultiplier = isLeft ? -1 : 1;
      ctx.beginPath();
      ctx.arc(dirMultiplier * 3, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'fruit_orange') {
      // Lighter orange flesh
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();

      // Orange segments lines
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const angles = isLeft ? [Math.PI * 0.75, Math.PI, Math.PI * 1.25] : [-Math.PI * 0.25, 0, Math.PI * 0.25];
      for (const a of angles) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
        ctx.stroke();
      }
    } else if (type === 'fruit_banana') {
      ctx.fillStyle = '#fef9c3'; // soft yellow inner
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'fruit_strawberry') {
      ctx.fillStyle = '#fecdd3'; // pink inner
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
    } else {
      // Glowing core (orbs, fireballs, items)
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.7, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r - 2, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
    }
  }

  // --- Particle Spawners ---

  public spawnJuiceSplash(x: number, y: number, color: string) {
    // 12-18 round droplets shooting outward
    const count = 12 + Math.floor(Math.random() * 6);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 250;
      this.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 3 + Math.random() * 5,
        alpha: 1.0,
        decay: 1.5 + Math.random() * 1.5,
        gravity: 400,
        glow: false
      });
    }
  }

  public spawnSparks(x: number, y: number, color: string) {
    // 15-25 glowing spark specks (for bombs/metal objects)
    const count = 15 + Math.floor(Math.random() * 10);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 150 + Math.random() * 300;
      this.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 1.5 + Math.random() * 2,
        alpha: 1.0,
        decay: 2.0 + Math.random() * 2.0,
        gravity: 200,
        glow: true
      });
    }
  }

  public spawnDashWave(x: number, y: number, color = '#ffffff') {
    // Expanding rings
    const count = 24;
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count;
      const speed = 350;
      this.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: 4,
        alpha: 0.8,
        decay: 2.5,
        gravity: 0,
        glow: true
      });
    }
  }

  public spawnFloatingText(x: number, y: number, text: string, color: string, isBig = false) {
    this.floatingTexts.push({
      id: Math.random().toString(),
      x,
      y,
      vy: -120, // Float upwards
      text,
      color,
      alpha: 1.0,
      size: isBig ? 32 : 20,
      scale: 0.8
    });
  }

  public spawnSlicePieces(
    type: GameObjectType,
    x: number,
    y: number,
    scale: number,
    color: string
  ) {
    // Spawn two halves splitting left & right
    this.slicedPieces.push({
      id: Math.random().toString(),
      type,
      x,
      y,
      vx1: -120 - Math.random() * 100, // Leftward
      vy1: -80 - Math.random() * 80,   // Slight upward arc
      vx2: 120 + Math.random() * 100,  // Rightward
      vy2: -80 - Math.random() * 80,
      angle: 0,
      rotationSpeed: (Math.random() * 6 - 3),
      scale: scale / 30, // normalize to drawHalfPiece r=30
      color,
      alpha: 1.0,
      decay: 1.2 // fade out in ~0.8s
    });
  }

  public clear() {
    this.particles = [];
    this.slicedPieces = [];
    this.floatingTexts = [];
  }
}

import type { BladeTrailPoint } from '../types/game';
import { GameObject } from './GameObject';
import type { GestureType } from '../types/tracking';

export class Blade {
  public points: BladeTrailPoint[] = [];
  private maxAge = 180; // ms to keep trail points
  private minDistance = 2; // minimum pixels moved to add a new point
  
  // Custom trail options
  public color = '#06b6d4'; // neon cyan
  public width = 8; // pixels

  constructor() {}

  public addPoint(x: number, y: number) {
    const now = performance.now();
    
    // If we have existing points, check minimum distance to prevent redundancy
    if (this.points.length > 0) {
      const last = this.points[this.points.length - 1];
      const dist = Math.hypot(x - last.x, y - last.y);
      if (dist < this.minDistance) return;
    }

    this.points.push({ x, y, time: now });
    this.cleanOldPoints(now);
  }

  public cleanOldPoints(now: number = performance.now()) {
    const threshold = now - this.maxAge;
    this.points = this.points.filter(pt => pt.time >= threshold);
  }

  public clear() {
    this.points = [];
  }

  public checkSlice(obj: GameObject): boolean {
    if (this.points.length < 2 || obj.state !== 'active') return false;

    // Check intersection with the last 4 segments of the trail to capture rapid sweeps
    const segmentsToCheck = Math.min(this.points.length - 1, 4);
    
    for (let i = this.points.length - 1; i > this.points.length - 1 - segmentsToCheck; i--) {
      const p1 = this.points[i];
      const p2 = this.points[i - 1];
      
      if (!p1 || !p2) continue;

      if (this.lineIntersectsCircle(p2.x, p2.y, p1.x, p1.y, obj.x, obj.y, obj.radius)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Helper: Segment-to-Circle Intersection Math
   * Projects circle center onto the segment, clamps it, and checks distance.
   */
  private lineIntersectsCircle(
    x1: number, y1: number,
    x2: number, y2: number,
    cx: number, cy: number,
    r: number
  ): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;

    if (lenSq === 0) {
      return Math.hypot(cx - x1, cy - y1) <= r;
    }

    // Projection factor t
    const t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    const clampedT = Math.max(0, Math.min(1, t));

    // Closest point on the segment
    const closestX = x1 + clampedT * dx;
    const closestY = y1 + clampedT * dy;

    const dist = Math.hypot(cx - closestX, cy - closestY);
    return dist <= r;
  }

  public draw(ctx: CanvasRenderingContext2D, activeGesture: GestureType) {
    if (this.points.length < 2) return;

    this.cleanOldPoints();

    // Adjust theme based on gesture
    let trailColor = '#06b6d4'; // default cyan
    let trailGlow = '#0891b2';
    let trailWidth = 8;
    let isDoubleTrail = false;
    let hasShield = false;

    switch (activeGesture) {
      case 'pinch':
        trailColor = '#f43f5e'; // power rose
        trailGlow = '#e11d48';
        trailWidth = 16; // extra thick!
        break;
      case 'closed_fist':
        trailColor = '#3b82f6'; // shield blue
        trailGlow = '#1d4ed8';
        trailWidth = 6;
        hasShield = true;
        break;
      case 'victory':
        trailColor = '#eab308'; // combo gold
        trailGlow = '#ca8a04';
        trailWidth = 5;
        isDoubleTrail = true; // dual rails
        break;
      case 'open_palm':
        trailColor = '#a855f7'; // slow purple
        trailGlow = '#7e22ce';
        trailWidth = 9;
        break;
      case 'rock':
        trailColor = '#ec4899'; // shockwave pink
        trailGlow = '#be185d';
        trailWidth = 10;
        break;
      case 'ok':
        trailColor = '#10b981'; // spark green
        trailGlow = '#047857';
        trailWidth = 7;
        break;
      default:
        // standard blade (purple/cyan mix)
        trailColor = '#06b6d4';
        trailGlow = '#a855f7';
        trailWidth = 8;
        break;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw Shield bubble if activated
    if (hasShield) {
      const head = this.points[this.points.length - 1];
      ctx.shadowBlur = 20;
      ctx.shadowColor = 'rgba(59, 130, 246, 0.8)';
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
      ctx.fillStyle = 'rgba(59, 130, 246, 0.05)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 65, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fill();
      
      // Draw grid ring lines inside shield
      ctx.strokeStyle = 'rgba(59, 130, 246, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 45, 0, Math.PI * 2);
      ctx.arc(head.x, head.y, 25, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isDoubleTrail) {
      // Draw two offset parallel trails
      this.drawSinglePath(ctx, this.points, trailColor, trailGlow, trailWidth, -6, -6);
      this.drawSinglePath(ctx, this.points, trailColor, trailGlow, trailWidth, 6, 6);
    } else {
      this.drawSinglePath(ctx, this.points, trailColor, trailGlow, trailWidth, 0, 0);
    }

    ctx.restore();
  }

  private drawSinglePath(
    ctx: CanvasRenderingContext2D,
    points: BladeTrailPoint[],
    color: string,
    glow: string,
    width: number,
    offsetX: number,
    offsetY: number
  ) {
    // Draw outer glow path
    ctx.shadowBlur = 12;
    ctx.shadowColor = glow;
    
    // Draw tapering stroke by drawing multiple overlapping lines with decreasing thickness
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1];
      const p2 = points[i];
      
      // Calculate fraction of trail age (newer points are thicker, older fade out)
      const agePct = i / points.length; // 0 (oldest) to 1 (newest)
      
      ctx.lineWidth = width * agePct;
      ctx.strokeStyle = color;
      ctx.globalAlpha = agePct;

      ctx.beginPath();
      ctx.moveTo(p1.x + offsetX, p1.y + offsetY);
      ctx.lineTo(p2.x + offsetX, p2.y + offsetY);
      ctx.stroke();
    }
    
    // Draw white sharp core line in the center of the trail
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff';
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1];
      const p2 = points[i];
      const agePct = i / points.length;
      
      ctx.lineWidth = (width / 3.5) * agePct;
      ctx.globalAlpha = agePct * 0.8;

      ctx.beginPath();
      ctx.moveTo(p1.x + offsetX, p1.y + offsetY);
      ctx.lineTo(p2.x + offsetX, p2.y + offsetY);
      ctx.stroke();
    }
    
    ctx.globalAlpha = 1.0;
  }
}

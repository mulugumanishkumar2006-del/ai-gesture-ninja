import type { HandLandmarks } from '../types/tracking';

export class MotionSmoother {
  private previousLandmarks: HandLandmarks | null = null;
  private alpha: number;

  constructor(alpha: number = 0.4) {
    this.alpha = alpha;
  }

  public setSmoothingFactor(alpha: number) {
    this.alpha = Math.max(0.01, Math.min(1, alpha));
  }

  public smooth(current: HandLandmarks | null): HandLandmarks | null {
    if (!current) {
      this.previousLandmarks = null;
      return null;
    }

    // If there were no previous landmarks (e.g. hand just appeared),
    // skip smoothing for the first frame to avoid a slide-in effect
    if (!this.previousLandmarks || this.previousLandmarks.length !== current.length) {
      this.previousLandmarks = current.map(item => ({ ...item }));
      return current;
    }

    const smoothed: HandLandmarks = current.map((landmark, idx) => {
      const prev = this.previousLandmarks![idx];
      return {
        x: this.alpha * landmark.x + (1 - this.alpha) * prev.x,
        y: this.alpha * landmark.y + (1 - this.alpha) * prev.y,
        z: this.alpha * landmark.z + (1 - this.alpha) * prev.z,
      };
    });

    this.previousLandmarks = smoothed.map(item => ({ ...item }));
    return smoothed;
  }

  public reset() {
    this.previousLandmarks = null;
  }
}

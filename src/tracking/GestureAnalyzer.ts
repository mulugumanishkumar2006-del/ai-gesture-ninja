import type { HandLandmarks, GestureType, TrackerConfig } from '../types/tracking';

interface HistoryPoint {
  x: number;
  y: number;
  time: number;
}

export class GestureAnalyzer {
  private config: TrackerConfig;
  
  // Buffers for dynamic gesture tracking
  private indexTipHistory: HistoryPoint[] = [];
  private lastSwipeTime = 0;
  private lastCircleTime = 0;
  private swipeCooldown = 800; // ms
  private circleCooldown = 1000; // ms

  constructor(config: Partial<TrackerConfig> = {}) {
    this.config = {
      confidenceThreshold: 0.5,
      smoothingFactor: 0.35,
      pinchThreshold: 0.035, // Normalized distance
      okThreshold: 0.035,
      swipeMinVelocity: 0.6,  // Normalized coordinates per second
      swipeTimeWindow: 250,   // ms
      circleThreshold: 0.8,
      holdMaxVelocity: 0.06,
      holdDuration: 400,
      isTrackerEnabled: true,
      ...config,
    };
  }

  public analyze(landmarks: HandLandmarks | null): GestureType {
    if (!landmarks || landmarks.length < 21) {
      this.indexTipHistory = [];
      return 'none';
    }

    const now = performance.now();
    const indexTip = landmarks[8];
    
    // Add point to history
    this.indexTipHistory.push({ x: indexTip.x, y: indexTip.y, time: now });
    
    // Keep history window to around 500ms
    const windowLimit = now - 500;
    this.indexTipHistory = this.indexTipHistory.filter(pt => pt.time > windowLimit);

    // 1. Check for dynamic gestures first (Swipe and Circle)
    const dynamicGesture = this.detectDynamicGestures(now);
    if (dynamicGesture !== 'none') {
      return dynamicGesture;
    }

    // 2. Fallback to static posture analysis
    return this.detectStaticPosture(landmarks, now);
  }

  private detectStaticPosture(landmarks: HandLandmarks, now: number): GestureType {
    const wrist = landmarks[0];

    // Helper: 3D distance
    const dist3D = (a: any, b: any) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    
    // Calculate if finger is extended
    // A finger is extended if the distance from wrist to tip is greater than wrist to PIP
    const isExtended = (tipIdx: number, pipIdx: number) => {
      const dTip = dist3D(landmarks[tipIdx], wrist);
      const dPip = dist3D(landmarks[pipIdx], wrist);
      return dTip > dPip;
    };

    const isIndexExtended = isExtended(8, 6);
    const isMiddleExtended = isExtended(12, 10);
    const isRingExtended = isExtended(16, 14);
    const isPinkyExtended = isExtended(20, 18);

    // Thumb extension: check distance from thumb tip to index MCP (5) vs thumb IP (2) to index MCP (5)
    const dThumbTipMcp = dist3D(landmarks[4], landmarks[5]);
    const dThumbIpMcp = dist3D(landmarks[2], landmarks[5]);
    const isThumbExtended = dThumbTipMcp > dThumbIpMcp * 1.15;

    // Distances between thumb tip and other finger tips
    const dThumbIndex = dist3D(landmarks[4], landmarks[8]);

    // OK Sign check: thumb tip touching index tip, other fingers extended
    const isPinchIndex = dThumbIndex < this.config.pinchThreshold;
    const isOkSign = isPinchIndex && isMiddleExtended && isRingExtended && isPinkyExtended;

    if (isOkSign) return 'ok';

    // Pinch check: thumb and index tip close, other fingers NOT fully extended/curled in
    if (isPinchIndex && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'pinch';
    }

    // Closed Fist: all fingers curled
    if (!isThumbExtended && !isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'closed_fist';
    }

    // Open Palm: all fingers extended
    if (isThumbExtended && isIndexExtended && isMiddleExtended && isRingExtended && isPinkyExtended) {
      return 'open_palm';
    }

    // Thumbs Up / Down: thumb extended, all other fingers curled
    if (isThumbExtended && !isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      const thumbTipY = landmarks[4].y;
      const thumbIpY = landmarks[2].y;
      
      // Y-axis decreases going upwards in MediaPipe
      if (thumbTipY < thumbIpY - 0.03) {
        return 'thumbs_up';
      } else if (thumbTipY > thumbIpY + 0.03) {
        return 'thumbs_down';
      }
    }

    // Victory: Index and Middle extended, Ring and Pinky curled
    if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      return 'victory';
    }

    // Rock Sign: Index and Pinky extended, Middle and Ring curled
    if (isIndexExtended && isPinkyExtended && !isMiddleExtended && !isRingExtended) {
      return 'rock';
    }

    // Pointing: only Index extended
    if (isIndexExtended && !isMiddleExtended && !isRingExtended && !isPinkyExtended) {
      // Check if holding position
      if (this.detectHold(now)) {
        return 'hold';
      }
      
      // Check speed of index tip
      const speed = this.calculateInstantaneousSpeed();
      if (speed > 0.6) {
        return 'fast_move';
      } else if (speed < 0.05) {
        return 'slow_move';
      }
      
      return 'pointing';
    }

    return 'none';
  }

  private detectDynamicGestures(now: number): GestureType {
    if (this.indexTipHistory.length < 5) return 'none';

    // 1. Detect Swipe (Fast rapid motion in one direction)
    if (now - this.lastSwipeTime > this.swipeCooldown) {
      // Look back 150-200ms
      const lookbackTime = now - this.config.swipeTimeWindow;
      const eligiblePoints = this.indexTipHistory.filter(pt => pt.time >= lookbackTime);
      
      if (eligiblePoints.length >= 4) {
        const startPt = eligiblePoints[0];
        const endPt = eligiblePoints[eligiblePoints.length - 1];
        const dt = (endPt.time - startPt.time) / 1000; // seconds

        if (dt > 0.05) {
          const dx = endPt.x - startPt.x;
          const dy = endPt.y - startPt.y;
          
          const vx = dx / dt;
          const vy = dy / dt;
          
          const speedX = Math.abs(vx);
          const speedY = Math.abs(vy);
          
          const minSpeed = this.config.swipeMinVelocity;
          
          if (speedX > minSpeed || speedY > minSpeed) {
            this.lastSwipeTime = now;
            
            if (speedX > speedY) {
              // Horizontal swipe
              // Remember: since camera is mirrored, right side movement is positive
              return vx > 0 ? 'swipe_right' : 'swipe_left';
            } else {
              // Vertical swipe
              // Y decreases going up
              return vy > 0 ? 'swipe_down' : 'swipe_up';
            }
          }
        }
      }
    }

    // 2. Detect Circle (Circular motion of index tip)
    if (now - this.lastCircleTime > this.circleCooldown && this.indexTipHistory.length >= 15) {
      const history = this.indexTipHistory;
      const start = history[0];
      const end = history[history.length - 1];
      const distStartEnd = Math.hypot(end.x - start.x, end.y - start.y);

      // Bounding box of trajectory
      let minX = 1, maxX = 0, minY = 1, maxY = 0;
      for (const pt of history) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
      }
      
      const width = maxX - minX;
      const height = maxY - minY;
      
      // Must be of a reasonable size and aspect ratio
      if (width > 0.08 && height > 0.08 && width / height > 0.5 && width / height < 2.0) {
        // Start and end points must close the loop (be near each other)
        if (distStartEnd < Math.max(width, height) * 0.4) {
          // Bounding box center
          const cx = minX + width / 2;
          const cy = minY + height / 2;
          
          // Calculate distance from center to all points (radii)
          const radii = history.map(pt => Math.hypot(pt.x - cx, pt.y - cy));
          const avgRadius = radii.reduce((sum, r) => sum + r, 0) / radii.length;
          
          // Calculate standard deviation of radii (low deviation means circular shape)
          const variance = radii.reduce((sum, r) => sum + Math.pow(r - avgRadius, 2), 0) / radii.length;
          const stdDev = Math.sqrt(variance);
          
          // Circle if standard deviation is low relative to average radius
          if (stdDev / avgRadius < 0.22) {
            this.lastCircleTime = now;
            return 'circle';
          }
        }
      }
    }

    return 'none';
  }

  private detectHold(now: number): boolean {
    const lookbackTime = now - this.config.holdDuration;
    const eligiblePoints = this.indexTipHistory.filter(pt => pt.time >= lookbackTime);
    
    // Must have at least 150ms of data
    if (eligiblePoints.length < 5 || (now - eligiblePoints[0].time) < this.config.holdDuration * 0.8) {
      return false;
    }

    // Find bounding box during the hold period
    let minX = 1, maxX = 0, minY = 1, maxY = 0;
    for (const pt of eligiblePoints) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }

    // Bounding box size (max distance moved)
    const maxDisplacement = Math.hypot(maxX - minX, maxY - minY);
    
    // Hand is holding if it hasn't drifted outside the small speed threshold
    return maxDisplacement < this.config.holdMaxVelocity;
  }

  private calculateInstantaneousSpeed(): number {
    if (this.indexTipHistory.length < 2) return 0;
    const end = this.indexTipHistory[this.indexTipHistory.length - 1];
    const prev = this.indexTipHistory[this.indexTipHistory.length - 2];
    const dt = (end.time - prev.time) / 1000;
    if (dt <= 0) return 0;
    
    const dist = Math.hypot(end.x - prev.x, end.y - prev.y);
    return dist / dt; // normalized width/sec
  }
}

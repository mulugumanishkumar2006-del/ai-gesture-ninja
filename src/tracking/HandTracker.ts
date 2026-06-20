import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { HandLandmarkerResult } from '@mediapipe/tasks-vision';
import type { HandLandmarks, TrackerConfig } from '../types/tracking';
import { MotionSmoother } from './MotionSmoother';

type TrackingCallback = (
  landmarks: HandLandmarks | null,
  handType: 'Left' | 'Right' | 'Unknown',
  confidence: number,
  fps: number
) => void;

export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private isInitializing = false;
  private isRunning = false;
  private activeVideoElement: HTMLVideoElement | null = null;
  private animationFrameId: number | null = null;
  private motionSmoother: MotionSmoother;
  private config: TrackerConfig;
  
  // Callback for listeners
  private onResultsCallback: TrackingCallback | null = null;

  // FPS tracking
  private lastFrameTime = 0;
  private fpsHistory: number[] = [];
  private currentFps = 0;

  constructor(
    config: Partial<TrackerConfig> = {},
    onResults?: TrackingCallback
  ) {
    this.config = {
      confidenceThreshold: 0.5,
      smoothingFactor: 0.35,
      pinchThreshold: 0.03,
      okThreshold: 0.03,
      swipeMinVelocity: 0.8,
      swipeTimeWindow: 200,
      circleThreshold: 0.8,
      holdMaxVelocity: 0.05,
      holdDuration: 500,
      isTrackerEnabled: true,
      ...config,
    };
    
    this.motionSmoother = new MotionSmoother(this.config.smoothingFactor);
    if (onResults) this.onResultsCallback = onResults;
  }

  public setOnResults(callback: TrackingCallback) {
    this.onResultsCallback = callback;
  }

  public setSmoothingFactor(alpha: number) {
    this.config.smoothingFactor = alpha;
    this.motionSmoother.setSmoothingFactor(alpha);
  }

  public setConfidenceThreshold(threshold: number) {
    this.config.confidenceThreshold = threshold;
    if (this.landmarker) {
      this.landmarker.setOptions({
        minHandDetectionConfidence: threshold,
        minHandPresenceConfidence: threshold,
      });
    }
  }

  public async initialize(): Promise<void> {
    if (this.landmarker) return;
    if (this.isInitializing) {
      // Wait for existing initialization to finish
      return new Promise<void>((resolve) => {
        const check = setInterval(() => {
          if (this.landmarker) {
            clearInterval(check);
            resolve();
          }
        }, 100);
      });
    }

    this.isInitializing = true;
    try {
      // Load FilesetResolver from jsDelivr CDN
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
      );

      // Create landmarker instance
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: '/hand_landmarker.task',
          delegate: 'GPU'
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: this.config.confidenceThreshold,
        minHandPresenceConfidence: this.config.confidenceThreshold,
        minTrackingConfidence: this.config.confidenceThreshold,
      });

      console.log('MediaPipe Hand Landmarker initialized successfully.');
    } catch (error) {
      console.error('Failed to initialize Hand Landmarker:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  public start(videoElement: HTMLVideoElement): void {
    if (this.isRunning) return;
    
    this.activeVideoElement = videoElement;
    this.isRunning = true;
    this.motionSmoother.reset();
    this.lastFrameTime = performance.now();
    this.fpsHistory = [];
    
    this.runLoop();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.activeVideoElement = null;
    this.motionSmoother.reset();
  }

  private runLoop = (): void => {
    if (!this.isRunning || !this.activeVideoElement || !this.landmarker) return;

    const video = this.activeVideoElement;
    
    // Check if video frame is ready
    if (video.readyState >= 2) {
      const now = performance.now();
      
      // Calculate FPS
      const frameDelta = now - this.lastFrameTime;
      this.lastFrameTime = now;
      
      if (frameDelta > 0) {
        const instantFps = 1000 / frameDelta;
        this.fpsHistory.push(instantFps);
        if (this.fpsHistory.length > 30) this.fpsHistory.shift();
        this.currentFps = Math.round(
          this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length
        );
      }

      try {
        // Run detection for the current video timestamp
        const result: HandLandmarkerResult = this.landmarker.detectForVideo(video, now);
        this.processDetectionResult(result);
      } catch (error) {
        console.error('Error during hand detection loop:', error);
      }
    }

    this.animationFrameId = requestAnimationFrame(this.runLoop);
  };

  private processDetectionResult(result: HandLandmarkerResult): void {
    if (!this.onResultsCallback) return;

    const hasHand = result.landmarks && result.landmarks.length > 0;
    
    if (!hasHand) {
      this.motionSmoother.reset();
      this.onResultsCallback(null, 'Unknown', 0, this.currentFps);
      return;
    }

    // Process the first hand detected (numHands: 1)
    const rawLandmarks = result.landmarks[0];
    const handedness = result.handedness[0];
    
    const smoothed = this.motionSmoother.smooth(rawLandmarks);
    
    let handType: 'Left' | 'Right' | 'Unknown' = 'Unknown';
    if (handedness) {
      // MediaPipe coordinates are opposite to screen mirrored views, 
      // but usually the label is "Left" or "Right".
      handType = handedness[0].categoryName as 'Left' | 'Right';
    }

    const confidence = handedness ? handedness[0].score : 0.8;
    this.onResultsCallback(smoothed, handType, confidence, this.currentFps);
  }

  public async destroy(): Promise<void> {
    this.stop();
    if (this.landmarker) {
      await this.landmarker.close();
      this.landmarker = null;
    }
  }
}

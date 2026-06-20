export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export type HandLandmarks = Landmark[];

export type GestureType =
  | 'none'
  | 'open_palm'      // Slow motion
  | 'closed_fist'     // Shield
  | 'thumbs_up'       // Heal
  | 'thumbs_down'     // Skip hazard
  | 'victory'         // Double multiplier (combo)
  | 'pointing'        // Standard slice / targeting
  | 'pinch'           // Power mode blade
  | 'rock'            // Special shockwave
  | 'ok'              // Spark shower
  | 'swipe_left'      // Dash Left
  | 'swipe_right'     // Dash Right
  | 'swipe_up'        // Dash Up
  | 'swipe_down'      // Dash Down
  | 'circle'          // Tornado vacuum
  | 'hold'            // Energy charge
  | 'fast_move'       // Extended trail
  | 'slow_move';      // Concentrated blade

export interface TrackingData {
  landmarks: HandLandmarks | null;
  gesture: GestureType;
  confidence: number;
  fps: number;
  handPresent: boolean;
  handType: 'Left' | 'Right' | 'Unknown';
}

export interface TrackerConfig {
  confidenceThreshold: number; // minimum tracking confidence
  smoothingFactor: number;      // Exponential Moving Average alpha (0 to 1, higher = less lag but more jitter)
  pinchThreshold: number;       // distance threshold for pinch detection
  okThreshold: number;          // distance threshold for OK detection
  swipeMinVelocity: number;     // min velocity for swipe detection
  swipeTimeWindow: number;      // window (ms) for swipe detection
  circleThreshold: number;      // percentage circle completion
  holdMaxVelocity: number;      // max velocity to be considered 'holding'
  holdDuration: number;         // ms to trigger hold gesture
  isTrackerEnabled: boolean;
}

export class AudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  // Options
  private sfxVolume = 0.5;
  private musicVolume = 0.3;
  private isMuted = false;

  // Music sequencer state
  private musicIntervalId: any = null;
  private bpm = 120;
  private currentBeat = 0;
  private scale = [130.81, 146.83, 164.81, 196.00, 220.00, 261.63]; // C3, D3, E3, G3, A3, C4 (Pentatonic minor/major feel)
  private bassPattern = [0, 0, 3, 3, 4, 4, 2, 2, 0, 0, 3, 3, 5, 5, 4, 4]; // pattern indexes
  private isMusicPlaying = false;

  constructor() {
    // AudioContext will be initialized on first user interaction due to browser autoplay policies
  }

  public init() {
    if (this.ctx) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 1, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);
      
      console.log('Audio Service initialized successfully.');
    } catch (e) {
      console.error('Web Audio API is not supported in this browser:', e);
    }
  }

  private ensureCtx() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(mute ? 0 : 1, this.ctx.currentTime);
    }
  }

  public setSfxVolume(volume: number) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  public setMusicVolume(volume: number) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
  }

  public setBpm(bpm: number) {
    this.bpm = Math.max(80, Math.min(200, bpm));
  }

  // --- Sound Effects Synthesis ---

  public playClick() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  public playSwoosh() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.4, this.ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.16);
  }

  public playSlice() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const noise = this.createNoiseNode();
    const gainOsc = this.ctx.createGain();
    const gainNoise = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (noise) {
      noise.connect(filter);
      filter.connect(gainNoise);
      gainNoise.connect(this.sfxGain);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2500, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.12);
      filter.Q.setValueAtTime(3, this.ctx.currentTime);

      gainNoise.gain.setValueAtTime(0.35, this.ctx.currentTime);
      gainNoise.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
      
      noise.start();
      noise.stop(this.ctx.currentTime + 0.13);
    }

    osc.connect(gainOsc);
    gainOsc.connect(this.sfxGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1800, this.ctx.currentTime + 0.1);

    gainOsc.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gainOsc.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.11);
  }

  public playExplosion() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const noise = this.createNoiseNode();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (!noise) return;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.8);
    filter.Q.setValueAtTime(5, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.9);

    // Deep sub drop
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.connect(subGain);
    subGain.connect(this.sfxGain);

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(80, this.ctx.currentTime);
    subOsc.frequency.linearRampToValueAtTime(30, this.ctx.currentTime + 0.6);

    subGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    subGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.6);

    noise.start();
    noise.stop(this.ctx.currentTime + 0.9);
    subOsc.start();
    subOsc.stop(this.ctx.currentTime + 0.61);
  }

  public playCombo(count: number) {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sine';
    // Pitch goes up with combo size!
    const baseFreq = 523.25; // C5
    const multiplier = 1 + (count - 1) * 0.125;
    
    osc.frequency.setValueAtTime(baseFreq * multiplier, this.ctx.currentTime);
    osc.frequency.setValueAtTime(baseFreq * multiplier * 1.5, this.ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.21);
  }

  public playPowerUp() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99]; // C major chord

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.type = 'sawtooth';
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1000, now + idx * 0.06);
      
      osc.disconnect(gain);
      osc.connect(filter);
      filter.connect(gain);

      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.0, now);
      gain.gain.setValueAtTime(0.15, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.06 + 0.3);

      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.31);
    });
  }

  public playHeal() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    // Chime harp effect
    const notes = [587.33, 659.25, 783.99, 880.00, 1046.50]; // Pentatonic scale

    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0, now);
      gain.gain.setValueAtTime(0.18, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.08 + 0.4);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.41);
    });
  }

  public playShieldActivate() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(220, this.ctx.currentTime + 0.4);

    filter.type = 'peaking';
    filter.frequency.setValueAtTime(300, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1500, this.ctx.currentTime + 0.4);
    filter.Q.setValueAtTime(8, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.01, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.3, this.ctx.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.45);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.46);
  }

  public playShieldHit() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.2);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.21);
  }

  public playGameOver() {
    this.ensureCtx();
    if (!this.ctx || !this.sfxGain) return;

    const now = this.ctx.currentTime;
    
    // Low detuned falling synthesizer chord
    const freqs = [110, 137.5, 165]; // A minor chord notes
    
    freqs.forEach((freq) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.6, now + 1.5);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.05, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);

      osc.start();
      osc.stop(now + 1.55);
    });
  }

  // --- Background Music Sequencer ---

  public startMusic() {
    this.ensureCtx();
    if (this.isMusicPlaying) return;
    this.isMusicPlaying = true;

    this.currentBeat = 0;
    
    const playSequencerStep = () => {
      if (!this.isMusicPlaying || !this.ctx || !this.musicGain) return;
      
      const time = this.ctx.currentTime;
      
      // Kick drum on beats 0, 4, 8, 12 (quarters)
      if (this.currentBeat % 4 === 0) {
        this.synthKick(time);
      }
      
      // Hi-hat on offbeats 2, 6, 10, 14
      if (this.currentBeat % 4 === 2) {
        this.synthHihat(time);
      }
      
      // Synth bassline on every eighth note
      this.synthBass(this.currentBeat, time);

      this.currentBeat = (this.currentBeat + 1) % 16;
      
      // Dynamic tempo adjust
      const stepInterval = 60000 / this.bpm / 2;
      this.musicIntervalId = setTimeout(playSequencerStep, stepInterval);
    };

    playSequencerStep();
  }

  public stopMusic() {
    this.isMusicPlaying = false;
    if (this.musicIntervalId) {
      clearTimeout(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }

  private synthKick(time: number) {
    if (!this.ctx || !this.musicGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.connect(gain);
    gain.connect(this.musicGain);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.12);

    gain.gain.setValueAtTime(0.45, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.12);

    osc.start(time);
    osc.stop(time + 0.13);
  }

  private synthHihat(time: number) {
    if (!this.ctx || !this.musicGain) return;

    const noise = this.createNoiseNode();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    if (!noise) return;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7000, time);

    gain.gain.setValueAtTime(0.05, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

    noise.start(time);
    noise.stop(time + 0.06);
  }

  private synthBass(step: number, time: number) {
    if (!this.ctx || !this.musicGain) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.type = 'triangle';
    
    const noteIdx = this.bassPattern[step];
    const freq = this.scale[noteIdx];
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(300, time);
    
    // Add cool acid accent on beat 8/12
    if (step === 8 || step === 12) {
      filter.frequency.exponentialRampToValueAtTime(900, time + 0.05);
      gain.gain.setValueAtTime(0.25, time);
    } else {
      gain.gain.setValueAtTime(0.18, time);
    }

    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

    osc.start(time);
    osc.stop(time + 0.19);
  }

  // --- Helper: Noise generator ---

  private createNoiseNode(): AudioBufferSourceNode | null {
    if (!this.ctx) return null;

    const bufferSize = this.ctx.sampleRate * 2; // 2 seconds of noise
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    return source;
  }
}

// Global Singleton Instance
export const audioService = new AudioService();
export default audioService;

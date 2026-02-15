// Sound Manager for Arcade Games using Web Audio API
// No external assets required, ensuring 100% uptime and no 404 errors.

class SoundManager {
    private ctx: AudioContext | null = null;
    private masterGain: GainNode | null = null;
    private initialized: boolean = false;
  
    constructor() {
      // AudioContext must be created after user interaction in some browsers
    }
  
    init() {
      if (this.initialized) return;
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        this.ctx = new AudioContextClass();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3; // Master volume
        this.masterGain.connect(this.ctx.destination);
        this.initialized = true;
      } catch (e) {
        console.error("Web Audio API not supported", e);
      }
    }
  
    // Helper to create oscillator
    private playTone(freq: number, type: OscillatorType, duration: number, startTime: number = 0, vol: number = 1) {
      if (!this.ctx || !this.masterGain) this.init();
      if (!this.ctx || !this.masterGain) return;
  
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
  
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);
      
      gain.gain.setValueAtTime(vol, this.ctx.currentTime + startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + startTime + duration);
  
      osc.connect(gain);
      gain.connect(this.masterGain);
  
      osc.start(this.ctx.currentTime + startTime);
      osc.stop(this.ctx.currentTime + startTime + duration);
    }
  
    // --- Specific Game Sounds ---
  
    // UI
    playClick() {
      this.playTone(800, 'sine', 0.1, 0, 0.5);
    }
  
    playError() {
        this.playTone(150, 'sawtooth', 0.3, 0, 0.5);
        this.playTone(100, 'sawtooth', 0.3, 0.1, 0.5);
    }
  
    // Platformer
    playJump() {
      if (!this.ctx || !this.masterGain) this.init();
      if (!this.ctx || !this.masterGain) return;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(600, this.ctx.currentTime + 0.1); // Slide up
      
      gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
      
      osc.connect(gain);
      gain.connect(this.masterGain);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.1);
    }
  
    playCoin() {
      this.playTone(1200, 'sine', 0.1, 0, 0.4);
      this.playTone(1600, 'sine', 0.2, 0.05, 0.4); // Ding-ding
    }
  
    playDie() {
        if (!this.ctx || !this.masterGain) this.init();
        if (!this.ctx || !this.masterGain) return;

        // Noise buffer for crash
        const bufferSize = this.ctx.sampleRate * 0.5; // 0.5 sec
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const gain = this.ctx.createGain();
        
        // Lowpass filter to make it sound like a thud/explosion
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1000;

        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        noise.start();
    }
  
    // PacCrypto
    playWaka() {
      // Very short tone, called repeatedly
      this.playTone(300, 'triangle', 0.1, 0, 0.2);
    }
    
    playEatGhost() {
        this.playTone(800, 'sawtooth', 0.1, 0, 0.5);
        this.playTone(1200, 'sawtooth', 0.2, 0.05, 0.5);
    }
  
    // BubbleCrypto
    playShoot() {
        if (!this.ctx || !this.masterGain) this.init();
        if (!this.ctx || !this.masterGain) return;
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.2); // Peww
        
        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
        
        osc.connect(gain);
        gain.connect(this.masterGain);
        
        osc.start();
        osc.stop(this.ctx.currentTime + 0.2);
    }
    
    playPop() {
        this.playTone(500, 'sine', 0.05, 0, 0.5);
    }
  
    // CandyCrypto
    playSwap() {
        this.playTone(400, 'sine', 0.1, 0, 0.3);
    }
    
    playMatch() {
        this.playTone(600, 'sine', 0.1, 0, 0.4);
        this.playTone(800, 'sine', 0.1, 0.1, 0.4);
        this.playTone(1000, 'sine', 0.2, 0.2, 0.4); // Ascending triad
    }

    // Generic
    playWin() {
        this.playTone(523.25, 'square', 0.2, 0); // C5
        this.playTone(659.25, 'square', 0.2, 0.2); // E5
        this.playTone(783.99, 'square', 0.2, 0.4); // G5
        this.playTone(1046.50, 'square', 0.6, 0.6); // C6
    }

    playGameOver() {
        this.playTone(300, 'sawtooth', 0.3, 0);
        this.playTone(250, 'sawtooth', 0.3, 0.3);
        this.playTone(200, 'sawtooth', 0.3, 0.6);
        this.playTone(150, 'sawtooth', 0.8, 0.9);
    }

    // Emergency Stop
    stopAll() {
        if (this.ctx) {
            this.ctx.suspend().then(() => {
                // Resume immediately if needed later, but this kills current sounds
                if (this.ctx) this.ctx.resume(); 
            });
        }
    }
  }
  
  export const soundManager = new SoundManager();

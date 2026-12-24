class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + Math.min(0.015, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  private playNoise(duration: number, volume = 0.08, filterFreq = 1200, q = 1, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.setValueAtTime(q, t);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + duration + 0.02);
  }

  public click() {
    this.playTone(540, 680, 0.055, 'triangle', 0.09);
  }

  public error() {
    this.playTone(210, 150, 0.14, 'sawtooth', 0.07);
    this.playTone(170, 130, 0.12, 'sawtooth', 0.06, 0.09);
  }

  public water() {
    this.playNoise(0.18, 0.09, 900, 1.4);
    this.playTone(420, 920, 0.11, 'sine', 0.06, 0.02);
    this.playTone(620, 1180, 0.09, 'sine', 0.05, 0.07);
  }

  public refillWell() {
    this.playTone(260, 420, 0.12, 'triangle', 0.1);
    this.playNoise(0.28, 0.11, 750, 1.1, 0.08);
    this.playTone(520, 780, 0.15, 'sine', 0.09, 0.18);
  }

  public pickup() {
    this.playTone(560, 980, 0.08, 'sine', 0.11);
    this.playTone(880, 1180, 0.07, 'triangle', 0.07, 0.04);
  }

  public coin(big = false) {
    if (big) {
      const notes = [659, 784, 988, 1318, 1568];
      notes.forEach((n, i) => {
        this.playTone(n, n * 1.01, 0.18, 'triangle', 0.11, i * 0.06);
      });
    } else {
      this.playTone(988, 1020, 0.09, 'sine', 0.1);
      this.playTone(1319, 1350, 0.18, 'sine', 0.09, 0.06);
    }
  }

  public buy() {
    this.playTone(440, 554, 0.08, 'triangle', 0.11);
    this.playTone(659, 880, 0.12, 'triangle', 0.11, 0.07);
  }

  public animalProduce(type: 'chicken' | 'pig' | 'cow' | 'ostrich') {
    switch (type) {
      case 'chicken':
        this.playTone(760, 980, 0.06, 'square', 0.035);
        this.playTone(940, 620, 0.08, 'square', 0.03, 0.06);
        break;
      case 'pig':
        this.playTone(185, 290, 0.11, 'sawtooth', 0.055);
        this.playTone(230, 165, 0.1, 'sawtooth', 0.05, 0.09);
        break;
      case 'cow':
        this.playTone(145, 195, 0.28, 'sawtooth', 0.065);
        this.playTone(190, 140, 0.22, 'triangle', 0.06, 0.18);
        break;
      case 'ostrich':
        this.playTone(480, 840, 0.1, 'triangle', 0.06);
        this.playTone(720, 390, 0.12, 'triangle', 0.05, 0.08);
        break;
    }
  }

  public bark() {
    this.playTone(320, 180, 0.09, 'sawtooth', 0.075);
    this.playNoise(0.08, 0.06, 650, 1.5);
  }

  public meow() {
    this.playTone(640, 880, 0.12, 'sine', 0.05);
    this.playTone(860, 560, 0.14, 'sine', 0.045, 0.09);
  }

  public bearRoar() {
    this.playTone(130, 72, 0.36, 'sawtooth', 0.11);
    this.playNoise(0.32, 0.09, 360, 0.8);
  }

  public cageTap(progress: number) {
    const base = 320 + progress * 460;
    this.playTone(base, base * 0.78, 0.075, 'square', 0.085);
    this.playNoise(0.05, 0.07, 1900, 3.0);
  }

  public cageCapture() {
    this.playTone(220, 140, 0.12, 'square', 0.1);
    this.playNoise(0.14, 0.1, 1400, 2.0);
    this.playTone(523, 523, 0.12, 'triangle', 0.12, 0.1);
    this.playTone(659, 659, 0.12, 'triangle', 0.12, 0.18);
    this.playTone(784, 784, 0.22, 'triangle', 0.13, 0.26);
  }

  public factoryStart() {
    this.playTone(180, 340, 0.14, 'triangle', 0.08);
    this.playNoise(0.12, 0.05, 500, 1.2, 0.05);
  }

  public factoryReady() {
    this.playTone(784, 784, 0.11, 'sine', 0.11);
    this.playTone(1046, 1046, 0.22, 'sine', 0.11, 0.09);
  }

  public truckHorn() {
    this.playTone(294, 290, 0.16, 'sawtooth', 0.075);
    this.playTone(370, 365, 0.16, 'sawtooth', 0.065);
    this.playTone(294, 288, 0.22, 'sawtooth', 0.075, 0.22);
    this.playTone(370, 362, 0.22, 'sawtooth', 0.065, 0.22);
  }

  public bonus() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, n * 1.02, 0.16, 'triangle', 0.1, i * 0.055));
  }

  public victory() {
    const melody = [523, 659, 784, 1046, 784, 1046, 1318];
    const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58, 0.72];
    melody.forEach((n, i) => {
      this.playTone(n, n, i === melody.length - 1 ? 0.48 : 0.14, 'triangle', 0.12, times[i]);
    });
  }

  public toss() {
    this.playTone(580, 190, 0.24, 'sine', 0.09);
  }
}

export const sound = new SoundEngine();

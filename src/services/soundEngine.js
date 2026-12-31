// Synthesized cozy soundscape & tactile SFX using Web Audio API
// Zero external MP3 dependencies — works 100% offline & never breaks.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = false;
    this.ambient = {
      rain: 0,
      purr: 0,
      chimes: 0,
    };
    this.nodes = {};
    this.chimeTimer = null;
    this.purrPulseTimer = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) {
      this.ensureContext();
      this.updateAmbientNodes();
    } else {
      this.stopAmbientNodes();
    }
  }

  setAmbientLevel(channel, value) {
    this.ambient[channel] = Math.max(0, Math.min(1, value));
    if (this.enabled) {
      this.ensureContext();
      this.updateAmbientNodes();
    }
  }

  stopAmbientNodes() {
    if (this.nodes.rainGain) {
      this.nodes.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
    if (this.nodes.purrGain) {
      this.nodes.purrGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15);
    }
    if (this.chimeTimer) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  updateAmbientNodes() {
    const ctx = this.ctx;
    if (!ctx) return;

    // 1. Soft Rain (pink-ish filtered noise)
    if (!this.nodes.rainSource && this.ambient.rain > 0) {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      source.start();

      this.nodes.rainSource = source;
      this.nodes.rainGain = gain;
    }
    if (this.nodes.rainGain) {
      this.nodes.rainGain.gain.setTargetAtTime(this.ambient.rain * 0.65, ctx.currentTime, 0.25);
    }

    // 2. Cozy Cat Purr (26Hz rhythmic low-frequency modulation)
    if (!this.nodes.purrOsc && this.ambient.purr > 0) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 26;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.42; // slow inhale/exhale cycle
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.09;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 110;
      filter.Q.value = 2.5;

      const gain = ctx.createGain();
      gain.gain.value = 0;

      const ampMod = ctx.createGain();
      ampMod.gain.value = 0.14;
      lfo.connect(lfoGain);
      lfoGain.connect(ampMod.gain);

      osc.connect(filter);
      filter.connect(ampMod);
      ampMod.connect(gain);
      gain.connect(this.masterGain);

      osc.start();
      lfo.start();

      this.nodes.purrOsc = osc;
      this.nodes.purrLfo = lfo;
      this.nodes.purrGain = gain;
    }
    if (this.nodes.purrGain) {
      this.nodes.purrGain.gain.setTargetAtTime(this.ambient.purr * 1.4, ctx.currentTime, 0.3);
    }

    // 3. Occasional pentatonic wind chimes
    if (this.ambient.chimes > 0 && !this.chimeTimer) {
      this.playWindChime();
      this.chimeTimer = setInterval(() => {
        if (this.enabled && this.ambient.chimes > 0 && Math.random() < 0.72) {
          this.playWindChime();
        }
      }, 3400);
    } else if (this.ambient.chimes === 0 && this.chimeTimer) {
      clearInterval(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  playWindChime() {
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06 * this.ambient.chimes, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.3);
  }

  playBoop() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playTreat() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playHeart() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(493.88, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playPetPulse() {
    if (!this.enabled) return;
    if (this.purrPulseTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 + Math.random() * 22, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.03, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
    this.purrPulseTimer = setTimeout(() => {
      this.purrPulseTimer = null;
    }, 170);
  }

  playCelebration() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  playBreathCue(phase) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqMap = { inhale: 396, hold: 440, exhale: 329.63 };
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqMap[phase] || 396, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.25);
  }
}

export const soundEngine = new SoundEngine();

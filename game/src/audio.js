// Ember Hollow — sound: every effect is synthesized with WebAudio, no audio
// files. The context only starts after the player's first click or keypress.
export function createSoundBank() {
  const bank = {
    context: null,
    muted: false,
    master: null,
    ensure() {
      if (this.context) {
        if (this.context.state === 'suspended') this.context.resume();
        return true;
      }
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        this.context = new AC();
        this.master = this.context.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.context.destination);
        return true;
      } catch {
        return false;
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
      return this.muted;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ensure() || this.muted) return;
      const t = this.context.currentTime;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    },
    noise(dur, vol, lowFreq) {
      if (!this.ensure() || this.muted) return;
      const t = this.context.currentTime;
      const len = Math.max(1, Math.floor(this.context.sampleRate * dur));
      const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.context.createBufferSource();
      src.buffer = buffer;
      const filter = this.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowFreq || 1200;
      const gain = this.context.createGain();
      gain.gain.setValueAtTime(vol || 0.25, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t);
    },
    chop() { this.noise(0.09, 0.4, 900); this.tone(140, 0.08, 'triangle', 0.25, 70); },
    mine() { this.noise(0.07, 0.3, 2400); this.tone(320, 0.06, 'square', 0.08, 180); },
    pickup() { this.tone(660, 0.09, 'sine', 0.2, 990); },
    swing() { this.noise(0.12, 0.18, 1800); },
    hit() { this.tone(180, 0.12, 'sawtooth', 0.2, 60); this.noise(0.1, 0.25, 700); },
    bite() { this.tone(220, 0.15, 'sawtooth', 0.25, 90); this.noise(0.12, 0.3, 500); },
    chew() { this.noise(0.08, 0.3, 600); this.tone(90, 0.1, 'triangle', 0.2, 50); },
    growl() { this.tone(70, 0.7, 'sawtooth', 0.12, 45); },
    wolfDown() { this.tone(320, 0.25, 'triangle', 0.2, 90); this.tone(480, 0.3, 'sine', 0.15, 720); },
    treeFall() { this.noise(0.35, 0.3, 500); this.tone(110, 0.3, 'triangle', 0.18, 55); },
    eat() { this.tone(520, 0.08, 'sine', 0.18, 700); this.tone(700, 0.08, 'sine', 0.15, 880); },
    build() { this.tone(240, 0.1, 'triangle', 0.25, 180); this.tone(360, 0.14, 'triangle', 0.22, 300); this.noise(0.08, 0.2, 1500); },
    deny() { this.tone(160, 0.16, 'square', 0.12, 110); },
    dawn() { this.tone(392, 0.4, 'sine', 0.18, 523); this.tone(523, 0.5, 'sine', 0.15, 659); },
    dusk() { this.tone(330, 0.4, 'sine', 0.16, 262); this.tone(262, 0.55, 'sine', 0.14, 196); },
    gameOver() { this.tone(262, 0.5, 'triangle', 0.2, 196); this.tone(196, 0.8, 'triangle', 0.18, 131); },
  };
  return bank;
}

// audio.js — synthesized WebAudio SFX (no audio files).
var FB = window.FB || (window.FB = {});

FB.Audio = class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
  }

  ensure() {
    if (this.enabled) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);
      this.enabled = true;
    } catch (e) {
      // audio unavailable
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, dur, type, gain) {
    if (!this.enabled) this.ensure();
    if (!this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain ?? 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  hit(heavy) {
    if (!this.enabled) this.ensure();
    if (!this.enabled) return;
    this.resume();
    const t = this.ctx.currentTime;
    // thwack: noise burst + low thud
    const dur = heavy ? 0.18 : 0.1;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = heavy ? 600 : 900;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.4 : 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);

    // low thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 80 : 120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + dur);
    og.gain.setValueAtTime(heavy ? 0.3 : 0.15, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(og);
    og.connect(this.master);
    osc.start(t);
    osc.stop(t + dur);
  }

  block() {
    if (!this.enabled) this.ensure();
    if (!this.enabled) return;
    this.resume();
    // metallic clink: two detuned squares
    this.blip(800, 0.06, 'square', 0.15);
    setTimeout(() => this.blip(1200, 0.08, 'square', 0.12), 30);
  }

  ko() {
    if (!this.enabled) this.ensure();
    if (!this.enabled) return;
    this.resume();
    // descending sting
    const notes = [523, 392, 330, 262];
    const dur = 0.25;
    notes.forEach((f, i) => {
      const t = this.ctx.currentTime + i * 0.18;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + dur);
    });
  }
};

FB.audio = new FB.Audio();
window.FB = FB;
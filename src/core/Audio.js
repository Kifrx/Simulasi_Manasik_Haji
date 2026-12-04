export class Audio {
  constructor() {
    this.oscillators = new Set();
    try { this.muted = localStorage.getItem('manasik-muted') === 'true'; } catch { this.muted = false; }
  }

  unlock() {
    if (!this.context && window.AudioContext) this.context = new AudioContext();
    if (this.context?.state === 'suspended') this.context.resume().catch(() => {});
  }

  toggle() {
    this.muted = !this.muted;
    try { localStorage.setItem('manasik-muted', String(this.muted)); } catch { /* The setting still applies for this session. */ }
    if (!this.muted) { this.unlock(); this.play('stone'); }
    return this.muted;
  }

  reset() {
    for (const oscillator of this.oscillators) oscillator.stop();
    this.oscillators.clear();
    this.muted = false;
    try { localStorage.removeItem('manasik-muted'); } catch { /* Audio still resets for this session. */ }
  }

  play(name) {
    if (!this.context || this.muted || this.context.state !== 'running') return;
    const ctx = this.context, t = ctx.currentTime;
    const sounds = {
      step: [[72 + Math.random() * 32, 39, .108, .044, 0, 'triangle']],
      throw: [[350, 110, .135, .037, 0, 'sine']],
      stone: [[311, 142, .086, .092, 0, 'triangle'], [755, 440, .048, .032, 0, 'sine']],
      complete: [[523, 523, .28, .075, 0, 'sine'], [659, 659, .31, .07, .12, 'sine'], [784, 784, .44, .065, .23, 'sine']],
      finish: [[392, 392, .46, .065, 0, 'sine'], [523, 523, .48, .067, .14, 'sine'],
        [659, 659, .55, .062, .29, 'sine'], [784, 784, .80, .059, .43, 'sine'],
        [1047, 1047, 1, .045, .62, 'sine']],
      card: [[392, 392, .15, .04, 0, 'sine'], [523, 523, .20, .033, .085, 'sine']],
    };
    for (const [start, end, duration, volume, delay, type] of sounds[name] ?? []) {
      const at = t + delay, osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(start, at);
      osc.frequency.exponentialRampToValueAtTime(end, at + duration);
      gain.gain.setValueAtTime(.001, at); gain.gain.linearRampToValueAtTime(volume, at + .012);
      gain.gain.exponentialRampToValueAtTime(.001, at + duration);
      this.oscillators.add(osc);
      osc.onended = () => {
        this.oscillators.delete(osc);
        osc.disconnect(); gain.disconnect();
      };
      osc.connect(gain).connect(ctx.destination);
      osc.start(at); osc.stop(at + duration + .014);
    }
  }
}

// Procedural Web Audio API Telephony Tone Synthesizer (Zero external audio files)

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

class TelephonyAudioEngine {
  private ctx: AudioContext | null = null;
  private activeOscs: OscillatorNode[] = [];
  private activeTimer: number | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public stopTone() {
    if (this.activeTimer !== null) {
      window.clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
    this.activeOscs.forEach((o) => {
      try {
        o.stop();
        o.disconnect();
      } catch {
        // ignore stopped osc
      }
    });
    this.activeOscs = [];
  }

  private playDualFreq(f1: number, f2: number, durationMs: number, volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.connect(ctx.destination);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = 'sine';
    o2.type = 'sine';
    o1.frequency.value = f1;
    o2.frequency.value = f2;
    o1.connect(gain);
    o2.connect(gain);
    o1.start();
    o2.start();

    this.activeOscs.push(o1, o2);

    if (durationMs > 0) {
      const end = ctx.currentTime + durationMs / 1000;
      gain.gain.setValueAtTime(volume, Math.max(ctx.currentTime, end - 0.015));
      gain.gain.linearRampToValueAtTime(0.0001, end);
      o1.stop(end + 0.01);
      o2.stop(end + 0.01);
    }
  }

  public playDtmf(key: string) {
    const pair = DTMF_FREQS[key];
    if (!pair) return;
    this.playDualFreq(pair[0], pair[1], 110, 0.09);
  }

  public playDialTone() {
    this.stopTone();
    this.playDualFreq(350, 440, 2200, 0.06);
  }

  public playRingback() {
    this.stopTone();
    this.playDualFreq(440, 480, 900, 0.06);
    let count = 0;
    this.activeTimer = window.setInterval(() => {
      count += 1;
      if (count >= 4) {
        this.stopTone();
        return;
      }
      this.playDualFreq(440, 480, 900, 0.06);
    }, 2400);
  }

  public playRingingBell() {
    this.stopTone();
    const burst = () => {
      this.playDualFreq(520, 660, 420, 0.07);
      window.setTimeout(() => this.playDualFreq(520, 660, 420, 0.07), 520);
    };
    burst();
    let count = 0;
    this.activeTimer = window.setInterval(() => {
      count += 1;
      if (count >= 3) {
        this.stopTone();
        return;
      }
      burst();
    }, 2200);
  }

  public playBusyTone() {
    this.stopTone();
    let count = 0;
    const beep = () => this.playDualFreq(480, 620, 320, 0.08);
    beep();
    this.activeTimer = window.setInterval(() => {
      count += 1;
      if (count >= 4) {
        this.stopTone();
        return;
      }
      beep();
    }, 650);
  }

  public playRejectedTone() {
    this.stopTone();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [950, 1400, 1800];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.value = 0.07;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const start = ctx.currentTime + idx * 0.24;
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }

  public playSuccessChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.08);
      osc.stop(ctx.currentTime + i * 0.08 + 0.24);
    });
  }

  public playMechanicalClick(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'triangle' : 'square';
    const startFreq = heavy ? 240 : 1250;
    const endFreq = heavy ? 75 : 340;
    const dur = heavy ? 0.055 : 0.028;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    gain.gain.setValueAtTime(heavy ? 0.12 : 0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.005);
  }
}

export const audioEngine = new TelephonyAudioEngine();

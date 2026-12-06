/**
 * Violent Red Alarm Sound Engine (Web Audio API)
 *
 * Generates a high-pitch, very high-amplitude emergency siren using dual
 * detuned high-frequency oscillators (1550 Hz - 2950 Hz sweep) modulated by
 * an aggressive LFO pulse through a dynamics compressor so operators cannot
 * miss incoming critical SOS alerts.
 */
class ViolentAlarmEngine {
  private ctx: AudioContext | null = null;
  private active = false;
  private oscPrimary: OscillatorNode | null = null;
  private oscHarmonic: OscillatorNode | null = null;
  private lfoOsc: OscillatorNode | null = null;
  private masterGain: GainNode | null = null;
  private pulseTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  async unlockAudio(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }
    return ctx.state === 'running';
  }

  async start(): Promise<boolean> {
    if (this.active) {
      return true;
    }

    const ctx = this.ensureContext();
    if (!ctx) {
      return false;
    }

    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        return false;
      }
    }

    if (ctx.state !== 'running') {
      return false;
    }

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-6, ctx.currentTime);
    compressor.knee.setValueAtTime(0, ctx.currentTime);
    compressor.ratio.setValueAtTime(12, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.08, ctx.currentTime);
    compressor.connect(ctx.destination);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.92, ctx.currentTime);
    masterGain.connect(compressor);

    // Piercing high-pitch primary sawtooth oscillator
    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = 'sawtooth';
    oscPrimary.frequency.setValueAtTime(1950, ctx.currentTime);

    // High-frequency square harmonic for urgent siren bite
    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = 'square';
    oscHarmonic.frequency.setValueAtTime(2850, ctx.currentTime);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.65, ctx.currentTime);

    // Rapid siren pitch sweep LFO (6.5 Hz violent oscillation)
    const lfoOsc = ctx.createOscillator();
    lfoOsc.type = 'triangle';
    lfoOsc.frequency.setValueAtTime(6.5, ctx.currentTime);

    const lfoPrimaryDepth = ctx.createGain();
    lfoPrimaryDepth.gain.setValueAtTime(520, ctx.currentTime);

    const lfoHarmonicDepth = ctx.createGain();
    lfoHarmonicDepth.gain.setValueAtTime(640, ctx.currentTime);

    lfoOsc.connect(lfoPrimaryDepth);
    lfoOsc.connect(lfoHarmonicDepth);
    lfoPrimaryDepth.connect(oscPrimary.frequency);
    lfoHarmonicDepth.connect(oscHarmonic.frequency);

    oscPrimary.connect(masterGain);
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(masterGain);

    oscPrimary.start();
    oscHarmonic.start();
    lfoOsc.start();

    // Aggressive gated staccato burst pattern (violent alert cadence)
    let highPhase = true;
    this.pulseTimer = window.setInterval(() => {
      if (!this.ctx || !this.masterGain) return;
      highPhase = !highPhase;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(highPhase ? 0.96 : 0.35, now, 0.015);
    }, 180);

    this.oscPrimary = oscPrimary;
    this.oscHarmonic = oscHarmonic;
    this.lfoOsc = lfoOsc;
    this.masterGain = masterGain;
    this.active = true;
    return true;
  }

  stop(): void {
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }

    try {
      this.oscPrimary?.stop();
      this.oscHarmonic?.stop();
      this.lfoOsc?.stop();
    } catch {
      // ignore if already stopped
    }

    this.oscPrimary?.disconnect();
    this.oscHarmonic?.disconnect();
    this.lfoOsc?.disconnect();
    this.masterGain?.disconnect();

    this.oscPrimary = null;
    this.oscHarmonic = null;
    this.lfoOsc = null;
    this.masterGain = null;
    this.active = false;
  }

  isPlaying(): boolean {
    return this.active;
  }
}

export const alarmEngine = new ViolentAlarmEngine();

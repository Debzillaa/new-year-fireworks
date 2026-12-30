export class FireworkAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private lastCrackleTime = 0;

  public get isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.75;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
  }

  public toggleMute(): boolean {
    this.unlock();
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.75,
        this.ctx.currentTime,
        0.04,
      );
    }
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playLaunch(isGrand: boolean): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain)
      return;
    if (this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    const duration = isGrand ? 1.15 : 0.55;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 3.2;
    filter.frequency.setValueAtTime(isGrand ? 420 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(
      isGrand ? 1650 : 1900,
      now + duration,
    );

    const gain = this.ctx.createGain();
    const peak = isGrand ? 0.14 : 0.06;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now);
    src.stop(now + duration + 0.05);
  }

  public playBurst(intensity: number): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain)
      return;
    if (this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    const clamped = Math.max(0.3, Math.min(1.0, intensity));

    // Deep sub-bass thump
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(85 + clamped * 45, now);
    osc.frequency.exponentialRampToValueAtTime(26, now + 0.22 + clamped * 0.28);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.32 + clamped * 0.48, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + 0.35 + clamped * 0.45,
    );

    osc.connect(subGain);
    subGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.85);

    // Filtered explosion roar
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(700 + clamped * 1600, now);
    filter.frequency.exponentialRampToValueAtTime(
      160,
      now + 0.45 + clamped * 0.95,
    );

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.22 + clamped * 0.42, now + 0.015);
    noiseGain.gain.exponentialRampToValueAtTime(
      0.001,
      now + 0.55 + clamped * 1.15,
    );

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + 1.8);
  }

  public playCrackle(intensity = 0.5): void {
    if (this.muted || !this.ctx || !this.noiseBuffer || !this.masterGain)
      return;
    if (this.ctx.state !== "running") return;

    const now = this.ctx.currentTime;
    if (now - this.lastCrackleTime < 0.045) return;
    this.lastCrackleTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800 + Math.random() * 2200;

    const gain = this.ctx.createGain();
    const vol = (0.04 + Math.random() * 0.05) * Math.max(0.4, intensity);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      now + 0.025 + Math.random() * 0.02,
    );

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random() * 1.5, 0.06);
  }
}

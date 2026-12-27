/**
 * Procedural Web Audio API Ambient Soundscapes (100% browser-side, zero credits).
 * Supports Off · Rain · Fireplace · Night · Library, softly ducked underneath
 * character speech and immediately muted during voice recording.
 */

export type AmbienceScene = "off" | "rain" | "fireplace" | "night" | "library";

export const AMBIENCE_SCENES: Array<{ id: AmbienceScene; label: string; detail: string }> = [
  { id: "off", label: "Off", detail: "Pure voices only" },
  { id: "rain", label: "Rain", detail: "Soft window drizzle" },
  { id: "fireplace", label: "Fireplace", detail: "Warm hearth & crackle" },
  { id: "night", label: "Night", detail: "Quiet evening breeze" },
  { id: "library", label: "Library", detail: "Hushed reading room" },
];

const SCENE_BASE_GAIN: Record<AmbienceScene, number> = {
  off: 0,
  rain: 0.11,
  fireplace: 0.13,
  night: 0.08,
  library: 0.07,
};

function createNoiseBuffer(ctx: AudioContext, seconds = 4, color: "pink" | "brown" = "pink"): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    if (color === "brown") {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        out[i] = Math.max(-1, Math.min(1, last * 3.2));
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
  }
  return buffer;
}

export class AmbienceEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private crackleTimer: number | null = null;
  private scene: AmbienceScene = "off";
  private ducked = false;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private stopActiveNodes() {
    if (this.crackleTimer !== null) {
      window.clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as AudioBufferSourceNode).stop === "function") {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  private updateGain(fast = false) {
    if (!this.ctx || !this.masterGain) return;
    const base = SCENE_BASE_GAIN[this.scene];
    const target = this.muted || this.scene === "off" ? 0 : this.ducked ? base * 0.42 : base;
    const now = this.ctx.currentTime;
    const tau = fast ? 0.04 : 0.32;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, tau);
  }

  setScene(next: AmbienceScene) {
    if (next === this.scene) return;
    this.scene = next;
    this.stopActiveNodes();

    if (next === "off") {
      this.updateGain(true);
      return;
    }

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (next === "rain") {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 5, "pink");
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = "lowpass";
      lowpass.frequency.value = 1350;
      lowpass.Q.value = 0.6;

      const highpass = ctx.createBiquadFilter();
      highpass.type = "highpass";
      highpass.frequency.value = 240;

      src.connect(highpass);
      highpass.connect(lowpass);
      lowpass.connect(this.masterGain);
      src.start();
      this.activeNodes.push(src, highpass, lowpass);
    } else if (next === "fireplace") {
      // Warm hearth low rumble
      const rumble = ctx.createBufferSource();
      rumble.buffer = createNoiseBuffer(ctx, 5, "brown");
      rumble.loop = true;

      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 240;

      rumble.connect(low);
      low.connect(this.masterGain);
      rumble.start();
      this.activeNodes.push(rumble, low);

      // Gentle occasional crackle pops
      this.crackleTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.muted || this.scene !== "fireplace") return;
        if (Math.random() > 0.48) return;
        const t = this.ctx.currentTime;
        const popBuf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * 0.024), this.ctx.sampleRate);
        const data = popBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          const env = Math.exp(-i / (data.length * 0.18));
          data[i] = (Math.random() * 2 - 1) * env;
        }
        const pop = this.ctx.createBufferSource();
        pop.buffer = popBuf;

        const bp = this.ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1800 + Math.random() * 2400;
        bp.Q.value = 2.4;

        const popGain = this.ctx.createGain();
        popGain.gain.value = 0.14 + Math.random() * 0.22;

        pop.connect(bp);
        bp.connect(popGain);
        popGain.connect(this.masterGain);
        pop.start(t);
      }, 280);
    } else if (next === "night") {
      // Soft evening breeze
      const wind = ctx.createBufferSource();
      wind.buffer = createNoiseBuffer(ctx, 6, "brown");
      wind.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 340;
      bp.Q.value = 1.2;

      // Gentle slow wind swell via LFO
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 90;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      // Distant soft cricket shimmer
      const cricket = ctx.createOscillator();
      cricket.type = "sine";
      cricket.frequency.value = 4180;
      const cricketGain = ctx.createGain();
      cricketGain.gain.value = 0.012;
      const chirp = ctx.createOscillator();
      chirp.type = "sine";
      chirp.frequency.value = 3.2;
      const chirpDepth = ctx.createGain();
      chirpDepth.gain.value = 0.01;
      chirp.connect(chirpDepth);
      chirpDepth.connect(cricketGain.gain);

      wind.connect(bp);
      bp.connect(this.masterGain);
      cricket.connect(cricketGain);
      cricketGain.connect(this.masterGain);

      wind.start();
      lfo.start();
      cricket.start();
      chirp.start();
      this.activeNodes.push(wind, bp, lfo, lfoGain, cricket, cricketGain, chirp, chirpDepth);
    } else if (next === "library") {
      // Hushed warm reading room tone
      const room = ctx.createBufferSource();
      room.buffer = createNoiseBuffer(ctx, 5, "brown");
      room.loop = true;

      const low = ctx.createBiquadFilter();
      low.type = "lowpass";
      low.frequency.value = 380;

      const high = ctx.createBiquadFilter();
      high.type = "highpass";
      high.frequency.value = 70;

      room.connect(high);
      high.connect(low);
      low.connect(this.masterGain);
      room.start();
      this.activeNodes.push(room, high, low);
    }

    this.updateGain(false);
  }

  setDucked(ducked: boolean) {
    if (this.ducked === ducked) return;
    this.ducked = ducked;
    this.updateGain(false);
  }

  setMuted(muted: boolean) {
    if (this.muted === muted) return;
    this.muted = muted;
    this.updateGain(true);
  }

  dispose() {
    this.stopActiveNodes();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

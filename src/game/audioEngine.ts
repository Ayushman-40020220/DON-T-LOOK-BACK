import type { ObserverState, SettingsState, Vec2 } from '../types/game';

/**
 * 100% original procedural Web Audio API horror sound engine.
 * Synthesizes atmospheric drones, 3D positional monster footsteps, heartbeat,
 * chase pulse, metallic door creaks, whispers, distant screams, and UI/SFX.
 */
class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private initialized = false;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private chaseGain: GainNode | null = null;
  private chaseInterval: number | null = null;
  private heartbeatTimer = 0;
  private settings: SettingsState = {
    masterVolume: 0.8,
    musicVolume: 0.65,
    sfxVolume: 0.85,
    mouseSensitivity: 1.0,
    graphicsQuality: 'medium',
    invertY: false,
    showControlHints: true,
    pointerLockHintSeen: false,
  };
  private monsterState: ObserverState = 'PATROL';
  private noiseBuffer: AudioBuffer | null = null;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();

    this.musicGain.connect(this.masterGain);
    this.sfxGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.applySettings(this.settings);
    this.buildNoiseBuffer();
    this.startAmbientDrone();
    this.initialized = true;
  }

  public applySettings(settings: SettingsState): void {
    this.settings = settings;
    if (!this.masterGain || !this.musicGain || !this.sfxGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, t, 0.05);
    this.musicGain.gain.setTargetAtTime(settings.musicVolume, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(settings.sfxVolume, t, 0.05);
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const len = sr * 2.0;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private startAmbientDrone(): void {
    if (!this.ctx || !this.musicGain) return;
    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;

    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.14;

    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.value = 41.2; // low E1

    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = 43.4; // unsettling slow beat interference

    this.droneOsc1.connect(droneFilter);
    this.droneOsc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(this.musicGain);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // Wind / ventilation hiss layer
    if (this.noiseBuffer) {
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;

      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 260;
      windFilter.Q.value = 2.4;

      const windGain = this.ctx.createGain();
      windGain.gain.value = 0.045;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.musicGain);
      windSrc.start();
    }

    // Dynamic chase layer gain
    this.chaseGain = this.ctx.createGain();
    this.chaseGain.gain.value = 0.0;
    this.chaseGain.connect(this.musicGain);

    this.chaseInterval = window.setInterval(() => {
      if (this.monsterState === 'HUNT' && this.ctx?.state === 'running') {
        this.playChasePulse();
      }
    }, 340);
  }

  private playChasePulse(): void {
    if (!this.ctx || !this.chaseGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.16);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(420, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(filt);
    filt.connect(g);
    g.connect(this.chaseGain);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  public updateListenerAndTension(
    dt: number,
    playerPos: Vec2,
    playerYaw: number,
    observerPos: Vec2,
    monsterState: ObserverState,
    fearLevel: number,
    distanceToObserver: number
  ): void {
    this.monsterState = monsterState;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const listener = this.ctx.listener;
    if (listener.positionX) {
      const t = this.ctx.currentTime;
      listener.positionX.setTargetAtTime(playerPos.x, t, 0.03);
      listener.positionY.setTargetAtTime(1.6, t, 0.03);
      listener.positionZ.setTargetAtTime(playerPos.z, t, 0.03);
      listener.forwardX.setTargetAtTime(-Math.sin(playerYaw), t, 0.03);
      listener.forwardY.setTargetAtTime(0, t, 0.03);
      listener.forwardZ.setTargetAtTime(-Math.cos(playerYaw), t, 0.03);
    }

    if (this.chaseGain) {
      const targetChase = monsterState === 'HUNT' ? 0.85 : monsterState === 'SEARCH' ? 0.22 : 0;
      this.chaseGain.gain.setTargetAtTime(targetChase, this.ctx.currentTime, 0.25);
    }

    // Proximity-based heartbeat
    const closeness = Math.max(0, 1 - distanceToObserver / 17);
    const beatIntensity = Math.max(fearLevel, closeness * 0.9);
    if (beatIntensity > 0.22) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        this.playHeartbeat(beatIntensity);
        this.heartbeatTimer = Math.max(0.36, 1.08 - beatIntensity * 0.65);
      }
    }
  }

  private playHeartbeat(intensity: number): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const thump = (offset: number, amp: number, freq: number) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + offset);
      osc.frequency.exponentialRampToValueAtTime(26, t + offset + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t + offset);
      g.gain.linearRampToValueAtTime(amp * intensity * 0.36, t + offset + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.18);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.2);
    };
    thump(0, 1.0, 62);
    thump(0.16, 0.68, 54);
  }

  private createSpatialOutput(worldPos?: Vec2, maxDist = 24): AudioNode | null {
    if (!this.ctx || !this.sfxGain) return null;
    if (!worldPos) return this.sfxGain;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 2.0;
    panner.maxDistance = maxDist;
    panner.rolloffFactor = 1.45;
    panner.positionX.value = worldPos.x;
    panner.positionY.value = 1.4;
    panner.positionZ.value = worldPos.z;
    panner.connect(this.sfxGain);
    return panner;
  }

  public playFootstep(sprinting: boolean, crouching: boolean): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = sprinting ? 620 : crouching ? 220 : 380;

    const g = this.ctx.createGain();
    const amp = sprinting ? 0.17 : crouching ? 0.04 : 0.095;
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(t, Math.random() * 1.2, 0.11);
  }

  public playMonsterStep(worldPos: Vec2): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const dest = this.createSpatialOutput(worldPos, 28);
    if (!dest) return;
    const t = this.ctx.currentTime;

    // Heavy mechanical thud
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.18);
    const og = this.ctx.createGain();
    og.gain.setValueAtTime(0.45, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(og);
    og.connect(dest);
    osc.start(t);
    osc.stop(t + 0.25);

    // Metallic scrape
    const ns = this.ctx.createBufferSource();
    ns.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 4;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.09, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    ns.connect(bp);
    bp.connect(ng);
    ng.connect(dest);
    ns.start(t, Math.random() * 1.0, 0.16);
  }

  public playDoor(opening: boolean, worldPos?: Vec2): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const dest = this.createSpatialOutput(worldPos, 20);
    if (!dest) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(opening ? 130 : 210, t);
    osc.frequency.linearRampToValueAtTime(opening ? 185 : 95, t + 0.42);
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 600;
    filt.Q.value = 6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
    osc.connect(filt);
    filt.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + 0.48);

    // Latch clank
    const cl = this.ctx.createOscillator();
    cl.type = 'square';
    cl.frequency.value = 340;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.06, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    cl.connect(cg);
    cg.connect(dest);
    cl.start(t);
    cl.stop(t + 0.08);
  }

  public playLockedDoor(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.setValueAtTime(105, t + 0.08);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playFlashlightClick(on: boolean): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 1900 : 1200, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.03);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [520, 740].forEach((freq, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.22);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 0.25);
    });
  }

  public playStinger(kind: 'spot' | 'ambush' | 'damage' | 'whisper' | 'scream' | 'power_on'): void {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;

    if (kind === 'spot' || kind === 'ambush') {
      // Dissonant bowed metallic horror sting
      [196, 207.65, 587].forEach((f) => {
        if (!this.ctx || !this.sfxGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f * 0.92, t + 1.1);
        const filt = this.ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = kind === 'ambush' ? 1400 : 900;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(kind === 'ambush' ? 0.16 : 0.12, t + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
        osc.connect(filt);
        filt.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 1.3);
      });
    } else if (kind === 'damage') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.45);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.52);
    } else if (kind === 'whisper' && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(950, t);
      f.frequency.linearRampToValueAtTime(1750, t + 0.7);
      f.Q.value = 10;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxGain);
      src.start(t, 0, 1.3);
    } else if (kind === 'scream') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(780, t);
      osc.frequency.exponentialRampToValueAtTime(340, t + 1.4);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1100;
      filt.Q.value = 5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.55);
    } else if (kind === 'power_on') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(48, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 1.6);
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 1.85);
    }
  }

  public dispose(): void {
    if (this.chaseInterval !== null) {
      window.clearInterval(this.chaseInterval);
      this.chaseInterval = null;
    }
    this.droneOsc1?.stop();
    this.droneOsc2?.stop();
    void this.ctx?.close();
    this.initialized = false;
  }
}

export const audioEngine = new HorrorAudioEngine();

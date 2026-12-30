import type { ObserverState, Vec2 } from '../types/game';
import { audioEngine } from './audioEngine';

export interface HorrorEvent {
  blackoutTimer: number;
  whisperMessage: string | null;
  shadowPos: Vec2 | null;
  shadowTimer: number;
  glitchIntensity: number;
}

const WHISPERS = [
  'I hear your breathing.',
  'You always turn left.',
  'That locker won’t save you again.',
  'DON’T LOOK BACK.',
  'Subject 09, pulse elevated.',
  'Why did you run?',
  'The lights are lying to you.',
];

/**
 * Controlled psychological horror director.
 * Schedules atmospheric scares with generous cooldowns so tension builds naturally.
 */
export class HorrorDirector {
  private nextEventCooldown = 14;
  public blackoutTimer = 0;
  public shadowTimer = 0;
  public shadowPos: Vec2 | null = null;
  public whisperMessage: string | null = null;
  private whisperTimer = 0;
  private idx = 0;

  public reset(): void {
    this.nextEventCooldown = 14;
    this.blackoutTimer = 0;
    this.shadowTimer = 0;
    this.shadowPos = null;
    this.whisperMessage = null;
    this.whisperTimer = 0;
  }

  public update(
    dt: number,
    playerPos: Vec2,
    playerYaw: number,
    observerState: ObserverState,
    distanceToObserver: number,
    adaptationLevel: number
  ): HorrorEvent {
    this.blackoutTimer = Math.max(0, this.blackoutTimer - dt);
    this.shadowTimer = Math.max(0, this.shadowTimer - dt);
    this.whisperTimer = Math.max(0, this.whisperTimer - dt);
    if (this.whisperTimer <= 0) this.whisperMessage = null;
    if (this.shadowTimer <= 0) this.shadowPos = null;

    this.nextEventCooldown -= dt;
    if (this.nextEventCooldown <= 0 && observerState !== 'HUNT') {
      this.nextEventCooldown = 16 + Math.random() * 18 - adaptationLevel * 5;
      const roll = Math.random();

      if (roll < 0.34) {
        // Eerie whisper hallucination
        this.whisperMessage = WHISPERS[this.idx % WHISPERS.length];
        this.idx++;
        this.whisperTimer = 3.2;
        audioEngine.playStinger('whisper');
      } else if (roll < 0.62) {
        // Brief electrical blackout pulse
        this.blackoutTimer = 1.6 + Math.random() * 1.4;
        audioEngine.playStinger('whisper');
      } else if (roll < 0.82) {
        // Distant facility scream/groan
        audioEngine.playStinger('scream');
      } else {
        // Fleeting shadow apparition ahead in the corridor
        const dist = 8.5;
        this.shadowPos = {
          x: Math.max(-16, Math.min(16, playerPos.x + Math.sin(playerYaw) * dist)),
          z: Math.max(-18, Math.min(18, playerPos.z + Math.cos(playerYaw) * dist)),
        };
        this.shadowTimer = 1.1;
      }
    }

    const closeness = Math.max(0, 1 - distanceToObserver / 15);
    const glitchIntensity =
      observerState === 'HUNT'
        ? Math.min(1, 0.35 + closeness * 0.65)
        : this.blackoutTimer > 0
          ? 0.45
          : Math.min(0.6, closeness * 0.55);

    return {
      blackoutTimer: this.blackoutTimer,
      whisperMessage: this.whisperMessage,
      shadowPos: this.shadowPos,
      shadowTimer: this.shadowTimer,
      glitchIntensity,
    };
  }
}

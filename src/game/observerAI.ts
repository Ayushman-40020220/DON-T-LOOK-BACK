import { DOORS, LOCKERS, OBSERVER_SPAWN, ZONES, getZoneAt, getZoneById } from '../data/facilityMap';
import type {
  ObserverMemory,
  ObserverState,
  ObserverTelemetry,
  SoundEvent,
  Vec2,
  ZoneId,
} from '../types/game';
import { dist2D, hasLineOfSight } from './collision';
import { findPath } from './pathfinding';

export function createInitialMemory(): ObserverMemory {
  return {
    lockerVisits: {},
    noiseHeatmap: {},
    routeUsage: {},
    totalSprints: 0,
    totalFlashlightSpotted: 0,
    totalDoorsOpened: 0,
    encounters: 0,
    escapes: 0,
    lockerChecksPerformed: 0,
    lastKnownPlayerPos: null,
    lastNoisePos: null,
    adaptationLevel: 0.08,
    footstepSensitivity: 1.0,
    lockerSuspicion: 0.12,
    ambushReadiness: 0.15,
  };
}

export interface ObserverUpdateInput {
  dt: number;
  playerPos: Vec2;
  playerCrouching: boolean;
  playerSprinting: boolean;
  playerFlashlightOn: boolean;
  playerYaw: number;
  playerHidingLockerId: string | null;
  playerZoneId: ZoneId;
  playerAlive: boolean;
  openDoorIds: Set<string>;
  unlockedDoorIds: Set<string>;
  powerRestored: boolean;
  graceActive?: boolean; // e.g., right after spawn or checkpoint
}

export interface ObserverUpdateResult {
  telemetry: ObserverTelemetry;
  didAttack: boolean;
  attackDamage: number;
  pulledFromLocker: boolean;
  stateChangedTo: ObserverState | null;
  openedDoorId: string | null;
  soundCue: 'spot' | 'search' | 'retreat' | 'ambush' | 'step' | 'locker_check' | null;
}

/**
 * Deterministic real-time adaptive AI for THE OBSERVER.
 * Runs entirely locally without external API calls, with 6 states:
 * PATROL -> INVESTIGATE -> HUNT -> SEARCH -> AMBUSH -> RETREAT
 */
export class ObserverAI {
  public pos: Vec2 = { ...OBSERVER_SPAWN };
  public rotationY = 0;
  public state: ObserverState = 'PATROL';
  public alertLevel = 0; // 0..1
  public memory: ObserverMemory;
  public path: Vec2[] = [];
  public targetZone: ZoneId = 'corridor_north';
  public targetLockerId: string | null = null;
  public visible = true;
  public recentLog = 'Calibrating sensory lattice...';

  private stateTimer = 0;
  private pathRecalcTimer = 0;
  private attackCooldown = 0;
  private stepTimer = 0;
  private lastKnownSeenPos: Vec2 | null = null;
  private lastPlayerZone: ZoneId | null = null;
  private retreatCooldown = 0;
  private ambushCooldown = 18;
  private lockerCheckTimer = 0;
  private rngState = 13379;
  private isAttackingAnim = 0;

  constructor(initialMemory?: ObserverMemory) {
    this.memory = initialMemory ? { ...createInitialMemory(), ...initialMemory } : createInitialMemory();
  }

  private rand(): number {
    // Deterministic LCG so unit tests and gameplay are stable and reproducible
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  public reset(pos: Vec2 = OBSERVER_SPAWN, preserveMemory = true): void {
    this.pos = { ...pos };
    this.state = 'PATROL';
    this.alertLevel = 0;
    this.path = [];
    this.targetLockerId = null;
    this.stateTimer = 0;
    this.pathRecalcTimer = 0;
    this.attackCooldown = 2.0;
    this.retreatCooldown = 12;
    this.ambushCooldown = 16;
    this.lockerCheckTimer = 0;
    this.visible = true;
    this.isAttackingAnim = 0;
    if (!preserveMemory) {
      this.memory = createInitialMemory();
    }
    this.recentLog = preserveMemory
      ? `Re-initialized. Retained threat profile (${Math.round(this.memory.adaptationLevel * 100)}%).`
      : 'Sensory lattice reset.';
  }

  public recordLockerUse(lockerId: string): void {
    this.memory.lockerVisits[lockerId] = (this.memory.lockerVisits[lockerId] ?? 0) + 1;
    const count = this.memory.lockerVisits[lockerId];
    this.memory.lockerSuspicion = Math.min(1, 0.12 + count * 0.22 + Object.keys(this.memory.lockerVisits).length * 0.04);
    this.recomputeAdaptation();
    if (count >= 2) {
      this.recentLog = `PATTERN FLAGGED: Locker ${lockerId} reused (${count}x).`;
    }
  }

  public recordSound(event: SoundEvent): void {
    this.memory.noiseHeatmap[event.zoneId] =
      (this.memory.noiseHeatmap[event.zoneId] ?? 0) + event.intensity;
    this.memory.lastNoisePos = { x: event.x, z: event.z };

    if (event.kind === 'footstep_sprint') {
      this.memory.totalSprints++;
      this.memory.footstepSensitivity = Math.min(1.9, 1.0 + this.memory.totalSprints * 0.018);
    } else if (event.kind === 'door') {
      this.memory.totalDoorsOpened++;
    }
    this.recomputeAdaptation();

    // Calculate effective hearing radius scaled by adaptive sensitivity
    const effectiveRadius = event.radius * this.memory.footstepSensitivity;
    const dist = dist2D(this.pos, { x: event.x, z: event.z });

    if (dist <= effectiveRadius && event.intensity >= 0.25) {
      this.lastKnownSeenPos = { x: event.x, z: event.z };
      this.memory.lastKnownPlayerPos = { x: event.x, z: event.z };
      this.alertLevel = Math.min(1, this.alertLevel + event.intensity * 0.45);

      if (this.state === 'PATROL' || this.state === 'RETREAT') {
        this.visible = true;
        this.transition('INVESTIGATE', `Acoustic signature in ${getZoneById(event.zoneId).name} (${event.kind.replace('_', ' ')}).`);
        this.targetZone = event.zoneId;
        this.path = [];
      } else if (this.state === 'SEARCH') {
        this.stateTimer = 0;
        this.targetZone = event.zoneId;
        this.path = [];
      }
    }
  }

  private recomputeAdaptation(): void {
    const sprintFactor = Math.min(1, this.memory.totalSprints / 45);
    const lockerFactor = Math.min(1, this.memory.lockerSuspicion);
    const routeTotal = Object.values(this.memory.routeUsage).reduce((a, b) => a + b, 0);
    const routeFactor = Math.min(1, routeTotal / 35);
    const encounterFactor = Math.min(1, this.memory.encounters / 8);

    this.memory.adaptationLevel = Math.min(
      1,
      0.08 + sprintFactor * 0.28 + lockerFactor * 0.26 + routeFactor * 0.2 + encounterFactor * 0.18
    );
    this.memory.ambushReadiness = Math.min(1, 0.15 + routeFactor * 0.55 + this.memory.adaptationLevel * 0.3);
  }

  private getLockedDoorIds(unlockedDoorIds: Set<string>): Set<string> {
    const locked = new Set<string>();
    for (const d of DOORS) {
      if (d.lockedBy && !unlockedDoorIds.has(d.id)) {
        locked.add(d.id);
      }
    }
    return locked;
  }

  private transition(next: ObserverState, log: string): void {
    if (this.state === next) return;
    this.state = next;
    this.stateTimer = 0;
    this.pathRecalcTimer = 0;
    this.recentLog = log;
    if (next === 'HUNT') {
      this.memory.encounters++;
      this.recomputeAdaptation();
    }
  }

  public getTopLockerId(): string | null {
    let best: string | null = null;
    let max = 0;
    for (const [id, count] of Object.entries(this.memory.lockerVisits)) {
      if (count > max) {
        max = count;
        best = id;
      }
    }
    return best;
  }

  public getTopRouteZone(): ZoneId | null {
    let best: ZoneId | null = null;
    let max = 0;
    for (const [zone, count] of Object.entries(this.memory.routeUsage)) {
      if (count > max) {
        max = count;
        best = zone as ZoneId;
      }
    }
    return best;
  }

  public update(input: ObserverUpdateInput): ObserverUpdateResult {
    const {
      dt,
      playerPos,
      playerCrouching,
      playerSprinting,
      playerFlashlightOn,
      playerHidingLockerId,
      playerZoneId,
      playerAlive,
      openDoorIds,
      unlockedDoorIds,
      powerRestored,
      graceActive = false,
    } = input;

    const prevState = this.state;
    let didAttack = false;
    let attackDamage = 0;
    let pulledFromLocker = false;
    let openedDoorId: string | null = null;
    let soundCue: ObserverUpdateResult['soundCue'] = null;

    this.stateTimer += dt;
    this.pathRecalcTimer -= dt;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.retreatCooldown = Math.max(0, this.retreatCooldown - dt);
    this.ambushCooldown = Math.max(0, this.ambushCooldown - dt);
    this.isAttackingAnim = Math.max(0, this.isAttackingAnim - dt);

    // Track player zone transitions for route memory
    if (this.lastPlayerZone !== playerZoneId) {
      this.lastPlayerZone = playerZoneId;
      this.memory.routeUsage[playerZoneId] = (this.memory.routeUsage[playerZoneId] ?? 0) + 1;
      this.recomputeAdaptation();
    }

    const lockedDoors = this.getLockedDoorIds(unlockedDoorIds);
    const distToPlayer = dist2D(this.pos, playerPos);

    // --- PERCEPTION CHECK ---
    let canSeePlayer = false;
    if (playerAlive && !graceActive && !playerHidingLockerId && this.visible) {
      const baseRange = playerFlashlightOn ? 18.5 : powerRestored ? 13.0 : 9.0;
      const crouchFactor = playerCrouching ? 0.62 : 1.0;
      const detectRange = baseRange * crouchFactor * (1 + this.memory.adaptationLevel * 0.25);

      if (distToPlayer <= detectRange) {
        const dx = playerPos.x - this.pos.x;
        const dz = playerPos.z - this.pos.z;
        const angleToPlayer = Math.atan2(dx, dz);
        let diff = angleToPlayer - this.rotationY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const fovHalf = distToPlayer < 4.5 ? Math.PI : playerFlashlightOn ? 1.3 : 1.05;
        if (Math.abs(diff) <= fovHalf) {
          if (hasLineOfSight(this.pos.x, this.pos.z, playerPos.x, playerPos.z, openDoorIds)) {
            canSeePlayer = true;
            if (playerFlashlightOn) {
              this.memory.totalFlashlightSpotted++;
            }
          }
        }
      }
    }

    // Immediate vision escalation
    if (canSeePlayer) {
      this.lastKnownSeenPos = { ...playerPos };
      this.memory.lastKnownPlayerPos = { ...playerPos };
      this.alertLevel = Math.min(1, this.alertLevel + dt * (playerSprinting ? 2.4 : 1.4));
      if (this.state !== 'HUNT') {
        this.transition('HUNT', `Visual contact acquired in ${getZoneById(playerZoneId).name}. Pursuing.`);
        soundCue = 'spot';
      }
    } else {
      this.alertLevel = Math.max(0, this.alertLevel - dt * 0.08);
    }

    // --- STATE MACHINE LOGIC ---
    let moveSpeed = 2.05;
    let targetGoal: Vec2 | null = null;

    if (this.state === 'PATROL') {
      this.visible = true;
      moveSpeed = 1.95 + this.memory.adaptationLevel * 0.35;

      // Chance to trigger proactive AMBUSH when adaptation is elevated
      if (
        !graceActive &&
        this.ambushCooldown <= 0 &&
        this.memory.ambushReadiness > 0.35 &&
        distToPlayer > 11 &&
        this.rand() < 0.008 * this.memory.ambushReadiness
      ) {
        const ambushSpot = this.pickAmbushPoint(playerZoneId, playerPos, unlockedDoorIds);
        if (ambushSpot) {
          this.pos = ambushSpot;
          this.ambushCooldown = 28 - this.memory.adaptationLevel * 8;
          this.transition('AMBUSH', `Anticipating repeated route near ${getZoneById(playerZoneId).name}.`);
          soundCue = 'ambush';
        }
      }

      if (this.path.length === 0 || this.pathRecalcTimer <= 0) {
        targetGoal = this.pickAdaptivePatrolPoint(unlockedDoorIds);
        this.path = findPath(this.pos, targetGoal, lockedDoors);
        this.pathRecalcTimer = 8.0;
      }
    } else if (this.state === 'INVESTIGATE') {
      this.visible = true;
      moveSpeed = 2.65 + this.memory.adaptationLevel * 0.35;
      const goal = this.lastKnownSeenPos ?? this.memory.lastNoisePos ?? getZoneById(this.targetZone).patrolPoint;

      if (this.pathRecalcTimer <= 0) {
        this.path = findPath(this.pos, goal, lockedDoors);
        this.pathRecalcTimer = 2.0;
      }

      if (dist2D(this.pos, goal) < 1.6 || this.stateTimer > 12) {
        this.transition('SEARCH', `Sweeping ${getZoneAt(this.pos.x, this.pos.z).name} for subject.`);
        soundCue = 'search';
      }
    } else if (this.state === 'HUNT') {
      this.visible = true;
      // Accelerates when player is exposed/sprinting
      moveSpeed = 3.25 + (playerSprinting ? 0.55 : 0) + this.memory.adaptationLevel * 0.55;

      const goal = canSeePlayer ? playerPos : this.lastKnownSeenPos ?? playerPos;
      if (this.pathRecalcTimer <= 0) {
        this.path = findPath(this.pos, goal, lockedDoors);
        this.pathRecalcTimer = 0.45;
      }

      // Close-range melee lunge attack (fair cooldown, no instant kill)
      if (!playerHidingLockerId && distToPlayer < 1.55 && this.attackCooldown <= 0 && !graceActive && playerAlive) {
        didAttack = true;
        attackDamage = 34;
        this.attackCooldown = 2.8;
        this.isAttackingAnim = 0.55;
        this.recentLog = 'Subject struck. Maintaining pursuit.';
      }

      // If player ducks into a locker while being hunted:
      if (playerHidingLockerId) {
        const lockerDef = LOCKERS.find((l) => l.id === playerHidingLockerId);
        const visits = this.memory.lockerVisits[playerHidingLockerId] ?? 0;
        const willCheck = this.rand() < Math.min(0.92, 0.25 + visits * 0.25 + this.memory.lockerSuspicion * 0.35);

        if (lockerDef && (canSeePlayer || willCheck || distToPlayer < 6.5)) {
          this.targetLockerId = lockerDef.id;
          this.transition('SEARCH', `Checking hiding spot: ${lockerDef.label} (${visits} prior uses).`);
          soundCue = 'locker_check';
        } else {
          this.transition('SEARCH', 'Visual lost. Sweeping nearby compartments.');
          this.memory.escapes++;
        }
      } else if (!canSeePlayer && dist2D(this.pos, goal) < 1.35) {
        this.transition('SEARCH', 'Lost visual. Beginning room-by-room search.');
        soundCue = 'search';
      } else if (!canSeePlayer && this.stateTimer > 9.5) {
        this.transition('SEARCH', 'Target evaded direct line of sight.');
        this.memory.escapes++;
      }
    } else if (this.state === 'SEARCH') {
      this.visible = true;
      moveSpeed = 2.35 + this.memory.adaptationLevel * 0.25;

      // Adaptive locker inspection
      if (!this.targetLockerId) {
        const nearbyLocker = this.findSuspiciousLockerNearby(playerZoneId);
        if (nearbyLocker) {
          this.targetLockerId = nearbyLocker.id;
          this.lockerCheckTimer = 0;
          this.recentLog = `Inspecting ${nearbyLocker.label} based on behavioral memory.`;
        }
      }

      if (this.targetLockerId) {
        const lk = LOCKERS.find((l) => l.id === this.targetLockerId);
        if (lk) {
          const standPt = {
            x: lk.x + Math.sin(lk.facing) * 1.15,
            z: lk.z + Math.cos(lk.facing) * 1.15,
          };
          if (this.pathRecalcTimer <= 0) {
            this.path = findPath(this.pos, standPt, lockedDoors);
            this.pathRecalcTimer = 1.5;
          }

          if (dist2D(this.pos, standPt) < 1.4) {
            this.rotationY = Math.atan2(lk.x - this.pos.x, lk.z - this.pos.z);
            this.lockerCheckTimer += dt;
            if (this.lockerCheckTimer > 1.8) {
              this.memory.lockerChecksPerformed++;
              soundCue = 'locker_check';
              if (playerHidingLockerId === lk.id && this.attackCooldown <= 0 && !graceActive) {
                // Caught inside locker!
                const visits = this.memory.lockerVisits[lk.id] ?? 1;
                if (visits >= 2 || this.memory.lockerSuspicion > 0.55 || this.rand() < 0.45) {
                  pulledFromLocker = true;
                  didAttack = true;
                  attackDamage = 38;
                  this.attackCooldown = 3.2;
                  this.isAttackingAnim = 0.65;
                  this.targetLockerId = null;
                  this.transition('HUNT', `LEARNED BEHAVIOR: Pulled subject from ${lk.label}.`);
                } else {
                  this.recentLog = `Checked ${lk.label}. Breathing detected — uncertain.`;
                  this.targetLockerId = null;
                }
              } else {
                this.recentLog = `${lk.label} empty. Continuing sweep.`;
                this.targetLockerId = null;
              }
            }
          }
        } else {
          this.targetLockerId = null;
        }
      } else {
        if (this.path.length === 0 || this.pathRecalcTimer <= 0) {
          const searchCenter = this.lastKnownSeenPos ?? this.pos;
          const jitter = {
            x: Math.max(-16, Math.min(16, searchCenter.x + (this.rand() - 0.5) * 9)),
            z: Math.max(-18, Math.min(18, searchCenter.z + (this.rand() - 0.5) * 8)),
          };
          this.path = findPath(this.pos, jitter, lockedDoors);
          this.pathRecalcTimer = 3.0;
        }
      }

      if (this.stateTimer > 11.5) {
        if (this.retreatCooldown <= 0 && this.rand() < 0.42) {
          this.transition('RETREAT', 'Disengaging into maintenance network.');
          soundCue = 'retreat';
          this.retreatCooldown = 26;
        } else {
          this.transition('PATROL', 'Search yielded no subject. Resuming patrol.');
        }
      }
    } else if (this.state === 'AMBUSH') {
      this.visible = true;
      moveSpeed = 1.65;
      // Hold position watching the corridor ahead; escalate if player nears or after timer
      this.rotationY = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);

      if (distToPlayer < 7.5 && hasLineOfSight(this.pos.x, this.pos.z, playerPos.x, playerPos.z, openDoorIds)) {
        this.transition('HUNT', 'Ambush sprung. Visual confirmed.');
        soundCue = 'spot';
      } else if (this.stateTimer > 9.0) {
        this.transition('PATROL', 'Ambush window elapsed. Returning to patrol.');
      }
    } else if (this.state === 'RETREAT') {
      // Briefly vanishes to create dread and uncertainty, then re-emerges far away
      moveSpeed = 4.0;
      if (this.stateTimer < 3.5) {
        this.visible = true;
        const farPoint = { x: 12, z: -10 };
        if (this.pathRecalcTimer <= 0) {
          this.path = findPath(this.pos, farPoint, lockedDoors);
          this.pathRecalcTimer = 2.0;
        }
      } else {
        this.visible = false;
      }

      if (this.stateTimer > 7.5) {
        // Re-emerge at a zone far from player
        const candidates = ZONES.filter(
          (z) => z.id !== 'escape_area' && z.id !== 'patient_room' && dist2D(z.patrolPoint, playerPos) > 12
        );
        const pick = candidates[Math.floor(this.rand() * candidates.length)] ?? ZONES[3];
        this.pos = { ...pick.patrolPoint };
        this.visible = true;
        this.targetZone = pick.id;
        this.transition('PATROL', `Re-emerged inside ${pick.name}.`);
      }
    }

    // --- FOLLOW PATH ---
    if (this.path.length > 0 && this.state !== 'AMBUSH') {
      const next = this.path[0];
      const d = dist2D(this.pos, next);
      if (d < 0.42) {
        this.path.shift();
      } else {
        const vx = (next.x - this.pos.x) / d;
        const vz = (next.z - this.pos.z) / d;
        this.pos.x += vx * Math.min(d, moveSpeed * dt);
        this.pos.z += vz * Math.min(d, moveSpeed * dt);
        const targetRot = Math.atan2(vx, vz);
        let rDiff = targetRot - this.rotationY;
        while (rDiff > Math.PI) rDiff -= Math.PI * 2;
        while (rDiff < -Math.PI) rDiff += Math.PI * 2;
        this.rotationY += rDiff * Math.min(1, dt * 8.5);

        // Open unlocked closed doors when monster approaches
        for (const door of DOORS) {
          if (openDoorIds.has(door.id)) continue;
          if (door.lockedBy && !unlockedDoorIds.has(door.id)) continue;
          if (dist2D(this.pos, { x: door.x, z: door.z }) < 1.35) {
            openedDoorId = door.id;
            break;
          }
        }

        // Monster footstep timing
        this.stepTimer -= dt * (moveSpeed / 2.2);
        if (this.stepTimer <= 0 && this.visible) {
          this.stepTimer = 0.68;
          if (!soundCue) soundCue = 'step';
        }
      }
    }

    const telemetry: ObserverTelemetry = {
      state: this.state,
      position: { ...this.pos },
      rotationY: this.rotationY,
      distanceToPlayer: distToPlayer,
      alertLevel: this.alertLevel,
      targetZone: this.targetZone,
      targetLockerId: this.targetLockerId,
      adaptationLevel: this.memory.adaptationLevel,
      footstepSensitivity: this.memory.footstepSensitivity,
      lockerSuspicion: this.memory.lockerSuspicion,
      ambushReadiness: this.memory.ambushReadiness,
      encounters: this.memory.encounters,
      lockerChecksPerformed: this.memory.lockerChecksPerformed,
      topLockerId: this.getTopLockerId(),
      topRouteZone: this.getTopRouteZone(),
      recentLog: this.recentLog,
      visible: this.visible,
      isAttacking: this.isAttackingAnim > 0,
    };

    return {
      telemetry,
      didAttack,
      attackDamage,
      pulledFromLocker,
      stateChangedTo: prevState !== this.state ? this.state : null,
      openedDoorId,
      soundCue,
    };
  }

  private pickAdaptivePatrolPoint(unlockedDoorIds: Set<string>): Vec2 {
    const unlockedZones = ZONES.filter((z) => {
      if (z.id === 'escape_area') return false;
      if (z.id === 'security_control' && !unlockedDoorIds.has('door_security')) return false;
      if (z.id === 'experimental_chamber' && !unlockedDoorIds.has('door_experimental')) return false;
      if (z.id === 'generator_room' && !unlockedDoorIds.has('door_generator')) return false;
      return true;
    });

    // Weight zones by noise heatmap + route usage memory!
    const weighted = unlockedZones.map((z) => {
      const noise = this.memory.noiseHeatmap[z.id] ?? 0;
      const route = this.memory.routeUsage[z.id] ?? 0;
      const weight = 1 + noise * 0.65 + route * 0.35;
      return { zone: z, weight };
    });

    const total = weighted.reduce((acc, w) => acc + w.weight, 0);
    let r = this.rand() * total;
    for (const item of weighted) {
      r -= item.weight;
      if (r <= 0) {
        this.targetZone = item.zone.id;
        return item.zone.patrolPoint;
      }
    }
    const fallback = unlockedZones[0] ?? ZONES[3];
    this.targetZone = fallback.id;
    return fallback.patrolPoint;
  }

  private findSuspiciousLockerNearby(playerZoneId: ZoneId) {
    const candidates = LOCKERS.filter(
      (l) => dist2D(l, this.pos) < 12 || l.zoneId === playerZoneId
    );
    if (candidates.length === 0) return null;

    // Sort by player visit frequency!
    const ranked = candidates
      .map((l) => ({ locker: l, score: (this.memory.lockerVisits[l.id] ?? 0) * 2 + this.rand() }))
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    const checkThreshold = this.memory.lockerSuspicion > 0.35 ? 0.5 : 1.5;
    if (best && best.score > checkThreshold) {
      return best.locker;
    }
    return null;
  }

  private pickAmbushPoint(
    playerZoneId: ZoneId,
    playerPos: Vec2,
    unlockedDoorIds: Set<string>
  ): Vec2 | null {
    const topRoute = this.getTopRouteZone();
    const candidates = ZONES.filter((z) => {
      if (z.id === 'escape_area' || z.id === playerZoneId) return false;
      if (z.id === 'security_control' && !unlockedDoorIds.has('door_security')) return false;
      if (z.id === 'experimental_chamber' && !unlockedDoorIds.has('door_experimental')) return false;
      if (z.id === 'generator_room' && !unlockedDoorIds.has('door_generator')) return false;
      const d = dist2D(z.patrolPoint, playerPos);
      return d >= 9.5 && d <= 20;
    });

    if (candidates.length === 0) return null;
    const preferred = topRoute ? candidates.find((z) => z.id === topRoute) : null;
    const pick = preferred ?? candidates[Math.floor(this.rand() * candidates.length)];
    return { ...pick.patrolPoint };
  }
}

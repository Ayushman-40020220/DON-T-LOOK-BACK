import { describe, expect, it } from 'vitest';
import { ObserverAI } from '../game/observerAI';

describe('THE OBSERVER adaptive AI', () => {
  it('learns repeated locker hiding spots and raises lockerSuspicion', () => {
    const ai = new ObserverAI();
    const initialSuspicion = ai.memory.lockerSuspicion;
    ai.recordLockerUse('locker_storage_2');
    ai.recordLockerUse('locker_storage_2');
    ai.recordLockerUse('locker_storage_2');
    expect(ai.memory.lockerSuspicion).toBeGreaterThan(initialSuspicion);
    expect(ai.getTopLockerId()).toBe('locker_storage_2');
    expect(ai.recentLog).toContain('locker_storage_2');
  });

  it('adapts footstepSensitivity when players sprint frequently', () => {
    const ai = new ObserverAI();
    const base = ai.memory.footstepSensitivity;
    for (let i = 0; i < 12; i++) {
      ai.recordSound({
        x: 0,
        z: 1,
        radius: 16,
        intensity: 0.65,
        kind: 'footstep_sprint',
        zoneId: 'corridor_south',
        timestamp: Date.now() + i,
      });
    }
    expect(ai.memory.footstepSensitivity).toBeGreaterThan(base);
    expect(ai.memory.adaptationLevel).toBeGreaterThan(0.15);
  });

  it('escalates from PATROL to INVESTIGATE on nearby loud sound events', () => {
    const ai = new ObserverAI();
    ai.pos = { x: 0, z: -10 };
    expect(ai.state).toBe('PATROL');
    ai.recordSound({
      x: 2,
      z: -10,
      radius: 14,
      intensity: 0.7,
      kind: 'door',
      zoneId: 'corridor_north',
      timestamp: Date.now(),
    });
    expect(ai.state).toBe('INVESTIGATE');
  });

  it('escalates to HUNT when player is clearly visible directly ahead', () => {
    const ai = new ObserverAI();
    ai.pos = { x: 0, z: 1 };
    ai.rotationY = 0; // facing +Z
    const res = ai.update({
      dt: 0.2,
      playerPos: { x: 0, z: 5 },
      playerCrouching: false,
      playerSprinting: false,
      playerFlashlightOn: true,
      playerYaw: Math.PI,
      playerHidingLockerId: null,
      playerZoneId: 'main_reception',
      playerAlive: true,
      openDoorIds: new Set(['door_reception_south']),
      unlockedDoorIds: new Set(['door_reception_south']),
      powerRestored: true,
      graceActive: false,
    });
    expect(res.telemetry.state).toBe('HUNT');
    expect(res.soundCue).toBe('spot');
  });

  it('records route usage for repeated zone visits', () => {
    const ai = new ObserverAI();
    const base = {
      dt: 0.1,
      playerCrouching: false,
      playerSprinting: false,
      playerFlashlightOn: false,
      playerYaw: 0,
      playerHidingLockerId: null,
      playerAlive: true,
      openDoorIds: new Set<string>(),
      unlockedDoorIds: new Set<string>(),
      powerRestored: false,
      graceActive: true,
    };
    ai.update({ ...base, playerPos: { x: 0, z: 1 }, playerZoneId: 'corridor_south' });
    ai.update({ ...base, playerPos: { x: 12, z: -5 }, playerZoneId: 'maintenance_tunnel' });
    ai.update({ ...base, playerPos: { x: 0, z: 1 }, playerZoneId: 'corridor_south' });
    expect(ai.getTopRouteZone()).toBe('corridor_south');
    expect(ai.memory.routeUsage.corridor_south).toBe(2);
  });
});

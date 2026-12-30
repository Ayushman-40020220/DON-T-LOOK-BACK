import { describe, expect, it } from 'vitest';
import { DOORS, LOCKERS, PLAYER_SPAWN, ZONES, getZoneAt } from '../data/facilityMap';
import { getAllColliders, hasLineOfSight, resolveCircleCollisions } from '../game/collision';
import { findPath, isCellWalkable } from '../game/pathfinding';

describe('Blackwood Institute facility & collision', () => {
  it('defines all core interconnected facility zones', () => {
    const ids = new Set(ZONES.map((z) => z.id));
    expect(ids.has('patient_room')).toBe(true);
    expect(ids.has('main_reception')).toBe(true);
    expect(ids.has('storage_room')).toBe(true);
    expect(ids.has('corridor_south')).toBe(true);
    expect(ids.has('corridor_north')).toBe(true);
    expect(ids.has('medical_exam')).toBe(true);
    expect(ids.has('research_lab')).toBe(true);
    expect(ids.has('maintenance_tunnel')).toBe(true);
    expect(ids.has('security_control')).toBe(true);
    expect(ids.has('experimental_chamber')).toBe(true);
    expect(ids.has('generator_room')).toBe(true);
    expect(ids.has('escape_area')).toBe(true);
  });

  it('spawns player inside walkable Patient Room 09', () => {
    expect(getZoneAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z).id).toBe('patient_room');
    expect(isCellWalkable(PLAYER_SPAWN.x, PLAYER_SPAWN.z)).toBe(true);
  });

  it('blocks solid walls and closed doors via circle collision resolution', () => {
    const closed = new Set<string>();
    const colliders = getAllColliders(closed);
    // Try pushing north through outer wall z = -20
    const resWall = resolveCircleCollisions(0, -19.95, 0.36, colliders);
    expect(resWall.z).toBeGreaterThan(-19.8);

    // Patient door at (-6, 8) closed should block player
    const resDoor = resolveCircleCollisions(-6.05, 8.0, 0.36, colliders);
    expect(Math.abs(resDoor.x - -6)).toBeGreaterThan(0.3);
  });

  it('respects line-of-sight occlusion for walls, closed doors, and glass partitions', () => {
    const noOpen = new Set<string>();
    // Solid wall between patient room and reception blocks LOS when door closed
    expect(hasLineOfSight(-8, 8, -4, 8, noOpen)).toBe(false);
    // Opening the patient door clears LOS
    expect(hasLineOfSight(-8, 8, -4, 8, new Set(['door_patient']))).toBe(true);
    // Glass partition between medical exam (-6,-5) and research lab lets LOS through
    expect(hasLineOfSight(-8, -5, -4, -5, noOpen)).toBe(true);
  });

  it('places hiding lockers inside valid facility bounds', () => {
    expect(LOCKERS.length).toBeGreaterThanOrEqual(8);
    for (const lk of LOCKERS) {
      expect(lk.x).toBeGreaterThan(-18);
      expect(lk.x).toBeLessThan(18);
      expect(lk.z).toBeGreaterThan(-20);
      expect(lk.z).toBeLessThan(20);
    }
  });

  it('computes A* navigation paths across wings', () => {
    const path = findPath({ x: -12, z: 8 }, { x: 12, z: -5 });
    expect(path.length).toBeGreaterThan(3);
    const last = path[path.length - 1];
    expect(Math.hypot(last.x - 12, last.z - -5)).toBeLessThan(1.5);
  });

  it('ensures exit blast door is properly gated by exit_ready flag', () => {
    const exitDoor = DOORS.find((d) => d.isExit);
    expect(exitDoor).toBeDefined();
    expect(exitDoor?.lockedBy).toBe('exit_ready');
  });
});

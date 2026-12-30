import { DOORS, LOCKERS, PROPS, WALLS } from '../data/facilityMap';
import type { AABB2D, Vec2 } from '../types/game';

/** Build static solid AABBs for walls, solid props, and closed lockers. */
export function buildStaticColliders(): AABB2D[] {
  const boxes: AABB2D[] = [];

  for (const w of WALLS) {
    boxes.push({
      minX: w.x - w.w / 2,
      maxX: w.x + w.w / 2,
      minZ: w.z - w.d / 2,
      maxZ: w.z + w.d / 2,
      blocksSight: w.kind !== 'glass' && w.kind !== 'fence',
    });
  }

  for (const p of PROPS) {
    if (!p.solid) continue;
    const hw = (p.w ?? 1.0) / 2;
    const hd = (p.d ?? 1.0) / 2;
    boxes.push({
      minX: p.x - hw,
      maxX: p.x + hw,
      minZ: p.z - hd,
      maxZ: p.z + hd,
      id: p.id,
      blocksSight: p.kind === 'generator' || p.kind === 'server_rack' || p.kind === 'containment_pod' || p.kind === 'monitor_bank',
    });
  }

  for (const lk of LOCKERS) {
    boxes.push({
      minX: lk.x - 0.38,
      maxX: lk.x + 0.38,
      minZ: lk.z - 0.42,
      maxZ: lk.z + 0.42,
      id: lk.id,
      blocksSight: true,
    });
  }

  return boxes;
}

export function buildDoorColliders(openDoorIds: Set<string>): AABB2D[] {
  const boxes: AABB2D[] = [];
  for (const d of DOORS) {
    if (openDoorIds.has(d.id)) continue;
    const width = d.width ?? 1.9;
    const thick = 0.22;
    if (d.orientation === 'h') {
      boxes.push({
        minX: d.x - width / 2,
        maxX: d.x + width / 2,
        minZ: d.z - thick / 2,
        maxZ: d.z + thick / 2,
        id: d.id,
        isDoor: true,
        blocksSight: true,
      });
    } else {
      boxes.push({
        minX: d.x - thick / 2,
        maxX: d.x + thick / 2,
        minZ: d.z - width / 2,
        maxZ: d.z + width / 2,
        id: d.id,
        isDoor: true,
        blocksSight: true,
      });
    }
  }
  return boxes;
}

const STATIC_COLLIDERS = buildStaticColliders();

export function getAllColliders(openDoorIds: Set<string>): AABB2D[] {
  return [...STATIC_COLLIDERS, ...buildDoorColliders(openDoorIds)];
}

export function getStaticColliders(): AABB2D[] {
  return STATIC_COLLIDERS;
}

/** Smooth circle-vs-AABB swept sliding collision resolution in XZ plane. */
export function resolveCircleCollisions(
  x: number,
  z: number,
  radius: number,
  colliders: AABB2D[]
): Vec2 {
  let rx = x;
  let rz = z;

  // Run 3 iterations for crisp corner sliding
  for (let iter = 0; iter < 3; iter++) {
    for (const box of colliders) {
      const closestX = Math.max(box.minX, Math.min(rx, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(rz, box.maxZ));
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Center inside box — push out nearest edge
          const penLeft = Math.abs(rx - box.minX);
          const penRight = Math.abs(box.maxX - rx);
          const penTop = Math.abs(rz - box.minZ);
          const penBottom = Math.abs(box.maxZ - rz);
          const m = Math.min(penLeft, penRight, penTop, penBottom);
          if (m === penLeft) rx = box.minX - radius;
          else if (m === penRight) rx = box.maxX + radius;
          else if (m === penTop) rz = box.minZ - radius;
          else rz = box.maxZ + radius;
        }
      }
    }
  }

  return { x: rx, z: rz };
}

/** Segment vs AABB intersection test (slab method). */
export function segmentIntersectsAABB(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: AABB2D
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < box.minX || ax > box.maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (box.minX - ax) * inv;
    let t2 = (box.maxX - ax) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < box.minZ || az > box.maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (box.minZ - az) * inv;
    let t2 = (box.maxZ - az) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return true;
}

/** Returns true if line of sight is unobstructed between two points. */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  openDoorIds: Set<string>,
  ignoreDoors = false
): boolean {
  for (const box of STATIC_COLLIDERS) {
    if (box.blocksSight === false) continue;
    if (segmentIntersectsAABB(ax, az, bx, bz, box)) return false;
  }
  if (!ignoreDoors) {
    for (const box of buildDoorColliders(openDoorIds)) {
      if (segmentIntersectsAABB(ax, az, bx, bz, box)) return false;
    }
  }
  return true;
}

export function dist2D(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

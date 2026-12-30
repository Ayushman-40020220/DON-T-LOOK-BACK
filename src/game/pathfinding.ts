import { DOORS, MAP_BOUNDS } from '../data/facilityMap';
import type { Vec2 } from '../types/game';
import { getStaticColliders } from './collision';

const CELL_SIZE = 1.0;
const GRID_MIN_X = MAP_BOUNDS.minX;
const GRID_MIN_Z = MAP_BOUNDS.minZ;
const COLS = Math.round((MAP_BOUNDS.maxX - MAP_BOUNDS.minX) / CELL_SIZE);
const ROWS = Math.round((MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ) / CELL_SIZE);

// Build walkability grid once from static colliders (doors are navigable except locked restricted doors)
const STATIC_COLLIDERS = getStaticColliders();
const WALKABLE: boolean[][] = Array.from({ length: ROWS }, () => Array(COLS).fill(true));

for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    const wx = GRID_MIN_X + (c + 0.5) * CELL_SIZE;
    const wz = GRID_MIN_Z + (r + 0.5) * CELL_SIZE;
    const pad = 0.28;
    for (const box of STATIC_COLLIDERS) {
      if (
        wx + pad > box.minX &&
        wx - pad < box.maxX &&
        wz + pad > box.minZ &&
        wz - pad < box.maxZ
      ) {
        WALKABLE[r][c] = false;
        break;
      }
    }
  }
}

export function worldToGrid(x: number, z: number): { c: number; r: number } {
  return {
    c: Math.max(0, Math.min(COLS - 1, Math.floor((x - GRID_MIN_X) / CELL_SIZE))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((z - GRID_MIN_Z) / CELL_SIZE))),
  };
}

export function gridToWorld(c: number, r: number): Vec2 {
  return {
    x: GRID_MIN_X + (c + 0.5) * CELL_SIZE,
    z: GRID_MIN_Z + (r + 0.5) * CELL_SIZE,
  };
}

function nearestWalkable(c: number, r: number): { c: number; r: number } {
  if (WALKABLE[r]?.[c]) return { c, r };
  for (let radius = 1; radius <= 5; radius++) {
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && WALKABLE[nr][nc]) {
          return { c: nc, r: nr };
        }
      }
    }
  }
  return { c, r };
}

function isDoorBlockedForAI(x: number, z: number, lockedDoorIds: Set<string>): boolean {
  if (lockedDoorIds.size === 0) return false;
  for (const d of DOORS) {
    if (!lockedDoorIds.has(d.id)) continue;
    const hw = (d.width ?? 1.9) / 2 + 0.15;
    if (d.orientation === 'h') {
      if (Math.abs(x - d.x) < hw && Math.abs(z - d.z) < 0.7) return true;
    } else {
      if (Math.abs(z - d.z) < hw && Math.abs(x - d.x) < 0.7) return true;
    }
  }
  return false;
}

const DIRS = [
  { dc: 1, dr: 0, cost: 1 },
  { dc: -1, dr: 0, cost: 1 },
  { dc: 0, dr: 1, cost: 1 },
  { dc: 0, dr: -1, cost: 1 },
  { dc: 1, dr: 1, cost: 1.414 },
  { dc: -1, dr: 1, cost: 1.414 },
  { dc: 1, dr: -1, cost: 1.414 },
  { dc: -1, dr: -1, cost: 1.414 },
];

/**
 * Deterministic A* pathfinder over Blackwood Institute navgrid.
 * Returns a list of world-space waypoints from start (exclusive) to goal (inclusive).
 */
export function findPath(
  start: Vec2,
  goal: Vec2,
  lockedDoorIds: Set<string> = new Set()
): Vec2[] {
  const sRaw = worldToGrid(start.x, start.z);
  const gRaw = worldToGrid(goal.x, goal.z);
  const s = nearestWalkable(sRaw.c, sRaw.r);
  const g = nearestWalkable(gRaw.c, gRaw.r);

  if (s.c === g.c && s.r === g.r) return [goal];

  const key = (c: number, r: number) => r * COLS + c;
  const open = new Set<number>([key(s.c, s.r)]);
  const closed = new Set<number>();
  const cameFrom = new Map<number, number>();
  const gScore = new Map<number, number>([[key(s.c, s.r), 0]]);
  const fScore = new Map<number, number>([
    [key(s.c, s.r), Math.hypot(g.c - s.c, g.r - s.r)],
  ]);

  let bestKey = key(s.c, s.r);
  let bestH = Math.hypot(g.c - s.c, g.r - s.r);
  let expansions = 0;

  while (open.size > 0 && expansions < 1600) {
    expansions++;
    let current = -1;
    let lowestF = Infinity;
    for (const k of open) {
      const f = fScore.get(k) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = k;
      }
    }
    if (current === -1) break;

    const cc = current % COLS;
    const cr = Math.floor(current / COLS);

    if (cc === g.c && cr === g.r) {
      return reconstructPath(cameFrom, current, goal);
    }

    open.delete(current);
    closed.add(current);

    for (const dir of DIRS) {
      const nc = cc + dir.dc;
      const nr = cr + dir.dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      if (!WALKABLE[nr][nc]) continue;

      // Prevent diagonal corner clipping
      if (dir.dc !== 0 && dir.dr !== 0) {
        if (!WALKABLE[cr][nc] || !WALKABLE[nr][cc]) continue;
      }

      const nKey = key(nc, nr);
      if (closed.has(nKey)) continue;

      const worldPt = gridToWorld(nc, nr);
      if (isDoorBlockedForAI(worldPt.x, worldPt.z, lockedDoorIds)) continue;

      const tentativeG = (gScore.get(current) ?? Infinity) + dir.cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, current);
        gScore.set(nKey, tentativeG);
        const h = Math.hypot(g.c - nc, g.r - nr);
        fScore.set(nKey, tentativeG + h);
        open.add(nKey);
        if (h < bestH) {
          bestH = h;
          bestKey = nKey;
        }
      }
    }
  }

  // Fallback to closest reachable node
  return reconstructPath(cameFrom, bestKey, gridToWorld(bestKey % COLS, Math.floor(bestKey / COLS)));
}

function reconstructPath(cameFrom: Map<number, number>, endKey: number, exactGoal: Vec2): Vec2[] {
  const path: Vec2[] = [];
  let cur: number | undefined = endKey;
  while (cur !== undefined) {
    const c = cur % COLS;
    const r = Math.floor(cur / COLS);
    path.push(gridToWorld(c, r));
    cur = cameFrom.get(cur);
  }
  path.reverse();
  if (path.length > 0) {
    path.shift(); // skip start cell
  }
  if (path.length === 0) {
    path.push(exactGoal);
  }
  // Thin out collinear redundant points slightly for smooth motion
  return path;
}

export function isCellWalkable(x: number, z: number): boolean {
  const { c, r } = worldToGrid(x, z);
  return Boolean(WALKABLE[r]?.[c]);
}

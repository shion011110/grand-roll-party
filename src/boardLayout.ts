import type { BoardTileData } from './types';

export interface BoardBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
}

const TILE_STEP = 2.65;

/**
 * Generates a clean winding serpentine tabletop path from tile 0 (Start) to tileCount (Goal).
 * Scales gracefully from 10 tiles to 100 tiles without overlapping tiles.
 */
export function buildBoardLayout(
  tileCount: number,
  tileAssignments: Record<number, string>
): { tiles: BoardTileData[]; bounds: BoardBounds } {
  const totalNodes = tileCount + 1; // 0 (Start) .. tileCount (Goal)
  const cols = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(totalNodes * 1.45))));

  const rawPoints: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i < totalNodes; i++) {
    const row = Math.floor(i / cols);
    const colInRow = i % cols;
    const isEvenRow = row % 2 === 0;
    const col = isEvenRow ? colInRow : cols - 1 - colInRow;

    // Gentle organic curve so the serpentine board feels handcrafted
    const curveZ = Math.sin((col / Math.max(1, cols - 1)) * Math.PI) * 0.45 * (isEvenRow ? -1 : 1);
    const x = col * TILE_STEP;
    const z = row * (TILE_STEP * 1.18) + curveZ;
    const y = 0.14 + Math.sin(i * 0.55) * 0.04;
    rawPoints.push({ x, y, z });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of rawPoints) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }

  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;

  const tiles: BoardTileData[] = rawPoints.map((p, i) => ({
    index: i,
    x: p.x - cx,
    y: p.y,
    z: p.z - cz,
    eventId: i === 0 || i === tileCount ? 'normal' : tileAssignments[i] || 'normal',
  }));

  const width = Math.max(8, maxX - minX + 6.5);
  const depth = Math.max(8, maxZ - minZ + 6.5);

  return {
    tiles,
    bounds: {
      minX: -width * 0.5,
      maxX: width * 0.5,
      minZ: -depth * 0.5,
      maxZ: depth * 0.5,
      width,
      depth,
      centerX: 0,
      centerZ: 0,
    },
  };
}

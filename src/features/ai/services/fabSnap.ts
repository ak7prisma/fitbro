export type FabCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export type FabBounds = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export type FabPoint = {
  x: number;
  y: number;
};

export const AI_FAB_SIZE = 56;
const AI_FAB_HORIZONTAL_MARGIN = 16;
const AI_FAB_BOTTOM_CLEARANCE = 92;

/**
 * Computes safe screen-edge bounds for the draggable AI FAB so it stays
 * inside the viewport without colliding with status bar or floating tab bar.
 */
export function computeFabBounds(params: {
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  size?: number;
}): FabBounds {
  const size = params.size ?? AI_FAB_SIZE;
  const minX = AI_FAB_HORIZONTAL_MARGIN;
  const maxX = Math.max(minX, params.width - AI_FAB_HORIZONTAL_MARGIN - size);
  const minY = Math.max(params.topInset + 12, 16);
  const maxY = Math.max(minY, params.height - params.bottomInset - AI_FAB_BOTTOM_CLEARANCE - size);

  return { minX, maxX, minY, maxY };
}

/** Clamps any candidate coordinate into the safe FAB bounds. */
export function clampFabPoint(point: FabPoint, bounds: FabBounds): FabPoint {
  return {
    x: Math.min(bounds.maxX, Math.max(bounds.minX, point.x)),
    y: Math.min(bounds.maxY, Math.max(bounds.minY, point.y)),
  };
}

/** Resolves exact X/Y coordinates for a given corner within bounds. */
export function getCornerPosition(corner: FabCorner, bounds: FabBounds): FabPoint {
  const isLeft = corner === 'top-left' || corner === 'bottom-left';
  const isTop = corner === 'top-left' || corner === 'top-right';
  return {
    x: isLeft ? bounds.minX : bounds.maxX,
    y: isTop ? bounds.minY : bounds.maxY,
  };
}

/** Snaps any coordinate to the nearest of the four screen corners. */
export function snapToNearestCorner(
  point: FabPoint,
  bounds: FabBounds
): { corner: FabCorner; position: FabPoint } {
  const clamped = clampFabPoint(point, bounds);
  const midX = (bounds.minX + bounds.maxX) / 2;
  const midY = (bounds.minY + bounds.maxY) / 2;

  const horizontal = clamped.x <= midX ? 'left' : 'right';
  const vertical = clamped.y <= midY ? 'top' : 'bottom';
  const corner = `${vertical}-${horizontal}` as FabCorner;

  return {
    corner,
    position: getCornerPosition(corner, bounds),
  };
}

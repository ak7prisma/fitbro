/// <reference types="jest" />
import {
  clampFabPoint,
  computeFabBounds,
  getCornerPosition,
  snapToNearestCorner,
} from '../fabSnap';

describe('AI FAB snap-to-corner geometry', () => {
  const bounds = computeFabBounds({
    width: 390,
    height: 844,
    topInset: 47,
    bottomInset: 34,
  });

  it('computes safe min/max bounds around status bar and bottom tab bar', () => {
    expect(bounds.minX).toBe(16);
    expect(bounds.maxX).toBe(390 - 16 - 56);
    expect(bounds.minY).toBe(59);
    expect(bounds.maxY).toBe(844 - 34 - 92 - 56);
  });

  it('clamps points outside the viewport inside safe bounds', () => {
    expect(clampFabPoint({ x: -100, y: 0 }, bounds)).toEqual({
      x: bounds.minX,
      y: bounds.minY,
    });
    expect(clampFabPoint({ x: 999, y: 999 }, bounds)).toEqual({
      x: bounds.maxX,
      y: bounds.maxY,
    });
  });

  it('snaps released positions to the nearest corner of the four corners', () => {
    expect(snapToNearestCorner({ x: 20, y: 80 }, bounds)).toEqual({
      corner: 'top-left',
      position: getCornerPosition('top-left', bounds),
    });

    expect(snapToNearestCorner({ x: 320, y: 70 }, bounds)).toEqual({
      corner: 'top-right',
      position: getCornerPosition('top-right', bounds),
    });

    expect(snapToNearestCorner({ x: 40, y: 650 }, bounds)).toEqual({
      corner: 'bottom-left',
      position: getCornerPosition('bottom-left', bounds),
    });

    expect(snapToNearestCorner({ x: 300, y: 650 }, bounds)).toEqual({
      corner: 'bottom-right',
      position: getCornerPosition('bottom-right', bounds),
    });
  });
});

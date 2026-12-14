/** Side of the square grayscale grid native code samples from the main face. */
export const LUMA_GRID_SIZE = 64;

export type LumaStats = {
  /** Mean luma, 0 (black) to 1 (white). */
  brightness: number;
  /**
   * Variance of the Laplacian over the grid: low when the face is blurred. Comparable
   * across devices because the grid always has the same size.
   */
  sharpness: number;
};

/**
 * Brightness and sharpness of a square grid of 8-bit luma values, row by row.
 * Returns null when the grid is not LUMA_GRID_SIZE x LUMA_GRID_SIZE.
 */
export function lumaStats(grid: readonly number[]): LumaStats | null {
  const n = LUMA_GRID_SIZE;
  if (grid.length !== n * n) {
    return null;
  }
  const at = (x: number, y: number) => grid[y * n + x]!;

  let sum = 0;
  for (const value of grid) {
    sum += value;
  }

  let lapSum = 0;
  let lapSquares = 0;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const lap =
        4 * at(x, y) -
        at(x - 1, y) -
        at(x + 1, y) -
        at(x, y - 1) -
        at(x, y + 1);
      lapSum += lap;
      lapSquares += lap * lap;
    }
  }
  const count = (n - 2) * (n - 2);
  const mean = lapSum / count;
  return {
    brightness: sum / grid.length / 255,
    sharpness: lapSquares / count - mean * mean,
  };
}

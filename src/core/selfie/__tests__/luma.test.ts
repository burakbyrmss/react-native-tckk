import { LUMA_GRID_SIZE, lumaStats } from '../luma';

const N = LUMA_GRID_SIZE;
const grid = (f: (x: number, y: number) => number) =>
  Array.from({ length: N * N }, (_, i) => f(i % N, Math.floor(i / N)));

describe('lumaStats', () => {
  it('measures brightness as mean luma from 0 to 1', () => {
    expect(lumaStats(grid(() => 0))?.brightness).toBe(0);
    expect(lumaStats(grid(() => 255))?.brightness).toBe(1);
    expect(lumaStats(grid(() => 51))?.brightness).toBeCloseTo(0.2);
  });

  it('gives a flat image no sharpness and a checkerboard a lot', () => {
    expect(lumaStats(grid(() => 128))?.sharpness).toBe(0);
    const checker = lumaStats(grid((x, y) => ((x + y) % 2 ? 255 : 0)))!;
    expect(checker.sharpness).toBeGreaterThan(10000);
  });

  it('ranks a blurred edge below a sharp one', () => {
    const sharp = lumaStats(grid((x) => (x < N / 2 ? 40 : 200)))!;
    const soft = lumaStats(
      grid((x) => 40 + (160 * Math.min(Math.max(x - N / 2 + 8, 0), 16)) / 16)
    )!;
    expect(sharp.sharpness).toBeGreaterThan(soft.sharpness);
  });

  it('rejects a grid of the wrong size', () => {
    expect(lumaStats([1, 2, 3])).toBeNull();
  });
});

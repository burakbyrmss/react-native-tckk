/** A rectangle in normalized coordinates (0 to 1) of an image or view, origin top-left. */
export type Rect = { x: number; y: number; width: number; height: number };

/** A width and height, in points or pixels depending on context. */
export type Size = { width: number; height: number };

/** ID-1 card format (ISO/IEC 7810): 85.60 mm by 53.98 mm. */
export const CARD_ASPECT_RATIO = 85.6 / 53.98;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Clips a rect to the unit square. */
export function clampRect(rect: Rect): Rect {
  const x = clamp01(rect.x);
  const y = clamp01(rect.y);
  return {
    x,
    y,
    width: Math.max(0, clamp01(rect.x + rect.width) - x),
    height: Math.max(0, clamp01(rect.y + rect.height) - y),
  };
}

/**
 * Maps a rect drawn over a camera preview to the same region of a camera image.
 * The preview fills its view and is centered (aspect fill), as both native camera views do.
 */
export function mapViewRectToImage(rect: Rect, view: Size, image: Size): Rect {
  const scale = Math.max(view.width / image.width, view.height / image.height);
  const visibleWidth = view.width / scale / image.width;
  const visibleHeight = view.height / scale / image.height;
  return clampRect({
    x: (1 - visibleWidth) / 2 + rect.x * visibleWidth,
    y: (1 - visibleHeight) / 2 + rect.y * visibleHeight,
    width: rect.width * visibleWidth,
    height: rect.height * visibleHeight,
  });
}

/** Grows a rect by `margin` (a fraction of its own size) on every side, clipped to the unit square. */
export function expandRect(rect: Rect, margin: number): Rect {
  return clampRect({
    x: rect.x - rect.width * margin,
    y: rect.y - rect.height * margin,
    width: rect.width * (1 + 2 * margin),
    height: rect.height * (1 + 2 * margin),
  });
}

/** Expresses `inner` (in the same space as `outer`) relative to `outer`. */
export function relativeTo(inner: Rect, outer: Rect): Rect {
  return {
    x: (inner.x - outer.x) / outer.width,
    y: (inner.y - outer.y) / outer.height,
    width: inner.width / outer.width,
    height: inner.height / outer.height,
  };
}

/** The inverse of `relativeTo`: places a rect given relative to `outer` in `outer`'s space. */
export function absoluteIn(inner: Rect, outer: Rect): Rect {
  return {
    x: outer.x + inner.x * outer.width,
    y: outer.y + inner.y * outer.height,
    width: inner.width * outer.width,
    height: inner.height * outer.height,
  };
}

export function containsCenterOf(outer: Rect, inner: Rect): boolean {
  const cx = inner.x + inner.width / 2;
  const cy = inner.y + inner.height / 2;
  return (
    cx >= outer.x &&
    cx <= outer.x + outer.width &&
    cy >= outer.y &&
    cy <= outer.y + outer.height
  );
}

/**
 * The card-shaped guide frame drawn over the preview, normalized to the view.
 * It takes 88% of the view's width, or 60% of its height when the view is wide.
 */
export function guideFrame(view: Size): Rect {
  let width = view.width * 0.88;
  let height = width / CARD_ASPECT_RATIO;
  if (height > view.height * 0.6) {
    height = view.height * 0.6;
    width = height * CARD_ASPECT_RATIO;
  }
  return {
    x: (view.width - width) / 2 / view.width,
    y: (view.height - height) / 2 / view.height,
    width: width / view.width,
    height: height / view.height,
  };
}

/**
 * Where the Card Portrait sits on the Front Side, relative to the card, with a margin.
 * Approximate: to be calibrated on real cards (see docs/spikes/0002-card-scan.md).
 */
export const CARD_PORTRAIT_REGION: Rect = {
  x: 0.02,
  y: 0.17,
  width: 0.33,
  height: 0.7,
};

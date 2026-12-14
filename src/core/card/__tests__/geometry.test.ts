import {
  absoluteIn,
  CARD_ASPECT_RATIO,
  clampRect,
  expandRect,
  containsCenterOf,
  guideFrame,
  mapViewRectToImage,
  relativeTo,
} from '../geometry';

describe('mapViewRectToImage', () => {
  it('is the identity when view and image have the same shape', () => {
    const rect = { x: 0.1, y: 0.2, width: 0.5, height: 0.3 };
    expect(
      mapViewRectToImage(
        rect,
        { width: 300, height: 400 },
        { width: 3000, height: 4000 }
      )
    ).toEqual(rect);
  });

  it('accounts for the image cropped at the sides of a taller view', () => {
    // A 3:4 image fills a 1:2 view: only the middle two thirds of its width are visible.
    const mapped = mapViewRectToImage(
      { x: 0, y: 0, width: 1, height: 1 },
      { width: 100, height: 200 },
      { width: 300, height: 400 }
    );
    expect(mapped.x).toBeCloseTo(1 / 6);
    expect(mapped.width).toBeCloseTo(2 / 3);
    expect(mapped.y).toBeCloseTo(0);
    expect(mapped.height).toBeCloseTo(1);
  });

  it('accounts for the image cropped at the top and bottom of a wider view', () => {
    const mapped = mapViewRectToImage(
      { x: 0, y: 0.5, width: 1, height: 0.5 },
      { width: 400, height: 100 },
      { width: 400, height: 400 }
    );
    expect(mapped.x).toBeCloseTo(0);
    expect(mapped.y).toBeCloseTo(0.5);
    expect(mapped.height).toBeCloseTo(0.125);
  });
});

describe('clampRect', () => {
  it('clips to the unit square', () => {
    expect(clampRect({ x: -0.1, y: 0.9, width: 0.5, height: 0.5 })).toEqual({
      x: 0,
      y: 0.9,
      width: 0.4,
      height: expect.closeTo(0.1),
    });
  });

  it('gives an empty rect when entirely outside', () => {
    expect(clampRect({ x: 1.5, y: -2, width: 0.2, height: 0.2 })).toEqual({
      x: 1,
      y: 0,
      width: 0,
      height: 0,
    });
  });
});

describe('relativeTo and absoluteIn', () => {
  const outer = { x: 0.2, y: 0.1, width: 0.5, height: 0.4 };
  const inner = { x: 0.3, y: 0.2, width: 0.1, height: 0.2 };

  it('round-trip', () => {
    const back = absoluteIn(relativeTo(inner, outer), outer);
    expect(back.x).toBeCloseTo(inner.x);
    expect(back.y).toBeCloseTo(inner.y);
    expect(back.width).toBeCloseTo(inner.width);
    expect(back.height).toBeCloseTo(inner.height);
  });
});

describe('containsCenterOf', () => {
  const outer = { x: 0, y: 0, width: 0.5, height: 0.5 };
  it('checks the center point only', () => {
    expect(
      containsCenterOf(outer, { x: 0.4, y: 0.4, width: 0.2, height: 0.2 })
    ).toBe(true);
    expect(
      containsCenterOf(outer, { x: 0.45, y: 0.1, width: 0.2, height: 0.1 })
    ).toBe(false);
    expect(
      containsCenterOf(outer, { x: 0.1, y: 0.45, width: 0.1, height: 0.2 })
    ).toBe(false);
  });
});

describe('guideFrame', () => {
  it('is card-shaped and centered in a portrait view', () => {
    const view = { width: 400, height: 800 };
    const frame = guideFrame(view);
    expect(frame.width).toBeCloseTo(0.88);
    expect(frame.x).toBeCloseTo(0.06);
    expect(
      (frame.width * view.width) / (frame.height * view.height)
    ).toBeCloseTo(CARD_ASPECT_RATIO);
    expect(frame.y + frame.height / 2).toBeCloseTo(0.5);
  });

  it('is limited by height in a wide view', () => {
    const view = { width: 1000, height: 300 };
    const frame = guideFrame(view);
    expect(frame.height).toBeCloseTo(0.6);
    expect(
      (frame.width * view.width) / (frame.height * view.height)
    ).toBeCloseTo(CARD_ASPECT_RATIO);
    expect(frame.x + frame.width / 2).toBeCloseTo(0.5);
  });
});

describe('expandRect', () => {
  it('grows by a fraction of its size and stays in the unit square', () => {
    const grown = expandRect({ x: 0.1, y: 0.4, width: 0.5, height: 0.2 }, 0.1);
    expect(grown.x).toBeCloseTo(0.05);
    expect(grown.width).toBeCloseTo(0.6);
    expect(grown.y).toBeCloseTo(0.38);
    expect(grown.height).toBeCloseTo(0.24);
    expect(expandRect({ x: 0, y: 0, width: 1, height: 1 }, 0.2)).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  });
});

import { foldTurkish, linesInRegion, toTurkishUpperCase } from '../text';

describe('toTurkishUpperCase', () => {
  it('applies the dotted and dotless i rules', () => {
    expect(toTurkishUpperCase('kişi ılık')).toBe('KİŞİ ILIK');
  });
});

describe('foldTurkish', () => {
  it('reduces Turkish letters to the MRZ alphabet', () => {
    expect(foldTurkish('çğıöşü ÇĞİÖŞÜ âîû')).toBe('CGIOSU CGIOSU AIU');
  });
});

describe('linesInRegion', () => {
  it('keeps lines centered in the region, relative to it', () => {
    const region = { x: 0.5, y: 0.5, width: 0.5, height: 0.5 };
    const lines = [
      { text: 'in', box: { x: 0.6, y: 0.6, width: 0.1, height: 0.1 } },
      { text: 'out', box: { x: 0.1, y: 0.1, width: 0.1, height: 0.1 } },
    ];
    const kept = linesInRegion(lines, region);
    expect(kept).toHaveLength(1);
    expect(kept[0]!.text).toBe('in');
    expect(kept[0]!.box.x).toBeCloseTo(0.2);
    expect(kept[0]!.box.width).toBeCloseTo(0.2);
  });
});

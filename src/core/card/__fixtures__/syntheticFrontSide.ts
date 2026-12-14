import { SYNTHETIC_ID_NUMBER } from '../../mrz/__fixtures__/buildTd1';
import type { TextLine } from '../text';

/**
 * Text lines of a SYNTHETIC Front Side, laid out like the Identity Card's Visual Zone,
 * in card coordinates. It matches SYNTHETIC_CARD in buildTd1.ts. Never use real card data.
 */
export type SyntheticFrontValues = {
  idNumber: string;
  surname: string;
  givenNames: string;
  birthDate: string;
  sex: string;
  documentNumber: string;
  nationality: string;
  expiryDate: string;
};

export const SYNTHETIC_FRONT_VALUES: SyntheticFrontValues = {
  idNumber: SYNTHETIC_ID_NUMBER,
  surname: 'ÖRNEK',
  givenNames: 'TEST KİŞİ',
  birthDate: '01.01.1990',
  sex: 'K/F',
  documentNumber: 'Z00T00001',
  nationality: 'T.C./TUR',
  expiryDate: '01.01.2033',
};

type Slot = {
  field: keyof SyntheticFrontValues;
  label: string;
  x: number;
  y: number;
};

const SLOTS: readonly Slot[] = [
  {
    field: 'idNumber',
    label: 'T.C. Kimlik No / TR Identity No',
    x: 0.36,
    y: 0.2,
  },
  { field: 'surname', label: 'Soyadı / Surname', x: 0.36, y: 0.32 },
  { field: 'givenNames', label: 'Adı / Given Name(s)', x: 0.36, y: 0.44 },
  {
    field: 'birthDate',
    label: 'Doğum Tarihi / Date of Birth',
    x: 0.36,
    y: 0.56,
  },
  { field: 'sex', label: 'Cinsiyeti / Gender', x: 0.7, y: 0.56 },
  { field: 'documentNumber', label: 'Seri No / Document No', x: 0.36, y: 0.68 },
  { field: 'nationality', label: 'Uyruğu / Nationality', x: 0.7, y: 0.68 },
  {
    field: 'expiryDate',
    label: 'Son Geçerlilik / Valid Until',
    x: 0.36,
    y: 0.8,
  },
];

const LINE_HEIGHT = 0.04;

export type FrontLinesOptions = {
  /** Replace values; null leaves the value out. */
  values?: Partial<Record<keyof SyntheticFrontValues, string | null>>;
  /** Labels to leave out, as if the recognizer missed them. */
  withoutLabels?: ReadonlyArray<keyof SyntheticFrontValues>;
};

const line = (text: string, x: number, y: number): TextLine => ({
  text,
  box: { x, y, width: 0.3, height: LINE_HEIGHT },
});

export function syntheticFrontLines(
  options: FrontLinesOptions = {}
): TextLine[] {
  const values = { ...SYNTHETIC_FRONT_VALUES, ...options.values };
  const lines = [
    line('TÜRKİYE CUMHURİYETİ KİMLİK KARTI', 0.2, 0.03),
    line('REPUBLIC OF TÜRKİYE IDENTITY CARD', 0.2, 0.08),
  ];
  for (const slot of SLOTS) {
    if (!options.withoutLabels?.includes(slot.field)) {
      lines.push(line(slot.label, slot.x, slot.y));
    }
    const value = values[slot.field];
    if (value !== null) {
      lines.push(line(value, slot.x, slot.y + LINE_HEIGHT + 0.01));
    }
  }
  return lines;
}

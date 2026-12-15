import { DEFAULT_CAPTURE_THEME, type CaptureTheme } from '../ui/theme';

/** Colors and shapes of the Card Scan screen; the same as every capture screen. */
export type CardScanTheme = CaptureTheme;

/** The theme `CardScan` uses for anything the `theme` prop leaves out. */
export const DEFAULT_CARD_SCAN_THEME: CardScanTheme = DEFAULT_CAPTURE_THEME;

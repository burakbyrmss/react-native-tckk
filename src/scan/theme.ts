/** Colors and shapes of the Card Scan screen. Override any of them with the `theme` prop. */
export type CardScanTheme = {
  /** Frame border while looking for the card. */
  frameColor: string;
  /** Frame border while capturing. */
  activeColor: string;
  /** Dims the camera outside the frame. */
  overlayColor: string;
  textColor: string;
  buttonColor: string;
  buttonTextColor: string;
  frameRadius: number;
  fontFamily?: string;
};

export const DEFAULT_CARD_SCAN_THEME: CardScanTheme = {
  frameColor: '#FFFFFF',
  activeColor: '#2ECC71',
  overlayColor: 'rgba(0, 0, 0, 0.6)',
  textColor: '#FFFFFF',
  buttonColor: 'rgba(255, 255, 255, 0.18)',
  buttonTextColor: '#FFFFFF',
  frameRadius: 14,
};

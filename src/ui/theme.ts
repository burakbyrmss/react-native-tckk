/** Colors and shapes of the SDK's capture screens. Override any of them with the `theme` prop. */
export type CaptureTheme = {
  /** Guide frame border while looking. */
  frameColor: string;
  /** Guide frame border while capturing. */
  activeColor: string;
  /** Dims the camera outside the guide frame. */
  overlayColor: string;
  textColor: string;
  buttonColor: string;
  buttonTextColor: string;
  frameRadius: number;
  fontFamily?: string;
};

/** The theme `CardScan` and `SelfieCapture` use for anything the `theme` prop leaves out. */
export const DEFAULT_CAPTURE_THEME: CaptureTheme = {
  frameColor: '#FFFFFF',
  activeColor: '#2ECC71',
  overlayColor: 'rgba(0, 0, 0, 0.6)',
  textColor: '#FFFFFF',
  buttonColor: 'rgba(255, 255, 255, 0.18)',
  buttonTextColor: '#FFFFFF',
  frameRadius: 14,
};

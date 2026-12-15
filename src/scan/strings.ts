/** Every text the Card Scan screen shows. Override any of them with the `strings` prop. */
export type CardScanStrings = {
  frontStep: string;
  frontHint: string;
  backStep: string;
  backHint: string;
  holdStill: string;
  cancel: string;
  torch: string;
  permissionTitle: string;
  permissionBody: string;
  openSettings: string;
};

/** Languages `CardScan` ships texts for. */
export type CardScanLocale = 'tr' | 'en';

/** `CardScan` texts in Turkish and English. Override any of them with the `strings` prop. */
export const CARD_SCAN_STRINGS: Record<CardScanLocale, CardScanStrings> = {
  tr: {
    frontStep: 'Adım 1/2 · Ön yüz',
    frontHint: 'Kimlik kartınızın ön yüzünü çerçevenin içine yerleştirin.',
    backStep: 'Adım 2/2 · Arka yüz',
    backHint: 'Kartı çevirin ve arka yüzünü çerçevenin içine yerleştirin.',
    holdStill: 'Sabit tutun…',
    cancel: 'İptal',
    torch: 'Işık',
    permissionTitle: 'Kamera izni gerekli',
    permissionBody:
      'Kimlik kartınızı taramak için kameraya erişim izni verin. Görüntüler cihazınızdan çıkmaz.',
    openSettings: 'Ayarları aç',
  },
  en: {
    frontStep: 'Step 1 of 2 · Front',
    frontHint: 'Place the front of your identity card inside the frame.',
    backStep: 'Step 2 of 2 · Back',
    backHint: 'Turn the card over and place the back inside the frame.',
    holdStill: 'Hold still…',
    cancel: 'Cancel',
    torch: 'Light',
    permissionTitle: 'Camera access needed',
    permissionBody:
      'Allow camera access to scan your identity card. Images never leave your device.',
    openSettings: 'Open settings',
  },
};

import type { QualityIssue } from '../core/selfie/qualityCheck';

/** Every text the Selfie screen shows. Override any of them with the `strings` prop. */
export type SelfieStrings = {
  /** The hint for each failed Quality Check, shown one at a time. */
  issues: Record<QualityIssue, string>;
  holdStill: string;
  cancel: string;
  permissionTitle: string;
  permissionBody: string;
  openSettings: string;
};

/** Languages `SelfieCapture` ships texts for. */
export type SelfieLocale = 'tr' | 'en';

/**
 * `SelfieCapture` texts in Turkish and English, including one hint per Quality Check issue.
 * Override any of them with the `strings` prop.
 */
export const SELFIE_STRINGS: Record<SelfieLocale, SelfieStrings> = {
  tr: {
    issues: {
      noFace: 'Yüzünüzü ovalin içine yerleştirin.',
      multipleFaces: 'Çerçevede yalnızca siz olun.',
      faceTooSmall: 'Biraz yaklaşın.',
      faceTooLarge: 'Biraz uzaklaşın.',
      faceNotCentered: 'Yüzünüzü ovalin ortasına getirin.',
      headTurned: 'Doğrudan kameraya bakın.',
      tooDark: 'Daha aydınlık bir yere geçin.',
      tooBright: 'Işık çok parlak, doğrudan ışıktan uzaklaşın.',
      blurry: 'Sabit durun.',
      lowCaptureQuality: 'Sabit durun ve yüzünüzü ışığa çevirin.',
    },
    holdStill: 'Fotoğraf çekiliyor, sabit durun…',
    cancel: 'İptal',
    permissionTitle: 'Kamera izni gerekli',
    permissionBody:
      'Fotoğrafınızı çekmek için kameraya erişim izni verin. Görüntüler cihazınızdan çıkmaz.',
    openSettings: 'Ayarları aç',
  },
  en: {
    issues: {
      noFace: 'Place your face inside the oval.',
      multipleFaces: 'Make sure only you are in the frame.',
      faceTooSmall: 'Move a little closer.',
      faceTooLarge: 'Move back a little.',
      faceNotCentered: 'Center your face in the oval.',
      headTurned: 'Look straight at the camera.',
      tooDark: 'Find a brighter place.',
      tooBright: 'Too bright: move away from direct light.',
      blurry: 'Hold still.',
      lowCaptureQuality: 'Hold still and face the light.',
    },
    holdStill: 'Taking your photo, hold still…',
    cancel: 'Cancel',
    permissionTitle: 'Camera access needed',
    permissionBody:
      'Allow camera access to take your photo. Images never leave your device.',
    openSettings: 'Open settings',
  },
};

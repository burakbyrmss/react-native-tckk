export type TckkPluginOptions = {
  /** iOS camera permission text shown to the user. */
  cameraUsageDescription?: string;
  /** iOS NFC permission text shown to the user. */
  nfcUsageDescription?: string;
  /** Extra AIDs (hex) the iOS NFC session should select, e.g. ones found by the chip probe. */
  additionalAids?: string[];
};

/** The subset of the Expo config this plugin reads and writes. */
export type ExpoConfigLike = {
  ios?: {
    infoPlist?: Record<string, any>;
    entitlements?: Record<string, any>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
};

declare function withTckk<T extends ExpoConfigLike>(
  config: T,
  options?: TckkPluginOptions
): T & ExpoConfigLike;

declare namespace withTckk {
  const DEFAULT_AIDS: readonly string[];
}

export = withTckk;

import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android shell for ElectionSetu.
 *
 * `webDir` is the static export written by `npm run build:mobile`
 * (BUILD_TARGET=mobile). The bundle ships inside the APK, so the app opens
 * without a network round-trip and the demo data works offline; only the
 * Express API at NEXT_PUBLIC_API_URL needs connectivity.
 */
const config: CapacitorConfig = {
  appId: "com.electionsetu.app",
  appName: "ElectionSetu",
  webDir: "mobile-out",
  android: {
    // Keep the WebView on https://localhost so the API's CORS rules and
    // cookies behave the same as they do in a browser.
    allowMixedContent: false,
    backgroundColor: "#faf7f0",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      launchAutoHide: true,
      backgroundColor: "#1b2a4b",
      androidScaleType: "CENTER_CROP",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#1b2a4b",
      overlaysWebView: false,
    },
    Keyboard: {
      resize: "native",
    },
  },
};

export default config;

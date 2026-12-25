import type { CapacitorConfig } from "@capacitor/cli";
import { KeyboardResize } from "@capacitor/keyboard";

const live = "https://grow-up-green.vercel.app";

const config: CapacitorConfig = {
  appId: "vn.growup.app",
  appName: "Grow Up",
  // Only the page shown when the very first opening has no network; the app itself is the live site.
  webDir: "app-shell",
  // APP_URL points a build at a local server while testing.
  server: { url: process.env.APP_URL ?? live, errorPath: "index.html" },
  // Tells the server it is talking to the app, so sign-in goes through the phone's browser.
  appendUserAgent: "GrowUpApp",
  backgroundColor: "#05555c",
  // The header under the clock is dark in both themes.
  plugins: {
    SystemBars: { style: "DARK", initialViewportFitValueHint: "cover" },
    // App.swift makes room for the keyboard; the plugin is here to hide Safari's bar with arrows above it.
    Keyboard: { resize: KeyboardResize.None },
  },
  // Service workers, which open the app without a network, only run in a WKWebView limited to its own domains (WKAppBoundDomains in Info.plist).
  ios: { limitsNavigationsToAppBoundDomains: true, contentInset: "never" },
};

export default config;

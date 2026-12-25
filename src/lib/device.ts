import { Capacitor } from "@capacitor/core";

/** Running inside the iPhone or Android app instead of a browser. */
export const inApp = () => Capacitor.isNativePlatform();

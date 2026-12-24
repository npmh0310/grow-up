import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { readTheme, saveTheme, themeScript } from "./theme";

const shown = () => document.documentElement.dataset.theme;
let device = { matches: true, addEventListener: vi.fn() };

beforeEach(() => {
  localStorage.clear();
  device = { matches: true, addEventListener: vi.fn() };
  vi.stubGlobal("matchMedia", () => device);
});
afterEach(() => vi.unstubAllGlobals());

it("follows the device until a theme is chosen, and again after going back to system", () => {
  new Function(themeScript)();
  expect(readTheme()).toBe("system");
  expect(shown()).toBe("dark");
  saveTheme("light");
  expect(shown()).toBe("light");
  device.matches = false;
  saveTheme("dark");
  expect(shown()).toBe("dark");
  saveTheme("system");
  expect(shown()).toBe("light");
});

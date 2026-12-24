export type Theme = "light" | "dark" | "system";
/** Storage key, and the window event fired after a change in this tab. */
export const THEME_KEY = "grow-up-theme";

/** Inline script: sets data-theme before the first paint and keeps it right when the choice or the device setting changes. */
export const themeScript = `(function(){var m=matchMedia("(prefers-color-scheme: dark)"),s=function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="dark"||t!=="light"&&m.matches?"dark":"light"};s();m.addEventListener("change",s);addEventListener("storage",s);addEventListener("${THEME_KEY}",s)})()`;

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch { return "system"; }
}

export function saveTheme(theme: Theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage blocked: the theme keeps following the device */ }
  window.dispatchEvent(new Event(THEME_KEY));
}

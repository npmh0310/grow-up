import { useEffect } from "react";

/**
 * iOS 26 leaves the page shifted up after the keyboard closes, tab bar included, until something scrolls.
 * This makes that tiny scroll. A short page cannot scroll, so it is made 2px taller for one frame.
 */
export function useSettle() {
  useEffect(() => {
    if (!window.CSS?.supports?.("-webkit-touch-callout", "none")) return;
    let timer = 0;
    const settle = () => {
      const { body, activeElement } = document;
      // Still typing: closing the keyboard calls again.
      if (activeElement?.matches("input, textarea, select")) return;
      // An open sheet blocks scrolling.
      if (body.hasAttribute("data-scroll-locked")) return later();
      const { scrollY } = window;
      body.style.paddingBottom = "2px";
      window.scrollTo(0, scrollY + 1);
      requestAnimationFrame(() => { window.scrollTo(0, scrollY); body.style.paddingBottom = ""; });
    };
    // The keyboard takes about this long to slide away.
    const later = () => { clearTimeout(timer); timer = window.setTimeout(settle, 350); };
    document.addEventListener("focusout", later);
    return () => { clearTimeout(timer); document.removeEventListener("focusout", later); };
  }, []);
}

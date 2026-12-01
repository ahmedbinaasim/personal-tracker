/** Shared by the pre-paint script in the root layout and the client theme module. */
export const THEME_KEY = "jh-theme";
export const THEME_COLOR = { dark: "#050d0a", light: "#edf3ee" } as const;

/** Runs in <head> before the page paints, so the chosen theme never flashes. Mirrors lib/client/theme.ts. */
export const THEME_SCRIPT = `(function(){try{var c=localStorage.getItem("${THEME_KEY}");var t=c==="light"?"light":c==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):"dark";document.documentElement.dataset.theme=t;var set=function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",t==="light"?"${THEME_COLOR.light}":"${THEME_COLOR.dark}")})};set();document.addEventListener("DOMContentLoaded",set)}catch(e){}})();`;

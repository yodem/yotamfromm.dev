// Runs in <head> before first paint. Sets data-theme on <html> from localStorage ("theme": "light" | "dark"),
// else from the system. Dependency-free and wrapped in try (storage can throw in private modes). With JS off the
// prefers-color-scheme rules in tokens.css apply. next.config.ts allows this exact string by its CSP hash.
export const THEME_KEY = "theme";
export const themeScript = `(function(){var d=document.documentElement,t=null;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}d.setAttribute("data-theme",t)})();`;

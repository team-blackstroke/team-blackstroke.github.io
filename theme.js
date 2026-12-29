(function () {
  const STORAGE_KEY = "blackstroke_theme";
  const DEFAULT_THEME = "crimson";
  const VALID_THEMES = ["crimson", "gold", "obsidian", "violet"];

  function applyTheme(theme) {
    const t = VALID_THEMES.includes(theme) ? theme : DEFAULT_THEME;
    document.documentElement.setAttribute("data-theme", t);
    localStorage.setItem(STORAGE_KEY, t);

    const sel = document.getElementById("themeSelect");
    if (sel && sel.value !== t) sel.value = t;
  }

  // Apply immediately on load
  const saved = localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME;
  applyTheme(saved);

  // Listen for dropdown changes once DOM is ready
  document.addEventListener("DOMContentLoaded", () => {
    const sel = document.getElementById("themeSelect");
    if (sel) {
      sel.value = localStorage.getItem(STORAGE_KEY) || DEFAULT_THEME;
      sel.addEventListener("change", (e) => applyTheme(e.target.value));
    }
  });

  // Sync if another tab/page changes the theme
  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY && e.newValue) applyTheme(e.newValue);
  });
})();

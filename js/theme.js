/**
 * ============================================================================
 * Theme Management Module (js/theme.js)
 * ============================================================================
 */
let currentTheme = localStorage.getItem(APP_CONFIG.storageKeys.theme) || "light";

function applyTheme(theme) {
  currentTheme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", currentTheme);
  localStorage.setItem(APP_CONFIG.storageKeys.theme, currentTheme);

  const icon = document.getElementById("themeIcon");
  const label = document.getElementById("themeLabel");
  if (icon) {
    icon.className = currentTheme === "dark"
      ? "ph ph-sun text-sm text-gold-400"
      : "ph ph-moon-stars text-sm text-saffron-500";
  }
  if (label) {
    label.textContent = currentTheme === "dark" ? "लाइट मोड" : "डार्क मोड";
  }
}

function toggleTheme() {
  applyTheme(currentTheme === "light" ? "dark" : "light");
}

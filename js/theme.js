const THEME_KEY = "theme";

function applyTheme(theme) {
  document.body.classList.remove("light","dark");
  document.body.classList.add(theme);
  localStorage.setItem(THEME_KEY, theme);
  const toggleBtn = document.getElementById("themeToggle");
  if(toggleBtn) toggleBtn.textContent = theme === "dark" ? "☀️" : "🌙";
}

function toggleTheme() {
  const current = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(current === "light" ? "dark" : "light");
}

document.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem(THEME_KEY) || "light";
  applyTheme(saved);
  const toggleBtn = document.getElementById("themeToggle");
  if(toggleBtn) toggleBtn.addEventListener("click", toggleTheme);
});

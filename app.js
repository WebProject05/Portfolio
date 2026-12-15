const currentPath = window.location.pathname;
if (/\/index\.html$/i.test(currentPath)) {
  const cleanPath = currentPath.slice(0, -"index.html".length);
  window.history.replaceState(null, "", cleanPath + window.location.search + window.location.hash);
}

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme === "dark") {
  document.body.classList.add("dark");
}

const themeToggle = document.querySelector("[data-theme-toggle]");
if (themeToggle) {
  const icon = themeToggle.querySelector("i");
  const updateThemeButton = () => {
    const dark = document.body.classList.contains("dark");
    icon.className = dark ? "ri-sun-line" : "ri-moon-line";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };

  updateThemeButton();
  themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("portfolio-theme", document.body.classList.contains("dark") ? "dark" : "light");
    updateThemeButton();
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

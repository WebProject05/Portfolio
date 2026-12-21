const currentPath = window.location.pathname;
if (/\/index\.html$/i.test(currentPath)) {
  const cleanPath = currentPath.slice(0, -"index.html".length);
  window.history.replaceState(null, "", cleanPath + window.location.search + window.location.hash);
}

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme !== "light") {
  document.documentElement.classList.add("dark");
}

const themeToggle = document.querySelector("[data-theme-toggle]");
if (themeToggle) {
  const icon = themeToggle.querySelector("i");
  const updateThemeButton = () => {
    const dark = document.documentElement.classList.contains("dark");
    icon.className = dark ? "ri-sun-line" : "ri-moon-line";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  };

  updateThemeButton();
  themeToggle.addEventListener("click", () => {
    document.documentElement.classList.toggle("dark");
    localStorage.setItem("portfolio-theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
    updateThemeButton();
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const readingProgress = document.createElement("div");
readingProgress.className = "reading-progress";
readingProgress.setAttribute("aria-hidden", "true");
document.body.append(readingProgress);

let progressUpdateScheduled = false;
const updateReadingProgress = () => {
  progressUpdateScheduled = false;
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? Math.max(0, Math.min(window.scrollY / scrollableHeight, 1)) : 0;
  readingProgress.style.transform = `scaleX(${progress})`;
};
const scheduleProgressUpdate = () => {
  if (!progressUpdateScheduled) {
    progressUpdateScheduled = true;
    window.requestAnimationFrame(updateReadingProgress);
  }
};

window.addEventListener("scroll", scheduleProgressUpdate, { passive: true });
window.addEventListener("resize", scheduleProgressUpdate);
window.addEventListener("load", scheduleProgressUpdate, { once: true });
scheduleProgressUpdate();

const revealSelector = ".hero, .signal-row, .project-card, .toolkit-group, .closing-card, .contact-banner, .page-hero, .project-detail, .writing-entry, .writing-aside, .contact-panel";
const revealTargets = document.querySelectorAll(revealSelector);
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const countTargets = document.querySelectorAll("[data-count-up]");

if (!prefersReducedMotion && "IntersectionObserver" in window && countTargets.length) {
  const countObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }

      observer.unobserve(entry.target);
      const target = Number(entry.target.dataset.countUp);
      const precision = Number(entry.target.dataset.countPrecision || 0);
      if (document.hidden) {
        entry.target.textContent = target.toFixed(precision);
        return;
      }

      const duration = 1000;
      let startTime;

      const animateCount = (timestamp) => {
        if (startTime === undefined) {
          startTime = timestamp;
        }

        const progress = Math.min((timestamp - startTime) / duration, 1);
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        entry.target.textContent = (target * easedProgress).toFixed(precision);

        if (progress < 1) {
          window.requestAnimationFrame(animateCount);
        }
      };

      window.requestAnimationFrame(animateCount);
    });
  }, { threshold: 0.6 });

  countTargets.forEach((target) => countObserver.observe(target));
}

if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".hero, .project-card").forEach((surface) => {
    surface.addEventListener("pointermove", (event) => {
      const bounds = surface.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width) * 100;
      const y = ((event.clientY - bounds.top) / bounds.height) * 100;
      const pointerX = Math.max(0, Math.min(100, x));
      const pointerY = Math.max(0, Math.min(100, y));
      surface.style.setProperty("--pointer-x", `${pointerX}%`);
      surface.style.setProperty("--pointer-y", `${pointerY}%`);

      if (surface.matches(".project-card")) {
        surface.style.setProperty("--tilt-x", `${((50 - pointerY) / 50) * 1.5}deg`);
        surface.style.setProperty("--tilt-y", `${((pointerX - 50) / 50) * 1.5}deg`);
      }
    });

    surface.addEventListener("pointerleave", () => {
      surface.style.removeProperty("--tilt-x");
      surface.style.removeProperty("--tilt-y");
    });
  });
}

if (!prefersReducedMotion && "IntersectionObserver" in window && revealTargets.length) {
  revealTargets.forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((sibling) => sibling.matches(revealSelector));
    element.style.setProperty("--reveal-delay", `${Math.min(siblings.indexOf(element), 4) * 80}ms`);
    element.classList.add("reveal");
  });

  document.body.classList.add("motion-ready");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -35px 0px", threshold: 0.08 });

  revealTargets.forEach((element) => revealObserver.observe(element));
}

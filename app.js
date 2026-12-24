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
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const updateThemeButton = () => {
    const dark = document.documentElement.classList.contains("dark");
    icon.className = dark ? "ri-sun-line" : "ri-moon-line";
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    themeColor.content = dark ? "#0a0a0a" : "#f7f7f5";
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
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const contributionCalendar = document.querySelector("[data-contribution-calendar]");
if (contributionCalendar) {
  const contributionSummary = document.querySelector("[data-contribution-summary]");
  const contributionMonths = document.querySelector("[data-contribution-months]");

  fetch("https://github-contributions-api.jogruber.de/v4/WebProject05?y=last", {
    headers: { Accept: "application/json" }
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Contribution service returned HTTP ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      if (!Array.isArray(data.contributions) || !data.contributions.length) {
        throw new Error("Contribution service returned no daily activity data");
      }
      if (!data.total || !Number.isFinite(Number(data.total.lastYear))) {
        throw new Error("Contribution service returned an invalid annual total");
      }

      const firstDay = new Date(`${data.contributions[0].date}T00:00:00Z`);
      const slots = Array(firstDay.getUTCDay()).fill(null).concat(data.contributions);
      while (slots.length % 7 !== 0) {
        slots.push(null);
      }

      const weekCount = slots.length / 7;
      const monthLabels = document.createElement("div");
      monthLabels.className = "contributions-month-labels";
      monthLabels.style.gridColumn = "2";
      monthLabels.style.gridTemplateColumns = `repeat(${weekCount}, minmax(0, 1fr))`;
      let previousMonth = "";

      for (let weekIndex = 0; weekIndex < weekCount; weekIndex += 1) {
        const week = document.createElement("div");
        week.className = "contributions-week";
        week.style.setProperty("--week-delay", `${weekIndex * 7}ms`);
        const weekSlots = slots.slice(weekIndex * 7, (weekIndex + 1) * 7);
        const firstContribution = weekSlots.find(Boolean);

        if (firstContribution) {
          const date = new Date(`${firstContribution.date}T00:00:00Z`);
          const month = date.getUTCMonth();
          if (month !== previousMonth) {
            const label = document.createElement("span");
            label.textContent = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(date);
            label.style.gridColumn = String(weekIndex + 1);
            monthLabels.append(label);
            previousMonth = month;
          }
        }

        weekSlots.forEach((day) => {
          const cell = document.createElement("span");
          if (day) {
            const count = Number(day.count);
            const level = Math.max(0, Math.min(4, Number(day.level) || 0));
            cell.className = "contribution-cell";
            cell.dataset.level = String(level);
            cell.title = `${count} contribution${count === 1 ? "" : "s"} on ${day.date}`;
            cell.setAttribute("aria-hidden", "true");
          } else {
            cell.className = "contribution-cell contribution-cell-empty";
            cell.setAttribute("aria-hidden", "true");
          }
          week.append(cell);
        });

        contributionCalendar.append(week);
      }

      contributionMonths.append(monthLabels);
      const total = Number(data.total.lastYear);
      contributionSummary.textContent = `${total.toLocaleString()} public contributions in the past year`;
      contributionCalendar.setAttribute("aria-label", `GitHub contribution calendar for WebProject05: ${total.toLocaleString()} public contributions in the past year`);

      if (!prefersReducedMotion) {
        const revealCalendar = () => contributionCalendar.classList.add("is-animated");
        if ("IntersectionObserver" in window) {
          const calendarObserver = new IntersectionObserver((entries, observer) => {
            if (entries.some((entry) => entry.isIntersecting)) {
              revealCalendar();
              observer.disconnect();
            }
          }, { threshold: 0.15 });
          calendarObserver.observe(contributionCalendar);
        } else {
          revealCalendar();
        }
      }
    })
    .catch((error) => {
      console.error("Unable to load the GitHub contribution calendar.", error);
      contributionCalendar.textContent = "Contribution activity is unavailable right now.";
      contributionCalendar.setAttribute("aria-label", "GitHub contribution activity is unavailable");
      contributionSummary.textContent = "View the latest activity on GitHub.";
    });
}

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
  const tiltSurfaces = ".hero, .signal-row, .contributions-panel, .project-card, .toolkit-group, .closing-card, .contact-banner, .page-hero, .project-detail, .writing-entry, .writing-aside, .contact-panel";
  document.querySelectorAll(tiltSurfaces).forEach((surface) => {
    surface.classList.add("tilt-surface");
    surface.addEventListener("pointermove", (event) => {
      const bounds = surface.getBoundingClientRect();
      const x = ((event.clientX - bounds.left) / bounds.width) * 100;
      const y = ((event.clientY - bounds.top) / bounds.height) * 100;
      const pointerX = Math.max(0, Math.min(100, x));
      const pointerY = Math.max(0, Math.min(100, y));

      surface.style.setProperty("--pointer-x", `${pointerX}%`);
      surface.style.setProperty("--pointer-y", `${pointerY}%`);
      surface.style.setProperty("--tilt-x", `${((50 - pointerY) / 50) * 3}deg`);
      surface.style.setProperty("--tilt-y", `${((pointerX - 50) / 50) * 3}deg`);
    });

    surface.addEventListener("pointerleave", () => {
      surface.style.removeProperty("--pointer-x");
      surface.style.removeProperty("--pointer-y");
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

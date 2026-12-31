const currentPath = window.location.pathname;
if (/\/index\.html$/i.test(currentPath)) {
  const cleanPath = currentPath.slice(0, -"index.html".length);
  window.history.replaceState(null, "", cleanPath + window.location.search + window.location.hash);
}

const isSubpage = Boolean(document.querySelector('link[href^="../styles.css"]'));
const rootPath = isSubpage ? "../" : "./";

const savedTheme = localStorage.getItem("portfolio-theme");
if (savedTheme !== "light") {
  document.documentElement.classList.add("dark");
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const supportsNativePageTransition =
  window.location.protocol !== "file:" &&
  typeof CSS !== "undefined" &&
  CSS.supports("view-transition-name", "none");

let pageCurtain = null;
const getPageCurtain = () => {
  if (!pageCurtain) {
    pageCurtain = document.createElement("div");
    pageCurtain.className = "page-curtain";
    pageCurtain.setAttribute("aria-hidden", "true");
    document.body.append(pageCurtain);
  }
  return pageCurtain;
};

const navigateTo = (url) => {
  if (!url) return;
  if (prefersReducedMotion || supportsNativePageTransition) {
    window.location.href = url;
    return;
  }
  const curtain = getPageCurtain();
  curtain.classList.add("is-active");
  window.setTimeout(() => {
    window.location.href = url;
  }, 210);
};

window.addEventListener("pageshow", () => {
  if (pageCurtain) {
    pageCurtain.classList.remove("is-active");
  }
});

const toggleTheme = () => {
  const applyTheme = () => {
    document.documentElement.classList.toggle("dark");
    localStorage.setItem("portfolio-theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
    updateThemeButton();
  };

  if (prefersReducedMotion || !document.startViewTransition) {
    applyTheme();
    return;
  }

  document.documentElement.classList.add("is-theme-transitioning");
  const transition = document.startViewTransition(applyTheme);
  transition.finished.finally(() => {
    document.documentElement.classList.remove("is-theme-transitioning");
  });
};

const themeToggle = document.querySelector("[data-theme-toggle]");
const updateThemeButton = () => {
  if (!themeToggle) return;
  const icon = themeToggle.querySelector("i");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const dark = document.documentElement.classList.contains("dark");
  icon.className = dark ? "ri-sun-line" : "ri-moon-line";
  themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  if (themeColor) {
    themeColor.content = dark ? "#0a0a0a" : "#f7f7f5";
  }
};

if (themeToggle) {
  updateThemeButton();
  themeToggle.addEventListener("click", toggleTheme);
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const readingProgress = document.createElement("div");
readingProgress.className = "reading-progress";
readingProgress.setAttribute("aria-hidden", "true");
document.body.append(readingProgress);

// --- Toast Notification ---
let toastStack = null;
const showToast = (message) => {
  if (!toastStack) {
    toastStack = document.createElement("div");
    toastStack.className = "toast-stack";
    toastStack.setAttribute("aria-live", "polite");
    document.body.append(toastStack);
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.innerHTML = `<i class="ri-check-line" aria-hidden="true"></i><span></span>`;
  toast.querySelector("span").textContent = message;
  toastStack.append(toast);
  window.requestAnimationFrame(() => toast.classList.add("is-visible"));
  window.setTimeout(() => {
    toast.classList.remove("is-visible");
    window.setTimeout(() => toast.remove(), 260);
  }, 2600);
};

const copyText = async (text, label) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    showToast(label || `Copied ${text}`);
  } catch {
    showToast("Unable to copy to clipboard");
  }
};

document.querySelectorAll("[data-copy-email]").forEach((button) => {
  button.addEventListener("click", () => {
    const email = button.dataset.copyEmail || "prabhavasantosh.c24@iiits.in";
    copyText(email, `Copied ${email}`);
  });
});

// --- GitHub Contribution Calendar + Custom Tooltip ---
const contributionCalendar = document.querySelector("[data-contribution-calendar]");
if (contributionCalendar) {
  const contributionSummary = document.querySelector("[data-contribution-summary]");
  const contributionMonths = document.querySelector("[data-contribution-months]");
  const tooltip = document.createElement("div");
  tooltip.className = "contribution-tooltip";
  tooltip.setAttribute("aria-hidden", "true");
  document.body.append(tooltip);

  const showCellTooltip = (cell) => {
    const text = cell.dataset.tooltip;
    if (!text) return;
    const rect = cell.getBoundingClientRect();
    tooltip.textContent = text;
    tooltip.style.left = `${rect.left + rect.width / 2}px`;
    tooltip.style.top = `${rect.top}px`;
    tooltip.classList.add("is-visible");
  };
  const hideCellTooltip = () => tooltip.classList.remove("is-visible");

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
            const formattedDate = new Intl.DateTimeFormat("en", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC"
            }).format(new Date(`${day.date}T00:00:00Z`));
            cell.className = "contribution-cell";
            cell.dataset.level = String(level);
            cell.dataset.tooltip = `${count} contribution${count === 1 ? "" : "s"} · ${formattedDate}`;
            cell.setAttribute("aria-hidden", "true");
            cell.addEventListener("pointerenter", () => showCellTooltip(cell));
            cell.addEventListener("pointerleave", hideCellTooltip);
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

// --- Interactive Hero System Flow Telemetry ---
const flowNodes = document.querySelectorAll("[data-flow-node]");
const flowReadout = document.querySelector("[data-flow-readout]");
if (flowNodes.length && flowReadout) {
  const flowMetrics = {
    client: { label: "CLIENT", metric: "100k+ req/s · 99.7% socket reuse (Gork)" },
    api: { label: "API", metric: "20 μs RL decision · gRPC + Protobuf (AdaLife)" },
    cache: { label: "CACHE", metric: "78.81% hit rate · 70M+ reqs simulated (AdaLife)" }
  };
  flowNodes.forEach((node) => {
    node.addEventListener("click", () => {
      const key = node.dataset.flowNode;
      const info = flowMetrics[key];
      if (!info) return;
      flowNodes.forEach((n) => n.classList.remove("is-selected"));
      node.classList.add("is-selected");
      flowReadout.innerHTML = `<strong>${info.label}</strong><span>${info.metric}</span>`;
    });
  });
}

// --- Project Filters (Projects Page) ---
const filterPills = document.querySelectorAll("[data-project-filter]");
const projectDetails = document.querySelectorAll(".project-detail[data-tags]");
const filterCount = document.querySelector("[data-filter-count]");
if (filterPills.length && projectDetails.length) {
  const applyFilter = (tag) => {
    let visible = 0;
    projectDetails.forEach((card) => {
      const tags = (card.dataset.tags || "").split(",").map((t) => t.trim());
      const match = tag === "all" || tags.includes(tag);
      card.classList.toggle("is-hidden", !match);
      if (match) visible += 1;
    });
    if (filterCount) {
      filterCount.textContent = `${visible} of ${projectDetails.length} projects`;
    }
  };

  filterPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      filterPills.forEach((p) => p.classList.remove("is-active"));
      pill.classList.add("is-active");
      applyFilter(pill.dataset.projectFilter);
    });
  });
}

// --- Live Local Time (Contact Page) ---
const localTimeEl = document.querySelector("[data-local-time]");
if (localTimeEl) {
  const updateLocalTime = () => {
    localTimeEl.textContent = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    }).format(new Date());
  };
  updateLocalTime();
  window.setInterval(updateLocalTime, 30000);
}

// --- Reading Progress & Scroll-to-Top ---
const scrollTopBtn = document.createElement("button");
scrollTopBtn.type = "button";
scrollTopBtn.className = "scroll-top-btn";
scrollTopBtn.setAttribute("aria-label", "Back to top");
scrollTopBtn.innerHTML = '<i class="ri-arrow-up-line" aria-hidden="true"></i>';
scrollTopBtn.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
});
document.body.append(scrollTopBtn);

const siteHeader = document.querySelector(".site-header");
let progressUpdateScheduled = false;
const updateReadingProgress = () => {
  progressUpdateScheduled = false;
  const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableHeight > 0 ? Math.max(0, Math.min(window.scrollY / scrollableHeight, 1)) : 0;
  readingProgress.style.transform = `scaleX(${progress})`;
  scrollTopBtn.classList.toggle("is-visible", window.scrollY > 360);
  if (siteHeader) {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 24);
  }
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

// --- Command Palette (Ctrl+K / Cmd+K) ---
const cmdTrigger = document.querySelector("[data-cmd-trigger]");
if (cmdTrigger) {
  const isMac = /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  const kbdEl = cmdTrigger.querySelector("kbd");
  if (isMac && kbdEl) {
    kbdEl.textContent = "⌘K";
  }

  const overlay = document.createElement("div");
  overlay.className = "cmd-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Command palette");
  overlay.innerHTML = `
    <div class="cmd-dialog">
      <div class="cmd-input-wrap">
        <i class="ri-terminal-line" aria-hidden="true"></i>
        <input class="cmd-input" type="text" placeholder="Jump to page, project, or action..." autocomplete="off" spellcheck="false">
        <span class="cmd-esc">ESC</span>
      </div>
      <div class="cmd-list" role="listbox"></div>
    </div>
  `;
  document.body.append(overlay);

  const input = overlay.querySelector(".cmd-input");
  const list = overlay.querySelector(".cmd-list");

  const commands = [
    { group: "Navigate", icon: "ri-home-4-line", label: "Home", hint: "G then H", action: () => { navigateTo(rootPath); } },
    { group: "Navigate", icon: "ri-stack-line", label: "Projects", hint: "G then P", action: () => { navigateTo(`${rootPath}projects/`); } },
    { group: "Navigate", icon: "ri-quill-pen-line", label: "Writing", hint: "G then W", action: () => { navigateTo(`${rootPath}blog/`); } },
    { group: "Navigate", icon: "ri-mail-send-line", label: "Contact", hint: "G then C", action: () => { navigateTo(`${rootPath}contact/`); } },
    { group: "Projects", icon: "ri-speed-up-line", label: "Gork", hint: "Go · Load testing CLI", action: () => { navigateTo(`${rootPath}projects/#gork`); } },
    { group: "Projects", icon: "ri-cpu-line", label: "AdaLife", hint: "Go + PyTorch · RL Edge Cache", action: () => { navigateTo(`${rootPath}projects/#adalife`); } },
    { group: "Projects", icon: "ri-share-line", label: "GoP2P", hint: "Go · P2P Mesh Chat", action: () => { navigateTo(`${rootPath}projects/#gop2p`); } },
    { group: "Projects", icon: "ri-shield-keyhole-line", label: "AuthForge", hint: "Node.js · RBAC Auth API", action: () => { navigateTo(`${rootPath}projects/#authforge`); } },
    { group: "Actions", icon: "ri-contrast-2-line", label: "Toggle theme", hint: "T", action: () => { toggleTheme(); } },
    { group: "Actions", icon: "ri-file-copy-line", label: "Copy email address", hint: "prabhavasantosh.c24@iiits.in", action: () => { copyText("prabhavasantosh.c24@iiits.in", "Copied prabhavasantosh.c24@iiits.in"); } },
    { group: "Links", icon: "ri-calendar-check-line", label: "KansoLog — Habit & Year Planner", hint: "kansolog.vercel.app", action: () => { window.open("https://kansolog.vercel.app/", "_blank", "noreferrer"); } },
    { group: "Links", icon: "ri-github-line", label: "GitHub profile", hint: "@WebProject05", action: () => { window.open("https://github.com/WebProject05", "_blank", "noreferrer"); } },
    { group: "Links", icon: "ri-linkedin-line", label: "LinkedIn", hint: "Connect", action: () => { window.open("https://www.linkedin.com/in/chopperla-santosh-29835431b/", "_blank", "noreferrer"); } },
    { group: "Links", icon: "ri-medium-line", label: "Medium", hint: "Articles", action: () => { window.open("https://medium.com/@ch.santosh2021", "_blank", "noreferrer"); } }
  ];

  let activeIndex = 0;
  let filteredCommands = commands;

  const renderCommands = () => {
    const query = input.value.trim().toLowerCase();
    filteredCommands = commands.filter((cmd) => (
      cmd.label.toLowerCase().includes(query) ||
      cmd.hint.toLowerCase().includes(query) ||
      cmd.group.toLowerCase().includes(query)
    ));
    activeIndex = Math.max(0, Math.min(activeIndex, filteredCommands.length - 1));
    list.innerHTML = "";

    if (!filteredCommands.length) {
      list.innerHTML = '<div class="cmd-empty">No matching commands</div>';
      return;
    }

    let lastGroup = "";
    filteredCommands.forEach((cmd, index) => {
      if (cmd.group !== lastGroup) {
        const groupLabel = document.createElement("div");
        groupLabel.className = "cmd-group-label";
        groupLabel.textContent = cmd.group;
        list.append(groupLabel);
        lastGroup = cmd.group;
      }

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmd-item${index === activeIndex ? " is-active" : ""}`;
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", String(index === activeIndex));
      btn.innerHTML = `
        <span class="cmd-item-left"><i class="${cmd.icon}" aria-hidden="true"></i><span>${cmd.label}</span></span>
        <span class="cmd-item-hint">${cmd.hint}</span>
      `;
      btn.addEventListener("mouseenter", () => {
        activeIndex = index;
        updateActiveItem();
      });
      btn.addEventListener("click", () => {
        closePalette();
        cmd.action();
      });
      list.append(btn);
    });
  };

  const updateActiveItem = () => {
    const items = list.querySelectorAll(".cmd-item");
    items.forEach((item, idx) => {
      const active = idx === activeIndex;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
      if (active) {
        item.scrollIntoView({ block: "nearest" });
      }
    });
  };

  const openPalette = () => {
    overlay.classList.add("is-open");
    input.value = "";
    activeIndex = 0;
    renderCommands();
    window.requestAnimationFrame(() => input.focus());
  };

  const closePalette = () => {
    overlay.classList.remove("is-open");
  };

  cmdTrigger.addEventListener("click", openPalette);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closePalette();
  });
  input.addEventListener("input", () => {
    activeIndex = 0;
    renderCommands();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (filteredCommands.length) {
        activeIndex = (activeIndex + 1) % filteredCommands.length;
        updateActiveItem();
      }
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (filteredCommands.length) {
        activeIndex = (activeIndex - 1 + filteredCommands.length) % filteredCommands.length;
        updateActiveItem();
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (filteredCommands[activeIndex]) {
        const chosen = filteredCommands[activeIndex];
        closePalette();
        chosen.action();
      }
    }
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (overlay.classList.contains("is-open")) {
        closePalette();
      } else {
        openPalette();
      }
    } else if (event.key === "Escape" && overlay.classList.contains("is-open")) {
      closePalette();
    }
  });
}

// --- Scroll Reveal & Count-Up ---
const revealSelector = ".hero, .signal-row, .contributions-panel, .section-heading, .project-card, .tool-spotlight, .lab-shell, .toolkit-group, .closing-card, .now-item, .contact-banner, .page-hero, .project-detail, .writing-entry, .writing-aside, .contact-panel";
const revealTargets = document.querySelectorAll(revealSelector);
const countTargets = document.querySelectorAll("[data-count-up]");

if (!prefersReducedMotion && "IntersectionObserver" in window && countTargets.length) {
  const countObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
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
        if (startTime === undefined) startTime = timestamp;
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

// --- Writing Topic Filter (Blog Page) ---
const topicPills = document.querySelectorAll("[data-topic-filter]");
const writingEntries = document.querySelectorAll(".writing-entry[data-topic]");
if (topicPills.length && writingEntries.length) {
  let activeTopic = "";
  topicPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      const topic = pill.dataset.topicFilter;
      activeTopic = activeTopic === topic ? "" : topic;
      topicPills.forEach((p) => p.classList.toggle("is-active", p.dataset.topicFilter === activeTopic));
      writingEntries.forEach((entry) => {
        const entryTopics = (entry.dataset.topic || "").split(",").map((t) => t.trim());
        const show = !activeTopic || entryTopics.includes(activeTopic);
        entry.classList.toggle("is-hidden", !show);
      });
    });
  });
}

// --- Spring-Interpolated 3D Card Tilt Physics ---
if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const cardSelector = ".project-card, .tool-spotlight, .closing-card, .now-item, .writing-entry, .contact-panel";
  const panelSelector = ".hero, .signal-row, .contributions-panel, .contact-banner, .page-hero, .project-detail, .writing-aside";

  const attachTilt = (surface, maxTilt, lift, scale) => {
    surface.classList.add("tilt-surface");
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isHovered = false;
    let rafId = 0;

    const updateTargetFromEvent = (event) => {
      const bounds = surface.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = Math.max(0, Math.min(100, ((event.clientX - bounds.left) / bounds.width) * 100));
      const y = Math.max(0, Math.min(100, ((event.clientY - bounds.top) / bounds.height) * 100));

      surface.style.setProperty("--pointer-x", `${x.toFixed(1)}%`);
      surface.style.setProperty("--pointer-y", `${y.toFixed(1)}%`);
      targetX = ((50 - y) / 50) * maxTilt;
      targetY = ((x - 50) / 50) * maxTilt;
    };

    const tick = () => {
      const ease = isHovered ? 0.34 : 0.2;
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;

      surface.style.setProperty("--tilt-x", `${currentX.toFixed(3)}deg`);
      surface.style.setProperty("--tilt-y", `${currentY.toFixed(3)}deg`);
      surface.style.setProperty("--shadow-x", `${(-currentY * 1.5).toFixed(1)}px`);
      surface.style.setProperty("--shadow-y", `${(18 + currentX * 1.4).toFixed(1)}px`);

      const settled = !isHovered && Math.abs(currentX) < 0.02 && Math.abs(currentY) < 0.02;
      if (settled) {
        surface.classList.remove("is-tilting");
        surface.style.removeProperty("--tilt-x");
        surface.style.removeProperty("--tilt-y");
        surface.style.removeProperty("--shadow-x");
        surface.style.removeProperty("--shadow-y");
        surface.style.removeProperty("--lift");
        surface.style.removeProperty("--tilt-scale");
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    surface.addEventListener("pointerenter", (event) => {
      isHovered = true;
      surface.classList.add("is-tilting");
      surface.style.setProperty("--lift", `${lift}px`);
      surface.style.setProperty("--tilt-scale", String(scale));
      updateTargetFromEvent(event);
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });

    surface.addEventListener("pointermove", (event) => {
      updateTargetFromEvent(event);
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });

    surface.addEventListener("pointerleave", () => {
      isHovered = false;
      targetX = 0;
      targetY = 0;
      surface.style.removeProperty("--pointer-x");
      surface.style.removeProperty("--pointer-y");
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    });
  };

  document.querySelectorAll(cardSelector).forEach((el) => attachTilt(el, 8, -6, 1.016));
  document.querySelectorAll(panelSelector).forEach((el) => attachTilt(el, 2.2, -2, 1.004));
}

if (!prefersReducedMotion && "IntersectionObserver" in window && revealTargets.length) {
  revealTargets.forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((sibling) => sibling.matches(revealSelector));
    element.style.setProperty("--reveal-delay", `${Math.min(siblings.indexOf(element), 4) * 70}ms`);
    element.classList.add("reveal");

    if (element.classList.contains("toolkit-group")) {
      element.querySelectorAll(".skill-pill").forEach((pill, idx) => {
        pill.style.setProperty("--pill-delay", `${idx * 35}ms`);
      });
    }
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: "0px 0px -45px 0px", threshold: 0.12 });

  revealTargets.forEach((element) => revealObserver.observe(element));
}


// --- Ambient Cursor Aura ---
if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  const aura = document.createElement("div");
  aura.className = "cursor-aura";
  aura.setAttribute("aria-hidden", "true");
  document.body.prepend(aura);

  let auraRaf = 0;
  let mx = 0;
  let my = 0;
  document.addEventListener("pointermove", (event) => {
    mx = event.clientX;
    my = event.clientY;
    aura.classList.add("is-active");
    if (!auraRaf) {
      auraRaf = window.requestAnimationFrame(() => {
        aura.style.setProperty("--mouse-x", `${mx}px`);
        aura.style.setProperty("--mouse-y", `${my}px`);
        auraRaf = 0;
      });
    }
  }, { passive: true });
}

// --- Live GitHub Repo Stars (Session Cached) ---
const repoStarEls = document.querySelectorAll("[data-repo-stars]");
if (repoStarEls.length) {
  repoStarEls.forEach(async (el) => {
    const repo = el.dataset.repoStars;
    if (!repo) return;
    const cacheKey = `gh-stars:${repo}`;
    try {
      let stars = sessionStorage.getItem(cacheKey);
      if (stars === null) {
        const res = await fetch(`https://api.github.com/repos/${repo}`, {
          headers: { Accept: "application/vnd.github+json" }
        });
        if (!res.ok) return;
        const json = await res.json();
        if (typeof json.stargazers_count !== "number") return;
        stars = String(json.stargazers_count);
        sessionStorage.setItem(cacheKey, stars);
      }
      if (Number(stars) > 0) {
        el.innerHTML = `<i class="ri-star-fill" aria-hidden="true"></i>${stars}`;
        el.hidden = false;
      }
    } catch {
      // Fail silently when offline or rate-limited
    }
  });
}

// --- Project Quick Specs Modal ---
const specsButtons = document.querySelectorAll("[data-project-specs]");
if (specsButtons.length) {
  const projectSpecs = {
    gork: {
      eyebrow: "01 · Performance",
      title: "Gork",
      kicker: "Distributed API load testing & telemetry CLI",
      metrics: [
        ["Throughput", "100k+ req/s"],
        ["Socket Reuse", "99.7%"],
        ["Histogram", "27 ns/op (0 alloc)"]
      ],
      points: [
        "Concurrent goroutine worker pools with sync.Pool resource reuse (~8 KB/worker).",
        "Online 1,000-bucket logarithmic latency histogram with zero heap allocations.",
        "Per-phase httptrace breakdown: DNS, TCP, TLS, TTFB, and transfer time."
      ],
      code: `// Zero-allocation phase timing via httptrace\ntrace := &httptrace.ClientTrace{\n  DNSStart: func(_ httptrace.DNSStartInfo) { t0 = time.Now() },\n  GotFirstResponseByte: func() {\n    hist.Record(time.Since(t0).Nanoseconds()) // 27 ns/op\n  },\n}`,
      github: "https://github.com/WebProject05/Gork",
      caseStudy: "projects/#gork"
    },
    adalife: {
      eyebrow: "02 · Distributed systems",
      title: "AdaLife",
      kicker: "Go edge-cache simulator + Python RL agent over gRPC",
      metrics: [
        ["Hit Rate", "78.81%"],
        ["Trace Scale", "70M+ reqs"],
        ["RL Decision", "~20 μs"]
      ],
      points: [
        "Probationary admission tier filters one-off scans before they evict hot objects.",
        "O(1) 12-feature state vector sent from Go engine to PyTorch SMDP-DDQL over gRPC.",
        "Increased total utility by 66% and cut eviction churn by 36.3% vs DDQL baseline."
      ],
      code: `// Compact 12-feature O(1) state sent over gRPC\nresp, err := rlClient.Decide(ctx, &pb.CacheState{\n  HitRate:       cache.RollingHitRate(),\n  BytePressure:  cache.UsedBytesRatio(),\n  ItemUtility:   item.Freq / math.Log2(item.Size + 2),\n})`,
      github: "https://github.com/WebProject05/CachingSim",
      caseStudy: "projects/#adalife"
    },
    gop2p: {
      eyebrow: "03 · Networking",
      title: "GoP2P",
      kicker: "Peer-to-peer mesh chat & direct TCP file transfer",
      metrics: [
        ["Key Exchange", "P-256 ECDH"],
        ["Encryption", "AES-256-GCM"],
        ["Transport", "Direct TCP"]
      ],
      points: [
        "Signaling server introduces peers; chat and file streams run directly over TCP.",
        "Custom handshake derives per-connection shared secrets for encrypted messaging.",
        "Goroutines + RWMutex manage concurrent peer sessions and room state safely."
      ],
      code: `// Per-peer P-256 ECDH + AES-256-GCM session key\nshared, err := privKey.ECDH(peerPubKey)\naead, err := cipher.NewGCM(aes.NewCipher(sha256Key(shared)))\nciphertext := aead.Seal(nil, nonce, msg, nil)`,
      github: "https://github.com/WebProject05/GoP2P",
      caseStudy: "projects/#gop2p"
    },
    authforge: {
      eyebrow: "04 · Backend",
      title: "AuthForge",
      kicker: "Authentication & authorization REST service",
      metrics: [
        ["Auth", "JWT + Refresh"],
        ["Access", "RBAC"],
        ["Storage", "MongoDB"]
      ],
      points: [
        "Full account lifecycle: registration, login, token refresh, and secure logout.",
        "Reusable middleware-based role checks for admin, moderator, and user routes.",
        "Media handling via Cloudinary with automated CI/CD deployment on Render."
      ],
      code: `// Reusable RBAC middleware guard\nconst requireRole = (...roles) => (req, res, next) => {\n  if (!roles.includes(req.user?.role)) {\n    return res.status(403).json({ error: "Forbidden" });\n  }\n  next();\n};`,
      github: "https://github.com/WebProject05",
      caseStudy: "projects/#authforge"
    }
  };

  const specsOverlay = document.createElement("div");
  specsOverlay.className = "specs-overlay";
  specsOverlay.setAttribute("role", "dialog");
  specsOverlay.setAttribute("aria-modal", "true");
  specsOverlay.setAttribute("aria-label", "Project quick specs");
  specsOverlay.innerHTML = `
    <div class="specs-dialog">
      <div class="specs-head">
        <div><p class="eyebrow" data-specs-eyebrow></p><h3 data-specs-title></h3></div>
        <button class="specs-close" type="button" data-specs-close aria-label="Close specs"><i class="ri-close-line" aria-hidden="true"></i></button>
      </div>
      <p class="specs-kicker" data-specs-kicker></p>
      <div class="specs-tabs" role="tablist">
        <button class="specs-tab is-active" type="button" data-specs-tab="overview">Overview</button>
        <button class="specs-tab" type="button" data-specs-tab="code">Snippet</button>
      </div>
      <div data-specs-panel="overview">
        <div class="specs-metrics" data-specs-metrics></div>
        <ul class="specs-list" data-specs-list></ul>
      </div>
      <div class="specs-code-wrap" data-specs-panel="code" hidden>
        <button class="copy-btn specs-code-copy" type="button" data-specs-copy><i class="ri-file-copy-line" aria-hidden="true"></i> Copy</button>
        <pre class="specs-code" data-specs-code></pre>
      </div>
      <div class="specs-footer">
        <a class="detail-github" data-specs-github target="_blank" rel="noreferrer">GitHub <i class="ri-arrow-up-right-line" aria-hidden="true"></i></a>
        <a class="button button-dark" data-specs-study>Full case study <i class="ri-arrow-right-line" aria-hidden="true"></i></a>
      </div>
    </div>
  `;
  document.body.append(specsOverlay);

  const closeSpecs = () => specsOverlay.classList.remove("is-open");
  specsOverlay.querySelector("[data-specs-close]").addEventListener("click", closeSpecs);
  specsOverlay.addEventListener("click", (event) => {
    if (event.target === specsOverlay) closeSpecs();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && specsOverlay.classList.contains("is-open")) closeSpecs();
  });

  const switchSpecsTab = (tabName) => {
    specsOverlay.querySelectorAll("[data-specs-tab]").forEach((t) => {
      t.classList.toggle("is-active", t.dataset.specsTab === tabName);
    });
    specsOverlay.querySelectorAll("[data-specs-panel]").forEach((p) => {
      p.hidden = p.dataset.specsPanel !== tabName;
    });
  };

  specsOverlay.querySelectorAll("[data-specs-tab]").forEach((tab) => {
    tab.addEventListener("click", () => switchSpecsTab(tab.dataset.specsTab));
  });
  specsOverlay.querySelector("[data-specs-copy]").addEventListener("click", () => {
    const code = specsOverlay.querySelector("[data-specs-code]").textContent;
    if (code) copyText(code, "Copied code snippet");
  });

  specsButtons.forEach((btn) => {
    btn.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const data = projectSpecs[btn.dataset.projectSpecs];
      if (!data) return;

      switchSpecsTab("overview");
      specsOverlay.querySelector("[data-specs-eyebrow]").textContent = data.eyebrow;
      specsOverlay.querySelector("[data-specs-title]").textContent = data.title;
      specsOverlay.querySelector("[data-specs-kicker]").textContent = data.kicker;
      specsOverlay.querySelector("[data-specs-metrics]").innerHTML = data.metrics
        .map(([label, val]) => `<div class="specs-metric"><span>${label}</span><strong>${val}</strong></div>`)
        .join("");
      specsOverlay.querySelector("[data-specs-list]").innerHTML = data.points
        .map((pt) => `<li>${pt}</li>`)
        .join("");
      specsOverlay.querySelector("[data-specs-code]").textContent = data.code;
      specsOverlay.querySelector("[data-specs-github]").href = data.github;
      specsOverlay.querySelector("[data-specs-study]").href = data.caseStudy;
      specsOverlay.classList.add("is-open");
    });
  });
}

// --- cs-shell Interactive Terminal ---
const termScreen = document.querySelector("[data-terminal-screen]");
const termForm = document.querySelector("[data-terminal-form]");
const termInput = document.querySelector("[data-terminal-input]");
if (termScreen && termForm && termInput) {
  const history = [];
  let historyIndex = -1;
  let benchRunning = false;

  const printLine = (text, cls = "") => {
    const line = document.createElement("p");
    line.className = `term-line${cls ? ` ${cls}` : ""}`;
    line.textContent = text;
    termScreen.append(line);
    termScreen.scrollTop = termScreen.scrollHeight;
  };

  printLine("cs-shell v1.4 — Chopperla Santosh Interactive Environment", "term-accent");
  printLine("Type 'help' for commands, or click a quick command above.", "term-muted");

  const availableCommands = ["help", "whoami", "projects", "skills", "gork --bench", "adalife --stats", "contact", "theme", "clear"];

  const runCommand = (raw) => {
    const cmd = raw.trim();
    if (!cmd) return;
    history.unshift(cmd);
    historyIndex = -1;
    printLine(`santosh@iiits:~$ ${cmd}`, "term-prompt");

    const lower = cmd.toLowerCase();
    if (lower === "clear") {
      termScreen.innerHTML = "";
      return;
    }
    if (lower === "help") {
      printLine("Available commands:");
      printLine("  whoami            — bio, education & location");
      printLine("  projects          — flagship systems & repos");
      printLine("  gork --bench      — run live HTTP load-test simulation");
      printLine("  adalife --stats   — RL edge-cache benchmark summary");
      printLine("  skills            — languages, backend & ML stack");
      printLine("  theme             — toggle dark / light mode");
      printLine("  contact           — email & links");
      printLine("  clear             — clear terminal output");
      return;
    }
    if (lower === "whoami") {
      printLine("Chopperla Santosh · Backend & Systems Engineer");
      printLine("B.Tech ECE @ IIIT Sri City (2024–2028) · CGPA 8.56");
      printLine("Focus: Go, Distributed Systems, Edge Caching, Deep RL");
      return;
    }
    if (lower === "projects") {
      printLine("01. Gork      — Go load-testing CLI (100k+ req/s, zero-alloc histogram)");
      printLine("02. AdaLife   — Go edge-cache simulator + PyTorch RL agent over gRPC");
      printLine("03. GoP2P     — P2P mesh chat & direct TCP file transfer (ECDH + AES-GCM)");
      printLine("04. AuthForge — Node.js / Express JWT & RBAC auth service");
      return;
    }
    if (lower === "skills") {
      printLine("Languages : Go, Python, TypeScript, JavaScript, C, C++");
      printLine("Backend   : REST, gRPC, Protobuf, Node.js, FastAPI, Gin, RabbitMQ");
      printLine("Data & ML : PostgreSQL, MongoDB, Redis, PyTorch, Deep RL");
      return;
    }
    if (lower === "adalife --stats") {
      printLine("[AdaLife] 70,000,000 requests simulated across edge traces", "term-accent");
      printLine("  Hit Rate        : 78.81%   (Byte Hit Rate: 61.27%)");
      printLine("  RL Decision     : ~20 μs   (12-feature O(1) state over gRPC)");
      printLine("  vs DDQL Base    : +66.0% total utility · -36.3% eviction churn");
      return;
    }
    if (lower === "contact") {
      printLine("Email    : prabhavasantosh.c24@iiits.in");
      printLine("GitHub   : https://github.com/WebProject05");
      printLine("LinkedIn : linkedin.com/in/chopperla-santosh-29835431b");
      return;
    }
    if (lower === "theme") {
      toggleTheme();
      const mode = document.documentElement.classList.contains("dark") ? "dark" : "light";
      printLine(`Switched theme to ${mode} mode.`, "term-accent");
      return;
    }
    if (lower === "gork --bench") {
      if (benchRunning) {
        printLine("Benchmark already running...", "term-muted");
        return;
      }
      benchRunning = true;
      printLine("gork v1.0 · warming 128 goroutine workers -> https://api.edge.local/v1", "term-muted");
      const steps = [
        [240, "  [====------]  40% · 41,820 req/s · socket reuse 99.4%"],
        [480, "  [========--]  80% · 86,410 req/s · zero-alloc histogram active"],
        [720, "  [==========] 100% · 104,280 req/s · 0 errors (99.7% reuse)", "term-accent"],
        [860, "  Breakdown: DNS 0.4ms | TCP 1.1ms | TLS 2.3ms | TTFB 3.8ms"],
        [980, "  Latency  : p50 4.2ms | p95 9.6ms | p99 14.1ms (8 KB/worker)"]
      ];
      steps.forEach(([delay, msg, cls], idx) => {
        window.setTimeout(() => {
          printLine(msg, cls || "");
          if (idx === steps.length - 1) benchRunning = false;
        }, delay);
      });
      return;
    }

    printLine(`Command not found: ${cmd}. Type 'help' for available commands.`, "term-muted");
  };

  termForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const val = termInput.value;
    termInput.value = "";
    runCommand(val);
  });

  termInput.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (historyIndex < history.length - 1) {
        historyIndex += 1;
        termInput.value = history[historyIndex];
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIndex > 0) {
        historyIndex -= 1;
        termInput.value = history[historyIndex];
      } else {
        historyIndex = -1;
        termInput.value = "";
      }
    } else if (event.key === "Tab") {
      event.preventDefault();
      const q = termInput.value.trim().toLowerCase();
      if (!q) return;
      const match = availableCommands.find((c) => c.startsWith(q));
      if (match) termInput.value = match;
    }
  });

  document.querySelectorAll("[data-term-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      runCommand(btn.dataset.termCmd);
      termInput.focus();
    });
  });

  const termCopyBtn = document.querySelector("[data-terminal-copy]");
  if (termCopyBtn) {
    termCopyBtn.addEventListener("click", () => {
      const text = Array.from(termScreen.querySelectorAll(".term-line"))
        .map((el) => el.textContent)
        .join("\n");
      if (text) copyText(text, "Copied terminal output");
    });
  }
}


// --- Smooth Cross-Page Navigation ---
document.addEventListener("click", (event) => {
  if (supportsNativePageTransition || prefersReducedMotion) return;
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest("a[href]");
  if (!link) return;
  if (link.target === "_blank" || link.hasAttribute("download")) return;

  const rawHref = link.getAttribute("href");
  if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("mailto:") || rawHref.startsWith("tel:")) return;

  try {
    const dest = new URL(link.href, window.location.href);
    if (dest.origin !== window.location.origin) return;
    if (dest.pathname === window.location.pathname && dest.hash) return;
    event.preventDefault();
    navigateTo(link.href);
  } catch {
    // Let browser handle non-standard URLs
  }
});

// --- Sliding Navigation Pill ---
const mainNav = document.querySelector(".main-nav");
if (mainNav) {
  const navLinks = Array.from(mainNav.querySelectorAll(".nav-link"));
  const activeLink = mainNav.querySelector(".nav-link.active") || navLinks[0];
  const pill = document.createElement("span");
  pill.className = "nav-pill";
  pill.setAttribute("aria-hidden", "true");
  mainNav.prepend(pill);

  const movePillTo = (el) => {
    if (!el || el.offsetWidth === 0) return;
    pill.style.width = `${el.offsetWidth}px`;
    pill.style.transform = `translateX(${el.offsetLeft}px)`;
    pill.classList.add("is-ready");
  };

  if (activeLink) {
    window.requestAnimationFrame(() => movePillTo(activeLink));
    window.addEventListener("resize", () => movePillTo(activeLink));
  }

  navLinks.forEach((link) => {
    link.addEventListener("mouseenter", () => movePillTo(link));
  });
  mainNav.addEventListener("mouseleave", () => {
    if (activeLink) movePillTo(activeLink);
  });
}

// --- Magnetic Controls ---
if (!prefersReducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  document.querySelectorAll(".button, .header-cta, .cmd-trigger, .theme-toggle, .scroll-top-btn").forEach((btn) => {
    btn.classList.add("magnetic-btn");
    btn.addEventListener("pointermove", (event) => {
      const rect = btn.getBoundingClientRect();
      const dx = ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * 4;
      const dy = ((event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * 3;
      btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.transform = "";
    });
  });
}

// --- Global Keyboard Shortcuts & Cheatsheet (?) ---
(() => {
  const shortcutsOverlay = document.createElement("div");
  shortcutsOverlay.className = "shortcuts-overlay";
  shortcutsOverlay.setAttribute("role", "dialog");
  shortcutsOverlay.setAttribute("aria-modal", "true");
  shortcutsOverlay.setAttribute("aria-label", "Keyboard shortcuts");
  shortcutsOverlay.innerHTML = `
    <div class="shortcuts-dialog">
      <div class="specs-head">
        <div><p class="eyebrow">Navigation</p><h3>Keyboard shortcuts</h3></div>
        <button class="specs-close" type="button" data-shortcuts-close aria-label="Close shortcuts"><i class="ri-close-line" aria-hidden="true"></i></button>
      </div>
      <div class="shortcuts-list">
        <div class="shortcut-row"><span>Command palette</span><span class="shortcut-keys"><kbd>Ctrl</kbd><kbd>K</kbd></span></div>
        <div class="shortcut-row"><span>Go to Home</span><span class="shortcut-keys"><kbd>G</kbd><kbd>H</kbd></span></div>
        <div class="shortcut-row"><span>Go to Projects</span><span class="shortcut-keys"><kbd>G</kbd><kbd>P</kbd></span></div>
        <div class="shortcut-row"><span>Go to Writing</span><span class="shortcut-keys"><kbd>G</kbd><kbd>W</kbd></span></div>
        <div class="shortcut-row"><span>Go to Contact</span><span class="shortcut-keys"><kbd>G</kbd><kbd>C</kbd></span></div>
        <div class="shortcut-row"><span>Toggle theme</span><span class="shortcut-keys"><kbd>T</kbd></span></div>
        <div class="shortcut-row"><span>Show this menu</span><span class="shortcut-keys"><kbd>?</kbd></span></div>
      </div>
    </div>
  `;
  document.body.append(shortcutsOverlay);

  const closeShortcuts = () => shortcutsOverlay.classList.remove("is-open");
  const openShortcuts = () => shortcutsOverlay.classList.add("is-open");
  shortcutsOverlay.querySelector("[data-shortcuts-close]").addEventListener("click", closeShortcuts);
  shortcutsOverlay.addEventListener("click", (event) => {
    if (event.target === shortcutsOverlay) closeShortcuts();
  });

  const footer = document.querySelector(".site-footer");
  if (footer) {
    const hintBtn = document.createElement("button");
    hintBtn.type = "button";
    hintBtn.className = "footer-shortcut-hint";
    hintBtn.innerHTML = `<kbd>?</kbd> Shortcuts`;
    hintBtn.addEventListener("click", openShortcuts);
    const social = footer.querySelector(".social-links");
    if (social) {
      footer.insertBefore(hintBtn, social);
    } else {
      footer.append(hintBtn);
    }
  }

  let gPressed = false;
  let gTimer = 0;

  document.addEventListener("keydown", (event) => {
    const tag = (event.target && event.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || event.target.isContentEditable) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const key = event.key.toLowerCase();
    if (key === "escape" && shortcutsOverlay.classList.contains("is-open")) {
      closeShortcuts();
      return;
    }
    if (event.key === "?") {
      event.preventDefault();
      if (shortcutsOverlay.classList.contains("is-open")) closeShortcuts();
      else openShortcuts();
      return;
    }
    if (key === "t") {
      event.preventDefault();
      toggleTheme();
      return;
    }
    if (key === "g") {
      gPressed = true;
      window.clearTimeout(gTimer);
      gTimer = window.setTimeout(() => { gPressed = false; }, 900);
      return;
    }
    if (gPressed) {
      gPressed = false;
      window.clearTimeout(gTimer);
      if (key === "h") navigateTo(rootPath);
      else if (key === "p") navigateTo(`${rootPath}projects/`);
      else if (key === "w") navigateTo(`${rootPath}blog/`);
      else if (key === "c") navigateTo(`${rootPath}contact/`);
    }
  });
})();

// --- Hash Target Flash & Reveal ---
const flashTarget = () => {
  if (!window.location.hash) return;
  const target = document.querySelector(window.location.hash);
  if (!target) return;
  target.classList.add("is-visible");
  target.classList.remove("is-target-flash");
  void target.offsetWidth;
  target.classList.add("is-target-flash");
};
window.addEventListener("hashchange", flashTarget);
window.addEventListener("load", flashTarget, { once: true });


// --- Animated Background Grid Pulses ---
if (!prefersReducedMotion) {
  const canvas = document.createElement("canvas");
  canvas.className = "bg-network";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);

  const ctx = canvas.getContext("2d");
  if (ctx) {
    const GRID = 40;
    const PULSE_COUNT = 22;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let accentColor = "#a7c993";
    let pulses = [];
    let rafId = 0;

    const readAccent = () => {
      const val = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
      if (val) accentColor = val;
    };

    const spawnPulse = (randomProgress = false) => {
      const horizontal = Math.random() > 0.45;
      const maxCols = Math.max(1, Math.floor(width / GRID));
      const maxRows = Math.max(1, Math.floor(height / GRID));
      const lane = horizontal
        ? Math.floor(Math.random() * maxRows) * GRID
        : Math.floor(Math.random() * maxCols) * GRID;
      const dir = Math.random() > 0.5 ? 1 : -1;
      const limit = horizontal ? width : height;
      const speed = 0.8 + Math.random() * 1.1;
      const length = 90 + Math.random() * 100;
      const pos = randomProgress
        ? Math.random() * limit
        : (dir === 1 ? -length : limit + length);

      return { horizontal, lane, dir, pos, speed, length, alpha: 0.45 + Math.random() * 0.3 };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readAccent();
      if (!pulses.length) {
        pulses = Array.from({ length: PULSE_COUNT }, () => spawnPulse(true));
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < pulses.length; i += 1) {
        const p = pulses[i];
        p.pos += p.speed * p.dir;

        const limit = p.horizontal ? width : height;
        if ((p.dir === 1 && p.pos - p.length > limit) || (p.dir === -1 && p.pos + p.length < 0)) {
          pulses[i] = spawnPulse(false);
          continue;
        }

        const x1 = p.horizontal ? p.pos : p.lane;
        const y1 = p.horizontal ? p.lane : p.pos;
        const x2 = p.horizontal ? p.pos - p.length * p.dir : p.lane;
        const y2 = p.horizontal ? p.lane : p.pos - p.length * p.dir;

        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, accentColor);
        grad.addColorStop(1, "transparent");

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.globalAlpha = Math.min(1, p.alpha * 1.35);
        ctx.shadowColor = accentColor;
        ctx.shadowBlur = 8;
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.arc(x1, y1, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (!rafId && !document.hidden) {
        readAccent();
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const stop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
    if (themeToggle) {
      themeToggle.addEventListener("click", () => window.setTimeout(readAccent, 50));
    }

    resize();
    start();
  }
}

/**
 * ============================================================================
 * Accessible Multi-Page SPA Navigation & Responsive Menu Module (js/navigation.js)
 * ============================================================================
 */
let activePage = "home";

function closeAllDesktopDropdowns(exceptWrapper = null) {
  document.querySelectorAll(".nav-dropdown").forEach((wrapper) => {
    if (exceptWrapper && wrapper === exceptWrapper) return;
    wrapper.classList.remove("is-open");
    const trigger = wrapper.querySelector(".nav-dropdown-trigger");
    if (trigger) trigger.setAttribute("aria-expanded", "false");
  });
}

function toggleDesktopDropdown(triggerBtn, event) {
  if (event) event.stopPropagation();
  const wrapper = triggerBtn.closest(".nav-dropdown");
  if (!wrapper) return;
  const willOpen = !wrapper.classList.contains("is-open");
  closeAllDesktopDropdowns(willOpen ? wrapper : null);
  if (willOpen) {
    wrapper.classList.add("is-open");
    triggerBtn.setAttribute("aria-expanded", "true");
  } else {
    wrapper.classList.remove("is-open");
    triggerBtn.setAttribute("aria-expanded", "false");
  }
}

function closeAllMobileAccordions(exceptPanelId = null) {
  document.querySelectorAll("#mobileDrawer .mob-acc-panel").forEach((panel) => {
    if (exceptPanelId && panel.id === exceptPanelId) return;
    panel.classList.add("hidden");
  });
  document.querySelectorAll("#mobileDrawer .mob-acc-btn").forEach((btn) => {
    const arrow = btn.querySelector(".mob-acc-arrow");
    if (exceptPanelId && btn.getAttribute("onclick")?.includes(exceptPanelId)) return;
    btn.setAttribute("aria-expanded", "false");
    if (arrow) arrow.style.transform = "";
  });
}

function toggleAccordion(panelId, btnEl) {
  const panel = document.getElementById(panelId);
  if (!panel) return;
  const isHidden = panel.classList.contains("hidden");
  closeAllMobileAccordions(isHidden ? panelId : null);
  const arrow = btnEl ? btnEl.querySelector(".mob-acc-arrow") : null;
  if (isHidden) {
    panel.classList.remove("hidden");
    if (btnEl) btnEl.setAttribute("aria-expanded", "true");
    if (arrow) arrow.style.transform = "rotate(180deg)";
  } else {
    panel.classList.add("hidden");
    if (btnEl) btnEl.setAttribute("aria-expanded", "false");
    if (arrow) arrow.style.transform = "";
  }
}

function toggleMobileDrawer(forceState) {
  const drawer = document.getElementById("mobileDrawer");
  const icon = document.getElementById("mobileMenuIcon");
  if (!drawer) return;
  const shouldOpen = typeof forceState === "boolean" ? forceState : drawer.classList.contains("hidden");
  if (shouldOpen) {
    drawer.classList.remove("hidden");
    if (icon) icon.className = "ph ph-x text-xl";
  } else {
    drawer.classList.add("hidden");
    closeAllMobileAccordions();
    if (icon) icon.className = "ph ph-list text-xl";
  }
}

function updateActiveNavIndicators(viewId) {
  const navGroupMap = {
    home: "home",
    notice: "notice",
    legacy: "about",
    ncc: "about",
    gallery: "about",
    admission: "academics",
    timetable: "academics",
    result: "academics",
    portal: "academics",
    syllabus: "academics",
    calendar: "academics",
    forms: "downloads",
    apaar: "downloads",
    filo: "downloads"
  };

  const activeGroup = navGroupMap[viewId] || viewId;

  document.querySelectorAll("[data-nav-view]").forEach((el) => {
    const isMatch = el.getAttribute("data-nav-view") === viewId;
    el.classList.toggle("nav-link-active", isMatch);
    if (isMatch) {
      el.setAttribute("aria-current", "page");
    } else {
      el.removeAttribute("aria-current");
    }
  });

  document.querySelectorAll("[data-nav-group]").forEach((el) => {
    const isMatch = el.getAttribute("data-nav-group") === activeGroup;
    el.classList.toggle("nav-link-active", isMatch);
  });
}

function navigateTo(viewId, options = {}) {
  const { pushHistory = true } = options;
  closeAllDesktopDropdowns();
  closeAllMobileAccordions();
  const cleanViewId = String(viewId || "home").split("?")[0];
  document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(`view-${cleanViewId}`);
  if (target) {
    activePage = cleanViewId;
    target.classList.add("active");
    updateActiveNavIndicators(cleanViewId);
    window.scrollTo({ top: 0, behavior: "smooth" });

    const nextHash = `#${cleanViewId}`;
    if (pushHistory && window.location.hash !== nextHash && !window.location.hash.startsWith(`${nextHash}?`)) {
      history.pushState({ viewId: cleanViewId }, "", nextHash);
    }
    if (typeof syncHeroCanvasState === "function") {
      syncHeroCanvasState();
    }
  }
}

function handleLocationHashRoute() {
  const rawHash = window.location.hash.replace("#", "");
  if (!rawHash) {
    navigateTo("home", { pushHistory: false });
    return;
  }
  const [baseRoute, queryPart] = rawHash.split("?");
  if (baseRoute && document.getElementById(`view-${baseRoute}`)) {
    navigateTo(baseRoute, { pushHistory: false });
    if (baseRoute === "notice" && queryPart && queryPart.startsWith("n=")) {
      const targetId = decodeURIComponent(queryPart.slice(2));
      setTimeout(() => renderNoticesGrid(targetId), 200);
    }
  }
}

function initNavigationListeners() {
  document.querySelectorAll(".nav-dropdown").forEach((dropdown) => {
    dropdown.addEventListener("mouseenter", () => {
      closeAllDesktopDropdowns(dropdown);
    });
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest(".nav-dropdown")) {
      closeAllDesktopDropdowns();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAllDesktopDropdowns();
      closeAllMobileAccordions();
      if (typeof closeTeacherModal === "function") closeTeacherModal();
      if (typeof closeGalleryLightbox === "function") closeGalleryLightbox();
      if (typeof closeIosInstallModal === "function") closeIosInstallModal();
    }
  });

  window.addEventListener("popstate", handleLocationHashRoute);
  window.addEventListener("hashchange", handleLocationHashRoute);
}

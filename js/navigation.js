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
    alumni: "about",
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

const VIEW_TO_SLUG = {
  home: "index",
  notice: "notice",
  legacy: "legacy",
  ncc: "ncc",
  alumni: "alumni",
  gallery: "gallery",
  admission: "admission",
  timetable: "timetable",
  result: "marksheet",
  portal: "portal",
  syllabus: "syllabus",
  calendar: "calendar",
  forms: "forms",
  apaar: "apaar",
  filo: "filo"
};

const SLUG_TO_VIEW = {
  index: "home",
  home: "home",
  notice: "notice",
  legacy: "legacy",
  ncc: "ncc",
  alumni: "alumni",
  gallery: "gallery",
  admission: "admission",
  timetable: "timetable",
  marksheet: "result",
  result: "result",
  portal: "portal",
  syllabus: "syllabus",
  calendar: "calendar",
  forms: "forms",
  apaar: "apaar",
  filo: "filo"
};

function getSiteBasePath() {
  const rawPath = window.location.pathname || "/";
  const parts = rawPath.split("/").filter(Boolean);
  if (parts.length === 0) return "/";
  const last = parts[parts.length - 1].replace(/\.html$/i, "").toLowerCase();
  if (SLUG_TO_VIEW[last] || parts[parts.length - 1].toLowerCase() === "index.html") {
    parts.pop();
  }
  return parts.length ? `/${parts.join("/")}/` : "/";
}

function resolveRouteFromLocation() {
  const params = new URLSearchParams(window.location.search);
  let targetSlug = "";
  let noticeId = params.get("n") || "";

  // 1. Support GitHub Pages 404.html SPA redirect (?p=marksheet)
  const redirectedPath = params.get("p");
  if (redirectedPath) {
    targetSlug = redirectedPath.replace(/^\/+|\/+$/g, "").replace(/\.html$/i, "").toLowerCase();
  }

  // 2. Support legacy #hash bookmarks (e.g. #legacy, #result, #notice?n=123)
  if (!targetSlug && window.location.hash) {
    const rawHash = window.location.hash.replace(/^#/, "");
    const [hashRoute, hashQuery] = rawHash.split("?");
    if (hashRoute) {
      targetSlug = hashRoute.replace(/\.html$/i, "").toLowerCase();
    }
    if (!noticeId && hashQuery && hashQuery.startsWith("n=")) {
      noticeId = decodeURIComponent(hashQuery.slice(2));
    }
  }

  // 3. Clean path segment (e.g. /marksheet, /index, /hsveeroiyara/marksheet)
  if (!targetSlug) {
    const parts = (window.location.pathname || "/").split("/").filter(Boolean);
    if (parts.length > 0) {
      const last = parts[parts.length - 1].replace(/\.html$/i, "").toLowerCase();
      if (SLUG_TO_VIEW[last]) {
        targetSlug = last;
      }
    }
  }

  const viewId = SLUG_TO_VIEW[targetSlug] || "home";
  return { viewId, noticeId };
}

function navigateTo(viewId, options = {}) {
  const { pushHistory = true, noticeId = "" } = options;
  closeAllDesktopDropdowns();
  closeAllMobileAccordions();
  const cleanViewId = String(viewId || "home").split("?")[0];
  const resolvedViewId = document.getElementById(`view-${cleanViewId}`) ? cleanViewId : "home";
  document.querySelectorAll(".page-view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(`view-${resolvedViewId}`);
  if (target) {
    activePage = resolvedViewId;
    target.classList.add("active");
    if (typeof hydrateActiveViewIframes === "function") {
      hydrateActiveViewIframes(target);
    }
    updateActiveNavIndicators(resolvedViewId);
    window.scrollTo({ top: 0, behavior: "smooth" });

    const slug = VIEW_TO_SLUG[resolvedViewId] || "index";
    const basePath = getSiteBasePath();
    const querySuffix = resolvedViewId === "notice" && noticeId ? `?n=${encodeURIComponent(noticeId)}` : "";
    const cleanUrl = `${basePath}${slug}${querySuffix}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;

    if (currentUrl !== cleanUrl) {
      if (pushHistory) {
        history.pushState({ viewId: resolvedViewId }, "", cleanUrl);
      } else {
        history.replaceState({ viewId: resolvedViewId }, "", cleanUrl);
      }
    }
    if (typeof syncHeroCanvasState === "function") {
      syncHeroCanvasState();
    }
  }
}

function handleLocationHashRoute() {
  const { viewId, noticeId } = resolveRouteFromLocation();
  navigateTo(viewId, { pushHistory: false, noticeId });
  if (viewId === "notice" && noticeId) {
    setTimeout(() => renderNoticesGrid(noticeId), 200);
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

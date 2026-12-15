/**
 * ============================================================================
 * Application Entrypoint & Lightweight 3D Visuals (js/main.js)
 * ============================================================================
 */
let heroCanvasRafId = null;
let heroCanvasDrawFn = null;

function syncHeroCanvasState() {
  const shouldRun = !document.hidden && (typeof activePage === "undefined" || activePage === "home");
  if (shouldRun && heroCanvasDrawFn && !heroCanvasRafId) {
    heroCanvasRafId = requestAnimationFrame(heroCanvasDrawFn);
  } else if (!shouldRun && heroCanvasRafId) {
    cancelAnimationFrame(heroCanvasRafId);
    heroCanvasRafId = null;
  }
}

function init3DHeroCanvas() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.getElementById("hero-3d-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  const nodes = [];
  const count = window.innerWidth < 768 ? 16 : 36;

  function resize() {
    w = canvas.width = canvas.offsetWidth || window.innerWidth;
    h = canvas.height = canvas.offsetHeight || 500;
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  for (let i = 0; i < count; i++) {
    nodes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2.2 + 1.1
    });
  }

  heroCanvasDrawFn = function animate() {
    heroCanvasRafId = null;
    if (document.hidden || (typeof activePage !== "undefined" && activePage !== "home")) {
      return;
    }

    ctx.clearRect(0, 0, w, h);
    const nodeColor = currentTheme === "dark" ? "#38bdf8" : "#0284c7";
    const lineRgb = currentTheme === "dark" ? "56, 189, 248" : "2, 132, 199";

    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = i % 4 === 0 ? "#ff6500" : nodeColor;
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j++) {
        const q = nodes[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 115) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(${lineRgb}, ${(1 - dist / 115) * 0.22})`;
          ctx.stroke();
        }
      }
    }
    heroCanvasRafId = requestAnimationFrame(animate);
  };

  document.addEventListener("visibilitychange", syncHeroCanvasState);
  syncHeroCanvasState();
}

function init3DTiltCards() {
  if (window.innerWidth <= 768 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".tilt-card");
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.transform = `perspective(950px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-3px)`;
  }, { passive: true });

  document.addEventListener("mouseout", (e) => {
    const card = e.target.closest(".tilt-card");
    if (card && !card.contains(e.relatedTarget)) {
      card.style.transform = "";
    }
  }, { passive: true });
}

window.addEventListener("DOMContentLoaded", () => {
  applyTheme(currentTheme);
  initNavigationListeners();
  initTimeTableTabs();
  initApaarSearchForm();
  initReportCardPortal();
  if (typeof initPwaFeatures === "function") initPwaFeatures();

  if (typeof initAlumniRegistrationForm === "function") initAlumniRegistrationForm();
  if (typeof initEnquiryModalForm === "function") initEnquiryModalForm();
  renderSyllabusCards();

  // Only run blank-default initial render if no cached CMS payload exists yet
  // (avoids painting every section twice on repeat visits)
  const hasCachedBundle = Boolean(localStorage.getItem(APP_CONFIG.storageKeys.cmsCache));
  if (!hasCachedBundle) {
    applyWebsiteSettingsToDom({});
    renderHomepagePinnedNotices();
    renderNoticesGrid();
    if (typeof populateDynamicClassSelectors === "function") populateDynamicClassSelectors();
    if (typeof renderFacultyProfilesGrid === "function") renderFacultyProfilesGrid();
    renderDirectoryTable();
    if (typeof renderGalleryGrid === "function") renderGalleryGrid();
    renderFormsSection();
    renderWebPortals();
    renderAcademicCalendar();
    if (typeof renderVerifiedAlumniScroller === "function") renderVerifiedAlumniScroller();
  }

  // Sync live CMS data from fast proxy / Google Sheets and schedule periodic refresh
  syncPublicCmsData(false);
  setInterval(() => syncPublicCmsData(true), APP_CONFIG.autoRefreshIntervalMs);

  // Handle URL hash route & active nav highlight
  if (typeof handleLocationHashRoute === "function") {
    handleLocationHashRoute();
  }
});

window.addEventListener("load", () => {
  init3DHeroCanvas();
  init3DTiltCards();
});

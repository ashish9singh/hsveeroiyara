/**
 * ============================================================================
 * Google Apps Script CMS Sync & APAAR Lookup (js/integrations.js)
 * ============================================================================
 * Communicates with Google Apps Script Web App for central CMS content.
 * Zero hardcoded school records: all public content comes exclusively from
 * Admin Login (Google Sheets CMS & authenticated Admin stores).
 */
let isCmsLoading = false;
let currentMatchedApaarId = "";

function updateSyncStatusBadge(state, message) {
  const badges = document.querySelectorAll(".cms-sync-badge");
  badges.forEach((el) => {
    el.className = `cms-sync-badge sync-pill ${state}`;
    const dotColor = state === "live" ? "bg-emerald-500" : state === "cached" ? "bg-amber-500" : "bg-rose-500";
    el.innerHTML = `<span class="w-2 h-2 rounded-full ${dotColor}"></span><span>${escapeHtml(message)}</span>`;
  });
}

function applyWebsiteSettingsToDom(settingsMap) {
  const s = (settingsMap && typeof settingsMap === "object") ? settingsMap : {};

  document.querySelectorAll("[data-setting]").forEach((el) => {
    const key = el.getAttribute("data-setting");
    const rawVal = s[key];
    const trimmedVal = rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";

    if (!el.hasAttribute("data-initial-text")) {
      const initTxt = (el.textContent || "").trim();
      if (initTxt && initTxt !== "—") {
        el.setAttribute("data-initial-text", initTxt);
      }
    }

    const fallbackText =
      (el.hasAttribute("data-default") ? el.getAttribute("data-default") : null) ??
      (el.hasAttribute("data-empty") ? el.getAttribute("data-empty") : null) ??
      (el.hasAttribute("data-initial-text") ? el.getAttribute("data-initial-text") : null);

    const hasVal = trimmedVal !== "" && !(trimmedVal === "—" && fallbackText && fallbackText !== "—");

    if (el.tagName === "A" && key.endsWith("Url")) {
      const fallbackUrl = (typeof OFFICIAL_PORTAL_URLS !== "undefined" && OFFICIAL_PORTAL_URLS[key])
        ? OFFICIAL_PORTAL_URLS[key]
        : (el.getAttribute("data-default-href") || "");
      const candidate = hasVal ? trimmedVal : fallbackUrl;
      const cleaned = candidate ? safeUrl(candidate, "") : "";
      if (cleaned) {
        el.href = cleaned;
        el.classList.remove("opacity-55", "pointer-events-none");
        el.removeAttribute("aria-disabled");
      } else {
        el.setAttribute("href", "#");
        el.classList.add("opacity-55", "pointer-events-none");
        el.setAttribute("aria-disabled", "true");
      }
    } else if (hasVal) {
      el.textContent = trimmedVal;
    } else if (fallbackText !== null) {
      el.textContent = fallbackText;
    } else {
      el.textContent = "—";
    }
  });

  // Dynamic Website Photos (Hero Campus, Smart Classroom, Library, Principal Photo, Custom School Logo)
  document.querySelectorAll("[data-setting-img]").forEach((img) => {
    const key = img.getAttribute("data-setting-img");
    const defaultSrc = img.getAttribute("data-default-src") || "";
    const rawVal = s[key];
    const hasVal = rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== "";
    const imgNormalizer = typeof normalizeImageUrl === "function" ? normalizeImageUrl : safeUrl;
    const resolved = hasVal ? imgNormalizer(rawVal, defaultSrc) : defaultSrc;

    const fallbackSelector = img.getAttribute("data-fallback-hide");
    if (resolved) {
      if (img.getAttribute("data-applied-src") !== resolved) {
        img.setAttribute("data-applied-src", resolved);
        img.src = resolved;
      }
      img.style.display = "";
      img.classList.remove("hidden");
      if (fallbackSelector) {
        const fallbackEl = img.parentElement?.querySelector(fallbackSelector);
        if (fallbackEl) fallbackEl.classList.add("hidden");
      }
    } else {
      img.classList.add("hidden");
      if (fallbackSelector) {
        const fallbackEl = img.parentElement?.querySelector(fallbackSelector);
        if (fallbackEl) fallbackEl.classList.remove("hidden");
      }
    }
  });

  // Optional custom school logo image override across all brand-logo-inner emblems
  const customLogoUrl = typeof normalizeImageUrl === "function"
    ? normalizeImageUrl(s.schoolLogoUrl, "")
    : safeUrl(s.schoolLogoUrl, "");
  document.querySelectorAll(".brand-logo-inner").forEach((box) => {
    let logoImg = box.querySelector("img.custom-cms-logo-img");
    if (customLogoUrl) {
      if (!logoImg) {
        logoImg = document.createElement("img");
        logoImg.className = "custom-cms-logo-img absolute inset-0 w-full h-full object-cover z-20";
        logoImg.alt = "विद्यालय प्रतीक चिह्न";
        logoImg.setAttribute("referrerpolicy", "no-referrer");
        logoImg.onerror = function () {
          this.remove();
        };
        box.appendChild(logoImg);
      }
      if (logoImg.getAttribute("src") !== customLogoUrl) {
        logoImg.src = customLogoUrl;
      }
    } else if (logoImg) {
      logoImg.remove();
    }
  });

  document.querySelectorAll("[data-setting-mailto]").forEach((el) => {
    const key = el.getAttribute("data-setting-mailto");
    const email = String(s[key] || "").trim();
    if (email && email.includes("@")) {
      el.href = `mailto:${email}`;
      el.classList.remove("opacity-55", "pointer-events-none");
      el.removeAttribute("aria-disabled");
    } else {
      el.setAttribute("href", "#");
      el.classList.add("opacity-55", "pointer-events-none");
      el.setAttribute("aria-disabled", "true");
    }
  });

  document.querySelectorAll("[data-setting-iframe]").forEach((frame) => {
    const key = frame.getAttribute("data-setting-iframe");
    const rawVal = s[key];
    const hasVal = rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== "";
    const fallbackUrl = (typeof OFFICIAL_PORTAL_URLS !== "undefined" && OFFICIAL_PORTAL_URLS[key])
      ? OFFICIAL_PORTAL_URLS[key]
      : (frame.getAttribute("data-default-src") || "");
    const cleaned = safeUrl(hasVal ? rawVal : fallbackUrl, "");
    if (!cleaned) return;

    const shouldDefer = frame.getAttribute("data-defer-iframe") === "1";
    const parentView = frame.closest(".page-view");
    const isHiddenView = Boolean(parentView && !parentView.classList.contains("active"));

    if (shouldDefer && isHiddenView) {
      frame.dataset.pendingSrc = cleaned;
      return;
    }

    if (frame.getAttribute("data-loaded-src") !== cleaned) {
      if (frame.id === "filoPortalIframe" && frame.dataset.loadBound !== "1") {
        frame.dataset.loadBound = "1";
        frame.addEventListener("load", handleFiloIframeLoaded);
      }
      frame.setAttribute("data-loaded-src", cleaned);
      frame.src = cleaned;
    }
  });

  // Hide announcement ticker bar when no ticker text is configured in Admin Settings
  const tickerBar = document.getElementById("announcementTickerBar");
  if (tickerBar) {
    const hasTicker = String(s.tickerText || "").trim().length > 0;
    tickerBar.classList.toggle("hidden", !hasTicker);
  }

  // Apply Timetable CMS display settings (exam name, sitting times, show/hide time toggle)
  if (typeof applyTimetableDisplaySettings === "function") {
    applyTimetableDisplaySettings(s);
  }

  // Auto-calculate class-wise and grand enrollment totals strictly from Admin Website_Settings
  const parseOptionalInt = (k) => {
    const raw = s[k];
    if (raw === undefined || raw === null || String(raw).trim() === "") return null;
    const parsed = parseInt(String(raw).trim(), 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  };

  const b9 = parseOptionalInt("enr9Boys"), g9 = parseOptionalInt("enr9Girls");
  const b10 = parseOptionalInt("enr10Boys"), g10 = parseOptionalInt("enr10Girls");
  const b11 = parseOptionalInt("enr11Boys"), g11 = parseOptionalInt("enr11Girls");
  const b12 = parseOptionalInt("enr12Boys"), g12 = parseOptionalInt("enr12Girls");

  const anyEnrollmentSet = [b9, g9, b10, g10, b11, g11, b12, g12].some((v) => v !== null);
  const fmt = (v) => Number(v).toLocaleString("en-IN");
  const setTxt = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  if (!anyEnrollmentSet) {
    setTxt("enr9Total", "—");
    setTxt("enr10Total", "—");
    setTxt("enr11Total", "—");
    setTxt("enr12Total", "—");
    setTxt("enrBoysTotal", "—");
    setTxt("enrGirlsTotal", "—");
    setTxt("enrGrandTotal", "—");
    setTxt("enrCardBoys", "—");
    setTxt("enrCardGirls", "—");
    setTxt("enrCardTotal", "—");
    setTxt("heroTotalStudents", "—");
    return;
  }

  const t9 = (b9 || 0) + (g9 || 0);
  const t10 = (b10 || 0) + (g10 || 0);
  const t11 = (b11 || 0) + (g11 || 0);
  const t12 = (b12 || 0) + (g12 || 0);
  const totalBoys = (b9 || 0) + (b10 || 0) + (b11 || 0) + (b12 || 0);
  const totalGirls = (g9 || 0) + (g10 || 0) + (g11 || 0) + (g12 || 0);
  const grandTotal = totalBoys + totalGirls;

  setTxt("enr9Total", b9 !== null || g9 !== null ? fmt(t9) : "—");
  setTxt("enr10Total", b10 !== null || g10 !== null ? fmt(t10) : "—");
  setTxt("enr11Total", b11 !== null || g11 !== null ? fmt(t11) : "—");
  setTxt("enr12Total", b12 !== null || g12 !== null ? fmt(t12) : "—");
  setTxt("enrBoysTotal", fmt(totalBoys));
  setTxt("enrGirlsTotal", fmt(totalGirls));
  setTxt("enrGrandTotal", fmt(grandTotal));
  setTxt("enrCardBoys", fmt(totalBoys));
  setTxt("enrCardGirls", fmt(totalGirls));
  setTxt("enrCardTotal", fmt(grandTotal));
  setTxt("heroTotalStudents", grandTotal > 0 ? `${fmt(grandTotal)}+` : "—");
}

function applyCmsPayload(payload) {
  if (!payload || typeof payload !== "object") return;

  noticeList = Array.isArray(payload.notices) ? payload.notices : [];
  classTeacherList = Array.isArray(payload.classTeachers) ? payload.classTeachers : [];

  if (typeof teacherProfilesList !== "undefined") {
    teacherProfilesList = Array.isArray(payload.teachers) ? payload.teachers : [];
  }

  const settingsObj = payload.settings && typeof payload.settings === "object" ? payload.settings : {};
  if (typeof mergeVerifiedAlumniSources === "function") {
    mergeVerifiedAlumniSources(Array.isArray(payload.alumni) ? payload.alumni : [], settingsObj, []);
  } else if (Array.isArray(payload.alumni) && typeof verifiedAlumniList !== "undefined") {
    verifiedAlumniList = payload.alumni;
    if (typeof renderVerifiedAlumniScroller === "function") {
      renderVerifiedAlumniScroller();
    }
  }

  if (typeof galleryList !== "undefined") {
    galleryList = Array.isArray(payload.gallery) ? payload.gallery : [];
  }

  timetableList = Array.isArray(payload.timetable) ? payload.timetable : [];
  formsList = Array.isArray(payload.forms) ? payload.forms : [];
  quickLinksList = Array.isArray(payload.quickLinks) ? payload.quickLinks : [];

  const safeSettings = payload.settings && typeof payload.settings === "object" ? payload.settings : {};
  applyDynamicCalendarEvents(Array.isArray(payload.calendarEvents) ? payload.calendarEvents : [], safeSettings);
  applyWebsiteSettingsToDom(safeSettings);

  renderHomepagePinnedNotices();
  renderNoticesGrid();
  if (typeof populateDynamicClassSelectors === "function") {
    populateDynamicClassSelectors();
  }
  renderDirectoryTable();
  if (typeof renderFacultyProfilesGrid === "function") {
    renderFacultyProfilesGrid();
  }
  if (typeof renderGalleryGrid === "function") {
    renderGalleryGrid();
  }
  if (document.getElementById("finderClass")?.value) {
    handleClassDropdownChange();
  }
  renderTimetableByClass(activeTimetableClass);
  renderFormsSection();
  renderWebPortals();
  renderAcademicCalendar();
}

async function syncLocalGalleryFallback() {
  if (typeof galleryList === "undefined") return;
  try {
    const resp = await fetch("/api/gallery", { cache: "no-store" });
    if (!resp.ok) return;
    const json = await resp.json();
    if (json && json.ok && Array.isArray(json.gallery) && json.gallery.length > 0) {
      galleryList = json.gallery;
      if (typeof renderGalleryGrid === "function") {
        renderGalleryGrid();
      }
    }
  } catch (e) {}
}

async function syncLocalAlumniFallback(primaryAlumni, settingsMap) {
  if (typeof mergeVerifiedAlumniSources !== "function") return;
  try {
    const resp = await fetch("/api/alumni", { cache: "no-store" });
    if (!resp.ok) return;
    const json = await resp.json();
    if (json && json.ok && Array.isArray(json.alumni) && json.alumni.length > 0) {
      mergeVerifiedAlumniSources(primaryAlumni || [], settingsMap || {}, json.alumni);
    }
  } catch (e) {}
}

function hydrateActiveViewIframes(viewEl) {
  if (!viewEl) return;
  viewEl.querySelectorAll("iframe[data-defer-iframe='1']").forEach((frame) => {
    const targetSrc = frame.dataset.pendingSrc || frame.getAttribute("data-default-src") || "";
    const cleaned = safeUrl(targetSrc, "");
    if (cleaned && frame.getAttribute("data-loaded-src") !== cleaned) {
      if (frame.id === "filoPortalIframe" && frame.dataset.loadBound !== "1") {
        frame.dataset.loadBound = "1";
        frame.addEventListener("load", handleFiloIframeLoaded);
      }
      frame.setAttribute("data-loaded-src", cleaned);
      frame.src = cleaned;
    }
  });
}

async function fetchPublicCmsBundleFast(apiUrl, forceRefresh) {
  const fetchWithTimeout = async (url, timeoutMs) => {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const resp = await fetch(url, {
        method: "GET",
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const contentType = resp.headers.get("content-type") || "";
      if (!contentType.includes("json")) throw new Error("Non-JSON response");
      return await resp.json();
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  // 1. Prefer same-origin fast Node in-memory SWR proxy (~10-25ms) when available
  const canUseLocalProxy = typeof window !== "undefined" &&
    window.location &&
    /^https?:$/i.test(window.location.protocol) &&
    !window.location.hostname.endsWith("github.io");

  if (canUseLocalProxy) {
    try {
      const proxyUrl = forceRefresh ? `/api/cms-bundle?refresh=1&_t=${Date.now()}` : `/api/cms-bundle`;
      const proxyJson = await fetchWithTimeout(proxyUrl, forceRefresh ? 15000 : 8000);
      if (proxyJson && proxyJson.ok && proxyJson.data) {
        return proxyJson;
      }
    } catch (proxyErr) {
      // Fall through silently to direct Google Apps Script
    }
  }

  // 2. Direct Google Apps Script fetch (works on GitHub Pages & everywhere)
  const gasUrl = forceRefresh
    ? `${apiUrl}?action=getPublicBundle&nocache=1&_t=${Date.now()}`
    : `${apiUrl}?action=getPublicBundle`;
  return await fetchWithTimeout(gasUrl, 16000);
}

async function syncPublicCmsData(forceRefresh = false) {
  if (isCmsLoading) return;

  const apiUrl = APP_CONFIG.googleAppsScriptUrl;
  const isConfigured = apiUrl && !apiUrl.includes("REPLACE_WITH_DEPLOYED");

  // Load cached CMS bundle immediately (instant zero-wait render)
  const cachedRaw = localStorage.getItem(APP_CONFIG.storageKeys.cmsCache);
  const cachedTs = Number(localStorage.getItem(APP_CONFIG.storageKeys.cmsCacheTimestamp) || 0);
  let cachedSettings = {};
  if (cachedRaw && !forceRefresh) {
    try {
      const cachedParsed = JSON.parse(cachedRaw);
      cachedSettings = cachedParsed && typeof cachedParsed.settings === "object" ? cachedParsed.settings : {};
      applyCmsPayload(cachedParsed);
      const ageMin = Math.max(1, Math.round((Date.now() - cachedTs) / 60000));
      updateSyncStatusBadge("cached", `कैश्ड डेटा सक्रिय (${ageMin} मिनट पूर्व)`);
    } catch (e) {}
  }

  if (!isConfigured) {
    updateSyncStatusBadge("error", "एडमिन CMS सर्वर कॉन्फ़िगर नहीं है");
    syncLocalGalleryFallback();
    syncLocalAlumniFallback([], cachedSettings);
    return;
  }

  if (!forceRefresh && cachedRaw && (Date.now() - cachedTs) < APP_CONFIG.cacheTtlMs) {
    if (!Array.isArray(galleryList) || galleryList.length === 0) {
      syncLocalGalleryFallback();
    }
    syncLocalAlumniFallback(typeof verifiedAlumniList !== "undefined" ? verifiedAlumniList : [], cachedSettings);
    return;
  }

  isCmsLoading = true;
  if (!cachedRaw || forceRefresh) {
    updateSyncStatusBadge("cached", "लाइव डेटा लोड हो रहा है...");
  }

  try {
    const result = await fetchPublicCmsBundleFast(apiUrl, forceRefresh);

    if (result && result.ok && result.data) {
      const serialized = JSON.stringify(result.data);
      const unchanged = Boolean(cachedRaw && serialized === cachedRaw && !forceRefresh);
      localStorage.setItem(APP_CONFIG.storageKeys.cmsCache, serialized);
      localStorage.setItem(APP_CONFIG.storageKeys.cmsCacheTimestamp, String(Date.now()));
      if (!unchanged) {
        applyCmsPayload(result.data);
      }
      if (!Array.isArray(result.data.gallery) || result.data.gallery.length === 0) {
        syncLocalGalleryFallback();
      }
      syncLocalAlumniFallback(result.data.alumni || [], result.data.settings || {});
      const timeLabel = new Date().toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" });
      updateSyncStatusBadge("live", `लाइव डेटा जुड़ा हुआ है (${timeLabel})`);
    } else {
      throw new Error(result?.error || "अमान्य सर्वर प्रतिक्रिया");
    }
  } catch (err) {
    console.warn("[CMS Live Sync]", err && err.message ? err.message : err);
    syncLocalGalleryFallback();
    syncLocalAlumniFallback(typeof verifiedAlumniList !== "undefined" ? verifiedAlumniList : [], cachedSettings);
    updateSyncStatusBadge(
      "error",
      cachedRaw
        ? "लाइव सर्वर अनुपलब्ध — कैश्ड डेटा सक्रिय"
        : "लाइव सर्वर से कनेक्ट नहीं हो सका"
    );
  } finally {
    isCmsLoading = false;
  }
}

/* ============================================================================
   APAAR ID Search via Google Apps Script (Server-Side Lookup & Audit Logging)
============================================================================ */
function copyFoundApaarId() {
  if (!currentMatchedApaarId) return;
  navigator.clipboard?.writeText(currentMatchedApaarId).catch(() => {});
  const btn = document.getElementById("copyApaarIdBtn");
  if (btn) {
    const prev = btn.innerHTML;
    btn.innerHTML = '<i class="ph ph-check text-base"></i> <span>कॉपी हो गया!</span>';
    setTimeout(() => { btn.innerHTML = prev; }, 1800);
  }
}

function initApaarSearchForm() {
  const form = document.getElementById("apaarSearchForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const studentName = document.getElementById("apaarStudentName").value.trim();
    const last4Digits = document.getElementById("apaarLast4Aadhaar").value.trim();
    const errBox = document.getElementById("apaarErrorAlert");
    const resCard = document.getElementById("apaarResultCard");
    const fieldsGrid = document.getElementById("apaarFullRowFields");
    const submitBtn = document.getElementById("apaarSubmitBtn");

    errBox.classList.add("hidden");
    resCard.classList.add("hidden");
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="ph ph-spinner animate-spin text-lg"></i> <span>सत्यापित हो रहा है...</span>';

    try {
      const apiUrl = APP_CONFIG.googleAppsScriptUrl;
      if (!apiUrl || apiUrl.includes("REPLACE_WITH_DEPLOYED")) {
        throw new Error("कृपया पहले config.js में Google Apps Script Web App URL सेट करें।");
      }

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "lookupApaar",
          studentName,
          last4Digits
        })
      });

      if (!res.ok) {
        throw new Error(`सर्वर त्रुटि (HTTP ${res.status})`);
      }
      const data = await res.json();
      if (!data.ok || !data.record) {
        throw new Error(data.error || "कोई मिलान अभिलेख नहीं मिला। कृपया आधार के अनुसार सटीक नाम एवं अंतिम 4 अंक जांचें।");
      }

      currentMatchedApaarId = data.apaarId || "";
      document.getElementById("apaarMatchedTitle").textContent = studentName.toUpperCase();
      document.getElementById("apaarLoggedTime").textContent = new Date().toLocaleString("hi-IN");

      fieldsGrid.innerHTML = "";
      Object.entries(data.record).forEach(([colName, colVal]) => {
        const isApaarCol = colName.toLowerCase().includes("apaar");
        const box = document.createElement("div");
        box.className = isApaarCol
          ? "p-3.5 rounded-2xl bg-emerald-500/15 border-2 border-emerald-500/40"
          : "t-surface border rounded-2xl p-3.5";
        box.innerHTML = `
          <span class="block text-[11px] font-extrabold ${isApaarCol ? "text-emerald-700" : "t-text-muted"}">${escapeHtml(colName)}</span>
          <strong class="block text-sm sm:text-base font-black mt-0.5 break-all ${isApaarCol ? "text-emerald-700 tracking-wide" : ""}">${escapeHtml(colVal || "—")}</strong>
        `;
        fieldsGrid.appendChild(box);
      });

      resCard.classList.remove("hidden");
    } catch (err) {
      errBox.textContent = err.message || "APAAR सत्यापन में त्रुटि हुई।";
      errBox.classList.remove("hidden");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="ph ph-magnifying-glass text-lg"></i> <span>APAAR ID खोजें</span>';
    }
  });
}

function handleFiloIframeLoaded() {
  const frame = document.getElementById("filoPortalIframe");
  const src = frame ? String(frame.getAttribute("src") || "").trim() : "";
  if (!src || src === "about:blank") return;
  const loader = document.getElementById("filoIframeLoader");
  if (loader) loader.classList.add("hidden");
}

function reloadFiloPortalIframe() {
  const frame = document.getElementById("filoPortalIframe");
  const loader = document.getElementById("filoIframeLoader");
  if (!frame) return;
  if (frame.dataset.loadBound !== "1") {
    frame.dataset.loadBound = "1";
    frame.addEventListener("load", handleFiloIframeLoaded);
  }
  if (loader) loader.classList.remove("hidden");
  const current = frame.getAttribute("data-loaded-src") || frame.dataset.pendingSrc || frame.getAttribute("data-default-src") || frame.src;
  if (current && current !== "about:blank") {
    frame.setAttribute("data-loaded-src", current);
    frame.src = current;
  }
}

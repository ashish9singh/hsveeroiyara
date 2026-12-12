/**
 * ============================================================================
 * Google Apps Script CMS Sync, Cache/Fallback & APAAR Lookup (js/integrations.js)
 * ============================================================================
 * Communicates with Google Apps Script Web App for central CMS content and
 * transparently indicates Live vs Cached vs Fallback status to users.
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
  if (!settingsMap || typeof settingsMap !== "object") return;
  const s = { ...DEFAULT_SCHOOL_SETTINGS, ...settingsMap };

  document.querySelectorAll("[data-setting]").forEach((el) => {
    const key = el.getAttribute("data-setting");
    const val = s[key];
    if (val === undefined || val === null || val === "") return;

    if (el.tagName === "A" && key.endsWith("Url")) {
      const cleaned = safeUrl(val, "");
      if (cleaned) el.href = cleaned;
    } else {
      el.textContent = String(val);
    }
  });

  document.querySelectorAll("[data-setting-mailto]").forEach((el) => {
    const key = el.getAttribute("data-setting-mailto");
    const email = String(s[key] || "").trim();
    if (email && email.includes("@")) {
      el.href = `mailto:${email}`;
    }
  });

  // Auto-calculate class-wise and grand enrollment totals from Website_Settings
  const n = (k, fallback) => {
    const parsed = parseInt(s[k], 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
  };
  const b9 = n("enr9Boys", 176), g9 = n("enr9Girls", 198);
  const b10 = n("enr10Boys", 169), g10 = n("enr10Girls", 161);
  const b11 = n("enr11Boys", 129), g11 = n("enr11Girls", 144);
  const b12 = n("enr12Boys", 174), g12 = n("enr12Girls", 133);

  const t9 = b9 + g9;
  const t10 = b10 + g10;
  const t11 = b11 + g11;
  const t12 = b12 + g12;
  const totalBoys = b9 + b10 + b11 + b12;
  const totalGirls = g9 + g10 + g11 + g12;
  const grandTotal = totalBoys + totalGirls;
  const fmt = (v) => Number(v).toLocaleString("en-IN");

  const setTxt = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setTxt("enr9Total", fmt(t9));
  setTxt("enr10Total", fmt(t10));
  setTxt("enr11Total", fmt(t11));
  setTxt("enr12Total", fmt(t12));
  setTxt("enrBoysTotal", fmt(totalBoys));
  setTxt("enrGirlsTotal", fmt(totalGirls));
  setTxt("enrGrandTotal", fmt(grandTotal));
  setTxt("enrCardBoys", fmt(totalBoys));
  setTxt("enrCardGirls", fmt(totalGirls));
  setTxt("enrCardTotal", fmt(grandTotal));
  setTxt("heroTotalStudents", `${fmt(grandTotal)}+`);
}

function applyCmsPayload(payload) {
  if (!payload || typeof payload !== "object") return;

  noticeList = (Array.isArray(payload.notices) && payload.notices.length > 0)
    ? payload.notices
    : [...DEFAULT_NOTICES];

  classTeacherList = (Array.isArray(payload.classTeachers) && payload.classTeachers.length > 0)
    ? payload.classTeachers
    : [...DEFAULT_TEACHERS_AND_CLASSES];

  if (typeof teacherProfilesList !== "undefined") {
    teacherProfilesList = (Array.isArray(payload.teachers) && payload.teachers.length > 0)
      ? payload.teachers
      : [...DEFAULT_TEACHER_PROFILES];
  }

  if (typeof galleryList !== "undefined") {
    galleryList = (Array.isArray(payload.gallery) && payload.gallery.length > 0)
      ? payload.gallery
      : [...DEFAULT_GALLERY];
  }

  timetableList = (Array.isArray(payload.timetable) && payload.timetable.length > 0)
    ? payload.timetable
    : [...DEFAULT_TIMETABLE];

  formsList = (Array.isArray(payload.forms) && payload.forms.length > 0)
    ? payload.forms
    : [...DEFAULT_FORMS];

  quickLinksList = (Array.isArray(payload.quickLinks) && payload.quickLinks.length > 0)
    ? payload.quickLinks
    : [...DEFAULT_QUICK_LINKS];

  applyDynamicCalendarEvents(Array.isArray(payload.calendarEvents) ? payload.calendarEvents : []);

  if (payload.settings && typeof payload.settings === "object") {
    applyWebsiteSettingsToDom(payload.settings);
  } else {
    applyWebsiteSettingsToDom(DEFAULT_SCHOOL_SETTINGS);
  }

  renderHomepagePinnedNotices();
  renderNoticesGrid();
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

async function syncPublicCmsData(forceRefresh = false) {
  if (isCmsLoading) return;

  const apiUrl = APP_CONFIG.googleAppsScriptUrl;
  const isConfigured = apiUrl && !apiUrl.includes("REPLACE_WITH_DEPLOYED");

  // Load cached CMS bundle immediately if available
  const cachedRaw = localStorage.getItem(APP_CONFIG.storageKeys.cmsCache);
  const cachedTs = Number(localStorage.getItem(APP_CONFIG.storageKeys.cmsCacheTimestamp) || 0);
  if (cachedRaw) {
    try {
      applyCmsPayload(JSON.parse(cachedRaw));
      const ageMin = Math.max(1, Math.round((Date.now() - cachedTs) / 60000));
      updateSyncStatusBadge("cached", `कैश्ड डेटा सक्रिय (${ageMin} मिनट पूर्व)`);
    } catch (e) {}
  }

  if (!isConfigured) {
    updateSyncStatusBadge("cached", "स्थानीय विद्यालय डेटा सक्रिय");
    syncLocalGalleryFallback();
    return;
  }

  if (!forceRefresh && cachedRaw && (Date.now() - cachedTs) < APP_CONFIG.cacheTtlMs) {
    syncLocalGalleryFallback();
    return;
  }

  isCmsLoading = true;
  updateSyncStatusBadge("cached", "लाइव डेटा लोड हो रहा है...");

  try {
    const response = await fetch(`${apiUrl}?action=getPublicBundle&_t=${Date.now()}`, {
      method: "GET",
      cache: "no-store"
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const result = await response.json();

    if (result && result.ok && result.data) {
      localStorage.setItem(APP_CONFIG.storageKeys.cmsCache, JSON.stringify(result.data));
      localStorage.setItem(APP_CONFIG.storageKeys.cmsCacheTimestamp, String(Date.now()));
      applyCmsPayload(result.data);
      if (!Array.isArray(result.data.gallery) || result.data.gallery.length === 0) {
        syncLocalGalleryFallback();
      }
      const timeLabel = new Date().toLocaleTimeString("hi-IN", { hour: "2-digit", minute: "2-digit" });
      updateSyncStatusBadge("live", `लाइव डेटा जुड़ा हुआ है (${timeLabel})`);
    } else {
      throw new Error(result?.error || "अमान्य सर्वर प्रतिक्रिया");
    }
  } catch (err) {
    syncLocalGalleryFallback();
    updateSyncStatusBadge(
      "error",
      cachedRaw
        ? "लाइव सर्वर अनुपलब्ध — कैश्ड डेटा सक्रिय"
        : "स्थानीय विद्यालय डेटा प्रदर्शित हो रहा है"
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
        throw new Error("कृपया पहले config.js में Google Apps Script Web App URL सेट करें या ऊपर दिए गए आधिकारिक Apps Script पोर्टल का उपयोग करें।");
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

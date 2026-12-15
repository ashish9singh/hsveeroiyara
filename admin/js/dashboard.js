/**
 * ============================================================================
 * Admin Dashboard Orchestrator (admin/js/dashboard.js)
 * ============================================================================
 */
const ADMIN_MODULE_LABELS = {
  overview: "डैशबोर्ड सारांश",
  content: "वेबसाइट सामग्री एवं फ़ोटो (Visual CMS)",
  notices: "सूचना प्रबंधन (Notices)",
  teachers: "शिक्षक एवं वर्ग शिक्षक",
  timetable: "समय-सारणी एवं कैलेंडर",
  marks: "डिजिटल अंकपत्र (Marks)",
  gallery: "फोटो गैलरी (Gallery)",
  alumni: "पूर्ववर्ती छात्र (Alumni)",
  settings: "सेटिंग्स, प्रपत्र एवं पोर्टल",
  users: "प्रशासक खाते एवं पासवर्ड"
};

function switchAdminModule(moduleId, btnEl) {
  document.querySelectorAll(".admin-module-panel").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".admin-sidebar-btn").forEach((b) => b.classList.remove("active"));

  const target = document.getElementById(`mod-${moduleId}`);
  if (target) target.classList.add("active");
  if (btnEl) btnEl.classList.add("active");

  const breadcrumbEl = document.getElementById("adminActiveBreadcrumb");
  if (breadcrumbEl) {
    breadcrumbEl.textContent = ADMIN_MODULE_LABELS[moduleId] || "डैशबोर्ड सारांश";
  }
}

function openAdminModuleByName(moduleId) {
  const btn = document.querySelector(`.admin-sidebar-btn[data-module="${moduleId}"]`);
  switchAdminModule(moduleId, btn);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setSidebarCount(elementId, count) {
  const el = document.getElementById(elementId);
  if (el) el.textContent = String(Number.isFinite(count) ? count : 0);
}

function highlightAdminFormCard(formId, isEditing) {
  const form = document.getElementById(formId);
  if (!form) return;
  const card = form.closest(".t-surface");
  if (!card) return;
  if (isEditing) {
    card.classList.add("admin-form-editing");
  } else {
    card.classList.remove("admin-form-editing");
  }
}

function filterAdminTableRows(tbodyId, query) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;
  const q = String(query || "").trim().toLowerCase();
  const rows = Array.from(tbody.querySelectorAll("tr"));
  rows.forEach((tr) => {
    const isEmptyPlaceholder = tr.children.length === 1 && tr.children[0].hasAttribute("colspan");
    if (isEmptyPlaceholder) return;
    const inputVals = Array.from(tr.querySelectorAll("input, textarea, select"))
      .map((el) => el.value || "")
      .join(" ");
    const text = `${tr.textContent || ""} ${inputVals}`.toLowerCase();
    tr.style.display = !q || text.includes(q) ? "" : "none";
  });
}

function handleAdminCtClassChange() {
  const clsEl = document.getElementById("ctClassInput");
  const streamEl = document.getElementById("ctStreamInput");
  const helperEl = document.getElementById("ctStreamHelper");
  if (!clsEl || !streamEl) return;

  const isSenior = clsEl.value === "XI" || clsEl.value === "XII";
  const generalOpt = streamEl.querySelector('option[value="General"]');

  if (!isSenior) {
    if (generalOpt) generalOpt.disabled = false;
    streamEl.value = "General";
    streamEl.disabled = true;
    if (helperEl) {
      helperEl.textContent = "कक्षा 9वीं–10वीं में कोई संकाय नहीं होता (सामान्य स्वतः चयनित)।";
    }
  } else {
    streamEl.disabled = false;
    if (generalOpt) generalOpt.disabled = true;
    if (streamEl.value === "General" || !streamEl.value) {
      streamEl.value = "SCIENCE";
    }
    if (helperEl) {
      helperEl.textContent = "कक्षा 11वीं–12वीं के लिए विज्ञान, कला या वाणिज्य संकाय चुनें।";
    }
  }
}

function updateLiveMarkSummaryPreview() {
  const totalEl = document.getElementById("markPreviewTotal");
  const pctEl = document.getElementById("markPreviewPct");
  const divEl = document.getElementById("markPreviewDiv");
  const engEl = document.getElementById("markPreviewEng");
  const extraLabelEl = document.getElementById("markPreviewExtraLabel");
  if (!totalEl || !pctEl || !divEl) return;

  const cls = document.getElementById("markClassInput")?.value || "IX";
  const isSenior = cls === "XI" || cls === "XII";

  let total = 0;
  let extraVal = 0;
  let anyEntered = false;

  if (isSenior) {
    const readVal = (id, maxV) => {
      const el = document.getElementById(id);
      if (!el || el.disabled) return 0;
      const s = String(el.value || "").trim();
      if (s !== "") anyEntered = true;
      return Math.max(0, Math.min(maxV, Number(s || 0)));
    };
    const compHi = readVal("markCompHindiInput", 100);
    const compEn = readVal("markCompEnglishInput", 100);
    const e1 = Math.min(100, readVal("markElec1Th", 100) + readVal("markElec1Pr", 30));
    const e2 = Math.min(100, readVal("markElec2Th", 100) + readVal("markElec2Pr", 30));
    const e3 = Math.min(100, readVal("markElec3Th", 100) + readVal("markElec3Pr", 30));
    const addSub = document.getElementById("markAddSub")?.value || "";
    extraVal = addSub ? Math.min(100, readVal("markAddTh", 100) + readVal("markAddPr", 30)) : 0;
    total = Math.round((compHi + compEn + e1 + e2 + e3) * 100) / 100;
    if (extraLabelEl) extraLabelEl.textContent = addSub ? `अतिरिक्त (${addSub})` : "अतिरिक्त विषय";
  } else {
    const hi = Math.max(0, Math.min(100, Number(document.getElementById("markHindiInput")?.value || 0)));
    const sk = Math.max(0, Math.min(100, Number(document.getElementById("markSanskritInput")?.value || 0)));
    const ma = Math.max(0, Math.min(100, Number(document.getElementById("markMathsInput")?.value || 0)));
    const ss = Math.max(0, Math.min(100, Number(document.getElementById("markSstInput")?.value || 0)));
    const sc = Math.max(0, Math.min(100, Number(document.getElementById("markScienceInput")?.value || 0)));
    const en = Math.max(0, Math.min(100, Number(document.getElementById("markEnglishInput")?.value || 0)));

    anyEntered = [
      "markHindiInput",
      "markSanskritInput",
      "markMathsInput",
      "markSstInput",
      "markScienceInput",
      "markEnglishInput"
    ].some((id) => String(document.getElementById(id)?.value || "").trim() !== "");

    total = Math.round((hi + sk + ma + ss + sc) * 100) / 100;
    extraVal = en;
    if (extraLabelEl) extraLabelEl.textContent = "अंग्रेजी";
  }

  const pct = (total / 5).toFixed(1);

  let division = "—";
  if (anyEntered) {
    if (total >= 300) division = "प्रथम श्रेणी (1st)";
    else if (total >= 225) division = "द्वितीय श्रेणी (2nd)";
    else if (total >= 150) division = "तृतीय श्रेणी (3rd)";
    else division = "पुनः प्रयास";
  }

  totalEl.textContent = `${total} / 500`;
  pctEl.textContent = `${pct}%`;
  divEl.textContent = division;
  if (engEl) engEl.textContent = `${extraVal} / 100`;
}

function prefillSettingKey(settingKey) {
  const keyInput = document.getElementById("newSettingKeyInput");
  const valInput = document.getElementById("newSettingValueInput");
  if (!keyInput) return;
  keyInput.value = settingKey;
  if (valInput) {
    valInput.focus();
  }
  if (typeof showAdminToast === "function") {
    showAdminToast(`Setting Key "${settingKey}" भरी गई — अब मान (Value) दर्ज कर सहेजें।`, "info");
  }
}

async function refreshAdminDashboard() {
  const btn = document.getElementById("adminRefreshBtn");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-spinner animate-spin text-saffron-500"></i><span>लोड हो रहा है...</span>';
  }
  await loadAdminDashboardData();
  if (btn) {
    btn.disabled = false;
    btn.innerHTML = '<i class="ph ph-arrows-clockwise text-saffron-500"></i><span>रीफ्रेश</span>';
  }
}

async function loadAdminDashboardData() {
  const session = getStoredAdminSession();
  if (!session) {
    window.location.href = "login";
    return;
  }

  document.getElementById("currentAdminNameLabel").textContent = session.adminName || session.username;
  document.getElementById("currentAdminRoleLabel").textContent = session.role;

  const canWrite = session.role === "Super Admin" || session.role === "Administrator" || session.role === "Editor";
  const canDelete = session.role === "Super Admin" || session.role === "Administrator";

  try {
    clearAdminErrorBanner();
    const res = await adminApiRequest({ action: "getAdminDashboardBundle" });
    const d = res.data || {};

    const noticesArr = d.notices || [];
    const teachersArr = d.teachers || [];
    const classesArr = d.classTeachers || [];
    const timetableArr = d.timetable || [];
    const calendarArr = d.calendarEvents || [];
    const usersArr = d.adminUsers || [];

    const activeNoticesCount = noticesArr.filter((n) => isTruthyFlag(n.Is_Published, true)).length;
    const activeTeachersCount = teachersArr.filter((t) => isTruthyFlag(t.Is_Active, true)).length;
    const activeClassesCount = classesArr.filter((c) => isTruthyFlag(c.Is_Active, true)).length;

    document.getElementById("statPublishedNotices").textContent = String(activeNoticesCount);
    document.getElementById("statActiveTeachers").textContent = String(activeTeachersCount);
    document.getElementById("statTotalClasses").textContent = String(activeClassesCount);
    document.getElementById("statUpcomingEvents").textContent = String(calendarArr.length);

    setSidebarCount("sideCountNotices", activeNoticesCount);
    setSidebarCount("sideCountTeachers", activeTeachersCount + activeClassesCount);
    setSidebarCount("sideCountTimetable", timetableArr.length + calendarArr.length);
    setSidebarCount("sideCountUsers", usersArr.length);

    renderAdminNoticesTable(noticesArr, canWrite, canDelete);
    renderAdminTeachersAndClasses(teachersArr, classesArr, canDelete, canDelete);
    renderAdminTimetableAndCalendar(timetableArr, calendarArr, canWrite, canDelete, d.settings || {});
    renderAdminSettingsAndUsers(d, session);

    if (typeof renderAdminMarksTable === "function") {
      let marksList = Array.isArray(d.studentMarks) ? d.studentMarks : null;
      if (!marksList && typeof fetchAdminMarksFallback === "function") {
        marksList = await fetchAdminMarksFallback();
      }
      const finalMarks = marksList || [];
      renderAdminMarksTable(finalMarks, canWrite, canDelete);
      const statMarksEl = document.getElementById("statStudentMarks");
      if (statMarksEl) statMarksEl.textContent = String(finalMarks.length);
      setSidebarCount("sideCountMarks", finalMarks.length);
    }

    if (typeof renderAdminGalleryTable === "function") {
      let galList = Array.isArray(d.gallery) && d.gallery.length > 0 ? d.gallery : null;
      if (!galList && typeof fetchAdminGalleryFallback === "function") {
        galList = await fetchAdminGalleryFallback();
      }
      const finalGallery = galList || [];
      renderAdminGalleryTable(finalGallery, canWrite, canDelete);
      setSidebarCount("sideCountGallery", finalGallery.length);
    }

    if (typeof loadAndRenderAdminAlumni === "function") {
      await loadAndRenderAdminAlumni(d.alumni || [], d.settings || {}, canWrite, canDelete);
    }
  } catch (err) {
    showAdminErrorBanner(err.message || "डैशबोर्ड डेटा लोड करने में त्रुटि हुई।");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  applyTheme(currentTheme);
  if (typeof resetNoticeForm === "function") {
    resetNoticeForm();
  }
  if (typeof handleAdminTimetableClassChange === "function") {
    handleAdminTimetableClassChange();
  }
  if (typeof handleAdminCtClassChange === "function") {
    handleAdminCtClassChange();
  }
  if (typeof handleMarkClassChange === "function") {
    handleMarkClassChange();
  }
  if (typeof updateLiveMarkSummaryPreview === "function") {
    updateLiveMarkSummaryPreview();
  }
  loadAdminDashboardData();
});

/**
 * ============================================================================
 * Admin Dashboard Orchestrator (admin/js/dashboard.js)
 * ============================================================================
 */
function switchAdminModule(moduleId, btnEl) {
  document.querySelectorAll(".admin-module-panel").forEach((p) => p.classList.remove("active"));
  document.querySelectorAll(".admin-sidebar-btn").forEach((b) => b.classList.remove("active"));

  const target = document.getElementById(`mod-${moduleId}`);
  if (target) target.classList.add("active");
  if (btnEl) btnEl.classList.add("active");
}

function openAdminModuleByName(moduleId) {
  const btn = document.querySelector(`.admin-sidebar-btn[data-module="${moduleId}"]`);
  switchAdminModule(moduleId, btn);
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
    window.location.href = "login.html";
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

    const activeNoticesCount = (d.notices || []).filter((n) => isTruthyFlag(n.Is_Published, true)).length;
    const activeTeachersCount = (d.teachers || []).filter((t) => isTruthyFlag(t.Is_Active, true)).length;
    const activeClassesCount = (d.classTeachers || []).filter((c) => isTruthyFlag(c.Is_Active, true)).length;

    document.getElementById("statPublishedNotices").textContent = String(activeNoticesCount);
    document.getElementById("statActiveTeachers").textContent = String(activeTeachersCount || activeClassesCount);
    document.getElementById("statTotalClasses").textContent = String(activeClassesCount);
    document.getElementById("statUpcomingEvents").textContent = String((d.calendarEvents || []).length);

    renderAdminNoticesTable(d.notices || [], canWrite, canDelete);
    renderAdminTeachersAndClasses(d.teachers || [], d.classTeachers || [], canDelete, canDelete);
    renderAdminTimetableAndCalendar(d.timetable || [], d.calendarEvents || [], canWrite, canDelete);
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
    }

    if (typeof renderAdminGalleryTable === "function") {
      let galList = Array.isArray(d.gallery) && d.gallery.length > 0 ? d.gallery : null;
      if (!galList && typeof fetchAdminGalleryFallback === "function") {
        galList = await fetchAdminGalleryFallback();
      }
      renderAdminGalleryTable(galList || [], canWrite, canDelete);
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
  if (typeof handleMarkClassChange === "function") {
    handleMarkClassChange();
  }
  loadAdminDashboardData();
});

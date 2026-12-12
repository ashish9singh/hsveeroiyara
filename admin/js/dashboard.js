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

async function loadAdminDashboardData() {
  const session = getStoredAdminSession();
  if (!session) {
    window.location.href = "login.html";
    return;
  }

  document.getElementById("currentAdminNameLabel").textContent = session.adminName || session.username;
  document.getElementById("currentAdminRoleLabel").textContent = session.role;

  const canWrite = session.role === "Super Admin" || session.role === "Administrator" || session.role === "Editor";
  const canManageStructure = session.role === "Super Admin" || session.role === "Administrator";

  try {
    const res = await adminApiRequest({ action: "getAdminDashboardBundle" });
    const d = res.data || {};

    document.getElementById("statPublishedNotices").textContent = (d.notices || []).filter((n) => n.Is_Published !== false && n.Is_Published !== "FALSE").length;
    document.getElementById("statActiveTeachers").textContent = (d.teachers || []).length || (d.classTeachers || []).length;
    document.getElementById("statTotalClasses").textContent = (d.classTeachers || []).length;
    document.getElementById("statUpcomingEvents").textContent = (d.calendarEvents || []).length;

    renderAdminNoticesTable(d.notices || [], canWrite);
    renderAdminTeachersAndClasses(d.teachers || [], d.classTeachers || [], canManageStructure);
    renderAdminTimetableAndCalendar(d.timetable || [], d.calendarEvents || [], canWrite);
    renderAdminSettingsAndUsers(d, session);
  } catch (err) {
    const banner = document.getElementById("adminGlobalError");
    if (banner) {
      banner.textContent = err.message;
      banner.classList.remove("hidden");
    }
  }
}

window.addEventListener("DOMContentLoaded", () => {
  applyTheme(currentTheme);
  loadAdminDashboardData();
});

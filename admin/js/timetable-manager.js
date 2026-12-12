/**
 * ============================================================================
 * Timetable & Academic Calendar Management Module (admin/js/timetable-manager.js)
 * ============================================================================
 */
function renderAdminTimetableAndCalendar(timetables, events, canWrite) {
  const ttBody = document.getElementById("adminTimetableTbody");
  if (ttBody) {
    ttBody.innerHTML = "";
    (timetables || []).forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-extrabold">${r.Class}</td>
        <td class="px-3 py-2 text-xs font-bold">${r.Date_Or_Day || r.Day || ""}</td>
        <td class="px-3 py-2 text-xs">${r.First_Sitting || r.Subject || ""}</td>
        <td class="px-3 py-2 text-xs">${r.Second_Sitting || "—"}</td>
        <td class="px-3 py-2 text-right">
          ${canWrite ? `<button type="button" onclick="deleteTimetableRow('${r.Timetable_ID || ""}')" class="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold">हटाएं</button>` : "—"}
        </td>
      `;
      ttBody.appendChild(tr);
    });
  }

  const calBody = document.getElementById("adminCalendarTbody");
  if (calBody) {
    calBody.innerHTML = "";
    (events || []).forEach((ev) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs">${ev.Event_Date}</td>
        <td class="px-3 py-2 font-extrabold">${ev.Event_Title}</td>
        <td class="px-3 py-2 text-xs">${ev.Event_Category}</td>
        <td class="px-3 py-2 text-right">
          ${canWrite ? `<button type="button" onclick="deleteCalendarEvent('${ev.Event_ID}')" class="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold">हटाएं</button>` : "—"}
        </td>
      `;
      calBody.appendChild(tr);
    });
  }
}

async function saveTimetableEntry(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "upsertTimetable",
    record: {
      Class: document.getElementById("ttClassInput").value,
      Date_Or_Day: document.getElementById("ttDayInput").value.trim(),
      First_Sitting: document.getElementById("ttFirstInput").value.trim(),
      Second_Sitting: document.getElementById("ttSecondInput").value.trim(),
      Academic_Year: "2026-27",
      Is_Active: true
    }
  });
  document.getElementById("adminTimetableForm")?.reset();
  await loadAdminDashboardData();
}

async function deleteTimetableRow(timetableId) {
  if (!timetableId || !confirm("यह पंक्ति हटाएं?")) return;
  await adminApiRequest({ action: "deleteTimetable", timetableId });
  await loadAdminDashboardData();
}

async function saveCalendarEvent(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "upsertCalendarEvent",
    record: {
      Event_Title: document.getElementById("calTitleInput").value.trim(),
      Event_Description: document.getElementById("calDescInput").value.trim(),
      Event_Date: document.getElementById("calDateInput").value,
      Event_Category: document.getElementById("calCategoryInput").value,
      Is_Holiday: document.getElementById("calCategoryInput").value === "Holiday",
      Is_Published: true
    }
  });
  document.getElementById("adminCalendarForm")?.reset();
  await loadAdminDashboardData();
}

async function deleteCalendarEvent(eventId) {
  if (!confirm("यह कैलेंडर कार्यक्रम हटाएं?")) return;
  await adminApiRequest({ action: "deleteCalendarEvent", eventId });
  await loadAdminDashboardData();
}

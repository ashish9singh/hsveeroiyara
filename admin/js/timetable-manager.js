/**
 * ============================================================================
 * Timetable & Academic Calendar Management Module (admin/js/timetable-manager.js)
 * ============================================================================
 * Full Add, Edit, Reset, and Delete controls for Timetable & Academic Calendar.
 * Supports Arts / Science / Commerce streams strictly for Class XI & XII.
 */
let adminTimetableCache = [];
let adminCalendarCache = [];

function isAdminSeniorClass(cls) {
  return cls === "XI" || cls === "XII";
}

function formatAdminStreamBadge(cls, rawStream) {
  if (!isAdminSeniorClass(cls)) {
    return '<span class="t-text-muted text-[11px]">—</span>';
  }
  const s = String(rawStream || "").trim().toUpperCase();
  if (s.includes("SCI")) return '<span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 text-[11px] font-extrabold">Science</span>';
  if (s.includes("ART")) return '<span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[11px] font-extrabold">Arts</span>';
  if (s.includes("COM")) return '<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 text-[11px] font-extrabold">Commerce</span>';
  return '<span class="px-2 py-0.5 rounded bg-slate-500/15 text-slate-600 text-[11px] font-extrabold">All Streams</span>';
}

function handleAdminTimetableClassChange() {
  const clsEl = document.getElementById("ttClassInput");
  const streamEl = document.getElementById("ttStreamInput");
  const helperEl = document.getElementById("ttStreamHelper");
  if (!clsEl || !streamEl) return;

  const isSenior = isAdminSeniorClass(clsEl.value);
  const generalOpt = streamEl.querySelector('option[value="General"]');

  if (!isSenior) {
    if (generalOpt) generalOpt.disabled = false;
    streamEl.value = "General";
    streamEl.disabled = true;
    if (helperEl) helperEl.textContent = "कक्षा 9वीं–10वीं में कोई संकाय नहीं होता।";
  } else {
    streamEl.disabled = false;
    if (generalOpt) generalOpt.disabled = true;
    if (streamEl.value === "General" || !streamEl.value) {
      streamEl.value = "Science";
    }
    if (helperEl) helperEl.textContent = "कक्षा 11वीं–12वीं हेतु विज्ञान, कला, वाणिज्य या सभी संकाय चुनें।";
  }
}

function renderAdminTimetableAndCalendar(timetables, events, canWrite, canDelete) {
  adminTimetableCache = Array.isArray(timetables) ? timetables : [];
  adminCalendarCache = Array.isArray(events) ? events : [];

  const ttBody = document.getElementById("adminTimetableTbody");
  if (ttBody) {
    ttBody.innerHTML = "";
    if (adminTimetableCache.length === 0) {
      ttBody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">अभी कोई समय-सारणी पंक्ति दर्ज नहीं है। ऊपर से नई पंक्ति जोड़ें।</td></tr>';
    } else {
      adminTimetableCache.forEach((r) => {
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        const rowStream = r.Stream || r.Section || "";
        tr.innerHTML = `
          <td class="px-3 py-2 font-extrabold">${escapeHtml(r.Class || "")}</td>
          <td class="px-3 py-2 whitespace-nowrap">${formatAdminStreamBadge(r.Class, rowStream)}</td>
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(r.Date_Or_Day || r.Day || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(r.First_Sitting || r.Subject || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(r.Second_Sitting || "—")}</td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canWrite) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
          editBtn.textContent = "संपादित";
          editBtn.addEventListener("click", () => fillTimetableEdit(r.Timetable_ID));
          actionCell.appendChild(editBtn);
        }
        if (canDelete) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteTimetableRow(r.Timetable_ID, `${r.Class} — ${r.Date_Or_Day || ""}`));
          actionCell.appendChild(delBtn);
        }
        if (!canWrite && !canDelete) {
          actionCell.textContent = "—";
        }
        ttBody.appendChild(tr);
      });
    }
  }

  const calBody = document.getElementById("adminCalendarTbody");
  if (calBody) {
    calBody.innerHTML = "";
    if (adminCalendarCache.length === 0) {
      calBody.innerHTML = '<tr><td colspan="4" class="p-5 text-center t-text-muted">अभी कोई अतिरिक्त कैलेंडर कार्यक्रम दर्ज नहीं है। ऊपर से नया कार्यक्रम जोड़ें।</td></tr>';
    } else {
      adminCalendarCache.forEach((ev) => {
        const displayDate = formatHindiDate(ev.Event_Date) || String(ev.Event_Date || "—");
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 font-mono text-xs">${escapeHtml(displayDate)}</td>
          <td class="px-3 py-2 font-extrabold">${escapeHtml(ev.Event_Title || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(ev.Event_Category || "Holiday")}</td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canWrite) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
          editBtn.textContent = "संपादित";
          editBtn.addEventListener("click", () => fillCalendarEdit(ev.Event_ID));
          actionCell.appendChild(editBtn);
        }
        if (canDelete) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteCalendarEvent(ev.Event_ID, ev.Event_Title));
          actionCell.appendChild(delBtn);
        }
        if (!canWrite && !canDelete) {
          actionCell.textContent = "—";
        }
        calBody.appendChild(tr);
      });
    }
  }
}

function fillTimetableEdit(timetableId) {
  const row = adminTimetableCache.find((r) => String(r.Timetable_ID) === String(timetableId));
  if (!row) return;
  document.getElementById("ttEditId").value = row.Timetable_ID || "";
  document.getElementById("ttClassInput").value = row.Class || "IX";
  handleAdminTimetableClassChange();

  const streamEl = document.getElementById("ttStreamInput");
  if (streamEl && isAdminSeniorClass(row.Class)) {
    const raw = String(row.Stream || row.Section || "All").trim().toUpperCase();
    if (raw.includes("SCI")) streamEl.value = "Science";
    else if (raw.includes("ART")) streamEl.value = "Arts";
    else if (raw.includes("COM")) streamEl.value = "Commerce";
    else streamEl.value = "All";
  }

  document.getElementById("ttDayInput").value = row.Date_Or_Day || row.Day || "";
  document.getElementById("ttFirstInput").value = row.First_Sitting || row.Subject || "";
  document.getElementById("ttSecondInput").value = row.Second_Sitting || "";
  const heading = document.getElementById("ttFormHeading");
  if (heading) heading.textContent = `समय-सारणी संपादित करें (${row.Timetable_ID})`;
  document.getElementById("adminTimetableForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetTimetableForm() {
  document.getElementById("adminTimetableForm")?.reset();
  const editEl = document.getElementById("ttEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("ttFormHeading");
  if (heading) heading.textContent = "परीक्षा समय-सारणी प्रबंधन (Timetable)";
  handleAdminTimetableClassChange();
}

async function saveTimetableEntry(e) {
  e.preventDefault();
  const btn = document.getElementById("ttSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const cls = document.getElementById("ttClassInput").value;
    const streamVal = isAdminSeniorClass(cls)
      ? (document.getElementById("ttStreamInput")?.value || "All")
      : "General";

    await adminApiRequest({
      action: "upsertTimetable",
      record: {
        Timetable_ID: document.getElementById("ttEditId").value.trim(),
        Class: cls,
        Stream: streamVal,
        Section: isAdminSeniorClass(cls) ? streamVal : "All",
        Date_Or_Day: document.getElementById("ttDayInput").value.trim(),
        First_Sitting: document.getElementById("ttFirstInput").value.trim(),
        Second_Sitting: document.getElementById("ttSecondInput").value.trim(),
        Academic_Year: "2026-27",
        Is_Active: true
      }
    });
    invalidatePublicCmsCache();
    resetTimetableForm();
    await loadAdminDashboardData();
    showAdminToast("समय-सारणी पंक्ति सफलतापूर्वक सहेजी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("समय-सारणी सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "समय-सारणी सहेजें";
    }
  }
}

async function deleteTimetableRow(timetableId, label) {
  if (!timetableId) {
    showAdminErrorBanner("इस पंक्ति का Timetable_ID उपलब्ध नहीं है।");
    return;
  }
  const confirmed = await showAdminConfirmModal(
    "समय-सारणी पंक्ति हटाएं?",
    `क्या आप वाकई "${label || timetableId}" पंक्ति को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "deleteTimetable", timetableId });
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("समय-सारणी पंक्ति सफलतापूर्वक हटा दी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("समय-सारणी हटाने में त्रुटि: " + (err.message || err));
  }
}

function fillCalendarEdit(eventId) {
  const ev = adminCalendarCache.find((item) => String(item.Event_ID) === String(eventId));
  if (!ev) return;
  document.getElementById("calEditId").value = ev.Event_ID || "";
  document.getElementById("calDateInput").value = normalizeIsoDate(ev.Event_Date) || "";
  document.getElementById("calTitleInput").value = ev.Event_Title || "";
  document.getElementById("calCategoryInput").value = ev.Event_Category || "Holiday";
  document.getElementById("calDescInput").value = ev.Event_Description || "";
  const heading = document.getElementById("calFormHeading");
  if (heading) heading.textContent = `कैलेंडर कार्यक्रम संपादित करें (${ev.Event_ID})`;
  document.getElementById("adminCalendarForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetCalendarForm() {
  document.getElementById("adminCalendarForm")?.reset();
  const editEl = document.getElementById("calEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("calFormHeading");
  if (heading) heading.textContent = "शैक्षणिक कैलेंडर कार्यक्रम (Academic Calendar)";
}

async function saveCalendarEvent(e) {
  e.preventDefault();
  const btn = document.getElementById("calSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const category = document.getElementById("calCategoryInput").value;
    await adminApiRequest({
      action: "upsertCalendarEvent",
      record: {
        Event_ID: document.getElementById("calEditId").value.trim(),
        Event_Title: document.getElementById("calTitleInput").value.trim(),
        Event_Description: document.getElementById("calDescInput").value.trim(),
        Event_Date: document.getElementById("calDateInput").value,
        Event_Category: category,
        Is_Holiday: category === "Holiday",
        Is_Published: true
      }
    });
    invalidatePublicCmsCache();
    resetCalendarForm();
    await loadAdminDashboardData();
    showAdminToast("कैलेंडर कार्यक्रम सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("कैलेंडर कार्यक्रम सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "कैलेंडर में सहेजें";
    }
  }
}

async function deleteCalendarEvent(eventId, title) {
  if (!eventId) return;
  const confirmed = await showAdminConfirmModal(
    "कैलेंडर कार्यक्रम हटाएं?",
    `क्या आप वाकई "${title || eventId}" कार्यक्रम को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "deleteCalendarEvent", eventId });
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("कैलेंडर कार्यक्रम सफलतापूर्वक हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("कैलेंडर कार्यक्रम हटाने में त्रुटि: " + (err.message || err));
  }
}

function exportTimetableToExcel() {
  exportAdminDataToExcel("timetable", adminTimetableCache, "Exam_Timetable_Export.xlsx");
}

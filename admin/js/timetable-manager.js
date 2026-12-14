/**
 * ============================================================================
 * Timetable & Academic Calendar Management Module (admin/js/timetable-manager.js)
 * ============================================================================
 * Full Add, Edit, Reset, and Delete controls for Timetable & Academic Calendar.
 * Supports Arts / Science / Commerce streams strictly for Class XI & XII.
 */
let adminTimetableCache = [];
let adminCalendarCache = [];
let adminTimetableSettingsCache = {};
let adminTimetableMetaMap = {};

function isAdminSeniorClass(cls) {
  const norm = String(cls || "").trim().toUpperCase();
  return norm === "XI" || norm === "XII" || norm === "11" || norm === "12";
}

function getResolvedAdminRowStream(row) {
  if (!row || !isAdminSeniorClass(row.Class)) return "GENERAL";
  if (typeof resolveSeniorTimetableStream === "function") {
    return resolveSeniorTimetableStream(row, adminTimetableMetaMap);
  }
  const s = String(row.Stream || row.Section || "").trim().toUpperCase();
  if (s.includes("SCI")) return "SCIENCE";
  if (s.includes("ART")) return "ARTS";
  if (s.includes("COM")) return "COMMERCE";
  return "ALL";
}

function getResolvedAdminRowExamName(row, fallbackExam) {
  if (typeof resolveTimetableRowExamName === "function") {
    return resolveTimetableRowExamName(row, adminTimetableMetaMap, fallbackExam);
  }
  return String((row && row.Exam_Name) || fallbackExam || "").trim();
}

function formatAdminStreamBadge(row) {
  if (!row || !isAdminSeniorClass(row.Class)) {
    return '<span class="t-text-muted text-[11px]">—</span>';
  }
  const resolved = getResolvedAdminRowStream(row);
  if (resolved === "SCIENCE") return '<span class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-700 text-[11px] font-extrabold">Science</span>';
  if (resolved === "ARTS") return '<span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[11px] font-extrabold">Arts</span>';
  if (resolved === "COMMERCE") return '<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 text-[11px] font-extrabold">Commerce</span>';
  if (resolved === "ALL") return '<span class="px-2 py-0.5 rounded bg-slate-500/15 text-slate-600 text-[11px] font-extrabold">All Streams</span>';
  return `<span class="px-2 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-[11px] font-extrabold">${escapeHtml(resolved)}</span>`;
}

async function persistTimetableRowMetaMap() {
  try {
    await adminApiRequest({
      action: "updateSetting",
      key: "timetableRowMeta",
      value: JSON.stringify(adminTimetableMetaMap)
    });
    adminTimetableSettingsCache.timetableRowMeta = JSON.stringify(adminTimetableMetaMap);
    return true;
  } catch (e) {
    return false;
  }
}

async function quickUpdateAdminTimetableStream(timetableId, newStream, selectEl) {
  const row = adminTimetableCache.find((r) => String(r.Timetable_ID) === String(timetableId));
  if (!row) return;
  const cleanStream = String(newStream || "All").trim() || "All";
  const prevStream = getResolvedAdminRowStream(row);
  if (selectEl) selectEl.disabled = true;

  clearAdminErrorBanner();
  try {
    const existingExam = getResolvedAdminRowExamName(row, "");
    adminTimetableMetaMap[timetableId] = {
      stream: cleanStream,
      examName: existingExam
    };
    const metaSaved = await persistTimetableRowMetaMap();

    await adminApiRequest({
      action: "upsertTimetable",
      record: {
        Timetable_ID: row.Timetable_ID,
        Exam_Name: existingExam,
        Class: row.Class,
        Stream: cleanStream,
        Section: cleanStream,
        Date_Or_Day: row.Date_Or_Day || row.Day || "",
        First_Sitting: row.First_Sitting || row.Subject || "",
        Second_Sitting: row.Second_Sitting || "",
        Academic_Year: row.Academic_Year || "2026-27",
        Is_Active: true
      }
    });

    row.Stream = cleanStream;
    row.Section = cleanStream;
    invalidatePublicCmsCache();
    showAdminToast(
      metaSaved
        ? `संकाय "${cleanStream}" सफलतापूर्वक अपडेट किया गया!`
        : `संकाय "${cleanStream}" सहेजा गया!`,
      "success"
    );
  } catch (err) {
    if (selectEl) {
      selectEl.value = prevStream === "SCIENCE" ? "Science" : prevStream === "ARTS" ? "Arts" : prevStream === "COMMERCE" ? "Commerce" : "All";
    }
    showAdminErrorBanner("संकाय बदलने में त्रुटि: " + (err.message || err));
  } finally {
    if (selectEl) selectEl.disabled = false;
  }
}

function syncTimetableTimeSwitcherUi(showTimeBool, canEdit) {
  const showTimeEl = document.getElementById("ttShowTimeToggle");
  const switchBtn = document.getElementById("ttTimeSwitcherBtn");
  const switchThumb = document.getElementById("ttTimeSwitcherThumb");
  const statusText = document.getElementById("ttShowTimeStatusText");
  const timeWrap = document.getElementById("ttTimeInputsWrap");
  const hiddenNotice = document.getElementById("ttTimeHiddenNotice");

  if (showTimeEl) {
    showTimeEl.checked = Boolean(showTimeBool);
    if (canEdit !== undefined) showTimeEl.disabled = !canEdit;
  }
  if (switchBtn) {
    switchBtn.setAttribute("aria-checked", showTimeBool ? "true" : "false");
    switchBtn.classList.toggle("bg-emerald-600", Boolean(showTimeBool));
    switchBtn.classList.toggle("bg-slate-400", !showTimeBool);
    if (canEdit !== undefined) {
      switchBtn.disabled = !canEdit;
      switchBtn.classList.toggle("opacity-50", !canEdit);
      switchBtn.classList.toggle("cursor-not-allowed", !canEdit);
    }
  }
  if (switchThumb) {
    switchThumb.classList.toggle("translate-x-6", Boolean(showTimeBool));
    switchThumb.classList.toggle("translate-x-1", !showTimeBool);
  }
  if (statusText) {
    statusText.textContent = showTimeBool ? "ON — वेबसाइट पर दिख रहा है" : "OFF — वेबसाइट पर छिपा है";
    statusText.className = showTimeBool
      ? "text-[10px] font-extrabold text-emerald-600"
      : "text-[10px] font-extrabold text-slate-500";
  }
  if (timeWrap) {
    timeWrap.classList.toggle("opacity-55", !showTimeBool);
  }
  if (hiddenNotice) {
    hiddenNotice.classList.toggle("hidden", Boolean(showTimeBool));
  }

  const firstTimeVal = String(document.getElementById("ttFirstTimeInput")?.value || adminTimetableSettingsCache.timetableFirstSittingTime || "").trim() || "09:30 AM – 12:45 PM";
  const secondTimeVal = String(document.getElementById("ttSecondTimeInput")?.value || adminTimetableSettingsCache.timetableSecondSittingTime || "").trim() || "02:00 PM – 05:15 PM";
  const firstLbl = document.getElementById("ttFirstInputLabel");
  const secondLbl = document.getElementById("ttSecondInputLabel");
  if (firstLbl) {
    firstLbl.textContent = showTimeBool && firstTimeVal ? `प्रथम पाली विषय (${firstTimeVal}) *` : "प्रथम पाली विषय *";
  }
  if (secondLbl) {
    secondLbl.textContent = showTimeBool && secondTimeVal ? `द्वितीय पाली विषय (${secondTimeVal})` : "द्वितीय पाली विषय";
  }
}

function populateTimetableDisplaySettings(settingsMap, canEdit) {
  adminTimetableSettingsCache = settingsMap && typeof settingsMap === "object" ? { ...settingsMap } : {};
  adminTimetableMetaMap = typeof parseTimetableRowMeta === "function"
    ? parseTimetableRowMeta(adminTimetableSettingsCache.timetableRowMeta)
    : {};

  const examNameEl = document.getElementById("ttGlobalExamNameInput");
  const firstTimeEl = document.getElementById("ttFirstTimeInput");
  const secondTimeEl = document.getElementById("ttSecondTimeInput");
  const saveBtn = document.getElementById("ttSettingsSaveBtn");

  const examNameVal = String(adminTimetableSettingsCache.timetableExamName || "").trim();
  const firstTimeVal = String(adminTimetableSettingsCache.timetableFirstSittingTime || "").trim() || "09:30 AM – 12:45 PM";
  const secondTimeVal = String(adminTimetableSettingsCache.timetableSecondSittingTime || "").trim() || "02:00 PM – 05:15 PM";
  const showTimeRaw = adminTimetableSettingsCache.timetableShowTime;
  const showTimeBool = showTimeRaw === undefined || showTimeRaw === null || String(showTimeRaw).trim() === ""
    ? true
    : isTruthyFlag(showTimeRaw, true);

  if (examNameEl) {
    examNameEl.value = examNameVal;
    examNameEl.disabled = !canEdit;
  }
  if (firstTimeEl) {
    firstTimeEl.value = firstTimeVal;
    firstTimeEl.disabled = !canEdit;
  }
  if (secondTimeEl) {
    secondTimeEl.value = secondTimeVal;
    secondTimeEl.disabled = !canEdit;
  }
  if (saveBtn) {
    saveBtn.disabled = !canEdit;
    saveBtn.classList.toggle("opacity-50", !canEdit);
  }

  syncTimetableTimeSwitcherUi(showTimeBool, canEdit);

  const rowExamInput = document.getElementById("ttExamNameInput");
  const editId = document.getElementById("ttEditId")?.value || "";
  if (rowExamInput && !editId && !rowExamInput.value.trim() && examNameVal) {
    rowExamInput.placeholder = `डिफ़ॉल्ट: ${examNameVal}`;
  }
}

async function toggleTimetableTimeVisibility() {
  const showTimeEl = document.getElementById("ttShowTimeToggle");
  const switchBtn = document.getElementById("ttTimeSwitcherBtn");
  if (!showTimeEl || (switchBtn && switchBtn.disabled)) return;

  const prevVal = Boolean(showTimeEl.checked);
  const nextVal = !prevVal;
  syncTimetableTimeSwitcherUi(nextVal);
  if (switchBtn) switchBtn.disabled = true;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({
      action: "updateSetting",
      key: "timetableShowTime",
      value: nextVal ? "true" : "false"
    });
    adminTimetableSettingsCache.timetableShowTime = nextVal ? "true" : "false";
    invalidatePublicCmsCache();
    showAdminToast(
      nextVal
        ? "समय स्विच ON: अब वेबसाइट पर परीक्षा समय दिखेगा।"
        : "समय स्विच OFF: अब वेबसाइट पर परीक्षा समय छिपा दिया गया है।",
      "success"
    );
  } catch (err) {
    syncTimetableTimeSwitcherUi(prevVal);
    showAdminErrorBanner("समय स्विच बदलने में त्रुटि: " + (err.message || err));
  } finally {
    if (switchBtn) switchBtn.disabled = false;
  }
}

async function saveTimetableDisplaySettings(btnEl) {
  const examName = String(document.getElementById("ttGlobalExamNameInput")?.value || "").trim();
  const firstTime = String(document.getElementById("ttFirstTimeInput")?.value || "").trim();
  const secondTime = String(document.getElementById("ttSecondTimeInput")?.value || "").trim();
  const showTime = document.getElementById("ttShowTimeToggle")?.checked ? "true" : "false";

  const updates = [
    { key: "timetableExamName", value: examName },
    { key: "timetableFirstSittingTime", value: firstTime },
    { key: "timetableSecondSittingTime", value: secondTime },
    { key: "timetableShowTime", value: showTime }
  ];

  clearAdminErrorBanner();
  const origHtml = btnEl ? btnEl.innerHTML : "";
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = "सहेजा जा रहा है...";
  }

  try {
    for (let i = 0; i < updates.length; i++) {
      await adminApiRequest({
        action: "updateSetting",
        key: updates[i].key,
        value: updates[i].value
      });
    }
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("परीक्षा का नाम एवं पाली समय सेटिंग्स सफलतापूर्वक सहेजी गईं!", "success");
  } catch (err) {
    showAdminErrorBanner("समय-सारणी सेटिंग्स सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = origHtml;
    }
  }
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

function renderAdminTimetableAndCalendar(timetables, events, canWrite, canDelete, settingsMap) {
  adminTimetableCache = Array.isArray(timetables) ? timetables : [];
  adminCalendarCache = Array.isArray(events) ? events : [];
  if (settingsMap !== undefined) {
    populateTimetableDisplaySettings(settingsMap, canWrite);
  }

  const defaultExamName = String(adminTimetableSettingsCache.timetableExamName || "").trim();

  const ttBody = document.getElementById("adminTimetableTbody");
  if (ttBody) {
    ttBody.innerHTML = "";
    if (adminTimetableCache.length === 0) {
      ttBody.innerHTML = '<tr><td colspan="7" class="p-5 text-center t-text-muted">अभी कोई समय-सारणी पंक्ति दर्ज नहीं है। ऊपर से नई पंक्ति जोड़ें।</td></tr>';
    } else {
      adminTimetableCache.forEach((r) => {
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        const rowExam = getResolvedAdminRowExamName(r, defaultExamName) || "—";
        const isSeniorRow = isAdminSeniorClass(r.Class);
        const resolvedStream = getResolvedAdminRowStream(r);
        tr.innerHTML = `
          <td class="px-3 py-2 text-[11px] font-bold t-text-sec max-w-[150px] truncate" title="${escapeHtml(rowExam)}">${escapeHtml(rowExam)}</td>
          <td class="px-3 py-2 font-extrabold">${escapeHtml(r.Class || "")}</td>
          <td class="px-3 py-2 whitespace-nowrap tt-stream-cell">${formatAdminStreamBadge(r)}</td>
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(r.Date_Or_Day || r.Day || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(r.First_Sitting || r.Subject || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(r.Second_Sitting || "—")}</td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        if (isSeniorRow && canWrite && r.Timetable_ID) {
          const streamCell = tr.querySelector(".tt-stream-cell");
          if (streamCell) {
            const currentVal = resolvedStream === "SCIENCE"
              ? "Science"
              : resolvedStream === "ARTS"
                ? "Arts"
                : resolvedStream === "COMMERCE"
                  ? "Commerce"
                  : "All";
            const sel = document.createElement("select");
            sel.className = "t-subtle border rounded-lg px-2 py-1 text-[11px] font-extrabold cursor-pointer";
            sel.setAttribute("aria-label", "संकाय बदलें");
            sel.innerHTML = `
              <option value="Science">Science</option>
              <option value="Arts">Arts</option>
              <option value="Commerce">Commerce</option>
              <option value="All">All Streams</option>
            `;
            sel.value = currentVal;
            sel.addEventListener("change", () => quickUpdateAdminTimetableStream(r.Timetable_ID, sel.value, sel));
            streamCell.innerHTML = "";
            streamCell.appendChild(sel);
          }
        }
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
  const examEl = document.getElementById("ttExamNameInput");
  if (examEl) {
    examEl.value = getResolvedAdminRowExamName(row, "");
  }
  document.getElementById("ttClassInput").value = row.Class || "IX";
  handleAdminTimetableClassChange();

  const streamEl = document.getElementById("ttStreamInput");
  if (streamEl && isAdminSeniorClass(row.Class)) {
    const resolved = getResolvedAdminRowStream(row);
    if (resolved === "SCIENCE") streamEl.value = "Science";
    else if (resolved === "ARTS") streamEl.value = "Arts";
    else if (resolved === "COMMERCE") streamEl.value = "Commerce";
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
    const firstSub = document.getElementById("ttFirstInput").value.trim();
    const secondSub = document.getElementById("ttSecondInput").value.trim();
    const rawExamName = String(document.getElementById("ttExamNameInput")?.value || "").trim();
    const defaultExamName = String(adminTimetableSettingsCache.timetableExamName || "").trim();
    const examName = rawExamName || defaultExamName;

    let streamVal = isAdminSeniorClass(cls)
      ? (document.getElementById("ttStreamInput")?.value || "All")
      : "General";

    // If Admin left "All" on XI/XII but entered a clearly stream-specific subject, keep user's explicit choice unless empty
    if (isAdminSeniorClass(cls) && !streamVal) {
      streamVal = "All";
    }

    const editId = document.getElementById("ttEditId").value.trim();
    const res = await adminApiRequest({
      action: "upsertTimetable",
      record: {
        Timetable_ID: editId,
        Exam_Name: examName,
        Class: cls,
        Stream: streamVal,
        Section: isAdminSeniorClass(cls) ? streamVal : "All",
        Date_Or_Day: document.getElementById("ttDayInput").value.trim(),
        First_Sitting: firstSub,
        Second_Sitting: secondSub,
        Academic_Year: "2026-27",
        Is_Active: true
      }
    });

    const savedId = String((res && res.id) || editId || "").trim();
    if (savedId) {
      adminTimetableMetaMap[savedId] = {
        stream: streamVal,
        examName: rawExamName
      };
      await persistTimetableRowMetaMap();
    }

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
    if (adminTimetableMetaMap && Object.prototype.hasOwnProperty.call(adminTimetableMetaMap, timetableId)) {
      delete adminTimetableMetaMap[timetableId];
      await persistTimetableRowMetaMap();
    }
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

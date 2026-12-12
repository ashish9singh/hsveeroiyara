/**
 * ============================================================================
 * Teacher & Class Teacher Assignment Module (admin/js/teacher-manager.js)
 * ============================================================================
 * Full Add, Edit, Reset, and Delete controls for Teachers & Class Teachers.
 */
let adminTeachersCache = [];
let adminClassTeachersCache = [];

function getHindiStreamForAdmin(streamCode) {
  const st = String(streamCode || "General").trim().toUpperCase();
  if (st === "SCIENCE") return "विज्ञान (Science)";
  if (st === "ARTS") return "कला (Arts)";
  if (st === "COMMERCE") return "वाणिज्य (Commerce)";
  return "सामान्य (General)";
}

function renderAdminTeachersAndClasses(teachers, assignments, canWrite, canDelete) {
  adminTeachersCache = Array.isArray(teachers) ? teachers : [];
  adminClassTeachersCache = Array.isArray(assignments) ? assignments : [];

  const tBody = document.getElementById("adminTeachersTbody");
  if (tBody) {
    tBody.innerHTML = "";
    if (adminTeachersCache.length === 0) {
      tBody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">अभी कोई शिक्षक प्रोफ़ाइल दर्ज नहीं है। ऊपर दिए गए फ़ॉर्म से शिक्षक जोड़ें।</td></tr>';
    } else {
      adminTeachersCache.forEach((t) => {
        const active = isTruthyFlag(t.Is_Active, true);
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 font-mono text-[11px]">${escapeHtml(t.Teacher_ID || "—")}</td>
          <td class="px-3 py-2 font-extrabold">${escapeHtml(t.Teacher_Name || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(t.Designation || "शिक्षक")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(t.Subject || "—")}</td>
          <td class="px-3 py-2 text-center text-xs">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${active ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 t-text-muted"}">
              ${active ? "सक्रिय" : "निष्क्रिय"}
            </span>
          </td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canWrite) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
          editBtn.textContent = "संपादित";
          editBtn.addEventListener("click", () => fillTeacherEdit(t.Teacher_ID));
          actionCell.appendChild(editBtn);
        }
        if (canDelete) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteTeacherRecord(t.Teacher_ID, t.Teacher_Name));
          actionCell.appendChild(delBtn);
        }
        if (!canWrite && !canDelete) {
          actionCell.textContent = "—";
        }
        tBody.appendChild(tr);
      });
    }
  }

  const ctBody = document.getElementById("adminClassTeachersTbody");
  if (ctBody) {
    ctBody.innerHTML = "";
    if (adminClassTeachersCache.length === 0) {
      ctBody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">अभी कोई वर्ग शिक्षक आवंटन दर्ज नहीं है। ऊपर से नया आवंटन जोड़ें।</td></tr>';
    } else {
      adminClassTeachersCache.forEach((a) => {
        const active = isTruthyFlag(a.Is_Active, true);
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 font-mono text-[11px]">${escapeHtml(a.Assignment_ID || "—")}</td>
          <td class="px-3 py-2 font-bold">${escapeHtml(a.Class || "")} - ${escapeHtml(a.Section || "")} (${escapeHtml(a.Stream || "General")})</td>
          <td class="px-3 py-2 font-extrabold text-saffron-600">${escapeHtml(a.Class_Teacher_Name || "")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(a.Academic_Year || "2026-27")}</td>
          <td class="px-3 py-2 text-center text-xs">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${active ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 t-text-muted"}">
              ${active ? "सक्रिय" : "हटाया गया"}
            </span>
          </td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canWrite) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold";
          editBtn.textContent = "बदलें";
          editBtn.addEventListener("click", () => fillClassTeacherEdit(a.Assignment_ID));
          actionCell.appendChild(editBtn);
        }
        if (canDelete) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteClassTeacherRecord(a.Assignment_ID, `${a.Class}-${a.Section} (${a.Class_Teacher_Name})`));
          actionCell.appendChild(delBtn);
        }
        if (!canWrite && !canDelete) {
          actionCell.textContent = "—";
        }
        ctBody.appendChild(tr);
      });
    }
  }
}

function fillTeacherEdit(teacherId) {
  const t = adminTeachersCache.find((item) => String(item.Teacher_ID) === String(teacherId));
  if (!t) return;
  document.getElementById("teacherEditId").value = t.Teacher_ID || "";
  document.getElementById("teacherNameInput").value = t.Teacher_Name || "";
  document.getElementById("teacherDesigInput").value = t.Designation || "";
  document.getElementById("teacherSubjectInput").value = t.Subject || "";
  document.getElementById("teacherQualInput").value = t.Qualification || "";
  document.getElementById("teacherPhotoInput").value = t.Photo_URL || "";
  document.getElementById("teacherActiveInput").checked = isTruthyFlag(t.Is_Active, true);
  const heading = document.getElementById("teacherFormHeading");
  if (heading) heading.textContent = `शिक्षक प्रोफ़ाइल संपादित करें (${t.Teacher_ID})`;
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminTeacherForm", true);
  document.getElementById("adminTeacherForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetTeacherForm() {
  document.getElementById("adminTeacherForm")?.reset();
  const editEl = document.getElementById("teacherEditId");
  if (editEl) editEl.value = "";
  const activeEl = document.getElementById("teacherActiveInput");
  if (activeEl) activeEl.checked = true;
  const heading = document.getElementById("teacherFormHeading");
  if (heading) heading.textContent = "शिक्षक प्रोफ़ाइल जोड़ें / संपादित करें (Teachers Directory)";
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminTeacherForm", false);
}

async function saveTeacherRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("teacherSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const photoUrl = document.getElementById("teacherPhotoInput").value.trim();
    if (photoUrl && !safeUrl(photoUrl, "")) {
      throw new Error("कृपया मान्य फोटो URL (https://...) दर्ज करें।");
    }

    await adminApiRequest({
      action: "upsertTeacher",
      record: {
        Teacher_ID: document.getElementById("teacherEditId").value.trim(),
        Teacher_Name: document.getElementById("teacherNameInput").value.trim(),
        Designation: document.getElementById("teacherDesigInput").value.trim(),
        Subject: document.getElementById("teacherSubjectInput").value.trim(),
        Qualification: document.getElementById("teacherQualInput").value.trim(),
        Photo_URL: photoUrl,
        Is_Active: document.getElementById("teacherActiveInput").checked
      }
    });
    invalidatePublicCmsCache();
    resetTeacherForm();
    await loadAdminDashboardData();
    showAdminToast("शिक्षक विवरण सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("शिक्षक विवरण सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "शिक्षक विवरण सहेजें";
    }
  }
}

async function deleteTeacherRecord(teacherId, teacherName) {
  if (!teacherId) return;
  const confirmed = await showAdminConfirmModal(
    "शिक्षक हटाएं?",
    `क्या आप वाकई शिक्षक "${teacherName || teacherId}" का रिकॉर्ड हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    try {
      await adminApiRequest({ action: "deleteTeacher", teacherId });
      showAdminToast("शिक्षक रिकॉर्ड सफलतापूर्वक हटा दिया गया!", "success");
    } catch (err) {
      if (isUnsupportedActionError(err)) {
        const existing = adminTeachersCache.find((t) => String(t.Teacher_ID) === String(teacherId));
        if (!existing) throw err;
        await adminApiRequest({
          action: "upsertTeacher",
          record: { ...existing, Is_Active: false }
        });
        showAdminToast("शिक्षक को निष्क्रिय कर छिपा दिया गया। पूर्ण डिलीट हेतु Apps Script अपडेट करें।", "info");
      } else {
        throw err;
      }
    }
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
  } catch (err) {
    showAdminErrorBanner("शिक्षक हटाने में त्रुटि: " + (err.message || err));
  }
}

function fillClassTeacherEdit(assignmentId) {
  const a = adminClassTeachersCache.find((item) => String(item.Assignment_ID) === String(assignmentId));
  if (!a) return;
  document.getElementById("ctEditId").value = a.Assignment_ID || "";
  document.getElementById("ctClassInput").value = a.Class || "IX";
  if (typeof handleAdminCtClassChange === "function") handleAdminCtClassChange();
  document.getElementById("ctSectionInput").value = a.Section || "";
  if (a.Class === "XI" || a.Class === "XII") {
    document.getElementById("ctStreamInput").value = String(a.Stream || "SCIENCE").toUpperCase();
  }
  document.getElementById("ctTeacherNameInput").value = a.Class_Teacher_Name || "";
  document.getElementById("ctYearInput").value = a.Academic_Year || "2026-27";
  const heading = document.getElementById("ctFormHeading");
  if (heading) heading.textContent = `वर्ग शिक्षक आवंटन संपादित करें (${a.Assignment_ID})`;
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminClassTeacherForm", true);
  document.getElementById("adminClassTeacherForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetClassTeacherForm() {
  document.getElementById("adminClassTeacherForm")?.reset();
  const editEl = document.getElementById("ctEditId");
  if (editEl) editEl.value = "";
  const yearEl = document.getElementById("ctYearInput");
  if (yearEl) yearEl.value = "2026-27";
  const heading = document.getElementById("ctFormHeading");
  if (heading) heading.textContent = "वर्ग शिक्षक आवंटन जोड़ें / बदलें (Class Teacher Assignment)";
  if (typeof handleAdminCtClassChange === "function") handleAdminCtClassChange();
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminClassTeacherForm", false);
}

async function saveClassTeacherAssignment(e) {
  e.preventDefault();
  const btn = document.getElementById("ctSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const streamVal = document.getElementById("ctStreamInput").value;
    await adminApiRequest({
      action: "upsertClassTeacher",
      record: {
        Assignment_ID: document.getElementById("ctEditId").value.trim(),
        Class: document.getElementById("ctClassInput").value,
        Section: document.getElementById("ctSectionInput").value.trim(),
        Stream: streamVal,
        Stream_Hi: getHindiStreamForAdmin(streamVal),
        Class_Teacher_Name: document.getElementById("ctTeacherNameInput").value.trim(),
        Academic_Year: document.getElementById("ctYearInput").value.trim() || "2026-27",
        Is_Active: true
      }
    });
    invalidatePublicCmsCache();
    resetClassTeacherForm();
    await loadAdminDashboardData();
    showAdminToast("वर्ग शिक्षक आवंटन सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("वर्ग शिक्षक सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "वर्ग शिक्षक सहेजें";
    }
  }
}

async function deleteClassTeacherRecord(assignmentId, label) {
  if (!assignmentId) return;
  const confirmed = await showAdminConfirmModal(
    "वर्ग शिक्षक आवंटन हटाएं?",
    `क्या आप वाकई "${label || assignmentId}" को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    try {
      await adminApiRequest({ action: "deleteClassTeacher", assignmentId });
      showAdminToast("वर्ग शिक्षक आवंटन सफलतापूर्वक हटा दिया गया!", "success");
    } catch (err) {
      if (isUnsupportedActionError(err)) {
        const existing = adminClassTeachersCache.find((a) => String(a.Assignment_ID) === String(assignmentId));
        if (!existing) throw err;
        await adminApiRequest({
          action: "upsertClassTeacher",
          record: { ...existing, Is_Active: false }
        });
        showAdminToast("आवंटन वेबसाइट से हटा दिया गया (निष्क्रिय)। पूर्ण डिलीट हेतु Apps Script अपडेट करें।", "info");
      } else {
        throw err;
      }
    }
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
  } catch (err) {
    showAdminErrorBanner("वर्ग शिक्षक आवंटन हटाने में त्रुटि: " + (err.message || err));
  }
}

function exportTeachersToExcel() {
  exportAdminDataToExcel("teachers", adminTeachersCache, "Teachers_Directory_Export.xlsx");
}

function exportClassTeachersToExcel() {
  exportAdminDataToExcel("classTeachers", adminClassTeachersCache, "Class_Teachers_Export.xlsx");
}

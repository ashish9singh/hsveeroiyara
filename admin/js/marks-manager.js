/**
 * ============================================================================
 * Digital Marksheet / Students_Marks Management Module (admin/js/marks-manager.js)
 * ============================================================================
 * Supports Excel (.xlsx / .csv) bulk preview + sync to Google Sheets
 * (Students_Marks tab) and local backend fallback, plus single-record CRUD.
 */
let adminMarksCache = [];
let pendingExcelMarksRows = [];
let adminMarksCanWrite = false;
let adminMarksCanDelete = false;

function handleMarkClassChange() {
  const clsEl = document.getElementById("markClassInput");
  const streamEl = document.getElementById("markStreamInput");
  if (!clsEl || !streamEl) return;

  const isSenior = clsEl.value === "XI" || clsEl.value === "XII";
  const generalOpt = streamEl.querySelector('option[value="General"]');

  if (!isSenior) {
    if (generalOpt) generalOpt.disabled = false;
    streamEl.value = "General";
    streamEl.disabled = true;
  } else {
    streamEl.disabled = false;
    if (generalOpt) generalOpt.disabled = true;
    if (streamEl.value === "General" || !streamEl.value) {
      streamEl.value = "Science";
    }
  }
}

function getAdminAuthHeaders() {
  const session = getStoredAdminSession();
  return {
    "Content-Type": "application/json",
    Authorization: session && session.token ? `Bearer ${session.token}` : ""
  };
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const idx = result.indexOf(",");
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(new Error("फ़ाइल पढ़ने में विफल।"));
    reader.readAsDataURL(file);
  });
}

function clearMarksPreview() {
  pendingExcelMarksRows = [];
  const box = document.getElementById("marksPreviewBox");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const fileInput = document.getElementById("marksExcelFileInput");
  if (box) box.classList.add("hidden");
  if (syncBtn) syncBtn.disabled = true;
  if (fileInput) fileInput.value = "";
}

async function handleMarksExcelPreview() {
  const fileInput = document.getElementById("marksExcelFileInput");
  const previewBtn = document.getElementById("marksPreviewBtn");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const box = document.getElementById("marksPreviewBox");
  const summary = document.getElementById("marksPreviewSummary");
  const warnBox = document.getElementById("marksPreviewWarnings");
  const tbody = document.getElementById("marksPreviewTbody");

  clearAdminErrorBanner();
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) {
    showAdminErrorBanner("कृपया पहले भरी हुई Excel (.xlsx) या CSV फ़ाइल चुनें।");
    return;
  }

  if (previewBtn) {
    previewBtn.disabled = true;
    previewBtn.textContent = "जांच हो रही है...";
  }

  try {
    const fileBase64 = await readFileAsBase64(file);
    const resp = await fetch("/api/parse-marks-excel", {
      method: "POST",
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ fileName: file.name, fileBase64 })
    });
    const json = await resp.json();
    if (!resp.ok || !json.ok) {
      throw new Error(json.error || "फ़ाइल पार्स करने में त्रुटि हुई।");
    }

    pendingExcelMarksRows = Array.isArray(json.rows) ? json.rows : [];
    if (tbody) {
      tbody.innerHTML = "";
      pendingExcelMarksRows.slice(0, 100).forEach((r) => {
        const clsLabel = r.Class === "XI" || r.Class === "XII"
          ? `${r.Class} (${r.Stream || "Science"})`
          : `${r.Class} - ${r.Section || "A"}`;
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="px-2.5 py-1.5 font-extrabold">${escapeHtml(r.Student_Name_English)}</td>
          <td class="px-2.5 py-1.5 font-mono">${escapeHtml(r.Verification_Code)}</td>
          <td class="px-2.5 py-1.5">${escapeHtml(clsLabel)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Hindi)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Sanskrit)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Maths)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Social_Science)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Science)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.English)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    if (summary) {
      summary.textContent = `✓ कुल ${pendingExcelMarksRows.length} मान्य छात्र रिकॉर्ड सिंक के लिए तैयार हैं।`;
    }

    if (warnBox) {
      const warns = Array.isArray(json.warnings) ? json.warnings : [];
      if (warns.length > 0) {
        warnBox.innerHTML = warns.slice(0, 8).map((w) => `<div>⚠ ${escapeHtml(w)}</div>`).join("");
        warnBox.classList.remove("hidden");
      } else {
        warnBox.classList.add("hidden");
      }
    }

    if (box) box.classList.remove("hidden");
    if (syncBtn) syncBtn.disabled = pendingExcelMarksRows.length === 0;
  } catch (err) {
    showAdminErrorBanner(err.message || "Excel फ़ाइल जांचने में त्रुटि हुई।");
  } finally {
    if (previewBtn) {
      previewBtn.disabled = false;
      previewBtn.innerHTML = '<i class="ph ph-magnifying-glass"></i><span>फ़ाइल जांचें (Preview)</span>';
    }
  }
}

async function syncParsedMarksToBackend() {
  if (!pendingExcelMarksRows.length) return;
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  clearAdminErrorBanner();

  if (syncBtn) {
    syncBtn.disabled = true;
    syncBtn.textContent = "सिंक हो रहा है...";
  }

  try {
    let syncedToGoogleSheet = false;

    // 1. Try syncing directly to Google Sheets Students_Marks tab via Apps Script
    try {
      await adminApiRequest({
        action: "bulkUpsertStudentMarks",
        records: pendingExcelMarksRows
      });
      syncedToGoogleSheet = true;
    } catch (gasErr) {
      const msg = String(gasErr.message || "");
      if (!msg.includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    // 2. Also sync to authenticated local backend store so public portal sees marks immediately
    const localResp = await fetch("/api/marks/bulk", {
      method: "POST",
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ records: pendingExcelMarksRows })
    });
    const localJson = await localResp.json();
    if (!localResp.ok || !localJson.ok) {
      if (!syncedToGoogleSheet) {
        throw new Error(localJson.error || "डेटा सिंक विफल रहा।");
      }
    }

    const count = pendingExcelMarksRows.length;
    clearMarksPreview();
    await loadAdminDashboardData();
    if (syncedToGoogleSheet) {
      showAdminToast(`${count} छात्रों का अंकपत्र डेटा Google Sheets (Students_Marks) में सिंक हो गया!`, "success");
    } else {
      showAdminToast(`${count} छात्रों का अंकपत्र डेटा लाइव पोर्टल में सिंक हो गया! (Google Sheets सिंक हेतु Apps Script में Marks.gs व Code.gs रीडिप्लॉय करें)`, "info");
    }
  } catch (err) {
    showAdminErrorBanner("बल्क सिंक त्रुटि: " + (err.message || err));
  } finally {
    if (syncBtn) {
      syncBtn.disabled = pendingExcelMarksRows.length === 0;
      syncBtn.innerHTML = '<i class="ph ph-cloud-arrow-up"></i><span>सभी डेटा सिंक करें</span>';
    }
  }
}

function renderAdminMarksTable(records, canWrite, canDelete) {
  adminMarksCache = Array.isArray(records) ? records : [];
  adminMarksCanWrite = Boolean(canWrite);
  adminMarksCanDelete = Boolean(canDelete);
  filterAdminMarksTable();
}

function filterAdminMarksTable() {
  const tbody = document.getElementById("adminMarksTbody");
  const countBadge = document.getElementById("adminMarksCount");
  const q = (document.getElementById("adminMarksSearchInput")?.value || "").trim().toLowerCase();
  if (!tbody) return;

  const filtered = adminMarksCache.filter((r) => {
    if (!q) return true;
    return (
      String(r.Student_Name_English || "").toLowerCase().includes(q) ||
      String(r.Student_Name_Hindi || "").toLowerCase().includes(q) ||
      String(r.Roll_No || "").toLowerCase().includes(q) ||
      String(r.Class || "").toLowerCase().includes(q) ||
      String(r.Stream || "").toLowerCase().includes(q)
    );
  });

  if (countBadge) {
    countBadge.textContent = `${filtered.length} छात्र`;
  }

  tbody.innerHTML = "";
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">कोई छात्र अंकपत्र रिकॉर्ड उपलब्ध नहीं है। ऊपर से Excel फ़ाइल अपलोड करें या नया रिकॉर्ड जोड़ें।</td></tr>';
    return;
  }

  filtered.forEach((r) => {
    const total = Number(r.Hindi || 0) + Number(r.Sanskrit || 0) + Number(r.Maths || 0) + Number(r.Social_Science || 0) + Number(r.Science || 0);
    const isSenior = r.Class === "XI" || r.Class === "XII";
    const classBadge = isSenior
      ? `${r.Class} • ${r.Stream || "Science"} (${r.Section || "A"})`
      : `${r.Class} • सेक्शन ${r.Section || "A"}`;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2">
        <div class="font-extrabold">${escapeHtml(r.Student_Name_English || "")}</div>
        <div class="text-[11px] t-text-muted">${escapeHtml(r.Student_Name_Hindi || "")}</div>
      </td>
      <td class="px-3 py-2 font-mono font-bold">${escapeHtml(r.Verification_Code || "")}</td>
      <td class="px-3 py-2 text-xs">${escapeHtml(classBadge)}</td>
      <td class="px-3 py-2 text-center font-bold">${escapeHtml(r.Roll_No || "—")}</td>
      <td class="px-3 py-2 text-center font-extrabold text-emerald-600">${total} / 500</td>
      <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
    `;

    const actionCell = tr.lastElementChild;
    if (adminMarksCanWrite) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
      editBtn.textContent = "संपादित";
      editBtn.addEventListener("click", () => fillMarkEdit(r.Result_ID));
      actionCell.appendChild(editBtn);
    }
    if (adminMarksCanDelete) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
      delBtn.textContent = "हटाएं";
      delBtn.addEventListener("click", () => deleteMarkRecord(r.Result_ID, r.Student_Name_English));
      actionCell.appendChild(delBtn);
    }
    if (!adminMarksCanWrite && !adminMarksCanDelete) {
      actionCell.textContent = "—";
    }
    tbody.appendChild(tr);
  });
}

function fillMarkEdit(resultId) {
  const r = adminMarksCache.find((item) => String(item.Result_ID) === String(resultId));
  if (!r) return;
  document.getElementById("markEditId").value = r.Result_ID || "";
  document.getElementById("markNameEnInput").value = r.Student_Name_English || "";
  document.getElementById("markNameHiInput").value = r.Student_Name_Hindi || "";
  document.getElementById("markPinInput").value = r.Verification_Code || "";
  document.getElementById("markClassInput").value = r.Class || "IX";
  handleMarkClassChange();
  if (r.Class === "XI" || r.Class === "XII") {
    const streamEl = document.getElementById("markStreamInput");
    if (streamEl) streamEl.value = r.Stream || "Science";
  }
  document.getElementById("markSectionInput").value = r.Section || "A";
  document.getElementById("markRollInput").value = r.Roll_No || "";
  document.getElementById("markFatherInput").value = r.Father_Name_Hindi || "";
  document.getElementById("markDobInput").value = r.DOB || "";
  document.getElementById("markEskInput").value = r.ESK_ID || "";
  document.getElementById("markPenInput").value = r.PEN_Number || "";
  document.getElementById("markExamNameInput").value = r.Exam_Name || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र";
  document.getElementById("markHindiInput").value = r.Hindi ?? 0;
  document.getElementById("markSanskritInput").value = r.Sanskrit ?? 0;
  document.getElementById("markMathsInput").value = r.Maths ?? 0;
  document.getElementById("markSstInput").value = r.Social_Science ?? 0;
  document.getElementById("markScienceInput").value = r.Science ?? 0;
  document.getElementById("markEnglishInput").value = r.English ?? 0;
  const heading = document.getElementById("markFormHeading");
  if (heading) heading.textContent = `छात्र अंकपत्र संपादित करें (${r.Result_ID})`;
  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminMarkForm", true);
  document.getElementById("adminMarkForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetMarkForm() {
  document.getElementById("adminMarkForm")?.reset();
  const editEl = document.getElementById("markEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("markFormHeading");
  if (heading) heading.textContent = "एकल छात्र अंकपत्र जोड़ें / संपादित करें";
  handleMarkClassChange();
  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminMarkForm", false);
}

async function saveSingleMarkRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("markSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const cls = document.getElementById("markClassInput").value;
    const isSenior = cls === "XI" || cls === "XII";
    const record = {
      Result_ID: document.getElementById("markEditId").value.trim(),
      Academic_Year: "2026-27",
      Exam_Name: document.getElementById("markExamNameInput").value.trim() || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
      Student_Name_English: document.getElementById("markNameEnInput").value.trim().toUpperCase(),
      Student_Name_Hindi: document.getElementById("markNameHiInput").value.trim(),
      Verification_Code: document.getElementById("markPinInput").value.replace(/\D/g, "").slice(-4),
      Roll_No: document.getElementById("markRollInput").value.trim(),
      Class: cls,
      Section: document.getElementById("markSectionInput").value.trim() || "A",
      Stream: isSenior ? (document.getElementById("markStreamInput").value || "Science") : "General",
      Father_Name_Hindi: document.getElementById("markFatherInput").value.trim(),
      DOB: document.getElementById("markDobInput").value.trim(),
      ESK_ID: document.getElementById("markEskInput").value.trim(),
      PEN_Number: document.getElementById("markPenInput").value.trim(),
      Hindi: Number(document.getElementById("markHindiInput").value || 0),
      Sanskrit: Number(document.getElementById("markSanskritInput").value || 0),
      Maths: Number(document.getElementById("markMathsInput").value || 0),
      Social_Science: Number(document.getElementById("markSstInput").value || 0),
      Science: Number(document.getElementById("markScienceInput").value || 0),
      English: Number(document.getElementById("markEnglishInput").value || 0),
      Is_Published: true
    };

    let syncedToGas = false;
    try {
      await adminApiRequest({ action: "upsertStudentMark", record });
      syncedToGas = true;
    } catch (gasErr) {
      if (!String(gasErr.message || "").includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    const resp = await fetch("/api/marks/upsert", {
      method: "POST",
      headers: getAdminAuthHeaders(),
      body: JSON.stringify({ record })
    });
    const json = await resp.json();
    if (!resp.ok || !json.ok) {
      if (!syncedToGas) throw new Error(json.error || "अंकपत्र सहेजने में त्रुटि हुई।");
    }

    resetMarkForm();
    await loadAdminDashboardData();
    showAdminToast("छात्र का अंकपत्र सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("अंकपत्र सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "अंकपत्र सहेजें";
    }
  }
}

async function deleteMarkRecord(resultId, studentName) {
  if (!resultId) return;
  const confirmed = await showAdminConfirmModal(
    "छात्र अंकपत्र हटाएं?",
    `क्या आप वाकई "${studentName || resultId}" का अंकपत्र रिकॉर्ड हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    let deletedInGas = false;
    try {
      await adminApiRequest({ action: "deleteStudentMark", resultId });
      deletedInGas = true;
    } catch (gasErr) {
      if (!String(gasErr.message || "").includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    const resp = await fetch(`/api/marks/${encodeURIComponent(resultId)}`, {
      method: "DELETE",
      headers: getAdminAuthHeaders()
    });
    if (!resp.ok && !deletedInGas) {
      const json = await resp.json().catch(() => ({}));
      throw new Error(json.error || "अंकपत्र हटाने में त्रुटि हुई।");
    }

    await loadAdminDashboardData();
    showAdminToast("छात्र अंकपत्र रिकॉर्ड हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("अंकपत्र हटाने में त्रुटि: " + (err.message || err));
  }
}

async function fetchAdminMarksFallback() {
  try {
    const resp = await fetch("/api/marks", { headers: getAdminAuthHeaders() });
    if (!resp.ok) return [];
    const json = await resp.json();
    return Array.isArray(json.records) ? json.records : [];
  } catch (e) {
    return [];
  }
}

function exportMarksToExcel() {
  exportAdminDataToExcel("marks", adminMarksCache, "Students_Marks_Export.xlsx");
}

/**
 * ============================================================================
 * Alumni Management Module (admin/js/alumni-manager.js)
 * ============================================================================
 * Full Add, Edit, Verify/Revoke, Filter, Export, and Delete controls for
 * Alumni Corner. Works seamlessly with Google Apps Script (Alumni.gs) AND
 * zero-redeploy Website_Settings.alumniDirectoryJson + Express fallback.
 */
let adminAlumniCache = [];
let adminAlumniFilterMode = "ALL";
let adminAlumniCanWrite = false;
let adminAlumniCanApprove = false;

function mergeAdminAlumniLists(primaryList, settingsMap, localList) {
  const byId = new Map();
  const ingest = (list, source) => {
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const name = String(item.Alumni_Name || "").trim();
      if (!name) return;
      const id = String(item.Alumni_ID || `ALM-${name.toLowerCase().replace(/[^a-z0-9]/g, "")}-${item.Batch_Year || ""}`).trim();
      if (!byId.has(id)) {
        byId.set(id, {
          ...item,
          Alumni_ID: id,
          Is_Verified: isTruthyFlag(item.Is_Verified, false),
          _source: source
        });
      }
    });
  };
  ingest(primaryList, "sheet");
  if (settingsMap && typeof parseAlumniDirectoryJson === "function") {
    ingest(parseAlumniDirectoryJson(settingsMap.alumniDirectoryJson), "settings");
  }
  ingest(localList, "local");
  return Array.from(byId.values());
}

async function fetchLocalAdminAlumniFallback() {
  const session = getStoredAdminSession();
  if (!session || !session.token) return [];
  try {
    const resp = await fetch("/api/admin/alumni", {
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store"
    });
    if (!resp.ok) return [];
    const json = await resp.json();
    return json && json.ok && Array.isArray(json.alumni) ? json.alumni : [];
  } catch (e) {
    return [];
  }
}

async function persistAlumniDirectorySettingsFallback(records) {
  const cleanList = (Array.isArray(records) ? records : []).map((r) => ({
    Alumni_ID: String(r.Alumni_ID || "").trim(),
    Alumni_Name: String(r.Alumni_Name || "").trim(),
    Father_Name: String(r.Father_Name || "").trim(),
    Batch_Year: String(r.Batch_Year || "").trim(),
    Last_Class: String(r.Last_Class || "").trim(),
    Service_Status: String(r.Service_Status || "").trim(),
    Post_Held: String(r.Post_Held || "").trim(),
    Organization: String(r.Organization || "").trim(),
    Current_Location: String(r.Current_Location || "").trim(),
    Phone: String(r.Phone || "").trim(),
    Email: String(r.Email || "").trim(),
    School_Record_Ref: String(r.School_Record_Ref || "").trim(),
    Alumni_Message: String(r.Alumni_Message || "").trim(),
    Is_Verified: isTruthyFlag(r.Is_Verified, false),
    Verified_By: String(r.Verified_By || "").trim(),
    Submitted_Date: String(r.Submitted_Date || r.Submitted_At || "").trim(),
    Submitted_At: String(r.Submitted_At || r.Submitted_Date || "").trim()
  }));
  await adminApiRequest({
    action: "updateSetting",
    key: "alumniDirectoryJson",
    value: JSON.stringify(cleanList)
  });
}

async function loadAndRenderAdminAlumni(sheetAlumni, settingsMap, canWrite, canApprove) {
  adminAlumniCanWrite = Boolean(canWrite);
  adminAlumniCanApprove = Boolean(canApprove);
  const localAlumni = await fetchLocalAdminAlumniFallback();
  const merged = mergeAdminAlumniLists(sheetAlumni, settingsMap, localAlumni);
  renderAdminAlumniTable(merged, canApprove);
}

function setAdminAlumniFilter(mode, btnEl) {
  adminAlumniFilterMode = mode || "ALL";
  document.querySelectorAll(".alm-adm-filter").forEach((b) => {
    const active = b.getAttribute("data-alm-filter") === adminAlumniFilterMode;
    b.className = active
      ? "alm-adm-filter px-3 py-1.5 rounded-xl text-xs font-extrabold bg-navy-900 text-white"
      : "alm-adm-filter t-subtle border px-3 py-1.5 rounded-xl text-xs font-extrabold";
  });
  if (btnEl) btnEl.focus();
  renderAdminAlumniTable(adminAlumniCache, adminAlumniCanApprove);
}

function renderAdminAlumniTable(alumniList, canApprove) {
  adminAlumniCache = Array.isArray(alumniList) ? alumniList : [];
  adminAlumniCanApprove = Boolean(canApprove);

  const total = adminAlumniCache.length;
  const verifiedCount = adminAlumniCache.filter((a) => isTruthyFlag(a.Is_Verified, false)).length;
  const pendingCount = total - verifiedCount;

  const setNum = (id, n) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(n);
  };
  setNum("adminAlumniTotalStat", total);
  setNum("adminAlumniVerifiedStat", verifiedCount);
  setNum("adminAlumniPendingStat", pendingCount);
  if (typeof setSidebarCount === "function") {
    setSidebarCount("sideCountAlumni", total);
  }

  const tbody = document.getElementById("adminAlumniTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const filtered = adminAlumniCache.filter((a) => {
    const verified = isTruthyFlag(a.Is_Verified, false);
    if (adminAlumniFilterMode === "VERIFIED") return verified;
    if (adminAlumniFilterMode === "PENDING") return !verified;
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center t-text-muted">इस श्रेणी में कोई पूर्ववर्ती छात्र अभिलेख नहीं है।</td></tr>';
    return;
  }

  filtered.forEach((a) => {
    const verified = isTruthyFlag(a.Is_Verified, false);
    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2.5">
        <div class="font-extrabold">${escapeHtml(a.Alumni_Name || "")}</div>
        <div class="t-text-muted text-[11px]">पिता: ${escapeHtml(a.Father_Name || "—")}</div>
      </td>
      <td class="px-3 py-2.5 text-xs font-bold tabular-nums">
        <div>${escapeHtml(a.Batch_Year || "—")}</div>
        <div class="t-text-muted text-[11px] font-semibold">${escapeHtml(a.Last_Class || "—")}</div>
      </td>
      <td class="px-3 py-2.5 text-xs">
        <div class="font-bold">${escapeHtml(a.Post_Held || "—")}</div>
        <div class="t-text-muted text-[11px]">${escapeHtml([a.Organization, a.Current_Location].filter(Boolean).join(" · ") || a.Service_Status || "—")}</div>
      </td>
      <td class="px-3 py-2.5 text-xs font-mono">
        <div>${escapeHtml(a.Phone || "—")}</div>
        <div class="text-[10px] t-text-muted font-sans">Ref: ${escapeHtml(a.School_Record_Ref || "—")}</div>
      </td>
      <td class="px-3 py-2.5 text-center whitespace-nowrap">
        <span class="text-[11px] font-extrabold ${verified ? "text-emerald-600" : "text-amber-600"}">
          ${verified ? "सत्यापित (लाइव)" : "लंबित"}
        </span>
      </td>
      <td class="px-3 py-2.5 text-right space-x-1 whitespace-nowrap"></td>
    `;

    const actionCell = tr.lastElementChild;
    if (canApprove) {
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = `px-2.5 py-1 rounded-lg ${verified ? "bg-amber-600 hover:bg-amber-700" : "bg-emerald-600 hover:bg-emerald-700"} text-white text-xs font-bold transition`;
      toggleBtn.textContent = verified ? "रोकें" : "सत्यापित करें";
      toggleBtn.addEventListener("click", () => toggleAlumniVerify(a.Alumni_ID, !verified, toggleBtn));
      actionCell.appendChild(toggleBtn);
    }
    if (adminAlumniCanWrite || canApprove) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition";
      editBtn.textContent = "संपादित";
      editBtn.addEventListener("click", () => fillAdminAlumniEdit(a.Alumni_ID));
      actionCell.appendChild(editBtn);
    }
    if (canApprove) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition";
      delBtn.textContent = "हटाएं";
      delBtn.addEventListener("click", () => deleteAlumniRecord(a.Alumni_ID, a.Alumni_Name));
      actionCell.appendChild(delBtn);
    }
    if (!adminAlumniCanWrite && !canApprove) {
      actionCell.textContent = "—";
    }
    tbody.appendChild(tr);
  });
}

function fillAdminAlumniEdit(alumniId) {
  const row = adminAlumniCache.find((r) => String(r.Alumni_ID) === String(alumniId));
  if (!row) return;
  const setVal = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.value = v || "";
  };
  setVal("admAlmEditId", row.Alumni_ID);
  setVal("admAlmName", row.Alumni_Name);
  setVal("admAlmFather", row.Father_Name);
  setVal("admAlmBatch", row.Batch_Year);
  setVal("admAlmClass", row.Last_Class || "कक्षा 10वीं (Matric)");
  setVal("admAlmStatus", row.Service_Status || "Currently Serving");
  setVal("admAlmPost", row.Post_Held);
  setVal("admAlmOrg", row.Organization);
  setVal("admAlmLocation", row.Current_Location);
  setVal("admAlmPhone", row.Phone);
  setVal("admAlmEmail", row.Email);
  setVal("admAlmRecordRef", row.School_Record_Ref);
  setVal("admAlmMessage", row.Alumni_Message);
  const verEl = document.getElementById("admAlmVerified");
  if (verEl) verEl.checked = isTruthyFlag(row.Is_Verified, true);

  const heading = document.getElementById("adminAlumniFormHeading");
  if (heading) heading.textContent = `पूर्ववर्ती छात्र संपादित करें (${row.Alumni_ID})`;
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminAlumniForm", true);
  document.getElementById("adminAlumniForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetAdminAlumniForm() {
  document.getElementById("adminAlumniForm")?.reset();
  const idEl = document.getElementById("admAlmEditId");
  if (idEl) idEl.value = "";
  const verEl = document.getElementById("admAlmVerified");
  if (verEl) verEl.checked = true;
  const heading = document.getElementById("adminAlumniFormHeading");
  if (heading) heading.textContent = "पूर्ववर्ती छात्र जोड़ें / संपादित करें (Alumni CMS)";
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminAlumniForm", false);
}

async function saveAdminAlumniRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("admAlmSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const editId = String(document.getElementById("admAlmEditId")?.value || "").trim();
    const record = {
      Alumni_ID: editId || `ALM-${Date.now().toString(36).toUpperCase()}`,
      Alumni_Name: String(document.getElementById("admAlmName")?.value || "").trim(),
      Father_Name: String(document.getElementById("admAlmFather")?.value || "").trim(),
      Batch_Year: String(document.getElementById("admAlmBatch")?.value || "").trim(),
      Last_Class: document.getElementById("admAlmClass")?.value || "कक्षा 10वीं (Matric)",
      Service_Status: document.getElementById("admAlmStatus")?.value || "Currently Serving",
      Post_Held: String(document.getElementById("admAlmPost")?.value || "").trim(),
      Organization: String(document.getElementById("admAlmOrg")?.value || "").trim(),
      Current_Location: String(document.getElementById("admAlmLocation")?.value || "").trim(),
      Phone: String(document.getElementById("admAlmPhone")?.value || "").trim(),
      Email: String(document.getElementById("admAlmEmail")?.value || "").trim(),
      School_Record_Ref: String(document.getElementById("admAlmRecordRef")?.value || "").trim(),
      Alumni_Message: String(document.getElementById("admAlmMessage")?.value || "").trim(),
      Is_Verified: Boolean(document.getElementById("admAlmVerified")?.checked),
      Submitted_At: new Date().toISOString().slice(0, 16).replace("T", " ")
    };

    if (!record.Alumni_Name || !record.Batch_Year || !record.Post_Held) {
      throw new Error("कृपया पूरा नाम, बैच वर्ष एवं पद दर्ज करें।");
    }

    let savedViaAppsScript = false;
    try {
      await adminApiRequest({
        action: "upsertAlumni",
        record: { ...record, Alumni_ID: editId }
      });
      savedViaAppsScript = true;
    } catch (err) {
      if (!isUnsupportedActionError(err)) throw err;
    }

    if (!savedViaAppsScript) {
      const nextList = [...adminAlumniCache];
      const idx = nextList.findIndex((r) => String(r.Alumni_ID) === String(record.Alumni_ID));
      if (idx >= 0) nextList[idx] = { ...nextList[idx], ...record };
      else nextList.unshift(record);
      await persistAlumniDirectorySettingsFallback(nextList);

      // Also sync local Express fallback if running on Node
      const session = getStoredAdminSession();
      if (session && session.token) {
        fetch("/api/admin/alumni", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ record })
        }).catch(() => {});
      }
    }

    invalidatePublicCmsCache();
    resetAdminAlumniForm();
    await loadAdminDashboardData();
    showAdminToast("पूर्ववर्ती छात्र अभिलेख सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("पूर्ववर्ती छात्र सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "पूर्ववर्ती छात्र सहेजें";
    }
  }
}

async function toggleAlumniVerify(alumniId, isVerified, btnEl) {
  if (!alumniId) return;
  clearAdminErrorBanner();
  if (btnEl) btnEl.disabled = true;

  try {
    let handledByAppsScript = false;
    try {
      await adminApiRequest({ action: "verifyAlumni", alumniId, isVerified: Boolean(isVerified) });
      handledByAppsScript = true;
    } catch (err) {
      if (!isUnsupportedActionError(err)) throw err;
    }

    if (!handledByAppsScript) {
      const nextList = adminAlumniCache.map((r) =>
        String(r.Alumni_ID) === String(alumniId) ? { ...r, Is_Verified: Boolean(isVerified) } : r
      );
      await persistAlumniDirectorySettingsFallback(nextList);

      const session = getStoredAdminSession();
      if (session && session.token) {
        fetch(`/api/admin/alumni/${encodeURIComponent(alumniId)}/verify`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({ isVerified: Boolean(isVerified) })
        }).catch(() => {});
      }
    }

    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast(
      isVerified ? "पूर्ववर्ती छात्र सत्यापित कर लाइव प्रकाशित किया गया!" : "पूर्ववर्ती छात्र का सत्यापन रोक दिया गया।",
      "success"
    );
  } catch (err) {
    showAdminErrorBanner("सत्यापन स्थिति बदलने में त्रुटि: " + (err.message || err));
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

async function deleteAlumniRecord(alumniId, nameLabel) {
  if (!alumniId) return;
  const confirmed = await showAdminConfirmModal(
    "पूर्ववर्ती छात्र अभिलेख हटाएं?",
    `क्या आप वाकई "${nameLabel || alumniId}" का पूर्ववर्ती छात्र अभिलेख हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    let handledByAppsScript = false;
    try {
      await adminApiRequest({ action: "deleteAlumni", alumniId });
      handledByAppsScript = true;
    } catch (err) {
      if (!isUnsupportedActionError(err)) throw err;
    }

    if (!handledByAppsScript) {
      const nextList = adminAlumniCache.filter((r) => String(r.Alumni_ID) !== String(alumniId));
      await persistAlumniDirectorySettingsFallback(nextList);

      const session = getStoredAdminSession();
      if (session && session.token) {
        fetch(`/api/admin/alumni/${encodeURIComponent(alumniId)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${session.token}` }
        }).catch(() => {});
      }
    }

    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("पूर्ववर्ती छात्र अभिलेख सफलतापूर्वक हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("अभिलेख हटाने में त्रुटि: " + (err.message || err));
  }
}

function exportAlumniToExcel() {
  exportAdminDataToExcel("alumni", adminAlumniCache, "Alumni_Directory_Export.xlsx");
}

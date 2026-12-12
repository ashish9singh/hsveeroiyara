/**
 * ============================================================================
 * Notice Board Management Module (admin/js/notice-manager.js)
 * ============================================================================
 * Full Create, Read, Update, and Delete (CRUD) controls for school notices.
 */
let adminNoticesCache = [];

function getTodayIsoString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function renderAdminNoticesTable(notices, canWrite, canDelete) {
  adminNoticesCache = Array.isArray(notices) ? notices : [];
  const tbody = document.getElementById("adminNoticesTbody");
  const countEl = document.getElementById("adminNoticesCount");
  if (countEl) {
    countEl.textContent = `कुल: ${adminNoticesCache.length}`;
  }
  if (!tbody) return;
  tbody.innerHTML = "";

  if (adminNoticesCache.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center t-text-muted">अभी कोई सूचना दर्ज नहीं है। ऊपर दिए गए फ़ॉर्म से नई सूचना जोड़ें।</td></tr>';
    return;
  }

  adminNoticesCache.forEach((n) => {
    const published = isTruthyFlag(n.Is_Published, true);
    const important = isTruthyFlag(n.Is_Important, false);
    const displayDate = formatHindiDate(n.Publish_Date) || String(n.Display_Date || "—");
    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2.5 font-mono text-[11px]">${escapeHtml(n.Notice_ID || "—")}</td>
      <td class="px-3 py-2.5">
        <div class="font-extrabold">${escapeHtml(n.Notice_Title || "")}</div>
        ${important ? '<span class="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-[10px] font-extrabold">★ महत्वपूर्ण</span>' : ""}
      </td>
      <td class="px-3 py-2.5 text-xs">${escapeHtml(n.Notice_Category || "General")}</td>
      <td class="px-3 py-2.5 text-xs">${escapeHtml(displayDate)}</td>
      <td class="px-3 py-2.5 text-center">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${published ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 t-text-muted"}">
          ${published ? "प्रकाशित" : "ड्राफ्ट"}
        </span>
      </td>
      <td class="px-3 py-2.5 text-right space-x-1.5 whitespace-nowrap"></td>
    `;

    const actionCell = tr.lastElementChild;
    if (canWrite) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
      editBtn.textContent = "संपादित";
      editBtn.addEventListener("click", () => fillNoticeEdit(n.Notice_ID));
      actionCell.appendChild(editBtn);
    }
    if (canDelete) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
      delBtn.textContent = "हटाएं";
      delBtn.addEventListener("click", () => deleteNoticeRecord(n.Notice_ID, n.Notice_Title));
      actionCell.appendChild(delBtn);
    }
    if (!canWrite && !canDelete) {
      actionCell.textContent = "—";
    }
    tbody.appendChild(tr);
  });
}

function fillNoticeEdit(noticeId) {
  const n = adminNoticesCache.find((item) => String(item.Notice_ID) === String(noticeId));
  if (!n) return;

  document.getElementById("noticeEditId").value = n.Notice_ID || "";
  document.getElementById("noticeTitleInput").value = n.Notice_Title || "";
  document.getElementById("noticeCategoryInput").value = n.Notice_Category || "General";
  document.getElementById("noticeDateInput").value = normalizeIsoDate(n.Publish_Date) || getTodayIsoString();
  document.getElementById("noticeExpiryInput").value = normalizeIsoDate(n.Expiry_Date) || "";
  document.getElementById("noticeAttachmentInput").value = n.Attachment_URL || "";
  document.getElementById("noticeDescInput").value = n.Notice_Description || "";
  document.getElementById("noticeImportantInput").checked = isTruthyFlag(n.Is_Important, false);
  document.getElementById("noticePublishedInput").checked = isTruthyFlag(n.Is_Published, true);

  const heading = document.getElementById("noticeFormHeading");
  if (heading) heading.textContent = `सूचना संपादित करें (${n.Notice_ID})`;
  const submitBtn = document.getElementById("noticeSubmitBtn");
  if (submitBtn) submitBtn.textContent = "बदलाव सहेजें";

  document.getElementById("adminNoticeForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetNoticeForm() {
  const form = document.getElementById("adminNoticeForm");
  if (form) form.reset();
  const editIdEl = document.getElementById("noticeEditId");
  if (editIdEl) editIdEl.value = "";
  const dateEl = document.getElementById("noticeDateInput");
  if (dateEl) dateEl.value = getTodayIsoString();
  const pubEl = document.getElementById("noticePublishedInput");
  if (pubEl) pubEl.checked = true;
  const heading = document.getElementById("noticeFormHeading");
  if (heading) heading.textContent = "नई सूचना जोड़ें";
  const submitBtn = document.getElementById("noticeSubmitBtn");
  if (submitBtn) submitBtn.textContent = "सूचना सहेजें";
}

async function saveNoticeRecord(e) {
  e.preventDefault();
  const submitBtn = document.getElementById("noticeSubmitBtn");
  clearAdminErrorBanner();

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const publishDate = document.getElementById("noticeDateInput").value;
    const attachmentRaw = document.getElementById("noticeAttachmentInput").value.trim();
    if (attachmentRaw && !safeUrl(attachmentRaw, "")) {
      throw new Error("कृपया मान्य http:// या https:// दस्तावेज़ लिंक दर्ज करें।");
    }

    const payload = {
      action: "upsertNotice",
      record: {
        Notice_ID: document.getElementById("noticeEditId").value.trim(),
        Notice_Title: document.getElementById("noticeTitleInput").value.trim(),
        Notice_Category: document.getElementById("noticeCategoryInput").value,
        Publish_Date: publishDate,
        Display_Date: formatHindiDate(publishDate),
        Expiry_Date: document.getElementById("noticeExpiryInput").value,
        Attachment_URL: attachmentRaw,
        Notice_Description: document.getElementById("noticeDescInput").value.trim(),
        Is_Important: document.getElementById("noticeImportantInput").checked,
        Is_Published: document.getElementById("noticePublishedInput").checked
      }
    };

    await adminApiRequest(payload);
    invalidatePublicCmsCache();
    resetNoticeForm();
    await loadAdminDashboardData();
    showAdminToast("सूचना सफलतापूर्वक सहेजी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("सूचना सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = document.getElementById("noticeEditId")?.value ? "बदलाव सहेजें" : "सूचना सहेजें";
    }
  }
}

async function deleteNoticeRecord(noticeId, title) {
  if (!noticeId) return;
  const confirmed = await showAdminConfirmModal(
    "सूचना हटाएं?",
    `क्या आप वाकई "${title || noticeId}" सूचना को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "deleteNotice", noticeId });
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("सूचना सफलतापूर्वक हटा दी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("सूचना हटाने में त्रुटि: " + (err.message || err));
  }
}

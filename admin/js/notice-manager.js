/**
 * ============================================================================
 * Notice Management Module (admin/js/notice-manager.js)
 * ============================================================================
 */
function renderAdminNoticesTable(notices, canWrite) {
  const tbody = document.getElementById("adminNoticesTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!notices || notices.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center t-text-muted">कोई सूचना उपलब्ध नहीं है।</td></tr>';
    return;
  }

  notices.forEach((n) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    const isPub = n.Is_Published === true || n.Is_Published === "TRUE";
    tr.innerHTML = `
      <td class="px-3 py-2.5 font-mono text-xs">${n.Notice_ID}</td>
      <td class="px-3 py-2.5 font-extrabold">${n.Notice_Title}</td>
      <td class="px-3 py-2.5 text-xs">${n.Notice_Category}</td>
      <td class="px-3 py-2.5 text-xs">${n.Publish_Date || ""}</td>
      <td class="px-3 py-2.5 text-center">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isPub ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 text-slate-600"}">
          ${isPub ? "प्रकाशित" : "ड्राफ्ट"}
        </span>
      </td>
      <td class="px-3 py-2.5 text-right space-x-1">
        ${canWrite ? `
          <button type="button" onclick='editNoticePrompt(${JSON.stringify(n).replace(/'/g, "&#39;")})' class="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold">संपादित</button>
          <button type="button" onclick="deleteNoticeRecord('${n.Notice_ID}')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">हटाएं</button>
        ` : '<span class="text-xs t-text-muted">केवल देखें</span>'}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function editNoticePrompt(noticeObj) {
  document.getElementById("noticeEditId").value = noticeObj.Notice_ID || "";
  document.getElementById("noticeTitleInput").value = noticeObj.Notice_Title || "";
  document.getElementById("noticeCategoryInput").value = noticeObj.Notice_Category || "General";
  document.getElementById("noticeDateInput").value = noticeObj.Publish_Date || "";
  document.getElementById("noticeExpiryInput").value = noticeObj.Expiry_Date || "";
  document.getElementById("noticeAttachmentInput").value = noticeObj.Attachment_URL || "";
  document.getElementById("noticeDescInput").value = noticeObj.Notice_Description || "";
  document.getElementById("noticeImportantInput").checked = noticeObj.Is_Important === true || noticeObj.Is_Important === "TRUE";
  document.getElementById("noticePublishedInput").checked = noticeObj.Is_Published !== false && noticeObj.Is_Published !== "FALSE";
  document.getElementById("noticeFormHeading").textContent = `सूचना संपादित करें (${noticeObj.Notice_ID})`;
}

function resetNoticeForm() {
  document.getElementById("adminNoticeForm")?.reset();
  document.getElementById("noticeEditId").value = "";
  document.getElementById("noticeFormHeading").textContent = "नई सूचना जोड़ें";
}

async function saveNoticeRecord(e) {
  e.preventDefault();
  const payload = {
    action: "upsertNotice",
    record: {
      Notice_ID: document.getElementById("noticeEditId").value.trim(),
      Notice_Title: document.getElementById("noticeTitleInput").value.trim(),
      Notice_Category: document.getElementById("noticeCategoryInput").value,
      Publish_Date: document.getElementById("noticeDateInput").value,
      Expiry_Date: document.getElementById("noticeExpiryInput").value,
      Attachment_URL: document.getElementById("noticeAttachmentInput").value.trim(),
      Notice_Description: document.getElementById("noticeDescInput").value.trim(),
      Is_Important: document.getElementById("noticeImportantInput").checked,
      Is_Published: document.getElementById("noticePublishedInput").checked
    }
  };
  await adminApiRequest(payload);
  resetNoticeForm();
  await loadAdminDashboardData();
}

async function deleteNoticeRecord(noticeId) {
  if (!confirm("क्या आप वाकई इस सूचना को हटाना चाहते हैं?")) return;
  await adminApiRequest({ action: "deleteNotice", noticeId });
  await loadAdminDashboardData();
}

async function saveNoticeRecord(e) {
  e.preventDefault();
  const form = document.getElementById("adminNoticeForm");
  const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
  const errBanner = document.getElementById("adminGlobalError");

  if (errBanner) errBanner.classList.add("hidden");
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = "सहेजा जा रहा है...";
  }

  try {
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
    alert("सूचना सफलतापूर्वक सहेजी गई!");
  } catch (err) {
    if (errBanner) {
      errBanner.textContent = "सूचना सहेजने में त्रुटि: " + (err.message || err);
      errBanner.classList.remove("hidden");
      errBanner.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      alert("सूचना सहेजने में त्रुटि: " + (err.message || err));
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = "सूचना सहेजें";
    }
  }
}

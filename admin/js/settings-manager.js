/**
 * ============================================================================
 * Settings, Forms, Quick Links & Super-Admin User Management (admin/js/settings-manager.js)
 * ============================================================================
 */
let adminSettingsCache = {};
let adminFormsCache = [];
let adminQuickLinksCache = [];
let adminUsersCache = [];

function getSettingSchemaKeys() {
  const schema = {};
  if (typeof CMS_SETTINGS_SCHEMA !== "undefined" && CMS_SETTINGS_SCHEMA) {
    Object.keys(CMS_SETTINGS_SCHEMA).forEach((k) => {
      schema[k] = "";
    });
  }
  return schema;
}

function renderAdminSettingsAndUsers(data, session) {
  const role = session.role;
  const canEditSettings = role === "Super Admin" || role === "Administrator";
  const isSuperAdmin = role === "Super Admin";

  // 1. Website Settings (empty schema keys + live Google Sheets values — zero hardcoded defaults)
  adminSettingsCache = { ...(data.settings || {}) };
  populateSiteContentEditor(adminSettingsCache, canEditSettings);

  const settingsTbody = document.getElementById("adminSettingsTbody");
  if (settingsTbody) {
    settingsTbody.innerHTML = "";
    const mergedSettings = { ...getSettingSchemaKeys(), ...adminSettingsCache };
    const liveKeys = new Set(Object.keys(adminSettingsCache));

    Object.entries(mergedSettings).forEach(([k, v]) => {
      const tr = document.createElement("tr");
      tr.className = "hover:bg-saffron-500/5";
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs font-bold">
          <div>${escapeHtml(k)}</div>
          ${liveKeys.has(k) ? '<span class="text-[10px] text-emerald-600 font-extrabold">शीट में सहेजा गया</span>' : '<span class="text-[10px] t-text-muted">सेट नहीं है</span>'}
        </td>
        <td class="px-3 py-2">
          <input type="text" data-setting-key="${escapeHtml(k)}" value="${escapeHtml(v || "")}" ${canEditSettings ? "" : "disabled"} class="t-subtle border rounded-lg px-2.5 py-1.5 text-xs w-full" />
        </td>
        <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
      `;
      const actionCell = tr.lastElementChild;
      if (canEditSettings) {
        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold";
        saveBtn.textContent = "सेव";
        saveBtn.addEventListener("click", () => saveSingleSetting(k, saveBtn));
        actionCell.appendChild(saveBtn);

        if (liveKeys.has(k)) {
          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteSettingRecord(k));
          actionCell.appendChild(delBtn);
        }
      } else {
        actionCell.textContent = "—";
      }
      settingsTbody.appendChild(tr);
    });
  }

  // 2. Forms & Downloads
  adminFormsCache = Array.isArray(data.forms) ? data.forms : [];
  const formsTbody = document.getElementById("adminFormsTbody");
  if (formsTbody) {
    formsTbody.innerHTML = "";
    if (adminFormsCache.length === 0) {
      formsTbody.innerHTML = '<tr><td colspan="4" class="p-5 text-center t-text-muted">अभी कोई प्रपत्र दर्ज नहीं है। ऊपर से नया प्रपत्र जोड़ें।</td></tr>';
    } else {
      adminFormsCache.forEach((f) => {
        const linkHref = safeUrl(f.File_URL, "");
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(f.Category || "")}</td>
          <td class="px-3 py-2 font-extrabold text-xs">${escapeHtml(f.Form_Name || "")}</td>
          <td class="px-3 py-2 text-xs truncate max-w-[180px]">
            ${linkHref ? `<a href="${escapeHtml(linkHref)}" target="_blank" rel="noopener noreferrer" class="text-sky-600 underline">लिंक देखें</a>` : "—"}
          </td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canEditSettings) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
          editBtn.textContent = "संपादित";
          editBtn.addEventListener("click", () => fillFormEdit(f.Form_ID));
          actionCell.appendChild(editBtn);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteFormRecord(f.Form_ID, f.Form_Name));
          actionCell.appendChild(delBtn);
        } else {
          actionCell.textContent = "—";
        }
        formsTbody.appendChild(tr);
      });
    }
  }

  // 3. Quick Links / Web Portals
  adminQuickLinksCache = Array.isArray(data.quickLinks) ? data.quickLinks : [];
  const qlTbody = document.getElementById("adminQuickLinksTbody");
  if (qlTbody) {
    qlTbody.innerHTML = "";
    if (adminQuickLinksCache.length === 0) {
      qlTbody.innerHTML = '<tr><td colspan="4" class="p-5 text-center t-text-muted">अभी कोई कस्टम पोर्टल लिंक दर्ज नहीं है। ऊपर से नया लिंक जोड़ें।</td></tr>';
    } else {
      adminQuickLinksCache.forEach((ql) => {
        const href = safeUrl(ql.Link_URL, "");
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(ql.Category || "School")}</td>
          <td class="px-3 py-2 font-extrabold text-xs">${escapeHtml(ql.Link_Title || "")}</td>
          <td class="px-3 py-2 text-xs truncate max-w-[180px]">
            ${href ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="text-sky-600 underline">खोलें ↗</a>` : "—"}
          </td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (canEditSettings) {
          const editBtn = document.createElement("button");
          editBtn.type = "button";
          editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
          editBtn.textContent = "संपादित";
          editBtn.addEventListener("click", () => fillQuickLinkEdit(ql.Link_ID));
          actionCell.appendChild(editBtn);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteQuickLinkRecord(ql.Link_ID, ql.Link_Title));
          actionCell.appendChild(delBtn);
        } else {
          actionCell.textContent = "—";
        }
        qlTbody.appendChild(tr);
      });
    }
  }

  // 4. Super Admin Users Panel
  const usersPanel = document.getElementById("superAdminUsersSection");
  const nonSuperNotice = document.getElementById("nonSuperAdminNotice");
  if (usersPanel) usersPanel.style.display = isSuperAdmin ? "block" : "none";
  if (nonSuperNotice) nonSuperNotice.classList.toggle("hidden", isSuperAdmin);

  adminUsersCache = Array.isArray(data.adminUsers) ? data.adminUsers : [];
  const usersTbody = document.getElementById("adminUsersTbody");
  if (usersTbody && isSuperAdmin) {
    usersTbody.innerHTML = "";
    if (adminUsersCache.length === 0) {
      usersTbody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">कोई प्रशासक खाता उपलब्ध नहीं है।</td></tr>';
    } else {
      adminUsersCache.forEach((u) => {
        const active = isTruthyFlag(u.Is_Active, true);
        const isSelf = String(u.Admin_ID) === String(session.adminId);
        const tr = document.createElement("tr");
        tr.className = "hover:bg-saffron-500/5";
        tr.innerHTML = `
          <td class="px-3 py-2 font-mono text-xs">${escapeHtml(u.Admin_ID || "—")}</td>
          <td class="px-3 py-2 font-extrabold">${escapeHtml(u.Admin_Name || "")}</td>
          <td class="px-3 py-2 font-mono text-xs">${escapeHtml(u.Username || "")}</td>
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(u.Role || "")}</td>
          <td class="px-3 py-2 text-center text-xs">
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${active ? "bg-emerald-500/15 text-emerald-600" : "bg-slate-500/15 t-text-muted"}">
              ${active ? "सक्रिय" : "निष्क्रिय"}
            </span>
          </td>
          <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
        `;
        const actionCell = tr.lastElementChild;
        if (!isSelf) {
          const resetPwdBtn = document.createElement("button");
          resetPwdBtn.type = "button";
          resetPwdBtn.className = "px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold";
          resetPwdBtn.textContent = "पासवर्ड रीसेट";
          resetPwdBtn.addEventListener("click", () => openResetStaffPasswordModal(u.Admin_ID, u.Username));
          actionCell.appendChild(resetPwdBtn);

          const toggleBtn = document.createElement("button");
          toggleBtn.type = "button";
          toggleBtn.className = "px-2.5 py-1 rounded bg-navy-900 hover:bg-saffron-500 text-white text-xs font-bold";
          toggleBtn.textContent = active ? "निष्क्रिय करें" : "सक्रिय करें";
          toggleBtn.addEventListener("click", () => toggleAdminUserStatus(u.Admin_ID, !active));
          actionCell.appendChild(toggleBtn);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
          delBtn.textContent = "हटाएं";
          delBtn.addEventListener("click", () => deleteAdminUserRecord(u.Admin_ID, u.Username));
          actionCell.appendChild(delBtn);
        } else {
          actionCell.innerHTML = '<span class="text-[11px] font-bold t-text-muted">वर्तमान खाता</span>';
        }
        usersTbody.appendChild(tr);
      });
    }
  }

  // 5. Activity Log
  const logTbody = document.getElementById("adminActivityLogTbody");
  if (logTbody) {
    logTbody.innerHTML = "";
    const logs = Array.isArray(data.activityLogs) ? data.activityLogs.slice(0, 20) : [];
    if (logs.length === 0) {
      logTbody.innerHTML = '<tr><td colspan="5" class="p-5 text-center t-text-muted">अभी कोई प्रशासनिक गतिविधि दर्ज नहीं है।</td></tr>';
    } else {
      logs.forEach((l) => {
        const tr = document.createElement("tr");
        const statusStr = String(l.Status || "");
        const statusCls = statusStr === "SUCCESS" || statusStr === "MATCHED" ? "text-emerald-600" : "text-rose-600";
        tr.innerHTML = `
          <td class="px-3 py-2 text-xs">${escapeHtml(l.Timestamp || "—")}</td>
          <td class="px-3 py-2 font-mono text-xs">${escapeHtml(l.Admin_ID || "—")}</td>
          <td class="px-3 py-2 text-xs font-bold">${escapeHtml(l.Module || "—")}</td>
          <td class="px-3 py-2 text-xs">${escapeHtml(l.Action || "")} (${escapeHtml(l.Record_ID || "—")})</td>
          <td class="px-3 py-2 text-xs font-bold ${statusCls}">${escapeHtml(statusStr)}</td>
        `;
        logTbody.appendChild(tr);
      });
    }
  }
}

async function addNewSettingRecord(e) {
  e.preventDefault();
  const key = document.getElementById("newSettingKeyInput").value.trim();
  const value = document.getElementById("newSettingValueInput").value.trim();
  const btn = document.getElementById("addSettingSubmitBtn");
  if (!key) return;

  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }
  try {
    await adminApiRequest({ action: "updateSetting", key, value });
    invalidatePublicCmsCache();
    document.getElementById("adminAddSettingForm")?.reset();
    await loadAdminDashboardData();
    showAdminToast(`सेटिंग "${key}" सफलतापूर्वक सहेजी गई!`, "success");
  } catch (err) {
    showAdminErrorBanner("सेटिंग सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "+ नई सेटिंग जोड़ें";
    }
  }
}

async function saveSingleSetting(key, btnEl) {
  const inputs = document.querySelectorAll("input[data-setting-key]");
  let input = null;
  inputs.forEach((el) => {
    if (el.getAttribute("data-setting-key") === key) input = el;
  });
  if (!input) return;

  clearAdminErrorBanner();
  btnEl.disabled = true;
  try {
    await adminApiRequest({
      action: "updateSetting",
      key,
      value: input.value
    });
    invalidatePublicCmsCache();
    btnEl.textContent = "✓";
    showAdminToast(`सेटिंग "${key}" अपडेट की गई!`, "success");
    setTimeout(() => {
      btnEl.textContent = "सेव";
      btnEl.disabled = false;
    }, 1200);
  } catch (err) {
    showAdminErrorBanner("सेटिंग अपडेट त्रुटि: " + (err.message || err));
    btnEl.disabled = false;
  }
}

async function deleteSettingRecord(key) {
  const confirmed = await showAdminConfirmModal(
    "सेटिंग हटाएं?",
    `क्या आप वाकई "${key}" सेटिंग को Google Sheet से हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    try {
      await adminApiRequest({ action: "deleteSetting", key });
      showAdminToast(`सेटिंग "${key}" सफलतापूर्वक हटाई गई!`, "success");
    } catch (err) {
      if (isUnsupportedActionError(err)) {
        await adminApiRequest({ action: "updateSetting", key, value: "" });
        showAdminToast(`सेटिंग "${key}" का मान साफ़ कर दिया गया।`, "info");
      } else {
        throw err;
      }
    }
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
  } catch (err) {
    showAdminErrorBanner("सेटिंग हटाने में त्रुटि: " + (err.message || err));
  }
}

function fillFormEdit(formId) {
  const f = adminFormsCache.find((item) => String(item.Form_ID) === String(formId));
  if (!f) return;
  document.getElementById("formEditId").value = f.Form_ID || "";
  document.getElementById("formCatInput").value = f.Category || "Class 9";
  document.getElementById("formNameInput").value = f.Form_Name || "";
  document.getElementById("formDescInput").value = f.Form_Description || "";
  document.getElementById("formUrlInput").value = f.File_URL || "";
  const heading = document.getElementById("formAddHeading");
  if (heading) heading.textContent = `प्रपत्र संपादित करें (${f.Form_ID})`;
  document.getElementById("adminFormAdd")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetFormAddForm() {
  document.getElementById("adminFormAdd")?.reset();
  const editEl = document.getElementById("formEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("formAddHeading");
  if (heading) heading.textContent = "डाउनलोड प्रपत्र प्रबंधन (Forms & PDFs)";
}

async function saveFormRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("formSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }
  try {
    const fileUrl = document.getElementById("formUrlInput").value.trim();
    if (!safeUrl(fileUrl, "")) {
      throw new Error("कृपया मान्य http:// या https:// लिंक दर्ज करें।");
    }
    await adminApiRequest({
      action: "upsertForm",
      record: {
        Form_ID: document.getElementById("formEditId").value.trim(),
        Category: document.getElementById("formCatInput").value,
        Form_Name: document.getElementById("formNameInput").value.trim(),
        Form_Description: document.getElementById("formDescInput").value.trim(),
        File_URL: fileUrl,
        Is_Active: true
      }
    });
    invalidatePublicCmsCache();
    resetFormAddForm();
    await loadAdminDashboardData();
    showAdminToast("प्रपत्र सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("प्रपत्र सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "प्रपत्र सहेजें";
    }
  }
}

async function deleteFormRecord(formId, formName) {
  if (!formId) return;
  const confirmed = await showAdminConfirmModal(
    "प्रपत्र हटाएं?",
    `क्या आप वाकई "${formName || formId}" प्रपत्र को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "deleteForm", formId });
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("प्रपत्र सफलतापूर्वक हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("प्रपत्र हटाने में त्रुटि: " + (err.message || err));
  }
}

function fillQuickLinkEdit(linkId) {
  const ql = adminQuickLinksCache.find((item) => String(item.Link_ID) === String(linkId));
  if (!ql) return;
  document.getElementById("qlEditId").value = ql.Link_ID || "";
  document.getElementById("qlCatInput").value = ql.Category || "School";
  document.getElementById("qlTitleInput").value = ql.Link_Title || "";
  document.getElementById("qlDescInput").value = ql.Link_Description || "";
  document.getElementById("qlUrlInput").value = ql.Link_URL || "";
  const heading = document.getElementById("quickLinkHeading");
  if (heading) heading.textContent = `वेब पोर्टल लिंक संपादित करें (${ql.Link_ID})`;
  document.getElementById("adminQuickLinkForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetQuickLinkForm() {
  document.getElementById("adminQuickLinkForm")?.reset();
  const editEl = document.getElementById("qlEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("quickLinkHeading");
  if (heading) heading.textContent = "वेब पोर्टल एवं त्वरित लिंक प्रबंधन (Quick Links)";
}

async function saveQuickLinkRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("qlSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }
  try {
    const linkUrl = document.getElementById("qlUrlInput").value.trim();
    if (!safeUrl(linkUrl, "")) {
      throw new Error("कृपया मान्य वेबसाइट लिंक (https://...) दर्ज करें।");
    }
    await adminApiRequest({
      action: "upsertQuickLink",
      record: {
        Link_ID: document.getElementById("qlEditId").value.trim(),
        Category: document.getElementById("qlCatInput").value,
        Link_Title: document.getElementById("qlTitleInput").value.trim(),
        Link_Description: document.getElementById("qlDescInput").value.trim(),
        Link_URL: linkUrl,
        Icon: "ph-globe",
        Is_Active: true
      }
    });
    invalidatePublicCmsCache();
    resetQuickLinkForm();
    await loadAdminDashboardData();
    showAdminToast("पोर्टल लिंक सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    if (isUnsupportedActionError(err)) {
      showAdminErrorBanner("Quick Links प्रबंधन हेतु कृपया अपडेटेड google-apps-script/Code.gs व Settings.gs को Apps Script में Deploy करें।");
    } else {
      showAdminErrorBanner("पोर्टल लिंक सहेजने में त्रुटि: " + (err.message || err));
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "पोर्टल लिंक सहेजें";
    }
  }
}

async function deleteQuickLinkRecord(linkId, title) {
  if (!linkId) return;
  const confirmed = await showAdminConfirmModal(
    "पोर्टल लिंक हटाएं?",
    `क्या आप वाकई "${title || linkId}" लिंक को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "deleteQuickLink", linkId });
    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("पोर्टल लिंक सफलतापूर्वक हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("पोर्टल लिंक हटाने में त्रुटि: " + (err.message || err));
  }
}

async function createNewAdminAccount(e) {
  e.preventDefault();
  const btn = document.getElementById("createAdminSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "खाता बनाया जा रहा है...";
  }
  try {
    await adminApiRequest({
      action: "createAdminUser",
      adminName: document.getElementById("newAdminName").value.trim(),
      username: document.getElementById("newAdminUsername").value.trim(),
      password: document.getElementById("newAdminPassword").value,
      role: document.getElementById("newAdminRole").value
    });
    document.getElementById("createAdminUserForm")?.reset();
    await loadAdminDashboardData();
    showAdminToast("नया प्रशासक खाता सफलतापूर्वक बनाया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("प्रशासक खाता बनाने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "नया प्रशासक खाता बनाएं";
    }
  }
}

async function toggleAdminUserStatus(adminId, isActive) {
  clearAdminErrorBanner();
  try {
    await adminApiRequest({ action: "setAdminUserActive", adminId, isActive });
    await loadAdminDashboardData();
    showAdminToast(isActive ? "प्रशासक खाता सक्रिय किया गया!" : "प्रशासक खाता निष्क्रिय किया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("खाता स्थिति बदलने में त्रुटि: " + (err.message || err));
  }
}

async function deleteAdminUserRecord(adminId, username) {
  if (!adminId) return;
  const confirmed = await showAdminConfirmModal(
    "प्रशासक खाता हटाएं?",
    `क्या आप वाकई प्रशासक खाता "${username || adminId}" को हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    try {
      await adminApiRequest({ action: "deleteAdminUser", adminId });
      showAdminToast("प्रशासक खाता सफलतापूर्वक हटा दिया गया!", "success");
    } catch (err) {
      if (isUnsupportedActionError(err)) {
        await adminApiRequest({ action: "setAdminUserActive", adminId, isActive: false });
        showAdminToast("खाता निष्क्रिय कर दिया गया। पूर्ण डिलीट हेतु Apps Script अपडेट करें।", "info");
      } else {
        throw err;
      }
    }
    await loadAdminDashboardData();
  } catch (err) {
    showAdminErrorBanner("प्रशासक खाता हटाने में त्रुटि: " + (err.message || err));
  }
}

async function handleChangeOwnPassword(e) {
  e.preventDefault();
  const currentPassword = document.getElementById("ownCurrentPassword")?.value || "";
  const newPassword = document.getElementById("ownNewPassword")?.value || "";
  const confirmPassword = document.getElementById("ownConfirmPassword")?.value || "";
  const btn = document.getElementById("ownChangePwdBtn");

  clearAdminErrorBanner();
  if (newPassword.length < 8) {
    showAdminErrorBanner("नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।");
    return;
  }
  if (newPassword !== confirmPassword) {
    showAdminErrorBanner("नया पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते।");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.textContent = "अपडेट हो रहा है...";
  }
  try {
    await adminApiRequest({
      action: "changeAdminPassword",
      currentPassword,
      newPassword
    });
    document.getElementById("changeOwnPasswordForm")?.reset();
    showAdminToast("आपका पासवर्ड सफलतापूर्वक बदल दिया गया है!", "success");
  } catch (err) {
    if (isUnsupportedActionError(err)) {
      showAdminErrorBanner("पासवर्ड बदलने हेतु कृपया अपडेटेड google-apps-script/Auth.gs एवं Code.gs को Apps Script में रीडिप्लॉय करें।");
    } else {
      showAdminErrorBanner("पासवर्ड बदलने में त्रुटि: " + (err.message || err));
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "पासवर्ड अपडेट करें";
    }
  }
}

function openResetStaffPasswordModal(adminId, username) {
  const modal = document.getElementById("resetStaffPasswordModal");
  if (!modal) return;
  document.getElementById("resetTargetAdminId").value = adminId || "";
  const labelEl = document.getElementById("resetTargetUserLabel");
  if (labelEl) labelEl.textContent = username || adminId || "--";
  document.getElementById("resetStaffPasswordForm")?.reset();
  document.getElementById("resetTargetAdminId").value = adminId || "";
  modal.classList.remove("hidden");
}

function closeResetStaffPasswordModal() {
  const modal = document.getElementById("resetStaffPasswordModal");
  if (modal) modal.classList.add("hidden");
}

async function submitResetStaffPassword(e) {
  e.preventDefault();
  const targetAdminId = document.getElementById("resetTargetAdminId")?.value.trim();
  const newPassword = document.getElementById("resetStaffNewPassword")?.value || "";
  const btn = document.getElementById("resetStaffPwdSubmitBtn");

  clearAdminErrorBanner();
  if (!targetAdminId || newPassword.length < 8) {
    showAdminErrorBanner("कृपया कम से कम 8 अक्षरों का नया पासवर्ड दर्ज करें।");
    return;
  }
  if (btn) {
    btn.disabled = true;
    btn.textContent = "रीसेट हो रहा है...";
  }
  try {
    await adminApiRequest({
      action: "changeAdminPassword",
      targetAdminId,
      newPassword
    });
    closeResetStaffPasswordModal();
    showAdminToast("स्टाफ प्रशासक का पासवर्ड सफलतापूर्वक रीसेट किया गया!", "success");
  } catch (err) {
    if (isUnsupportedActionError(err)) {
      showAdminErrorBanner("पासवर्ड रीसेट हेतु कृपया अपडेटेड google-apps-script/Auth.gs एवं Code.gs को Apps Script में रीडिप्लॉय करें।");
    } else {
      showAdminErrorBanner("पासवर्ड रीसेट त्रुटि: " + (err.message || err));
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "पासवर्ड रीसेट करें";
    }
  }
}

/* ============================================================================
 * Visual Site Content & Photos CMS Editor (#mod-content)
 * ============================================================================ */
function switchSiteContentSubtab(subtabId, btnEl) {
  document.querySelectorAll("#mod-content .admin-subtab-panel").forEach((panel) => {
    panel.classList.remove("active");
  });
  document.querySelectorAll("#mod-content .admin-subtab-btn").forEach((btn) => {
    btn.classList.remove("active");
  });
  const target = document.getElementById(subtabId);
  if (target) target.classList.add("active");
  if (btnEl) btnEl.classList.add("active");
}

function previewAdminPhotoInput(inputId, previewId, defaultSrc) {
  const input = document.getElementById(inputId);
  const img = document.getElementById(previewId);
  const emptyEl = document.getElementById(`${previewId}Empty`);
  if (!input || !img) return;

  const raw = String(input.value || "").trim();
  const normalized = raw
    ? (typeof normalizeImageUrl === "function" ? normalizeImageUrl(raw, "") : raw)
    : "";
  const resolved = normalized || defaultSrc || "";

  if (resolved) {
    img.src = resolved;
    img.classList.remove("hidden");
    if (emptyEl) emptyEl.classList.add("hidden");
    img.onerror = () => {
      if (defaultSrc && img.getAttribute("src") !== defaultSrc) {
        img.src = defaultSrc;
      } else {
        img.classList.add("hidden");
        if (emptyEl) emptyEl.classList.remove("hidden");
      }
    };
  } else {
    img.removeAttribute("src");
    img.classList.add("hidden");
    if (emptyEl) emptyEl.classList.remove("hidden");
  }
}

function resetPhotoSettingInput(inputId, previewId, defaultSrc) {
  const input = document.getElementById(inputId);
  if (input) {
    input.value = "";
  }
  previewAdminPhotoInput(inputId, previewId, defaultSrc);
  if (typeof showAdminToast === "function") {
    showAdminToast("डिफ़ॉल्ट फ़ोटो सेट की गई — बदलाव लागू करने हेतु 'सभी फ़ोटो सहेजें' पर क्लिक करें।", "info");
  }
}

function updateAdminEnrollmentTotals() {
  const readNum = (id) => Math.max(0, Number(document.getElementById(id)?.value || 0) || 0);
  const rows = [
    { b: readNum("cmsEnr9B"), g: readNum("cmsEnr9G"), totalId: "adminEnr9Total" },
    { b: readNum("cmsEnr10B"), g: readNum("cmsEnr10G"), totalId: "adminEnr10Total" },
    { b: readNum("cmsEnr11B"), g: readNum("cmsEnr11G"), totalId: "adminEnr11Total" },
    { b: readNum("cmsEnr12B"), g: readNum("cmsEnr12G"), totalId: "adminEnr12Total" }
  ];
  let totalBoys = 0;
  let totalGirls = 0;
  rows.forEach((r) => {
    totalBoys += r.b;
    totalGirls += r.g;
    const cell = document.getElementById(r.totalId);
    if (cell) cell.textContent = String(r.b + r.g);
  });
  const boysEl = document.getElementById("adminEnrBoysTotal");
  const girlsEl = document.getElementById("adminEnrGirlsTotal");
  const grandEl = document.getElementById("adminEnrGrandTotal");
  if (boysEl) boysEl.textContent = String(totalBoys);
  if (girlsEl) girlsEl.textContent = String(totalGirls);
  if (grandEl) grandEl.textContent = String(totalBoys + totalGirls);
}

function populateSiteContentEditor(settingsMap, canEdit) {
  const map = settingsMap || {};
  document.querySelectorAll("#mod-content [data-cms-field]").forEach((el) => {
    const key = el.getAttribute("data-cms-field");
    if (!key) return;
    el.value = map[key] !== undefined && map[key] !== null ? String(map[key]) : "";
    el.disabled = !canEdit;

    const previewId = el.getAttribute("data-preview-id");
    if (previewId && el.id) {
      previewAdminPhotoInput(el.id, previewId, el.getAttribute("data-default-src") || "");
    }
  });

  document.querySelectorAll("#mod-content [data-save-group]").forEach((btn) => {
    btn.disabled = !canEdit;
    btn.classList.toggle("opacity-50", !canEdit);
  });

  updateAdminEnrollmentTotals();
}

async function saveSiteContentGroup(groupId, btnEl) {
  const fields = Array.from(
    document.querySelectorAll(`#mod-content [data-cms-group="${groupId}"][data-cms-field]`)
  );
  if (fields.length === 0) return;

  const updates = [];
  fields.forEach((el) => {
    const key = el.getAttribute("data-cms-field");
    if (!key) return;
    const nextVal = String(el.value || "").trim();
    const prevVal = String(adminSettingsCache[key] ?? "").trim();
    if (nextVal !== prevVal) {
      updates.push({ key, value: nextVal });
    }
  });

  if (updates.length === 0) {
    showAdminToast("इस अनुभाग में कोई नया बदलाव नहीं किया गया है।", "info");
    return;
  }

  clearAdminErrorBanner();
  const originalHtml = btnEl ? btnEl.innerHTML : "";
  if (btnEl) {
    btnEl.disabled = true;
  }

  try {
    if (btnEl) {
      btnEl.textContent = `${updates.length} सेटिंग्स सहेजी जा रही हैं...`;
    }
    let batchSaved = false;
    try {
      await adminApiRequest({
        action: "batchUpdateSettings",
        updates
      });
      batchSaved = true;
    } catch (batchErr) {
      const errMsg = String(batchErr?.message || batchErr || "");
      const canFallback =
        isUnsupportedActionError(batchErr) ||
        /handleBatchUpdateSettings\s+is\s+not\s+defined|is not defined/i.test(errMsg);
      if (!canFallback) throw batchErr;
    }

    if (!batchSaved) {
      // Fallback for older Apps Script without batchUpdateSettings: send in small parallel waves
      const chunkSize = 3;
      let done = 0;
      for (let i = 0; i < updates.length; i += chunkSize) {
        const chunk = updates.slice(i, i + chunkSize);
        await Promise.all(
          chunk.map((item) =>
            adminApiRequest({
              action: "updateSetting",
              key: item.key,
              value: item.value
            })
          )
        );
        done += chunk.length;
        if (btnEl) {
          btnEl.textContent = `सहेजा जा रहा है (${done}/${updates.length})...`;
        }
      }
    }

    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast(`${updates.length} वेबसाइट सेटिंग्स सफलतापूर्वक सहेजी गईं! लाइव साइट पर तुरंत अपडेट दिखेगा।`, "success");
  } catch (err) {
    showAdminErrorBanner("वेबसाइट सामग्री सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.innerHTML = originalHtml;
    }
  }
}


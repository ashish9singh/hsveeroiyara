/**
 * ============================================================================
 * Settings, Forms, Gallery & Super-Admin User Management (admin/js/settings-manager.js)
 * ============================================================================
 */
function renderAdminSettingsAndUsers(data, session) {
  const role = session.role;
  const canEditSettings = role === "Super Admin" || role === "Administrator";
  const isSuperAdmin = role === "Super Admin";

  // Website Settings
  const settingsTbody = document.getElementById("adminSettingsTbody");
  if (settingsTbody) {
    settingsTbody.innerHTML = "";
    const settingsObj = data.settings || {};
    Object.entries(settingsObj).forEach(([k, v]) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs font-bold">${k}</td>
        <td class="px-3 py-2">
          <input type="text" data-setting-key="${k}" value="${String(v || "").replace(/"/g, "&quot;")}" ${canEditSettings ? "" : "disabled"} class="t-subtle border rounded-lg px-2.5 py-1.5 text-xs w-full" />
        </td>
        <td class="px-3 py-2 text-right">
          ${canEditSettings ? `<button type="button" onclick="saveSingleSetting('${k}', this)" class="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">सेव</button>` : "—"}
        </td>
      `;
      settingsTbody.appendChild(tr);
    });
  }

  // Forms & Downloads
  const formsTbody = document.getElementById("adminFormsTbody");
  if (formsTbody) {
    formsTbody.innerHTML = "";
    (data.forms || []).forEach((f) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 text-xs font-bold">${f.Category}</td>
        <td class="px-3 py-2 font-extrabold text-xs">${f.Form_Name}</td>
        <td class="px-3 py-2 text-xs truncate max-w-[180px]"><a href="${f.File_URL}" target="_blank" class="text-sky-600 underline">लिंक देखें</a></td>
        <td class="px-3 py-2 text-right">
          ${canEditSettings ? `<button type="button" onclick="deleteFormRecord('${f.Form_ID}')" class="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold">हटाएं</button>` : "—"}
        </td>
      `;
      formsTbody.appendChild(tr);
    });
  }

  // Super Admin Users Panel
  const usersPanel = document.getElementById("superAdminUsersSection");
  if (usersPanel) {
    usersPanel.style.display = isSuperAdmin ? "block" : "none";
  }
  const usersTbody = document.getElementById("adminUsersTbody");
  if (usersTbody && isSuperAdmin) {
    usersTbody.innerHTML = "";
    (data.adminUsers || []).forEach((u) => {
      const active = u.Is_Active === true || u.Is_Active === "TRUE";
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs">${u.Admin_ID}</td>
        <td class="px-3 py-2 font-extrabold">${u.Admin_Name}</td>
        <td class="px-3 py-2 font-mono text-xs">${u.Username}</td>
        <td class="px-3 py-2 text-xs font-bold">${u.Role}</td>
        <td class="px-3 py-2 text-center text-xs">${active ? "सक्रिय" : "निष्क्रिय"}</td>
        <td class="px-3 py-2 text-right">
          <button type="button" onclick="toggleAdminUserStatus('${u.Admin_ID}', ${!active})" class="px-2.5 py-1 rounded bg-navy-900 text-white text-xs font-bold">
            ${active ? "निष्क्रिय करें" : "सक्रिय करें"}
          </button>
        </td>
      `;
      usersTbody.appendChild(tr);
    });
  }

  // Activity Log
  const logTbody = document.getElementById("adminActivityLogTbody");
  if (logTbody) {
    logTbody.innerHTML = "";
    (data.activityLogs || []).slice(0, 15).forEach((l) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 text-xs">${l.Timestamp}</td>
        <td class="px-3 py-2 font-mono text-xs">${l.Admin_ID}</td>
        <td class="px-3 py-2 text-xs font-bold">${l.Module}</td>
        <td class="px-3 py-2 text-xs">${l.Action} (${l.Record_ID || "—"})</td>
        <td class="px-3 py-2 text-xs text-emerald-600 font-bold">${l.Status}</td>
      `;
      logTbody.appendChild(tr);
    });
  }
}

async function saveSingleSetting(key, btnEl) {
  const input = document.querySelector(`input[data-setting-key="${key}"]`);
  if (!input) return;
  btnEl.disabled = true;
  try {
    await adminApiRequest({
      action: "updateSetting",
      key,
      value: input.value
    });
    btnEl.textContent = "✓";
    setTimeout(() => { btnEl.textContent = "सेव"; btnEl.disabled = false; }, 1200);
  } catch (err) {
    alert(err.message);
    btnEl.disabled = false;
  }
}

async function saveFormRecord(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "upsertForm",
    record: {
      Category: document.getElementById("formCatInput").value,
      Form_Name: document.getElementById("formNameInput").value.trim(),
      Form_Description: document.getElementById("formDescInput").value.trim(),
      File_URL: document.getElementById("formUrlInput").value.trim(),
      Is_Active: true
    }
  });
  document.getElementById("adminFormAdd")?.reset();
  await loadAdminDashboardData();
}

async function deleteFormRecord(formId) {
  if (!confirm("यह प्रपत्र हटाएं?")) return;
  await adminApiRequest({ action: "deleteForm", formId });
  await loadAdminDashboardData();
}

async function createNewAdminAccount(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "createAdminUser",
    adminName: document.getElementById("newAdminName").value.trim(),
    username: document.getElementById("newAdminUsername").value.trim(),
    password: document.getElementById("newAdminPassword").value,
    role: document.getElementById("newAdminRole").value
  });
  document.getElementById("createAdminUserForm")?.reset();
  await loadAdminDashboardData();
}

async function toggleAdminUserStatus(adminId, isActive) {
  await adminApiRequest({ action: "setAdminUserActive", adminId, isActive });
  await loadAdminDashboardData();
}

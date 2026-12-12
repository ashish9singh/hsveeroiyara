/**
 * ============================================================================
 * Website Settings, Forms, Quick Links & Super Admin Accounts (Settings.gs)
 * ============================================================================
 */
function getPublicSettingsMap() {
  const rows = getSheetObjects("Website_Settings");
  const map = {};
  rows.forEach(function (r) {
    if (r.Setting_Key) {
      map[String(r.Setting_Key).trim()] = r.Setting_Value;
    }
  });
  return map;
}

function handleUpdateSetting(session, key, value) {
  const cleanKey = String(key || "").trim();
  if (!cleanKey) throw new Error("Setting key missing");
  upsertSheetRowById("Website_Settings", "Setting_Key", {
    Setting_Key: cleanKey,
    Setting_Value: value
  }, "SET");
  appendActivityLog(session.adminId, "UPDATE_SETTING", "Website_Settings", cleanKey, "SUCCESS");
  return jsonResponse({ ok: true });
}

function handleUpsertForm(session, record) {
  const id = upsertSheetRowById("Downloads_Forms", "Form_ID", record, "FRM");
  appendActivityLog(session.adminId, "UPSERT_FORM", "Downloads_Forms", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteForm(session, formId) {
  deleteSheetRowById("Downloads_Forms", "Form_ID", formId);
  appendActivityLog(session.adminId, "DELETE_FORM", "Downloads_Forms", formId, "SUCCESS");
  return jsonResponse({ ok: true });
}

function handleCreateAdminUser(session, data) {
  const username = String(data.username || "").trim().toLowerCase();
  const password = String(data.password || "");
  if (!username || password.length < 8) {
    throw new Error("यूज़रनेम और न्यूनतम 8-अक्षर का पासवर्ड अनिवार्य है।");
  }
  const salt = Utilities.getUuid();
  const hash = computeSaltedSha256(password, salt);
  PropertiesService.getScriptProperties().setProperty("CRED_" + username, JSON.stringify({ salt: salt, hash: hash }));

  const adminId = upsertSheetRowById("Admin_Users", "Admin_ID", {
    Admin_Name: data.adminName || username,
    Username: username,
    Role: data.role || "Editor",
    Is_Active: true,
    Created_Date: Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd"),
    Last_Login: ""
  }, "ADM");

  appendActivityLog(session.adminId, "CREATE_ADMIN_USER", "Admin_Users", adminId, "SUCCESS");
  return jsonResponse({ ok: true, id: adminId });
}

function handleSetAdminUserActive(session, adminId, isActive) {
  const users = getSheetObjects("Admin_Users");
  const target = users.find(function (u) { return String(u.Admin_ID) === String(adminId); });
  if (!target) throw new Error("Admin user not found");
  target.Is_Active = Boolean(isActive);
  upsertSheetRowById("Admin_Users", "Admin_ID", target, "ADM");
  appendActivityLog(session.adminId, "TOGGLE_ADMIN_STATUS", "Admin_Users", adminId, "SUCCESS");
  return jsonResponse({ ok: true });
}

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

function handleDeleteSetting(session, key) {
  const cleanKey = String(key || "").trim();
  if (!cleanKey) throw new Error("Setting key missing");
  deleteSheetRowById("Website_Settings", "Setting_Key", cleanKey);
  appendActivityLog(session.adminId, "DELETE_SETTING", "Website_Settings", cleanKey, "SUCCESS");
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

function handleUpsertQuickLink(session, record) {
  if (!record || !record.Link_Title || !record.Link_URL) {
    throw new Error("लिंक शीर्षक और URL अनिवार्य हैं।");
  }
  const id = upsertSheetRowById("Quick_Links", "Link_ID", record, "QL");
  appendActivityLog(session.adminId, "UPSERT_QUICK_LINK", "Quick_Links", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteQuickLink(session, linkId) {
  if (!linkId) throw new Error("Link_ID अनिवार्य है।");
  deleteSheetRowById("Quick_Links", "Link_ID", linkId);
  appendActivityLog(session.adminId, "DELETE_QUICK_LINK", "Quick_Links", linkId, "SUCCESS");
  return jsonResponse({ ok: true });
}

function handleUpsertGallery(session, record) {
  if (!record || !record.Title) {
    throw new Error("फ़ोटो का शीर्षक अनिवार्य है।");
  }
  const id = upsertSheetRowById("Gallery", "Image_ID", record, "GAL");
  appendActivityLog(session.adminId, "UPSERT_GALLERY", "Gallery", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteGallery(session, imageId) {
  if (!imageId) throw new Error("Image_ID अनिवार्य है।");
  deleteSheetRowById("Gallery", "Image_ID", imageId);
  appendActivityLog(session.adminId, "DELETE_GALLERY", "Gallery", imageId, "SUCCESS");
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

function handleDeleteAdminUser(session, adminId) {
  if (!adminId) throw new Error("Admin_ID अनिवार्य है।");
  if (String(session.adminId) === String(adminId)) {
    throw new Error("आप अपना स्वयं का सक्रिय खाता नहीं हटा सकते।");
  }
  const users = getSheetObjects("Admin_Users");
  const target = users.find(function (u) { return String(u.Admin_ID) === String(adminId); });
  if (target && target.Username) {
    PropertiesService.getScriptProperties().deleteProperty("CRED_" + String(target.Username).trim().toLowerCase());
  }
  deleteSheetRowById("Admin_Users", "Admin_ID", adminId);
  appendActivityLog(session.adminId, "DELETE_ADMIN_USER", "Admin_Users", adminId, "SUCCESS");
  return jsonResponse({ ok: true });
}


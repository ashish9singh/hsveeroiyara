/**
 * ============================================================================
 * Utilities, Locking, ID Generation & JSON Responses (Utilities.gs)
 * ============================================================================
 */
const SPREADSHEET_ID = "1kgWPMbv5sD4oFM8LK4xKIDx609J52gOiSTyJSxbIQtA";
const LEGACY_APAAR_SPREADSHEET_ID = "1cjcqNGr7nDOP29VLc8EacRBaQx1o3ve60xZVJCMVt1M";
const PUBLIC_BUNDLE_CACHE_KEY = "SVN_PUBLIC_BUNDLE_JSON_V1";
const PUBLIC_BUNDLE_CACHE_TTL_SEC = 300; // 5 minutes server-side ScriptCache

let _CACHED_CMS_SS = null;

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getCachedPublicBundleJson() {
  try {
    return CacheService.getScriptCache().get(PUBLIC_BUNDLE_CACHE_KEY) || null;
  } catch (e) {
    return null;
  }
}

function setCachedPublicBundleJson(jsonStr) {
  try {
    // Apps Script CacheService limit is 100 KB per value
    if (jsonStr && jsonStr.length < 95000) {
      CacheService.getScriptCache().put(PUBLIC_BUNDLE_CACHE_KEY, jsonStr, PUBLIC_BUNDLE_CACHE_TTL_SEC);
    }
  } catch (e) {}
}

function invalidatePublicBundleCache() {
  try {
    CacheService.getScriptCache().remove(PUBLIC_BUNDLE_CACHE_KEY);
  } catch (e) {}
}

function getCmsSpreadsheet() {
  if (_CACHED_CMS_SS) return _CACHED_CMS_SS;
  if (!SPREADSHEET_ID || SPREADSHEET_ID.indexOf("REPLACE_WITH") === 0) {
    _CACHED_CMS_SS = SpreadsheetApp.getActiveSpreadsheet();
  } else {
    _CACHED_CMS_SS = SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  return _CACHED_CMS_SS;
}

function generateUniqueId(prefix) {
  const ts = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyyMMddHHmmss");
  const rand = Math.floor(100 + Math.random() * 900);
  return prefix + "-" + ts + "-" + rand;
}

function getSheetObjects(sheetName) {
  const ss = getCmsSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];
  const data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  const headers = data[0].map(function (h) { return String(h).trim(); });
  return data.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) {
      if (h) obj[h] = row[i];
    });
    return obj;
  });
}

function ensureSheetColumn(sheetName, columnName) {
  const ss = getCmsSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  const rawLastCol = sheet.getLastColumn();
  if (rawLastCol === 0) {
    sheet.getRange(1, 1).setValue(columnName);
    return;
  }
  const headers = sheet.getRange(1, 1, 1, rawLastCol).getValues()[0].map(function (h) {
    return String(h).trim();
  });
  if (headers.indexOf(columnName) === -1) {
    const firstBlank = headers.indexOf("");
    if (firstBlank !== -1) {
      sheet.getRange(1, firstBlank + 1).setValue(columnName);
    } else {
      sheet.getRange(1, rawLastCol + 1).setValue(columnName);
    }
  }
}

/**
 * One-click initializer: safely creates any missing CMS worksheets & headers
 * without altering or deleting any existing rows.
 */
function setupAllSchoolCmsSheets() {
  const ss = getCmsSpreadsheet();
  const schemas = {
    Notices: ["Notice_ID", "Notice_Title", "Notice_Description", "Category", "Published_Date", "Expiry_Date", "Attachment_URL", "Is_Pinned", "Is_Published"],
    Teachers: ["Teacher_ID", "Teacher_Name", "Designation", "Subject", "Qualification", "Mobile", "Email", "Photo_URL", "Is_Active"],
    Class_Teachers: ["Assignment_ID", "Class", "Section", "Class_Teacher_Name", "Subject", "Room_Number", "Contact_Note", "Is_Active"],
    Timetable: ["Timetable_ID", "Class", "Stream", "Exam_Name", "Date_Or_Day", "First_Shift_Subject", "Second_Shift_Subject", "Is_Active"],
    Academic_Calendar: ["Event_ID", "Event_Title", "Event_Date", "End_Date", "Event_Type", "Description", "Is_Published"],
    Downloads_Forms: ["Form_ID", "Form_Title", "Category", "File_URL", "Description", "Is_Active"],
    Quick_Links: ["Link_ID", "Link_Title", "Link_URL", "Category", "Description", "Is_Active"],
    Gallery: ["Image_ID", "Title", "Category", "Image_URL", "Event_Date", "Caption", "Is_Active"],
    Alumni: ["Alumni_ID", "Alumni_Name", "Father_Name", "Batch_Year", "Last_Class", "Service_Status", "Post_Held", "Organization", "Current_Location", "Phone", "Email", "School_Record_Ref", "Alumni_Message", "Is_Verified", "Verified_By", "Submitted_Date"],
    Enquiries: ["Enquiry_ID", "Submitted_At", "Full_Name", "Role", "Phone", "Email", "Class_Info", "Topic", "Message", "Status", "Admin_Notes"],
    Website_Settings: ["Setting_Key", "Setting_Value"],
    Admin_Users: ["Admin_ID", "Admin_Name", "Username", "Role", "Is_Active", "Created_Date", "Last_Login"],
    Activity_Log: ["Log_ID", "Admin_ID", "Action", "Module", "Record_ID", "Timestamp", "Status"]
  };

  Object.keys(schemas).forEach(function (name) {
    const cols = schemas[name];
    let sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      sheet.getRange(1, 1, 1, cols.length).setValues([cols]);
      sheet.setFrozenRows(1);
    } else if (sheet.getLastColumn() === 0 || !String(sheet.getRange(1, 1).getValue() || "").trim()) {
      sheet.getRange(1, 1, 1, cols.length).setValues([cols]);
      sheet.setFrozenRows(1);
    } else {
      cols.forEach(function (c) { ensureSheetColumn(name, c); });
    }
  });
  if (typeof ensureStudentsMarksSheet === "function") {
    ensureStudentsMarksSheet();
  }
  return "All CMS sheets verified successfully.";
}

function upsertSheetRowById(sheetName, idColumn, recordObj, idPrefix) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = getCmsSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error("Worksheet not found: " + sheetName);

    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(function (h) { return String(h).trim(); });
    const idColIndex = headers.indexOf(idColumn);
    if (idColIndex === -1) throw new Error("Missing ID column: " + idColumn);

    let recordId = String(recordObj[idColumn] || "").trim();
    let targetRowIndex = -1;

    if (recordId) {
      for (let r = 1; r < data.length; r++) {
        if (String(data[r][idColIndex]).trim() === recordId) {
          targetRowIndex = r + 1;
          break;
        }
      }
    } else {
      recordId = generateUniqueId(idPrefix);
      recordObj[idColumn] = recordId;
    }

    const rowValues = headers.map(function (h) {
      return recordObj[h] !== undefined ? recordObj[h] : "";
    });

    if (targetRowIndex > 0) {
      sheet.getRange(targetRowIndex, 1, 1, headers.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }
    return recordId;
  } finally {
    lock.releaseLock();
  }
}

function deleteSheetRowById(sheetName, idColumn, targetId) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = getCmsSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error("Worksheet not found: " + sheetName);
    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(function (h) { return String(h).trim(); });
    const idColIndex = headers.indexOf(idColumn);
    for (let r = 1; r < data.length; r++) {
      if (String(data[r][idColIndex]).trim() === String(targetId).trim()) {
        sheet.deleteRow(r + 1);
        return true;
      }
    }
    return false;
  } finally {
    lock.releaseLock();
  }
}

function appendActivityLog(adminId, action, moduleName, recordId, status) {
  try {
    const ss = getCmsSpreadsheet();
    const sheet = ss.getSheetByName("Activity_Log");
    if (!sheet) return;
    const logId = generateUniqueId("LOG");
    const ts = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
    sheet.appendRow([logId, adminId || "SYSTEM", action, moduleName, recordId || "", ts, status]);
  } catch (e) {}
}

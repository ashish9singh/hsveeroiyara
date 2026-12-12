/**
 * ============================================================================
 * Utilities, Locking, ID Generation & JSON Responses (Utilities.gs)
 * ============================================================================
 */
const SPREADSHEET_ID = "1kgWPMbv5sD4oFM8LK4xKIDx609J52gOiSTyJSxbIQtA";
const LEGACY_APAAR_SPREADSHEET_ID = "1cjcqNGr7nDOP29VLc8EacRBaQx1o3ve60xZVJCMVt1M";

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getCmsSpreadsheet() {
  if (!SPREADSHEET_ID || SPREADSHEET_ID.indexOf("REPLACE_WITH") === 0) {
    return SpreadsheetApp.getActiveSpreadsheet();
  }
  return SpreadsheetApp.openById(SPREADSHEET_ID);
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
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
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
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h).trim();
  });
  if (headers.indexOf(columnName) === -1) {
    sheet.getRange(1, lastCol + 1).setValue(columnName);
  }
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

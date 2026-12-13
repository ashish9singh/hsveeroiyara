/**
 * ============================================================================
 * Digital Marksheet / Students_Marks Operations (Marks.gs)
 * ============================================================================
 * Manages the Students_Marks tab in Google Sheets:
 * - Auto-creates the Students_Marks tab with headers if missing
 * - Server-side public lookup (Name + 4-digit PIN, never exposes full sheet)
 * - Bulk Excel sync upsert + single-record upsert & delete with LockService
 */
const STUDENTS_MARKS_HEADERS = [
  "Result_ID",
  "Academic_Year",
  "Exam_Name",
  "Student_Name_English",
  "Student_Name_Hindi",
  "Verification_Code",
  "Roll_No",
  "Class",
  "Section",
  "Stream",
  "Father_Name_Hindi",
  "DOB",
  "ESK_ID",
  "PEN_Number",
  "Hindi",
  "Sanskrit",
  "Maths",
  "Social_Science",
  "Science",
  "English",
  "Is_Published",
  "Comp_English",
  "Elective_1_Subject",
  "Elective_1_Theory",
  "Elective_1_Practical",
  "Elective_2_Subject",
  "Elective_2_Theory",
  "Elective_2_Practical",
  "Elective_3_Subject",
  "Elective_3_Theory",
  "Elective_3_Practical",
  "Additional_Subject",
  "Additional_Theory",
  "Additional_Practical",
  "Subject_Details"
];

function sanitizeGasCellText(value) {
  let str = String(value === undefined || value === null ? "" : value).trim();
  while (str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    str = str.slice(1).trim();
  }
  return str;
}

function ensureStudentsMarksSheet() {
  const ss = getCmsSpreadsheet();
  let sheet = ss.getSheetByName("Students_Marks");
  if (!sheet) {
    sheet = ss.insertSheet("Students_Marks");
    sheet.getRange(1, 1, 1, STUDENTS_MARKS_HEADERS.length).setValues([STUDENTS_MARKS_HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }

  // Auto-append any missing Class 11-12 columns to Row 1 without touching existing rows
  const lastCol = Math.max(sheet.getLastColumn(), 1);
  const existingHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(function (h) {
    return String(h || "").trim();
  });
  const missing = STUDENTS_MARKS_HEADERS.filter(function (h) {
    return existingHeaders.indexOf(h) === -1;
  });
  if (missing.length > 0) {
    sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
  }
  return sheet;
}

function normalizeGasMarkRecord(raw) {
  const nameEn = sanitizeGasCellText(raw.Student_Name_English).toUpperCase();
  const pinDigits = String(raw.Verification_Code || "").replace(/\D/g, "");
  const pin = pinDigits.length >= 4 ? pinDigits.slice(-4) : pinDigits;
  if (!nameEn || pin.length !== 4) {
    throw new Error("Student_Name_English और 4-अंकीय Verification_Code अनिवार्य हैं।");
  }

  const clsRaw = sanitizeGasCellText(raw.Class).toUpperCase().replace(/^CLASS\s*/i, "");
  const cls = clsRaw === "9" ? "IX" : clsRaw === "10" ? "X" : clsRaw === "11" ? "XI" : clsRaw === "12" ? "XII" : (clsRaw || "IX");
  const isSenior = cls === "XI" || cls === "XII";
  const stream = isSenior ? (sanitizeGasCellText(raw.Stream) || "Science") : "General";

  function clampMark(v, maxVal) {
    const cap = maxVal || 100;
    if (v === undefined || v === null || String(v).trim() === "") return 0;
    const n = Number(v);
    if (!isFinite(n) || n < 0 || n > cap) return 0;
    return Math.round(n * 100) / 100;
  }

  function optionalMark(v, maxVal) {
    if (v === undefined || v === null || String(v).trim() === "") return "";
    return clampMark(v, maxVal);
  }

  // Safely store Subject_Details JSON string without stripping leading '{'
  const rawDetails = raw.Subject_Details !== undefined && raw.Subject_Details !== null
    ? String(raw.Subject_Details).trim()
    : "";
  const safeDetails = rawDetails && rawDetails.charAt(0) === "{" ? rawDetails.slice(0, 4000) : "";

  return {
    Result_ID: sanitizeGasCellText(raw.Result_ID),
    Academic_Year: sanitizeGasCellText(raw.Academic_Year) || "2026-27",
    Exam_Name: sanitizeGasCellText(raw.Exam_Name) || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
    Student_Name_English: nameEn,
    Student_Name_Hindi: sanitizeGasCellText(raw.Student_Name_Hindi) || nameEn,
    Verification_Code: pin,
    Roll_No: sanitizeGasCellText(raw.Roll_No) || "—",
    Class: cls,
    Section: sanitizeGasCellText(raw.Section) || "A",
    Stream: stream,
    Father_Name_Hindi: sanitizeGasCellText(raw.Father_Name_Hindi) || "—",
    DOB: sanitizeGasCellText(raw.DOB) || "—",
    ESK_ID: sanitizeGasCellText(raw.ESK_ID) || "—",
    PEN_Number: sanitizeGasCellText(raw.PEN_Number) || "—",
    Hindi: clampMark(raw.Hindi, 100),
    Sanskrit: clampMark(raw.Sanskrit, 100),
    Maths: clampMark(raw.Maths, 100),
    Social_Science: clampMark(raw.Social_Science, 100),
    Science: clampMark(raw.Science, 100),
    English: clampMark(raw.English, 100),
    Is_Published: raw.Is_Published !== false && String(raw.Is_Published).toUpperCase() !== "FALSE",
    Comp_English: isSenior ? optionalMark(raw.Comp_English !== undefined ? raw.Comp_English : raw.Sanskrit, 100) : "",
    Elective_1_Subject: isSenior ? sanitizeGasCellText(raw.Elective_1_Subject) : "",
    Elective_1_Theory: isSenior ? optionalMark(raw.Elective_1_Theory, 100) : "",
    Elective_1_Practical: isSenior ? optionalMark(raw.Elective_1_Practical, 30) : "",
    Elective_2_Subject: isSenior ? sanitizeGasCellText(raw.Elective_2_Subject) : "",
    Elective_2_Theory: isSenior ? optionalMark(raw.Elective_2_Theory, 100) : "",
    Elective_2_Practical: isSenior ? optionalMark(raw.Elective_2_Practical, 30) : "",
    Elective_3_Subject: isSenior ? sanitizeGasCellText(raw.Elective_3_Subject) : "",
    Elective_3_Theory: isSenior ? optionalMark(raw.Elective_3_Theory, 100) : "",
    Elective_3_Practical: isSenior ? optionalMark(raw.Elective_3_Practical, 30) : "",
    Additional_Subject: isSenior ? sanitizeGasCellText(raw.Additional_Subject) : "",
    Additional_Theory: isSenior ? optionalMark(raw.Additional_Theory, 100) : "",
    Additional_Practical: isSenior ? optionalMark(raw.Additional_Practical, 30) : "",
    Subject_Details: isSenior ? safeDetails : ""
  };
}

function handleServerResultLookup(studentName, verificationCode) {
  const cleanName = sanitizeGasCellText(studentName).toUpperCase();
  const cleanPin = String(verificationCode || "").replace(/\D/g, "").slice(-4);
  if (!cleanName || cleanPin.length !== 4) {
    return jsonResponse({ ok: false, error: "कृपया छात्र का नाम एवं 4-अंकीय सत्यापन पिन दर्ज करें।" });
  }

  const rows = getSheetObjects("Students_Marks");
  let matched = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const isPub = r.Is_Published !== false && String(r.Is_Published).toUpperCase() !== "FALSE";
    if (!isPub) continue;
    const rowName = String(r.Student_Name_English || "").trim().toUpperCase();
    const rowPin = String(r.Verification_Code || "").replace(/\D/g, "").slice(-4);
    if (rowName === cleanName && rowPin === cleanPin) {
      matched = r;
      break;
    }
  }

  appendActivityLog("PUBLIC_PORTAL", "RESULT_LOOKUP", "Students_Marks", cleanName + "_" + cleanPin, matched ? "MATCHED" : "NOT_FOUND");
  if (!matched) {
    return jsonResponse({ ok: false, error: "कोई मिलान परिणाम नहीं मिला।" });
  }
  return jsonResponse({ ok: true, record: matched });
}

function handleBulkUpsertStudentMarks(session, records) {
  if (!Array.isArray(records) || records.length === 0) {
    throw new Error("सिंक करने के लिए कम से कम एक छात्र रिकॉर्ड आवश्यक है।");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = ensureStudentsMarksSheet();
    const data = sheet.getDataRange().getValues();
    const headers = data[0].map(function (h) { return String(h).trim(); });
    const idIdx = headers.indexOf("Result_ID");
    const nameIdx = headers.indexOf("Student_Name_English");
    const pinIdx = headers.indexOf("Verification_Code");

    const idToRow = {};
    const keyToRow = {};
    for (let r = 1; r < data.length; r++) {
      const rid = idIdx >= 0 ? String(data[r][idIdx] || "").trim() : "";
      const rn = nameIdx >= 0 ? String(data[r][nameIdx] || "").trim().toUpperCase() : "";
      const rp = pinIdx >= 0 ? String(data[r][pinIdx] || "").replace(/\D/g, "").slice(-4) : "";
      if (rid) idToRow[rid] = r + 1;
      if (rn && rp) keyToRow[rn + "|" + rp] = r + 1;
    }

    const rowsToAppend = [];
    let syncedCount = 0;

    for (let i = 0; i < records.length; i++) {
      const rec = normalizeGasMarkRecord(records[i]);
      const matchKey = rec.Student_Name_English + "|" + rec.Verification_Code;
      const existingRow = (rec.Result_ID && idToRow[rec.Result_ID]) || keyToRow[matchKey] || -1;

      if (!rec.Result_ID) {
        rec.Result_ID = existingRow > 0 && idIdx >= 0
          ? String(data[existingRow - 1][idIdx] || generateUniqueId("MRK"))
          : generateUniqueId("MRK") + "-" + i;
      }

      const rowValues = headers.map(function (h) {
        return rec[h] !== undefined ? rec[h] : "";
      });

      if (existingRow > 0) {
        sheet.getRange(existingRow, 1, 1, headers.length).setValues([rowValues]);
      } else {
        rowsToAppend.push(rowValues);
      }
      syncedCount++;
    }

    if (rowsToAppend.length > 0) {
      const startRow = sheet.getLastRow() + 1;
      sheet.getRange(startRow, 1, rowsToAppend.length, headers.length).setValues(rowsToAppend);
    }

    appendActivityLog(session.adminId, "BULK_SYNC_MARKS", "Students_Marks", "COUNT:" + syncedCount, "SUCCESS");
    return jsonResponse({ ok: true, syncedCount: syncedCount });
  } finally {
    lock.releaseLock();
  }
}

function handleUpsertStudentMark(session, record) {
  const normalized = normalizeGasMarkRecord(record || {});
  ensureStudentsMarksSheet();
  const id = upsertSheetRowById("Students_Marks", "Result_ID", normalized, "MRK");
  appendActivityLog(session.adminId, "UPSERT_STUDENT_MARK", "Students_Marks", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteStudentMark(session, resultId) {
  if (!resultId) throw new Error("Result_ID आवश्यक है।");
  deleteSheetRowById("Students_Marks", "Result_ID", resultId);
  appendActivityLog(session.adminId, "DELETE_STUDENT_MARK", "Students_Marks", resultId, "SUCCESS");
  return jsonResponse({ ok: true });
}

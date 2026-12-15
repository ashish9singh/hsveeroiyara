/**
 * ============================================================================
 * Alumni Corner Operations (Alumni.gs)
 * ============================================================================
 * Manages public alumni self-registration (stored as Pending verification),
 * verified public directory feed, and Admin verification/add/edit/delete.
 */
const ALUMNI_SHEET_NAME = "Alumni";
const ALUMNI_HEADERS = [
  "Alumni_ID",
  "Alumni_Name",
  "Father_Name",
  "Batch_Year",
  "Last_Class",
  "Service_Status",
  "Post_Held",
  "Organization",
  "Current_Location",
  "Phone",
  "Email",
  "School_Record_Ref",
  "Alumni_Message",
  "Is_Verified",
  "Submitted_At"
];

function ensureAlumniSheet() {
  const ss = getCmsSpreadsheet();
  let sheet = ss.getSheetByName(ALUMNI_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ALUMNI_SHEET_NAME);
    sheet.getRange(1, 1, 1, ALUMNI_HEADERS.length).setValues([ALUMNI_HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  ALUMNI_HEADERS.forEach(function (col) {
    ensureSheetColumn(ALUMNI_SHEET_NAME, col);
  });
  return sheet;
}

function getPublicAlumni() {
  const ss = getCmsSpreadsheet();
  if (!ss.getSheetByName(ALUMNI_SHEET_NAME)) return [];
  return getSheetObjects(ALUMNI_SHEET_NAME)
    .filter(function (a) {
      return a.Is_Verified === true || String(a.Is_Verified).toUpperCase() === "TRUE";
    })
    .map(function (a) {
      // Strip private phone & email from public bundle for alumni privacy
      return {
        Alumni_ID: a.Alumni_ID || "",
        Alumni_Name: a.Alumni_Name || "",
        Batch_Year: a.Batch_Year || "",
        Last_Class: a.Last_Class || "",
        Service_Status: a.Service_Status || "",
        Post_Held: a.Post_Held || "",
        Organization: a.Organization || "",
        Current_Location: a.Current_Location || "",
        Alumni_Message: a.Alumni_Message || "",
        Is_Verified: true
      };
    });
}

function getAllAlumniForAdmin() {
  const ss = getCmsSpreadsheet();
  if (!ss.getSheetByName(ALUMNI_SHEET_NAME)) return [];
  return getSheetObjects(ALUMNI_SHEET_NAME).reverse();
}

function handleSubmitAlumni(record) {
  if (!record || typeof record !== "object") {
    throw new Error("पूर्ववर्ती छात्र विवरण रिक्त है।");
  }
  const name = String(record.Alumni_Name || "").trim();
  const father = String(record.Father_Name || "").trim();
  const batch = String(record.Batch_Year || "").trim();
  const post = String(record.Post_Held || "").trim();
  const phone = String(record.Phone || "").replace(/\D/g, "").slice(-10);

  if (!name || !father || !batch || !post) {
    throw new Error("नाम, पिता का नाम, उत्तीर्ण बैच वर्ष एवं पद अनिवार्य हैं।");
  }
  const batchNum = Number(batch);
  if (!Number.isFinite(batchNum) || batchNum < 1942 || batchNum > 2030) {
    throw new Error("कृपया मान्य उत्तीर्ण बैच वर्ष (1942–2030) दर्ज करें।");
  }
  if (phone.length < 10) {
    throw new Error("कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।");
  }

  ensureAlumniSheet();
  const cleanRecord = {
    Alumni_ID: "",
    Alumni_Name: name.slice(0, 120),
    Father_Name: father.slice(0, 120),
    Batch_Year: String(batchNum),
    Last_Class: String(record.Last_Class || "कक्षा 10वीं (Matric)").trim().slice(0, 80),
    Service_Status: String(record.Service_Status || "Currently Serving").trim().slice(0, 80),
    Post_Held: post.slice(0, 140),
    Organization: String(record.Organization || "").trim().slice(0, 140),
    Current_Location: String(record.Current_Location || "").trim().slice(0, 120),
    Phone: phone,
    Email: String(record.Email || "").trim().slice(0, 120),
    School_Record_Ref: String(record.School_Record_Ref || "").trim().slice(0, 80),
    Alumni_Message: String(record.Alumni_Message || "").trim().slice(0, 240),
    Is_Verified: false,
    Submitted_At: Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm")
  };

  const id = upsertSheetRowById(ALUMNI_SHEET_NAME, "Alumni_ID", cleanRecord, "ALM");
  appendActivityLog("PUBLIC_PORTAL", "SUBMIT_ALUMNI", ALUMNI_SHEET_NAME, id, "PENDING_VERIFICATION");
  return jsonResponse({ ok: true, id: id });
}

function handleUpsertAlumni(session, record) {
  if (!record || !String(record.Alumni_Name || "").trim()) {
    throw new Error("पूर्ववर्ती छात्र का नाम अनिवार्य है।");
  }
  ensureAlumniSheet();
  const cleanRecord = {
    Alumni_ID: String(record.Alumni_ID || "").trim(),
    Alumni_Name: String(record.Alumni_Name || "").trim().slice(0, 120),
    Father_Name: String(record.Father_Name || "").trim().slice(0, 120),
    Batch_Year: String(record.Batch_Year || "").trim().slice(0, 10),
    Last_Class: String(record.Last_Class || "कक्षा 10वीं (Matric)").trim().slice(0, 80),
    Service_Status: String(record.Service_Status || "Currently Serving").trim().slice(0, 80),
    Post_Held: String(record.Post_Held || "").trim().slice(0, 140),
    Organization: String(record.Organization || "").trim().slice(0, 140),
    Current_Location: String(record.Current_Location || "").trim().slice(0, 120),
    Phone: String(record.Phone || "").trim().slice(0, 20),
    Email: String(record.Email || "").trim().slice(0, 120),
    School_Record_Ref: String(record.School_Record_Ref || "").trim().slice(0, 80),
    Alumni_Message: String(record.Alumni_Message || "").trim().slice(0, 240),
    Is_Verified: record.Is_Verified === true || String(record.Is_Verified).toUpperCase() === "TRUE",
    Submitted_At: String(record.Submitted_At || Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm")).trim()
  };

  const id = upsertSheetRowById(ALUMNI_SHEET_NAME, "Alumni_ID", cleanRecord, "ALM");
  appendActivityLog(session.adminId, "UPSERT_ALUMNI", ALUMNI_SHEET_NAME, id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleVerifyAlumni(session, alumniId, isVerified) {
  if (!alumniId) throw new Error("Alumni_ID अनिवार्य है।");
  ensureAlumniSheet();
  const rows = getSheetObjects(ALUMNI_SHEET_NAME);
  const target = rows.find(function (r) { return String(r.Alumni_ID) === String(alumniId); });
  if (!target) throw new Error("पूर्ववर्ती छात्र अभिलेख नहीं मिला।");
  target.Is_Verified = Boolean(isVerified);
  upsertSheetRowById(ALUMNI_SHEET_NAME, "Alumni_ID", target, "ALM");
  appendActivityLog(session.adminId, isVerified ? "VERIFY_ALUMNI" : "UNVERIFY_ALUMNI", ALUMNI_SHEET_NAME, alumniId, "SUCCESS");
  return jsonResponse({ ok: true });
}

function handleDeleteAlumni(session, alumniId) {
  if (!alumniId) throw new Error("Alumni_ID अनिवार्य है।");
  ensureAlumniSheet();
  deleteSheetRowById(ALUMNI_SHEET_NAME, "Alumni_ID", alumniId);
  appendActivityLog(session.adminId, "DELETE_ALUMNI", ALUMNI_SHEET_NAME, alumniId, "SUCCESS");
  return jsonResponse({ ok: true });
}

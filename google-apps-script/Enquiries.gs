/**
 * ============================================================================
 * Public Help & Enquiry Dialog Form Handler (Enquiries.gs)
 * ============================================================================
 * Auto-creates the "Enquiries" worksheet in the school CMS spreadsheet,
 * validates & sanitizes public submissions (blocking spreadsheet formula
 * injection and bot honeypot spam), and supports Admin review/status updates.
 */
const ENQUIRIES_SHEET_NAME = "Enquiries";
const ENQUIRIES_HEADERS = [
  "Enquiry_ID",
  "Submitted_At",
  "Full_Name",
  "Role",
  "Phone",
  "Email",
  "Class_Info",
  "Topic",
  "Message",
  "Status",
  "Admin_Notes"
];

function ensureEnquiriesSheet() {
  const ss = getCmsSpreadsheet();
  let sheet = ss.getSheetByName(ENQUIRIES_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(ENQUIRIES_SHEET_NAME);
    sheet.getRange(1, 1, 1, ENQUIRIES_HEADERS.length).setValues([ENQUIRIES_HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  if (sheet.getLastColumn() === 0 || !String(sheet.getRange(1, 1).getValue() || "").trim()) {
    sheet.getRange(1, 1, 1, ENQUIRIES_HEADERS.length).setValues([ENQUIRIES_HEADERS]);
    sheet.setFrozenRows(1);
    return sheet;
  }
  ENQUIRIES_HEADERS.forEach(function (col) {
    ensureSheetColumn(ENQUIRIES_SHEET_NAME, col);
  });
  return sheet;
}

// Neutralizes spreadsheet formula injection prefixes (=, +, -, @, tab, cr)
function sanitizeEnquiryCell(val, maxLen) {
  let str = String(val === undefined || val === null ? "" : val).trim();
  while (str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    str = str.slice(1).trim();
  }
  return maxLen ? str.slice(0, maxLen) : str;
}

function getAllEnquiriesForAdmin() {
  const ss = getCmsSpreadsheet();
  if (!ss.getSheetByName(ENQUIRIES_SHEET_NAME)) return [];
  return getSheetObjects(ENQUIRIES_SHEET_NAME).reverse();
}

function handleSubmitEnquiry(record) {
  if (!record || typeof record !== "object") {
    throw new Error("पूछताछ विवरण रिक्त है।");
  }
  // Anti-spam honeypot: silently accept & discard bot submissions
  if (String(record._hp || record.website || "").trim()) {
    return jsonResponse({ ok: true, id: "ENQ-FILTERED" });
  }

  const fullName = sanitizeEnquiryCell(record.Full_Name || record.name, 100);
  const role = sanitizeEnquiryCell(record.Role || record.role || "अभिभावक (Parent/Guardian)", 60);
  const phone = String(record.Phone || record.phone || "").replace(/\D/g, "").slice(-10);
  const email = sanitizeEnquiryCell(record.Email || record.email, 120);
  const classInfo = sanitizeEnquiryCell(record.Class_Info || record.classInfo || "लागू नहीं", 60);
  const topic = sanitizeEnquiryCell(record.Topic || record.topic, 100);
  const message = sanitizeEnquiryCell(record.Message || record.message, 500);

  if (!fullName || !topic || !message) {
    throw new Error("कृपया पूरा नाम, पूछताछ का विषय एवं अपना प्रश्न दर्ज करें।");
  }
  if (phone.length < 10) {
    throw new Error("कृपया मान्य 10-अंकीय मोबाइल / व्हाट्सएप नंबर दर्ज करें।");
  }

  ensureEnquiriesSheet();
  const nowStr = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
  const newRecord = {
    Enquiry_ID: "",
    Submitted_At: nowStr,
    Full_Name: fullName,
    Role: role,
    Phone: phone,
    Email: email,
    Class_Info: classInfo,
    Topic: topic,
    Message: message,
    Status: "New",
    Admin_Notes: ""
  };

  const id = upsertSheetRowById(ENQUIRIES_SHEET_NAME, "Enquiry_ID", newRecord, "ENQ");
  appendActivityLog("PUBLIC_PORTAL", "SUBMIT_ENQUIRY", ENQUIRIES_SHEET_NAME, id, "NEW");
  return jsonResponse({ ok: true, id: id, submittedAt: nowStr });
}

function handleUpdateEnquiryStatus(session, enquiryId, status, adminNotes) {
  if (!enquiryId) throw new Error("Enquiry_ID अनिवार्य है।");
  ensureEnquiriesSheet();
  const rows = getSheetObjects(ENQUIRIES_SHEET_NAME);
  const target = rows.find(function (r) { return String(r.Enquiry_ID) === String(enquiryId); });
  if (!target) throw new Error("पूछताछ अभिलेख नहीं मिला।");

  target.Status = sanitizeEnquiryCell(status || target.Status || "Reviewed", 40);
  if (adminNotes !== undefined) {
    target.Admin_Notes = sanitizeEnquiryCell(adminNotes, 300);
  }
  upsertSheetRowById(ENQUIRIES_SHEET_NAME, "Enquiry_ID", target, "ENQ");
  appendActivityLog(session.adminId, "UPDATE_ENQUIRY", ENQUIRIES_SHEET_NAME, enquiryId, target.Status);
  return jsonResponse({ ok: true });
}

function handleDeleteEnquiry(session, enquiryId) {
  if (!enquiryId) throw new Error("Enquiry_ID अनिवार्य है।");
  ensureEnquiriesSheet();
  deleteSheetRowById(ENQUIRIES_SHEET_NAME, "Enquiry_ID", enquiryId);
  appendActivityLog(session.adminId, "DELETE_ENQUIRY", ENQUIRIES_SHEET_NAME, enquiryId, "SUCCESS");
  return jsonResponse({ ok: true });
}

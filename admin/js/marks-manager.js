/**
 * ============================================================================
 * Digital Marksheet / Students_Marks Management Module (admin/js/marks-manager.js)
 * ============================================================================
 * 100% works on BOTH GitHub Pages static hosting AND Express server:
 * - Client-side Excel (.xlsx) & CSV template generation (no 404 server errors)
 * - Client-side Excel (.xlsx) & CSV parsing + validation via SheetJS (XLSX)
 * - Direct bulk sync & single-record CRUD to Google Sheets (Students_Marks tab)
 *   with silent local backend mirror when Express is running.
 */
let adminMarksCache = [];
let pendingExcelMarksRows = [];
let adminMarksCanWrite = false;
let adminMarksCanDelete = false;

const MARKS_TEMPLATE_HEADERS = [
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
  "Is_Published"
];

const MARKS_COLUMN_WIDTHS = [
  15, 14, 34, 24, 22, 18, 10, 10, 10, 13, 24, 14, 16, 16, 10, 10, 10, 15, 10, 10, 13
];

const MARKS_HEADER_ALIASES = {
  resultid: "Result_ID",
  academicyear: "Academic_Year",
  session: "Academic_Year",
  examname: "Exam_Name",
  exam: "Exam_Name",
  studentnameenglish: "Student_Name_English",
  nameenglish: "Student_Name_English",
  studentname: "Student_Name_English",
  studentnamehindi: "Student_Name_Hindi",
  namehindi: "Student_Name_Hindi",
  verificationcode: "Verification_Code",
  pin: "Verification_Code",
  verificationpin: "Verification_Code",
  aadhaarlast4: "Verification_Code",
  rollno: "Roll_No",
  roll: "Roll_No",
  class: "Class",
  section: "Section",
  stream: "Stream",
  fathernamehindi: "Father_Name_Hindi",
  fathername: "Father_Name_Hindi",
  dob: "DOB",
  dateofbirth: "DOB",
  eskid: "ESK_ID",
  eshikshakoshid: "ESK_ID",
  pennumber: "PEN_Number",
  pen: "PEN_Number",
  hindi: "Hindi",
  sanskrit: "Sanskrit",
  maths: "Maths",
  math: "Maths",
  mathematics: "Maths",
  socialscience: "Social_Science",
  sst: "Social_Science",
  science: "Science",
  english: "English",
  ispublished: "Is_Published",
  published: "Is_Published"
};

function handleMarkClassChange() {
  const clsEl = document.getElementById("markClassInput");
  const streamEl = document.getElementById("markStreamInput");
  if (!clsEl || !streamEl) return;

  const isSenior = clsEl.value === "XI" || clsEl.value === "XII";
  const generalOpt = streamEl.querySelector('option[value="General"]');

  if (!isSenior) {
    if (generalOpt) generalOpt.disabled = false;
    streamEl.value = "General";
    streamEl.disabled = true;
  } else {
    streamEl.disabled = false;
    if (generalOpt) generalOpt.disabled = true;
    if (streamEl.value === "General" || !streamEl.value) {
      streamEl.value = "Science";
    }
  }
}

function getAdminAuthHeaders() {
  const session = getStoredAdminSession();
  return {
    "Content-Type": "application/json",
    Authorization: session && session.token ? `Bearer ${session.token}` : ""
  };
}

function triggerClientBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates and downloads a formatted Excel (.xlsx) template completely in the
 * browser so it works seamlessly on GitHub Pages, offline, and Express.
 */
function downloadMarksExcelTemplate() {
  clearAdminErrorBanner();
  try {
    if (typeof window.XLSX !== "undefined" && window.XLSX.utils) {
      const wb = window.XLSX.utils.book_new();
      const wsMarks = window.XLSX.utils.aoa_to_sheet([MARKS_TEMPLATE_HEADERS]);
      wsMarks["!cols"] = MARKS_COLUMN_WIDTHS.map((wch) => ({ wch }));
      window.XLSX.utils.book_append_sheet(wb, wsMarks, "Students_Marks");

      const guideRows = [
        ["Field / Column", "Instructions (Hindi / English)"],
        ["Result_ID", "अद्वितीय ID (जैसे MRK-01, MRK-02)। खाली छोड़ने पर सिस्टम स्वतः नया ID बना देगा।"],
        ["Academic_Year", "शैक्षणिक सत्र (जैसे 2026-27)।"],
        ["Exam_Name", "परीक्षा का नाम (जैसे प्रथम त्रैमासिक परीक्षा प्रगति पत्र)।"],
        ["Student_Name_English", "अनिवार्य — छात्र का पूरा नाम अंग्रेजी CAPITAL अक्षरों में लिखें।"],
        ["Student_Name_Hindi", "छात्र का नाम हिन्दी में लिखें।"],
        ["Verification_Code", "अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक लिखें।"],
        ["Class", "IX, X, XI या XII (अथवा 9, 10, 11, 12) लिखें।"],
        ["Section", "सेक्शन लिखें (जैसे A, B, Boys, Girls)।"],
        ["Stream", "कक्षा IX एवं X के लिए General लिखें; कक्षा XI एवं XII के लिए Science, Arts या Commerce लिखें।"],
        ["Subject Marks (IX-X)", "Hindi, Sanskrit, Maths, Social_Science, Science, English में 0 से 100 के बीच अंक भरें।"],
        ["Subject Marks (XI-XII)", "Hindi=हिन्दी, Sanskrit=अंग्रेजी, Maths=Physics/History/Accountancy, Social_Science=Chemistry/Pol.Sci/B.St, Science=Math-Bio/Geo-Eco/Ent-Eco, English=Additional (0-100)।"],
        ["Is_Published", "परिणाम ऑनलाइन दिखाने के लिए TRUE और छिपाने के लिए FALSE लिखें।"]
      ];
      const wsGuide = window.XLSX.utils.aoa_to_sheet(guideRows);
      wsGuide["!cols"] = [{ wch: 24 }, { wch: 82 }];
      window.XLSX.utils.book_append_sheet(wb, wsGuide, "Instructions");

      const arrayOut = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([arrayOut], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      triggerClientBlobDownload(blob, "Students_Marks_Template.xlsx");
      showAdminToast("Excel टेम्पलेट (Students_Marks_Template.xlsx) सफलतापूर्वक डाउनलोड हो गया!", "success");
      return;
    }

    // Fallback to CSV if CDN SheetJS script is unavailable offline
    downloadMarksCsvTemplate();
  } catch (err) {
    showAdminErrorBanner("Excel टेम्पलेट डाउनलोड करने में त्रुटि: " + (err.message || err));
  }
}

/**
 * Generates and downloads a UTF-8 BOM CSV template right in the browser.
 */
function downloadMarksCsvTemplate() {
  clearAdminErrorBanner();
  try {
    const csvContent = "\uFEFF" + MARKS_TEMPLATE_HEADERS.join(",") + "\r\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerClientBlobDownload(blob, "Students_Marks.csv");
    showAdminToast("CSV टेम्पलेट (Students_Marks.csv) सफलतापूर्वक डाउनलोड हो गया!", "success");
  } catch (err) {
    showAdminErrorBanner("CSV टेम्पलेट डाउनलोड करने में त्रुटि: " + (err.message || err));
  }
}

function sanitizeClientSpreadsheetText(raw, maxLen = 160) {
  let str = String(raw ?? "").trim();
  while (str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    str = str.slice(1).trim();
  }
  return str.slice(0, maxLen);
}

function normalizeClientClassValue(raw) {
  const s = String(raw ?? "").trim().toUpperCase().replace(/^CLASS\s*/i, "");
  if (s === "9" || s === "IX" || s === "9TH") return "IX";
  if (s === "10" || s === "X" || s === "10TH") return "X";
  if (s === "11" || s === "XI" || s === "11TH") return "XI";
  if (s === "12" || s === "XII" || s === "12TH") return "XII";
  return s || "IX";
}

function normalizeClientStreamValue(classCode, rawStream) {
  if (classCode === "IX" || classCode === "X") return "General";
  const s = String(rawStream ?? "").trim().toUpperCase();
  if (s.includes("SCI") || s === "I.SC" || s === "ISC") return "Science";
  if (s.includes("ART") || s === "I.A" || s === "IA") return "Arts";
  if (s.includes("COM") || s === "I.COM" || s === "ICOM") return "Commerce";
  return "Science";
}

function parseClientMarkNumber(raw) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return 0;
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return Math.round(n * 100) / 100;
}

function parseClientCsvMatrix(csvText) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    rows.push(row);
  }
  return rows;
}

function validateClientMarkRow(rawObj, rowIndex) {
  const nameEn = sanitizeClientSpreadsheetText(rawObj.Student_Name_English, 100).toUpperCase();
  const pinDigits = String(rawObj.Verification_Code ?? "").replace(/\D/g, "");
  const pin = pinDigits.length >= 4 ? pinDigits.slice(-4) : pinDigits;

  if (!nameEn) {
    return { record: null, warning: `पंक्ति ${rowIndex}: Student_Name_English खाली है (छोड़ दी गई)।` };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): Verification_Code ठीक 4 अंकों का होना चाहिए (छोड़ दी गई)।` };
  }

  const subjectKeys = ["Hindi", "Sanskrit", "Maths", "Social_Science", "Science", "English"];
  const marks = {};
  for (const key of subjectKeys) {
    const parsed = parseClientMarkNumber(rawObj[key]);
    if (parsed === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): ${key} के अंक 0 से 100 के बीच होने चाहिए (छोड़ दी गई)।` };
    }
    marks[key] = parsed;
  }

  const cls = normalizeClientClassValue(rawObj.Class);
  const stream = normalizeClientStreamValue(cls, rawObj.Stream);
  const resultId = sanitizeClientSpreadsheetText(rawObj.Result_ID, 40) || `MRK-${Date.now().toString(36).toUpperCase()}-${rowIndex}`;

  return {
    record: {
      Result_ID: resultId,
      Academic_Year: sanitizeClientSpreadsheetText(rawObj.Academic_Year, 20) || "2026-27",
      Exam_Name: sanitizeClientSpreadsheetText(rawObj.Exam_Name, 120) || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
      Student_Name_English: nameEn,
      Student_Name_Hindi: sanitizeClientSpreadsheetText(rawObj.Student_Name_Hindi, 100) || nameEn,
      Verification_Code: pin,
      Roll_No: sanitizeClientSpreadsheetText(rawObj.Roll_No, 20) || "—",
      Class: cls,
      Section: sanitizeClientSpreadsheetText(rawObj.Section, 20) || "A",
      Stream: stream,
      Father_Name_Hindi: sanitizeClientSpreadsheetText(rawObj.Father_Name_Hindi, 100) || "—",
      DOB: sanitizeClientSpreadsheetText(rawObj.DOB, 30) || "—",
      ESK_ID: sanitizeClientSpreadsheetText(rawObj.ESK_ID, 40) || "—",
      PEN_Number: sanitizeClientSpreadsheetText(rawObj.PEN_Number, 40) || "—",
      ...marks,
      Is_Published: isTruthyFlag(rawObj.Is_Published, true)
    },
    warning: null
  };
}

function parseMarksMatrix(rawMatrix) {
  if (!Array.isArray(rawMatrix) || rawMatrix.length < 2) {
    throw new Error("फ़ाइल में हेडर पंक्ति के बाद कोई छात्र डेटा नहीं मिला।");
  }

  const headers = rawMatrix[0].map((h) => {
    const norm = String(h || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    return MARKS_HEADER_ALIASES[norm] || String(h || "").trim();
  });

  if (!headers.includes("Student_Name_English") || !headers.includes("Verification_Code")) {
    throw new Error("फ़ाइल के कॉलम सही नहीं हैं। कृपया ऊपर से डाउनलोड किए गए Students_Marks टेम्पलेट का उपयोग करें।");
  }

  const validRows = [];
  const warnings = [];
  const maxRows = Math.min(rawMatrix.length, 2001);

  for (let r = 1; r < maxRows; r++) {
    const cells = rawMatrix[r];
    const isEmptyRow = !cells || cells.every((c) => String(c ?? "").trim() === "");
    if (isEmptyRow) continue;

    const rawObj = {};
    headers.forEach((h, idx) => {
      if (h) rawObj[h] = cells[idx];
    });

    const { record, warning } = validateClientMarkRow(rawObj, r + 1);
    if (warning) warnings.push(warning);
    if (record) validRows.push(record);
  }

  return { rows: validRows, warnings };
}

function clearMarksPreview() {
  pendingExcelMarksRows = [];
  const box = document.getElementById("marksPreviewBox");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const fileInput = document.getElementById("marksExcelFileInput");
  if (box) box.classList.add("hidden");
  if (syncBtn) syncBtn.disabled = true;
  if (fileInput) fileInput.value = "";
}

async function handleMarksExcelPreview() {
  const fileInput = document.getElementById("marksExcelFileInput");
  const previewBtn = document.getElementById("marksPreviewBtn");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const box = document.getElementById("marksPreviewBox");
  const summary = document.getElementById("marksPreviewSummary");
  const warnBox = document.getElementById("marksPreviewWarnings");
  const tbody = document.getElementById("marksPreviewTbody");

  clearAdminErrorBanner();
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) {
    showAdminErrorBanner("कृपया पहले भरी हुई Excel (.xlsx) या CSV फ़ाइल चुनें।");
    return;
  }

  const lowerName = String(file.name || "").toLowerCase();
  if (!lowerName.endsWith(".xlsx") && !lowerName.endsWith(".xls") && !lowerName.endsWith(".csv")) {
    showAdminErrorBanner("केवल .xlsx (Excel) या .csv फ़ाइलें ही समर्थित हैं।");
    return;
  }

  if (previewBtn) {
    previewBtn.disabled = true;
    previewBtn.textContent = "जांच हो रही है...";
  }

  try {
    let rawMatrix = [];
    if (lowerName.endsWith(".csv")) {
      const text = (await file.text()).replace(/^\uFEFF/, "");
      rawMatrix = parseClientCsvMatrix(text);
    } else if (typeof window.XLSX !== "undefined") {
      const arrayBuf = await file.arrayBuffer();
      const workbook = window.XLSX.read(arrayBuf, { type: "array", cellDates: true });
      const sheetName = workbook.SheetNames.includes("Students_Marks")
        ? "Students_Marks"
        : workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      if (!sheet) {
        throw new Error("Excel फ़ाइल में कोई वर्कशीट नहीं मिली।");
      }
      rawMatrix = window.XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "" });
    } else {
      throw new Error("Excel पार्सर लोड नहीं हुआ है। कृपया पेज रीफ्रेश करें या .csv फ़ाइल अपलोड करें।");
    }

    const parsed = parseMarksMatrix(rawMatrix);
    pendingExcelMarksRows = parsed.rows;

    if (tbody) {
      tbody.innerHTML = "";
      pendingExcelMarksRows.slice(0, 100).forEach((r) => {
        const clsLabel = r.Class === "XI" || r.Class === "XII"
          ? `${r.Class} (${r.Stream || "Science"})`
          : `${r.Class} - ${r.Section || "A"}`;
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="px-2.5 py-1.5 font-extrabold">${escapeHtml(r.Student_Name_English)}</td>
          <td class="px-2.5 py-1.5 font-mono">${escapeHtml(r.Verification_Code)}</td>
          <td class="px-2.5 py-1.5">${escapeHtml(clsLabel)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Hindi)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Sanskrit)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Maths)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Social_Science)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Science)}</td>
          <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.English)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    if (summary) {
      summary.textContent = `✓ कुल ${pendingExcelMarksRows.length} मान्य छात्र रिकॉर्ड सिंक के लिए तैयार हैं।`;
    }

    if (warnBox) {
      const warns = Array.isArray(parsed.warnings) ? parsed.warnings : [];
      if (warns.length > 0) {
        warnBox.innerHTML = warns.slice(0, 8).map((w) => `<div>⚠ ${escapeHtml(w)}</div>`).join("");
        warnBox.classList.remove("hidden");
      } else {
        warnBox.classList.add("hidden");
      }
    }

    if (box) box.classList.remove("hidden");
    if (syncBtn) syncBtn.disabled = pendingExcelMarksRows.length === 0;
  } catch (err) {
    showAdminErrorBanner(err.message || "Excel फ़ाइल जांचने में त्रुटि हुई।");
  } finally {
    if (previewBtn) {
      previewBtn.disabled = false;
      previewBtn.innerHTML = '<i class="ph ph-magnifying-glass"></i><span>फ़ाइल जांचें (Preview)</span>';
    }
  }
}

async function syncParsedMarksToBackend() {
  if (!pendingExcelMarksRows.length) return;
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  clearAdminErrorBanner();

  if (syncBtn) {
    syncBtn.disabled = true;
    syncBtn.textContent = "सिंक हो रहा है...";
  }

  try {
    let syncedToGoogleSheet = false;

    // 1. Primary: Sync directly to Google Sheets Students_Marks tab via Apps Script
    try {
      await adminApiRequest({
        action: "bulkUpsertStudentMarks",
        records: pendingExcelMarksRows
      });
      syncedToGoogleSheet = true;
    } catch (gasErr) {
      const msg = String(gasErr.message || "");
      if (!msg.includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    // 2. Optional mirror: Sync to local Express store if running locally (ignore on GitHub Pages)
    let syncedToLocal = false;
    try {
      const localResp = await fetch("/api/marks/bulk", {
        method: "POST",
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({ records: pendingExcelMarksRows })
      });
      if (localResp.ok) {
        const localJson = await localResp.json().catch(() => ({}));
        if (localJson && localJson.ok) syncedToLocal = true;
      }
    } catch (e) {}

    if (!syncedToGoogleSheet && !syncedToLocal) {
      throw new Error("Google Apps Script में Marks.gs व Code.gs रीडिप्लॉय करें ताकि Students_Marks टैब में डेटा सिंक हो सके।");
    }

    const count = pendingExcelMarksRows.length;
    clearMarksPreview();
    await loadAdminDashboardData();
    if (syncedToGoogleSheet) {
      showAdminToast(`${count} छात्रों का अंकपत्र डेटा Google Sheets (Students_Marks) में सिंक हो गया!`, "success");
    } else {
      showAdminToast(`${count} छात्रों का अंकपत्र डेटा लाइव पोर्टल में सिंक हो गया!`, "info");
    }
  } catch (err) {
    showAdminErrorBanner("बल्क सिंक त्रुटि: " + (err.message || err));
  } finally {
    if (syncBtn) {
      syncBtn.disabled = pendingExcelMarksRows.length === 0;
      syncBtn.innerHTML = '<i class="ph ph-cloud-arrow-up"></i><span>सभी डेटा सिंक करें</span>';
    }
  }
}

function renderAdminMarksTable(records, canWrite, canDelete) {
  adminMarksCache = Array.isArray(records) ? records : [];
  adminMarksCanWrite = Boolean(canWrite);
  adminMarksCanDelete = Boolean(canDelete);
  filterAdminMarksTable();
}

function filterAdminMarksTable() {
  const tbody = document.getElementById("adminMarksTbody");
  const countBadge = document.getElementById("adminMarksCount");
  const q = (document.getElementById("adminMarksSearchInput")?.value || "").trim().toLowerCase();
  if (!tbody) return;

  const filtered = adminMarksCache.filter((r) => {
    if (!q) return true;
    return (
      String(r.Student_Name_English || "").toLowerCase().includes(q) ||
      String(r.Student_Name_Hindi || "").toLowerCase().includes(q) ||
      String(r.Roll_No || "").toLowerCase().includes(q) ||
      String(r.Class || "").toLowerCase().includes(q) ||
      String(r.Stream || "").toLowerCase().includes(q)
    );
  });

  if (countBadge) {
    countBadge.textContent = `${filtered.length} छात्र`;
  }

  tbody.innerHTML = "";
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-5 text-center t-text-muted">कोई छात्र अंकपत्र रिकॉर्ड उपलब्ध नहीं है। ऊपर से Excel फ़ाइल अपलोड करें या नया रिकॉर्ड जोड़ें।</td></tr>';
    return;
  }

  filtered.forEach((r) => {
    const total = Number(r.Hindi || 0) + Number(r.Sanskrit || 0) + Number(r.Maths || 0) + Number(r.Social_Science || 0) + Number(r.Science || 0);
    const isSenior = r.Class === "XI" || r.Class === "XII";
    const classBadge = isSenior
      ? `${r.Class} • ${r.Stream || "Science"} (${r.Section || "A"})`
      : `${r.Class} • सेक्शन ${r.Section || "A"}`;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2">
        <div class="font-extrabold">${escapeHtml(r.Student_Name_English || "")}</div>
        <div class="text-[11px] t-text-muted">${escapeHtml(r.Student_Name_Hindi || "")}</div>
      </td>
      <td class="px-3 py-2 font-mono font-bold">${escapeHtml(r.Verification_Code || "")}</td>
      <td class="px-3 py-2 text-xs">${escapeHtml(classBadge)}</td>
      <td class="px-3 py-2 text-center font-bold">${escapeHtml(r.Roll_No || "—")}</td>
      <td class="px-3 py-2 text-center font-extrabold text-emerald-600">${total} / 500</td>
      <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
    `;

    const actionCell = tr.lastElementChild;
    if (adminMarksCanWrite) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
      editBtn.textContent = "संपादित";
      editBtn.addEventListener("click", () => fillMarkEdit(r.Result_ID));
      actionCell.appendChild(editBtn);
    }
    if (adminMarksCanDelete) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
      delBtn.textContent = "हटाएं";
      delBtn.addEventListener("click", () => deleteMarkRecord(r.Result_ID, r.Student_Name_English));
      actionCell.appendChild(delBtn);
    }
    if (!adminMarksCanWrite && !adminMarksCanDelete) {
      actionCell.textContent = "—";
    }
    tbody.appendChild(tr);
  });
}

function fillMarkEdit(resultId) {
  const r = adminMarksCache.find((item) => String(item.Result_ID) === String(resultId));
  if (!r) return;
  document.getElementById("markEditId").value = r.Result_ID || "";
  document.getElementById("markNameEnInput").value = r.Student_Name_English || "";
  document.getElementById("markNameHiInput").value = r.Student_Name_Hindi || "";
  document.getElementById("markPinInput").value = r.Verification_Code || "";
  document.getElementById("markClassInput").value = r.Class || "IX";
  handleMarkClassChange();
  if (r.Class === "XI" || r.Class === "XII") {
    const streamEl = document.getElementById("markStreamInput");
    if (streamEl) streamEl.value = r.Stream || "Science";
  }
  document.getElementById("markSectionInput").value = r.Section || "A";
  document.getElementById("markRollInput").value = r.Roll_No || "";
  document.getElementById("markFatherInput").value = r.Father_Name_Hindi || "";
  document.getElementById("markDobInput").value = r.DOB || "";
  document.getElementById("markEskInput").value = r.ESK_ID || "";
  document.getElementById("markPenInput").value = r.PEN_Number || "";
  document.getElementById("markExamNameInput").value = r.Exam_Name || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र";
  document.getElementById("markHindiInput").value = r.Hindi ?? 0;
  document.getElementById("markSanskritInput").value = r.Sanskrit ?? 0;
  document.getElementById("markMathsInput").value = r.Maths ?? 0;
  document.getElementById("markSstInput").value = r.Social_Science ?? 0;
  document.getElementById("markScienceInput").value = r.Science ?? 0;
  document.getElementById("markEnglishInput").value = r.English ?? 0;
  const heading = document.getElementById("markFormHeading");
  if (heading) heading.textContent = `छात्र अंकपत्र संपादित करें (${r.Result_ID})`;
  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminMarkForm", true);
  document.getElementById("adminMarkForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetMarkForm() {
  document.getElementById("adminMarkForm")?.reset();
  const editEl = document.getElementById("markEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("markFormHeading");
  if (heading) heading.textContent = "एकल छात्र अंकपत्र जोड़ें / संपादित करें";
  handleMarkClassChange();
  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
  if (typeof highlightAdminFormCard === "function") highlightAdminFormCard("adminMarkForm", false);
}

async function saveSingleMarkRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("markSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const cls = document.getElementById("markClassInput").value;
    const isSenior = cls === "XI" || cls === "XII";
    const record = {
      Result_ID: document.getElementById("markEditId").value.trim(),
      Academic_Year: "2026-27",
      Exam_Name: document.getElementById("markExamNameInput").value.trim() || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
      Student_Name_English: document.getElementById("markNameEnInput").value.trim().toUpperCase(),
      Student_Name_Hindi: document.getElementById("markNameHiInput").value.trim(),
      Verification_Code: document.getElementById("markPinInput").value.replace(/\D/g, "").slice(-4),
      Roll_No: document.getElementById("markRollInput").value.trim(),
      Class: cls,
      Section: document.getElementById("markSectionInput").value.trim() || "A",
      Stream: isSenior ? (document.getElementById("markStreamInput").value || "Science") : "General",
      Father_Name_Hindi: document.getElementById("markFatherInput").value.trim(),
      DOB: document.getElementById("markDobInput").value.trim(),
      ESK_ID: document.getElementById("markEskInput").value.trim(),
      PEN_Number: document.getElementById("markPenInput").value.trim(),
      Hindi: Number(document.getElementById("markHindiInput").value || 0),
      Sanskrit: Number(document.getElementById("markSanskritInput").value || 0),
      Maths: Number(document.getElementById("markMathsInput").value || 0),
      Social_Science: Number(document.getElementById("markSstInput").value || 0),
      Science: Number(document.getElementById("markScienceInput").value || 0),
      English: Number(document.getElementById("markEnglishInput").value || 0),
      Is_Published: true
    };

    let syncedToGas = false;
    try {
      await adminApiRequest({ action: "upsertStudentMark", record });
      syncedToGas = true;
    } catch (gasErr) {
      if (!String(gasErr.message || "").includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    let syncedLocal = false;
    try {
      const resp = await fetch("/api/marks/upsert", {
        method: "POST",
        headers: getAdminAuthHeaders(),
        body: JSON.stringify({ record })
      });
      if (resp.ok) {
        const json = await resp.json().catch(() => ({}));
        if (json && json.ok) syncedLocal = true;
      }
    } catch (e) {}

    if (!syncedToGas && !syncedLocal) {
      throw new Error("अंकपत्र सहेजने के लिए Apps Script में Marks.gs अपडेट होना आवश्यक है।");
    }

    resetMarkForm();
    await loadAdminDashboardData();
    showAdminToast("छात्र का अंकपत्र सफलतापूर्वक सहेजा गया!", "success");
  } catch (err) {
    showAdminErrorBanner("अंकपत्र सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "अंकपत्र सहेजें";
    }
  }
}

async function deleteMarkRecord(resultId, studentName) {
  if (!resultId) return;
  const confirmed = await showAdminConfirmModal(
    "छात्र अंकपत्र हटाएं?",
    `क्या आप वाकई "${studentName || resultId}" का अंकपत्र रिकॉर्ड हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    let deletedInGas = false;
    try {
      await adminApiRequest({ action: "deleteStudentMark", resultId });
      deletedInGas = true;
    } catch (gasErr) {
      if (!String(gasErr.message || "").includes("Unsupported POST action")) {
        throw gasErr;
      }
    }

    let deletedLocal = false;
    try {
      const resp = await fetch(`/api/marks/${encodeURIComponent(resultId)}`, {
        method: "DELETE",
        headers: getAdminAuthHeaders()
      });
      if (resp.ok) deletedLocal = true;
    } catch (e) {}

    if (!deletedInGas && !deletedLocal) {
      throw new Error("अंकपत्र हटाने में त्रुटि हुई।");
    }

    await loadAdminDashboardData();
    showAdminToast("छात्र अंकपत्र रिकॉर्ड हटा दिया गया!", "success");
  } catch (err) {
    showAdminErrorBanner("अंकपत्र हटाने में त्रुटि: " + (err.message || err));
  }
}

async function fetchAdminMarksFallback() {
  try {
    const resp = await fetch("/api/marks", { headers: getAdminAuthHeaders() });
    if (!resp.ok) return [];
    const json = await resp.json();
    return Array.isArray(json.records) ? json.records : [];
  } catch (e) {
    return [];
  }
}

function exportMarksToExcel() {
  exportAdminDataToExcel("marks", adminMarksCache, "Students_Marks_Export.xlsx");
}

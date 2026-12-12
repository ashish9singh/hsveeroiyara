const express = require('express');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

app.disable('x-powered-by');
app.use(express.json({ limit: '7mb' }));

// ============================================================================
// Constants & Helpers for Students_Marks Excel Template, Parsing & Sync Store
// ============================================================================
const MARKS_COLUMNS = [
  { key: 'Result_ID', header: 'Result_ID', width: 15 },
  { key: 'Academic_Year', header: 'Academic_Year', width: 14 },
  { key: 'Exam_Name', header: 'Exam_Name', width: 34 },
  { key: 'Student_Name_English', header: 'Student_Name_English', width: 24 },
  { key: 'Student_Name_Hindi', header: 'Student_Name_Hindi', width: 22 },
  { key: 'Verification_Code', header: 'Verification_Code', width: 18 },
  { key: 'Roll_No', header: 'Roll_No', width: 10 },
  { key: 'Class', header: 'Class', width: 10 },
  { key: 'Section', header: 'Section', width: 10 },
  { key: 'Stream', header: 'Stream', width: 13 },
  { key: 'Father_Name_Hindi', header: 'Father_Name_Hindi', width: 24 },
  { key: 'DOB', header: 'DOB', width: 14 },
  { key: 'ESK_ID', header: 'ESK_ID', width: 16 },
  { key: 'PEN_Number', header: 'PEN_Number', width: 16 },
  { key: 'Hindi', header: 'Hindi', width: 10 },
  { key: 'Sanskrit', header: 'Sanskrit', width: 10 },
  { key: 'Maths', header: 'Maths', width: 10 },
  { key: 'Social_Science', header: 'Social_Science', width: 15 },
  { key: 'Science', header: 'Science', width: 10 },
  { key: 'English', header: 'English', width: 10 },
  { key: 'Is_Published', header: 'Is_Published', width: 13 }
];

const HEADER_ALIASES = {
  resultid: 'Result_ID',
  academicyear: 'Academic_Year',
  session: 'Academic_Year',
  examname: 'Exam_Name',
  exam: 'Exam_Name',
  studentnameenglish: 'Student_Name_English',
  nameenglish: 'Student_Name_English',
  studentname: 'Student_Name_English',
  studentnamehindi: 'Student_Name_Hindi',
  namehindi: 'Student_Name_Hindi',
  verificationcode: 'Verification_Code',
  pin: 'Verification_Code',
  verificationpin: 'Verification_Code',
  aadhaarlast4: 'Verification_Code',
  rollno: 'Roll_No',
  roll: 'Roll_No',
  class: 'Class',
  section: 'Section',
  stream: 'Stream',
  fathernamehindi: 'Father_Name_Hindi',
  fathername: 'Father_Name_Hindi',
  dob: 'DOB',
  dateofbirth: 'DOB',
  eskid: 'ESK_ID',
  eshikshakoshid: 'ESK_ID',
  pennumber: 'PEN_Number',
  pen: 'PEN_Number',
  hindi: 'Hindi',
  sanskrit: 'Sanskrit',
  maths: 'Maths',
  math: 'Maths',
  mathematics: 'Maths',
  socialscience: 'Social_Science',
  sst: 'Social_Science',
  science: 'Science',
  english: 'English',
  ispublished: 'Is_Published',
  published: 'Is_Published'
};

// Local fallback store seeded with verified sample records so uploads & lookups
// work seamlessly even before Google Apps Script Marks.gs is redeployed.
const localMarksStore = new Map([
  [
    'MRK-01',
    {
      Result_ID: 'MRK-01',
      Academic_Year: '2026-27',
      Exam_Name: 'प्रथम त्रैमासिक परीक्षा प्रगति पत्र',
      Student_Name_English: 'AARAV SHARMA',
      Student_Name_Hindi: 'आरव शर्मा',
      Verification_Code: '1001',
      Roll_No: '05',
      Class: 'IX',
      Section: 'A',
      Stream: 'General',
      Father_Name_Hindi: 'श्री मोहन शर्मा',
      DOB: '12-04-2011',
      ESK_ID: 'ESK98765432',
      PEN_Number: 'PEN12345678',
      Hindi: 88,
      Sanskrit: 89,
      Maths: 95,
      Social_Science: 84,
      Science: 91,
      English: 78,
      Is_Published: true
    }
  ],
  [
    'MRK-02',
    {
      Result_ID: 'MRK-02',
      Academic_Year: '2026-27',
      Exam_Name: 'प्रथम त्रैमासिक परीक्षा प्रगति पत्र',
      Student_Name_English: 'PRIYA PATEL',
      Student_Name_Hindi: 'प्रिया पटेल',
      Verification_Code: '1002',
      Roll_No: '12',
      Class: 'X',
      Section: 'B',
      Stream: 'General',
      Father_Name_Hindi: 'श्री राजेश पटेल',
      DOB: '25-08-2010',
      ESK_ID: 'ESK98765499',
      PEN_Number: 'PEN12345699',
      Hindi: 92,
      Sanskrit: 94,
      Maths: 76,
      Social_Science: 90,
      Science: 85,
      English: 88,
      Is_Published: true
    }
  ]
]);

// Neutralizes potential spreadsheet formula injection prefixes (=, +, -, @, tab, cr)
function sanitizeSpreadsheetText(raw, maxLen = 160) {
  let str = String(raw ?? '').trim();
  while (str.length > 0 && /^[=+\-@\t\r]/.test(str)) {
    str = str.slice(1).trim();
  }
  return str.slice(0, maxLen);
}

function normalizeClassValue(raw) {
  const s = String(raw ?? '').trim().toUpperCase().replace(/^CLASS\s*/i, '');
  if (s === '9' || s === 'IX' || s === '9TH') return 'IX';
  if (s === '10' || s === 'X' || s === '10TH') return 'X';
  if (s === '11' || s === 'XI' || s === '11TH') return 'XI';
  if (s === '12' || s === 'XII' || s === '12TH') return 'XII';
  return s || 'IX';
}

function normalizeStreamForClass(classCode, rawStream) {
  if (classCode === 'IX' || classCode === 'X') {
    return 'General';
  }
  const s = String(rawStream ?? '').trim().toUpperCase();
  if (s.includes('SCI') || s === 'I.SC' || s === 'ISC') return 'Science';
  if (s.includes('ART') || s === 'I.A' || s === 'IA') return 'Arts';
  if (s.includes('COM') || s === 'I.COM' || s === 'ICOM') return 'Commerce';
  return 'Science';
}

function parseMarkNumber(raw) {
  if (raw === undefined || raw === null || raw === '') return 0;
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n) || n < 0 || n > 100) return null;
  return Math.round(n * 100) / 100;
}

function parseBoolFlag(raw, defaultVal = true) {
  if (raw === undefined || raw === null || raw === '') return defaultVal;
  if (typeof raw === 'boolean') return raw;
  const up = String(raw).trim().toUpperCase();
  if (up === 'FALSE' || up === '0' || up === 'NO') return false;
  if (up === 'TRUE' || up === '1' || up === 'YES') return true;
  return defaultVal;
}

function extractCellValue(cell) {
  if (!cell || cell.value === undefined || cell.value === null) return '';
  const v = cell.value;
  if (v instanceof Date) {
    const d = String(v.getDate()).padStart(2, '0');
    const m = String(v.getMonth() + 1).padStart(2, '0');
    return `${d}-${m}-${v.getFullYear()}`;
  }
  if (typeof v === 'object') {
    if (v.result !== undefined && v.result !== null) return String(v.result);
    if (Array.isArray(v.richText)) return v.richText.map((t) => t.text || '').join('');
    if (v.text !== undefined) return String(v.text);
  }
  return String(v);
}

function parseCsvMatrix(csvText) {
  const rows = [];
  let row = [];
  let field = '';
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
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field.replace(/\r$/, ''));
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.replace(/\r$/, ''));
    rows.push(row);
  }
  return rows;
}

function validateAndNormalizeMarkRow(rawObj, rowIndex) {
  const warnings = [];
  const nameEn = sanitizeSpreadsheetText(rawObj.Student_Name_English, 100).toUpperCase();
  const pinDigits = String(rawObj.Verification_Code ?? '').replace(/\D/g, '');
  const pin = pinDigits.length >= 4 ? pinDigits.slice(-4) : pinDigits;

  if (!nameEn) {
    return { record: null, warning: `पंक्ति ${rowIndex}: Student_Name_English खाली है (छोड़ दी गई)।` };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): Verification_Code ठीक 4 अंकों का होना चाहिए (छोड़ दी गई)।` };
  }

  const subjectKeys = ['Hindi', 'Sanskrit', 'Maths', 'Social_Science', 'Science', 'English'];
  const marks = {};
  for (const key of subjectKeys) {
    const parsed = parseMarkNumber(rawObj[key]);
    if (parsed === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): ${key} के अंक 0 से 100 के बीच होने चाहिए (छोड़ दी गई)।` };
    }
    marks[key] = parsed;
  }

  const cls = normalizeClassValue(rawObj.Class);
  const stream = normalizeStreamForClass(cls, rawObj.Stream);
  const resultId = sanitizeSpreadsheetText(rawObj.Result_ID, 40) || `MRK-${Date.now().toString(36).toUpperCase()}-${rowIndex}`;

  return {
    record: {
      Result_ID: resultId,
      Academic_Year: sanitizeSpreadsheetText(rawObj.Academic_Year, 20) || '2026-27',
      Exam_Name: sanitizeSpreadsheetText(rawObj.Exam_Name, 120) || 'प्रथम त्रैमासिक परीक्षा प्रगति पत्र',
      Student_Name_English: nameEn,
      Student_Name_Hindi: sanitizeSpreadsheetText(rawObj.Student_Name_Hindi, 100) || nameEn,
      Verification_Code: pin,
      Roll_No: sanitizeSpreadsheetText(rawObj.Roll_No, 20) || '—',
      Class: cls,
      Section: sanitizeSpreadsheetText(rawObj.Section, 20) || 'A',
      Stream: stream,
      Father_Name_Hindi: sanitizeSpreadsheetText(rawObj.Father_Name_Hindi, 100) || '—',
      DOB: sanitizeSpreadsheetText(rawObj.DOB, 30) || '—',
      ESK_ID: sanitizeSpreadsheetText(rawObj.ESK_ID, 40) || '—',
      PEN_Number: sanitizeSpreadsheetText(rawObj.PEN_Number, 40) || '—',
      ...marks,
      Is_Published: parseBoolFlag(rawObj.Is_Published, true)
    },
    warning: warnings.length ? warnings.join(' ') : null
  };
}

// Reads Apps Script URL from js/config.js so server-side token verification stays in sync
function getConfiguredAppsScriptUrl() {
  try {
    const cfgContent = fs.readFileSync(path.join(ROOT_DIR, 'js', 'config.js'), 'utf8');
    const m = cfgContent.match(/googleAppsScriptUrl:\s*"([^"]+)"/);
    if (m && m[1] && !m[1].includes('REPLACE_WITH')) {
      return m[1];
    }
  } catch (e) {}
  return '';
}

// Short-lived cache of verified admin tokens (5 minutes)
const verifiedAdminTokenCache = new Map();
const TOKEN_CACHE_TTL_MS = 5 * 60 * 1000;

async function verifyAdminRequest(req, res) {
  const authHeader = String(req.headers.authorization || '');
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]{12,256})$/);
  if (!match) {
    res.status(401).json({ ok: false, error: 'प्रशासक प्रमाणीकरण आवश्यक है (Missing Bearer token)।' });
    return null;
  }
  const token = match[1];
  const cached = verifiedAdminTokenCache.get(token);
  if (cached && Date.now() - cached.verifiedAt < TOKEN_CACHE_TTL_MS) {
    return cached;
  }

  const appsScriptUrl = getConfiguredAppsScriptUrl();
  if (!appsScriptUrl) {
    res.status(503).json({ ok: false, error: 'Apps Script बैकएंड कॉन्फ़िगर नहीं है।' });
    return null;
  }

  try {
    const probe = await fetch(appsScriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'getAdminDashboardBundle', token })
    });
    const json = await probe.json();
    if (!json || !json.ok) {
      verifiedAdminTokenCache.delete(token);
      res.status(401).json({ ok: false, error: 'आपका प्रशासक सत्र अमान्य या समाप्त हो गया है। कृपया पुनः लॉगिन करें।' });
      return null;
    }
    const info = { token, verifiedAt: Date.now(), isSuperAdmin: Array.isArray(json.data?.adminUsers) };
    verifiedAdminTokenCache.set(token, info);
    return info;
  } catch (err) {
    res.status(502).json({ ok: false, error: 'प्रशासक सत्र सत्यापन में नेटवर्क त्रुटि हुई।' });
    return null;
  }
}

function upsertRecordIntoLocalStore(rec) {
  let existingKey = null;
  if (rec.Result_ID && localMarksStore.has(rec.Result_ID)) {
    existingKey = rec.Result_ID;
  } else {
    for (const [k, existing] of localMarksStore.entries()) {
      if (
        existing.Student_Name_English === rec.Student_Name_English &&
        existing.Verification_Code === rec.Verification_Code
      ) {
        existingKey = k;
        break;
      }
    }
  }
  const finalId = existingKey || rec.Result_ID || `MRK-${Date.now().toString(36).toUpperCase()}`;
  const stored = { ...rec, Result_ID: finalId };
  localMarksStore.set(finalId, stored);
  return stored;
}

// ============================================================================
// API ROUTES: Excel Template Download, Upload Parsing & Marks Sync/Lookup
// ============================================================================

// 1. Download formatted Excel (.xlsx) template for Students_Marks
app.get('/api/templates/students-marks.xlsx', async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Saraswati Vidya Niketan, Dhanarua';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Students_Marks', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });
    sheet.columns = MARKS_COLUMNS;

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B192C' }
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    const sampleRows = [
      {
        Result_ID: 'MRK-01',
        Academic_Year: '2026-27',
        Exam_Name: 'प्रथम त्रैमासिक परीक्षा प्रगति पत्र',
        Student_Name_English: 'AARAV SHARMA',
        Student_Name_Hindi: 'आरव शर्मा',
        Verification_Code: '1001',
        Roll_No: '05',
        Class: 'IX',
        Section: 'A',
        Stream: 'General',
        Father_Name_Hindi: 'श्री मोहन शर्मा',
        DOB: '12-04-2011',
        ESK_ID: 'ESK98765432',
        PEN_Number: 'PEN12345678',
        Hindi: 88,
        Sanskrit: 89,
        Maths: 95,
        Social_Science: 84,
        Science: 91,
        English: 78,
        Is_Published: 'TRUE'
      },
      {
        Result_ID: 'MRK-02',
        Academic_Year: '2026-27',
        Exam_Name: 'प्रथम त्रैमासिक परीक्षा प्रगति पत्र',
        Student_Name_English: 'PRIYA PATEL',
        Student_Name_Hindi: 'प्रिया पटेल',
        Verification_Code: '1002',
        Roll_No: '12',
        Class: 'X',
        Section: 'B',
        Stream: 'General',
        Father_Name_Hindi: 'श्री राजेश पटेल',
        DOB: '25-08-2010',
        ESK_ID: 'ESK98765499',
        PEN_Number: 'PEN12345699',
        Hindi: 92,
        Sanskrit: 94,
        Maths: 76,
        Social_Science: 90,
        Science: 85,
        English: 88,
        Is_Published: 'TRUE'
      },
      {
        Result_ID: 'MRK-03',
        Academic_Year: '2026-27',
        Exam_Name: 'इंटरमीडिएट त्रैमासिक परीक्षा प्रगति पत्र',
        Student_Name_English: 'ROHIT KUMAR',
        Student_Name_Hindi: 'रोहित कुमार',
        Verification_Code: '1003',
        Roll_No: '08',
        Class: 'XI',
        Section: 'A',
        Stream: 'Science',
        Father_Name_Hindi: 'श्री सुरेश कुमार',
        DOB: '18-06-2009',
        ESK_ID: 'ESK98765511',
        PEN_Number: 'PEN12345711',
        Hindi: 82,
        Sanskrit: 80,
        Maths: 91,
        Social_Science: 79,
        Science: 89,
        English: 84,
        Is_Published: 'TRUE'
      }
    ];

    sampleRows.forEach((row) => sheet.addRow(row));

    const guide = workbook.addWorksheet('Instructions');
    guide.columns = [
      { header: 'Field / Column', key: 'col', width: 24 },
      { header: 'Instructions (Hindi / English)', key: 'desc', width: 78 }
    ];
    guide.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    guide.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF6500' } };

    [
      { col: 'Result_ID', desc: 'अद्वितीय ID (जैसे MRK-01, MRK-02)। खाली छोड़ने पर सिस्टम स्वतः नया ID बना देगा।' },
      { col: 'Student_Name_English', desc: 'अनिवार्य — छात्र का नाम अंग्रेजी CAPITAL अक्षरों में लिखें (जैसे AARAV SHARMA)।' },
      { col: 'Verification_Code', desc: 'अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक (जैसे 1001)।' },
      { col: 'Class', desc: 'IX, X, XI या XII (अथवा 9, 10, 11, 12) लिखें।' },
      { col: 'Stream', desc: 'कक्षा IX एवं X के लिए General लिखें; कक्षा XI एवं XII के लिए Science, Arts या Commerce लिखें।' },
      { col: 'Subject Marks', desc: 'Hindi, Sanskrit, Maths, Social_Science, Science, English में 0 से 100 के बीच अंक भरें।' },
      { col: 'Is_Published', desc: 'परिणाम ऑनलाइन दिखाने के लिए TRUE और छिपाने के लिए FALSE लिखें।' }
    ].forEach((r) => guide.addRow(r));

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="Students_Marks_Template.xlsx"');
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).json({ ok: false, error: 'Excel टेम्पलेट तैयार करने में त्रुटि हुई।' });
  }
});

// 2. Download CSV template for Google Sheets Students_Marks tab
app.get('/api/templates/students-marks.csv', (req, res) => {
  const csvPath = path.join(ROOT_DIR, 'sheets-template', 'Students_Marks.csv');
  res.download(csvPath, 'Students_Marks.csv');
});

// 3. Parse uploaded .xlsx or .csv file into validated student mark rows (Admin only)
app.post('/api/parse-marks-excel', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  try {
    const fileName = String(req.body?.fileName || '').trim();
    const fileBase64 = String(req.body?.fileBase64 || '').trim();
    if (!fileName || !fileBase64) {
      return res.status(400).json({ ok: false, error: 'कृपया एक मान्य .xlsx या .csv फ़ाइल अपलोड करें।' });
    }

    const lowerName = fileName.toLowerCase();
    const isXlsx = lowerName.endsWith('.xlsx');
    const isCsv = lowerName.endsWith('.csv');
    if (!isXlsx && !isCsv) {
      return res.status(400).json({ ok: false, error: 'केवल .xlsx (Excel) या .csv फ़ाइलें ही समर्थित हैं।' });
    }

    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      return res.status(400).json({ ok: false, error: 'फ़ाइल खाली है या 5 MB की सीमा से बड़ी है।' });
    }

    let rawMatrix = [];
    if (isXlsx) {
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(buffer);
      const sheet = workbook.getWorksheet('Students_Marks') || workbook.worksheets[0];
      if (!sheet) {
        return res.status(400).json({ ok: false, error: 'Excel फ़ाइल में कोई वर्कशीट नहीं मिली।' });
      }
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const vals = [];
        const maxCol = Math.max(row.cellCount, MARKS_COLUMNS.length);
        for (let c = 1; c <= maxCol; c++) {
          vals.push(extractCellValue(row.getCell(c)));
        }
        rawMatrix.push(vals);
      });
    } else {
      const csvText = buffer.toString('utf8').replace(/^\uFEFF/, '');
      rawMatrix = parseCsvMatrix(csvText);
    }

    if (rawMatrix.length < 2) {
      return res.status(400).json({ ok: false, error: 'फ़ाइल में हेडर पंक्ति के बाद कोई छात्र डेटा नहीं मिला।' });
    }

    const headers = rawMatrix[0].map((h) => {
      const norm = String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return HEADER_ALIASES[norm] || String(h || '').trim();
    });

    if (!headers.includes('Student_Name_English') || !headers.includes('Verification_Code')) {
      return res.status(400).json({
        ok: false,
        error: 'फ़ाइल के कॉलम सही नहीं हैं। कृपया डाउनलोड किए गए Students_Marks Excel टेम्पलेट का उपयोग करें।'
      });
    }

    const validRows = [];
    const warnings = [];
    const maxRows = Math.min(rawMatrix.length, 2001);

    for (let r = 1; r < maxRows; r++) {
      const cells = rawMatrix[r];
      const isEmptyRow = !cells || cells.every((c) => String(c ?? '').trim() === '');
      if (isEmptyRow) continue;

      const rawObj = {};
      headers.forEach((h, idx) => {
        if (h) rawObj[h] = cells[idx];
      });

      const { record, warning } = validateAndNormalizeMarkRow(rawObj, r + 1);
      if (warning) warnings.push(warning);
      if (record) validRows.push(record);
    }

    return res.json({
      ok: true,
      totalParsed: validRows.length,
      warnings,
      rows: validRows
    });
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: 'फ़ाइल पढ़ने में त्रुटि हुई। सुनिश्चित करें कि फ़ाइल सही .xlsx या .csv प्रारूप में है।'
    });
  }
});

// 4. Public Student Marksheet Lookup (Server-side match only; never exposes full student list)
app.post('/api/marks/lookup', (req, res) => {
  const cleanName = sanitizeSpreadsheetText(req.body?.studentName, 100).toUpperCase();
  const cleanPin = String(req.body?.verificationCode ?? '').replace(/\D/g, '').slice(-4);
  if (!cleanName || cleanPin.length !== 4) {
    return res.status(400).json({ ok: false, error: 'कृपया छात्र का नाम एवं 4-अंकीय सत्यापन पिन दर्ज करें।' });
  }

  for (const rec of localMarksStore.values()) {
    if (
      rec.Is_Published !== false &&
      rec.Student_Name_English === cleanName &&
      String(rec.Verification_Code) === cleanPin
    ) {
      return res.json({ ok: true, record: rec });
    }
  }
  return res.status(404).json({ ok: false, error: 'कोई मिलान परिणाम नहीं मिला।' });
});

// 5. Authenticated Admin Marks Endpoints (Fallback store when Apps Script Marks.gs is pending redeploy)
app.get('/api/marks', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  res.json({ ok: true, records: Array.from(localMarksStore.values()) });
});

app.post('/api/marks/bulk', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const rows = Array.isArray(req.body?.records) ? req.body.records : [];
  if (rows.length === 0 || rows.length > 2000) {
    return res.status(400).json({ ok: false, error: 'सिंक करने के लिए 1 से 2000 के बीच मान्य रिकॉर्ड आवश्यक हैं।' });
  }

  let synced = 0;
  const warnings = [];
  rows.forEach((raw, idx) => {
    const { record, warning } = validateAndNormalizeMarkRow(raw, idx + 1);
    if (warning) warnings.push(warning);
    if (record) {
      upsertRecordIntoLocalStore(record);
      synced++;
    }
  });

  return res.json({ ok: true, syncedCount: synced, warnings, totalRecords: localMarksStore.size });
});

app.post('/api/marks/upsert', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const { record, warning } = validateAndNormalizeMarkRow(req.body?.record || {}, 1);
  if (!record) {
    return res.status(400).json({ ok: false, error: warning || 'अमान्य छात्र अंकपत्र डेटा।' });
  }
  const saved = upsertRecordIntoLocalStore(record);
  return res.json({ ok: true, record: saved });
});

app.delete('/api/marks/:id', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const id = String(req.params.id || '').trim();
  if (!id || !localMarksStore.has(id)) {
    return res.status(404).json({ ok: false, error: 'यह रिकॉर्ड नहीं मिला।' });
  }
  localMarksStore.delete(id);
  return res.json({ ok: true });
});

// ============================================================================
// Static Website & Admin Portal Hosting
// ============================================================================
app.use('/css', express.static(path.join(ROOT_DIR, 'css')));
app.use('/js', express.static(path.join(ROOT_DIR, 'js')));
app.use('/admin', express.static(path.join(ROOT_DIR, 'admin'), { index: 'login.html' }));

app.get(['/', '/index.html'], (req, res) => {
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use((req, res) => {
  res.status(404).send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});

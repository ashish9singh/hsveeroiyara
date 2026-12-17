const express = require('express');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const QRCode = require('qrcode');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});
app.use(compression({ threshold: 1024 }));
app.use(express.json({ limit: '7mb' }));

// Sliding-window in-memory rate limiter for abuse-sensitive public routes
function createRateLimiter({ windowMs, max, message }) {
  const buckets = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const rawIp = String(req.ip || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const key = rawIp || 'unknown';
    const recent = (buckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: message || 'बहुत अधिक अनुरोध भेजे गए हैं। कृपया कुछ समय बाद पुनः प्रयास करें।'
      });
    }
    recent.push(now);
    buckets.set(key, recent);
    if (buckets.size > 1000) {
      for (const [k, list] of buckets.entries()) {
        if (!list.length || now - list[list.length - 1] >= windowMs) {
          buckets.delete(k);
        }
      }
    }
    return next();
  };
}

const alumniSubmitLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'आपने हाल ही में कई पंजीकरण अनुरोध भेजे हैं। कृपया 15 मिनट बाद पुनः प्रयास करें।'
});

const marksLookupLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'अधिक प्रयासों के कारण परिणाम खोज अस्थायी रूप से सीमित है। कृपया कुछ मिनट बाद पुनः प्रयास करें।'
});

const marksQrLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
  message: 'QR जनरेशन सीमा पार हो गई है। कृपया 1 मिनट बाद पुनः प्रयास करें।'
});

const enquirySubmitLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'आपने हाल ही में कई पूछताछ अनुरोध भेजे हैं। कृपया 15 मिनट बाद पुनः प्रयास करें।'
});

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

const MARKS_COLUMNS_11_12 = [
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
  { key: 'English', header: 'English', width: 10 },
  { key: 'Elective_1_Subject', header: 'Elective_1_Subject', width: 20 },
  { key: 'Elective_1_Theory', header: 'Elective_1_Theory', width: 16 },
  { key: 'Elective_1_Practical', header: 'Elective_1_Practical', width: 18 },
  { key: 'Elective_2_Subject', header: 'Elective_2_Subject', width: 20 },
  { key: 'Elective_2_Theory', header: 'Elective_2_Theory', width: 16 },
  { key: 'Elective_2_Practical', header: 'Elective_2_Practical', width: 18 },
  { key: 'Elective_3_Subject', header: 'Elective_3_Subject', width: 20 },
  { key: 'Elective_3_Theory', header: 'Elective_3_Theory', width: 16 },
  { key: 'Elective_3_Practical', header: 'Elective_3_Practical', width: 18 },
  { key: 'Additional_Subject', header: 'Additional_Subject', width: 20 },
  { key: 'Additional_Theory', header: 'Additional_Theory', width: 16 },
  { key: 'Additional_Practical', header: 'Additional_Practical', width: 18 },
  { key: 'Is_Published', header: 'Is_Published', width: 13 }
];

const MARKS_EXPORT_COLUMNS = [
  ...MARKS_COLUMNS,
  { key: 'Comp_English', header: 'Comp_English', width: 14 },
  { key: 'Elective_1_Subject', header: 'Elective_1_Subject', width: 20 },
  { key: 'Elective_1_Theory', header: 'Elective_1_Theory', width: 16 },
  { key: 'Elective_1_Practical', header: 'Elective_1_Practical', width: 18 },
  { key: 'Elective_2_Subject', header: 'Elective_2_Subject', width: 20 },
  { key: 'Elective_2_Theory', header: 'Elective_2_Theory', width: 16 },
  { key: 'Elective_2_Practical', header: 'Elective_2_Practical', width: 18 },
  { key: 'Elective_3_Subject', header: 'Elective_3_Subject', width: 20 },
  { key: 'Elective_3_Theory', header: 'Elective_3_Theory', width: 16 },
  { key: 'Elective_3_Practical', header: 'Elective_3_Practical', width: 18 },
  { key: 'Additional_Subject', header: 'Additional_Subject', width: 20 },
  { key: 'Additional_Theory', header: 'Additional_Theory', width: 16 },
  { key: 'Additional_Practical', header: 'Additional_Practical', width: 18 }
];

const BSEB_PRACTICAL_SUBJECT_KEYS = new Set([
  'physics', 'chemistry', 'biology', 'computerscience', 'computer', 'cs',
  'agriculture', 'geography', 'psychology', 'homescience', 'music',
  'entrepreneurship', 'eps', 'multimedia', 'yoga'
]);

function isServerPracticalSubject(subjectName) {
  const norm = String(subjectName || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!norm) return false;
  if (BSEB_PRACTICAL_SUBJECT_KEYS.has(norm)) return true;
  for (const key of BSEB_PRACTICAL_SUBJECT_KEYS) {
    if (key.length >= 4 && norm.includes(key)) return true;
  }
  return false;
}

function getServerDefaultElectives(stream) {
  const s = String(stream || '').toUpperCase();
  if (s === 'ARTS') return ['History', 'Political Science', 'Geography'];
  if (s === 'COMMERCE') return ['Accountancy', 'Business Studies', 'Entrepreneurship'];
  return ['Physics', 'Chemistry', 'Mathematics'];
}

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
  comphindi: 'Hindi',
  compulsoryhindi: 'Hindi',
  sanskrit: 'Sanskrit',
  maths: 'Maths',
  math: 'Maths',
  mathematics: 'Maths',
  socialscience: 'Social_Science',
  sst: 'Social_Science',
  science: 'Science',
  english: 'English',
  compenglish: 'Comp_English',
  compulsoryenglish: 'Comp_English',
  elective1subject: 'Elective_1_Subject',
  elective1name: 'Elective_1_Subject',
  elec1subject: 'Elective_1_Subject',
  elective1theory: 'Elective_1_Theory',
  elec1theory: 'Elective_1_Theory',
  elective1th: 'Elective_1_Theory',
  elective1practical: 'Elective_1_Practical',
  elec1practical: 'Elective_1_Practical',
  elective1pr: 'Elective_1_Practical',
  elective1total: 'Elective_1_Total',
  elective1marks: 'Elective_1_Total',
  elective2subject: 'Elective_2_Subject',
  elective2name: 'Elective_2_Subject',
  elec2subject: 'Elective_2_Subject',
  elective2theory: 'Elective_2_Theory',
  elec2theory: 'Elective_2_Theory',
  elective2th: 'Elective_2_Theory',
  elective2practical: 'Elective_2_Practical',
  elec2practical: 'Elective_2_Practical',
  elective2pr: 'Elective_2_Practical',
  elective2total: 'Elective_2_Total',
  elective2marks: 'Elective_2_Total',
  elective3subject: 'Elective_3_Subject',
  elective3name: 'Elective_3_Subject',
  elec3subject: 'Elective_3_Subject',
  elective3theory: 'Elective_3_Theory',
  elec3theory: 'Elective_3_Theory',
  elective3th: 'Elective_3_Theory',
  elective3practical: 'Elective_3_Practical',
  elec3practical: 'Elective_3_Practical',
  elective3pr: 'Elective_3_Practical',
  elective3total: 'Elective_3_Total',
  elective3marks: 'Elective_3_Total',
  additionalsubject: 'Additional_Subject',
  additionalname: 'Additional_Subject',
  addsubject: 'Additional_Subject',
  additionaltheory: 'Additional_Theory',
  addtheory: 'Additional_Theory',
  additionalth: 'Additional_Theory',
  additionalpractical: 'Additional_Practical',
  addpractical: 'Additional_Practical',
  additionalpr: 'Additional_Practical',
  additionaltotal: 'Additional_Total',
  additionalmarks: 'Additional_Total',
  subjectdetails: 'Subject_Details',
  ispublished: 'Is_Published',
  published: 'Is_Published'
};

// In-memory authenticated Admin stores (start completely empty; populated
// strictly through Admin Login uploads / CRUD actions).
const localMarksStore = new Map();
const localGalleryStore = new Map();

function sanitizeHttpUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch (e) {}
  return null;
}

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

function parseMarkNumber(raw, maxVal = 100) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return 0;
  const cleaned = String(raw).trim();
  if (cleaned === '-' || cleaned === '—' || cleaned.toUpperCase() === 'NA' || cleaned.toUpperCase() === 'N/A') {
    return 0;
  }
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0 || n > maxVal) return null;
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

function parseServerSeniorSlot(subjectName, rawTheory, rawPractical, rawTotal, slotLabel, rowIndex, studentName) {
  const cleanSub = sanitizeSpreadsheetText(subjectName, 60);
  const hasPractical = isServerPracticalSubject(cleanSub);

  const hasTh = rawTheory !== undefined && rawTheory !== null && String(rawTheory).trim() !== '';
  const hasPr = rawPractical !== undefined && rawPractical !== null && String(rawPractical).trim() !== '';
  const hasTot = rawTotal !== undefined && rawTotal !== null && String(rawTotal).trim() !== '';

  if (!hasTh && !hasPr && hasTot) {
    const tot = parseMarkNumber(rawTotal, 100);
    if (tot === null) {
      return { error: `पंक्ति ${rowIndex} (${studentName}): ${slotLabel} (${cleanSub}) के कुल अंक 0 से 100 के बीच होने चाहिए।` };
    }
    return {
      subject: cleanSub,
      hasPractical,
      theoryMax: hasPractical ? 70 : 100,
      practicalMax: hasPractical ? 30 : 0,
      theory: hasPractical ? Math.min(tot, 70) : tot,
      practical: hasPractical ? Math.max(0, Math.round((tot - Math.min(tot, 70)) * 100) / 100) : 0,
      total: tot
    };
  }

  if (hasPractical) {
    const th = parseMarkNumber(rawTheory, 70);
    const pr = parseMarkNumber(rawPractical, 30);
    if (th === null) {
      return { error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} प्रायोगिक विषय है — Theory अंक 0 से 70 के बीच होने चाहिए।` };
    }
    if (pr === null) {
      return { error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} प्रायोगिक विषय है — Practical अंक 0 से 30 के बीच होने चाहिए।` };
    }
    return {
      subject: cleanSub,
      hasPractical: true,
      theoryMax: 70,
      practicalMax: 30,
      theory: th,
      practical: pr,
      total: Math.round((th + pr) * 100) / 100
    };
  }

  const th = parseMarkNumber(rawTheory, 100);
  const pr = parseMarkNumber(rawPractical, 30);
  if (th === null) {
    return { error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} पूर्ण सैद्धांतिक विषय है — अंक 0 से 100 के बीच होने चाहिए।` };
  }
  if (pr === null || pr > 0) {
    return { error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} पूर्ण सैद्धांतिक (100 अंक) विषय है — इसमें Practical अंक 0 या खाली होने चाहिए।` };
  }
  return {
    subject: cleanSub,
    hasPractical: false,
    theoryMax: 100,
    practicalMax: 0,
    theory: th,
    practical: 0,
    total: th
  };
}

function validateAndNormalizeMarkRow(rawObj, rowIndex, isSeniorTemplate = false) {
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

  const cls = normalizeClassValue(rawObj.Class || (isSeniorTemplate ? 'XII' : 'X'));
  const isSeniorClass = cls === 'XI' || cls === 'XII';
  const stream = normalizeStreamForClass(cls, rawObj.Stream);
  const resultId = sanitizeSpreadsheetText(rawObj.Result_ID, 40) || `MRK-${Date.now().toString(36).toUpperCase()}-${rowIndex}`;

  const baseRecord = {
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
    Is_Published: parseBoolFlag(rawObj.Is_Published, true)
  };

  const hasSeniorColumns =
    isSeniorTemplate ||
    rawObj.Elective_1_Subject !== undefined ||
    rawObj.Elective_1_Theory !== undefined ||
    rawObj.Comp_English !== undefined;

  if (isSeniorClass && hasSeniorColumns) {
    const compHindi = parseMarkNumber(rawObj.Hindi, 100);
    const compEnglish = parseMarkNumber(
      rawObj.Comp_English !== undefined ? rawObj.Comp_English : rawObj.English,
      100
    );
    if (compHindi === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): अनिवार्य हिन्दी (Hindi) के अंक 0 से 100 के बीच होने चाहिए।` };
    }
    if (compEnglish === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): अनिवार्य अंग्रेजी (English) के अंक 0 से 100 के बीच होने चाहिए।` };
    }

    const defaultElecs = getServerDefaultElectives(stream);
    const e1 = parseServerSeniorSlot(rawObj.Elective_1_Subject || defaultElecs[0], rawObj.Elective_1_Theory, rawObj.Elective_1_Practical, rawObj.Elective_1_Total ?? rawObj.Maths, 'Elective 1', rowIndex, nameEn);
    if (e1.error) return { record: null, warning: e1.error };
    const e2 = parseServerSeniorSlot(rawObj.Elective_2_Subject || defaultElecs[1], rawObj.Elective_2_Theory, rawObj.Elective_2_Practical, rawObj.Elective_2_Total ?? rawObj.Social_Science, 'Elective 2', rowIndex, nameEn);
    if (e2.error) return { record: null, warning: e2.error };
    const e3 = parseServerSeniorSlot(rawObj.Elective_3_Subject || defaultElecs[2], rawObj.Elective_3_Theory, rawObj.Elective_3_Practical, rawObj.Elective_3_Total ?? rawObj.Science, 'Elective 3', rowIndex, nameEn);
    if (e3.error) return { record: null, warning: e3.error };

    const addName = sanitizeSpreadsheetText(rawObj.Additional_Subject, 60);
    let addSlot = null;
    if (addName) {
      const parsedAdd = parseServerSeniorSlot(addName, rawObj.Additional_Theory, rawObj.Additional_Practical, rawObj.Additional_Total, 'Additional', rowIndex, nameEn);
      if (parsedAdd.error) return { record: null, warning: parsedAdd.error };
      addSlot = parsedAdd;
    }

    const detailsObj = {
      format: 'BSEB_11_12',
      compHindi: { subject: 'Hindi', theory: compHindi, practical: 0, total: compHindi, hasPractical: false, theoryMax: 100, practicalMax: 0 },
      compEnglish: { subject: 'English', theory: compEnglish, practical: 0, total: compEnglish, hasPractical: false, theoryMax: 100, practicalMax: 0 },
      electives: [e1, e2, e3],
      additional: addSlot
    };

    return {
      record: {
        ...baseRecord,
        Hindi: compHindi,
        Sanskrit: compEnglish,
        Maths: e1.total,
        Social_Science: e2.total,
        Science: e3.total,
        English: addSlot ? addSlot.total : 0,
        Comp_English: compEnglish,
        Elective_1_Subject: e1.subject,
        Elective_1_Theory: e1.theory,
        Elective_1_Practical: e1.practical,
        Elective_2_Subject: e2.subject,
        Elective_2_Theory: e2.theory,
        Elective_2_Practical: e2.practical,
        Elective_3_Subject: e3.subject,
        Elective_3_Theory: e3.theory,
        Elective_3_Practical: e3.practical,
        Additional_Subject: addSlot ? addSlot.subject : '',
        Additional_Theory: addSlot ? addSlot.theory : '',
        Additional_Practical: addSlot ? addSlot.practical : '',
        Subject_Details: JSON.stringify(detailsObj)
      },
      warning: warnings.length ? warnings.join(' ') : null
    };
  }

  const subjectKeys = ['Hindi', 'Sanskrit', 'Maths', 'Social_Science', 'Science', 'English'];
  const marks = {};
  for (const key of subjectKeys) {
    const parsed = parseMarkNumber(rawObj[key], 100);
    if (parsed === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): ${key} के अंक 0 से 100 के बीच होने चाहिए (छोड़ दी गई)।` };
    }
    marks[key] = parsed;
  }

  return {
    record: {
      ...baseRecord,
      ...marks,
      Subject_Details: typeof rawObj.Subject_Details === 'string' ? rawObj.Subject_Details.slice(0, 4000) : ''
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

// 1. Download formatted Excel (.xlsx) template for Students_Marks (supports ?level=9-10 or ?level=11-12)
app.get('/api/templates/students-marks.xlsx', async (req, res) => {
  try {
    const isSenior = String(req.query.level || '') === '11-12';
    const cols = isSenior ? MARKS_COLUMNS_11_12 : MARKS_COLUMNS;
    const fileName = isSenior
      ? 'Students_Marks_Class_11_12_Template.xlsx'
      : 'Students_Marks_Class_9_10_Template.xlsx';

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Saraswati Vidya Niketan, Dhanarua';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Students_Marks', {
      views: [{ state: 'frozen', ySplit: 1 }]
    });
    sheet.columns = cols;

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0B192C' }
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    const guide = workbook.addWorksheet('Instructions');
    guide.columns = [
      { header: 'Field / Column', key: 'col', width: 28 },
      { header: 'Instructions (Hindi / English)', key: 'desc', width: 84 }
    ];
    guide.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    guide.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF6500' } };

    const guideRows = isSenior
      ? [
          { col: 'Class & Stream', desc: 'Class में XI या XII लिखें; Stream में Science, Arts या Commerce लिखें।' },
          { col: 'Student_Name_English', desc: 'अनिवार्य — छात्र का पूरा नाम अंग्रेजी CAPITAL अक्षरों में लिखें।' },
          { col: 'Verification_Code', desc: 'अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक लिखें।' },
          { col: 'Hindi & English (अनिवार्य)', desc: 'दोनों अनिवार्य भाषा विषय हैं — प्रत्येक 100 अंक (पूर्ण सैद्धांतिक)। कुल 200 अंक।' },
          { col: 'Elective 1, 2, 3 (3 ऐच्छिक)', desc: '3 ऐच्छिक विषय चुनें (प्रत्येक 100 अंक = 300; हिन्दी+अंग्रेजी सहित कुल 500 अंक)।' },
          { col: 'प्रायोगिक विषय (70 Th + 30 Pr)', desc: 'Physics, Chemistry, Biology, Computer Science, Agriculture, Geography, Psychology, Home Science, Music, Entrepreneurship — Theory (0–70) व Practical (0–30) भरें।' },
          { col: 'पूर्ण सैद्धांतिक (100 Th)', desc: 'Mathematics, History, Political Science, Economics, Sociology, Philosophy, Accountancy, Business Studies — Theory (0–100) भरें, Practical खाली या 0 छोड़ें।' },
          { col: 'Additional (वैकल्पिक)', desc: 'यदि अतिरिक्त विषय रखा है तो Additional_Subject/Theory/Practical भरें (यह 500 कुल योग व श्रेणी में शामिल नहीं है)।' },
          { col: 'Is_Published', desc: 'ऑनलाइन परिणाम दिखाने के लिए TRUE और छिपाने के लिए FALSE लिखें।' }
        ]
      : [
          { col: 'Result_ID', desc: 'अद्वितीय ID (जैसे MRK-01)। खाली छोड़ने पर सिस्टम स्वतः नया ID बना देगा।' },
          { col: 'Student_Name_English', desc: 'अनिवार्य — छात्र का पूरा नाम अंग्रेजी CAPITAL अक्षरों में लिखें।' },
          { col: 'Verification_Code', desc: 'अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक लिखें।' },
          { col: 'Class & Stream', desc: 'Class में IX या X लिखें; Stream में General लिखें।' },
          { col: '5 मुख्य विषय (500 अंक)', desc: 'Hindi, Sanskrit, Maths, Social_Science, Science में 0 से 100 के बीच अंक भरें।' },
          { col: 'English (योग से बाहर)', desc: 'English में 0 से 100 के बीच अंक भरें (बिहार बोर्ड मैट्रिक नियम: 500 योग से बाहर)।' },
          { col: 'Is_Published', desc: 'ऑनलाइन परिणाम दिखाने के लिए TRUE और छिपाने के लिए FALSE लिखें।' }
        ];
    guideRows.forEach((r) => guide.addRow(r));

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).json({ ok: false, error: 'Excel टेम्पलेट तैयार करने में त्रुटि हुई।' });
  }
});

// 2. Download CSV template for Google Sheets Students_Marks tab (supports ?level=11-12)
app.get('/api/templates/students-marks.csv', (req, res) => {
  const isSenior = String(req.query.level || '') === '11-12';
  const csvPath = path.join(
    ROOT_DIR,
    'sheets-template',
    isSenior ? 'Students_Marks_Class_11_12.csv' : 'Students_Marks.csv'
  );
  res.download(csvPath, isSenior ? 'Students_Marks_Class_11_12.csv' : 'Students_Marks_Class_9_10.csv');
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
        const maxCol = Math.max(row.cellCount, MARKS_COLUMNS_11_12.length);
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

    const isSeniorTemplate =
      headers.includes('Elective_1_Subject') ||
      headers.includes('Elective_1_Theory') ||
      headers.includes('Elective_1_Total');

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

      const { record, warning } = validateAndNormalizeMarkRow(rawObj, r + 1, isSeniorTemplate);
      if (warning) warnings.push(warning);
      if (record) validRows.push(record);
    }

    return res.json({
      ok: true,
      mode: isSeniorTemplate ? '11-12' : '9-10',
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
app.post('/api/marks/lookup', marksLookupLimiter, (req, res) => {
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

// 6. Scannable Marksheet Verification QR Code (SVG)
app.get('/api/marks/qr', marksQrLimiter, async (req, res) => {
  try {
    if (String(req.originalUrl || '').length > 512 || String(req.query.text || '').length > 512) {
      return res.status(400).json({ ok: false, error: 'QR पैरामीटर बहुत लंबा है।' });
    }
    const name = sanitizeSpreadsheetText(req.query.name, 60).toUpperCase() || 'STUDENT';
    const roll = sanitizeSpreadsheetText(req.query.roll, 16) || 'NA';
    const cls = sanitizeSpreadsheetText(req.query.cls, 24) || 'IX';
    const pct = sanitizeSpreadsheetText(req.query.pct, 12) || '0%';
    const result = sanitizeSpreadsheetText(req.query.res, 12) || 'PASS';
    const pin = String(req.query.pin || '').replace(/\D/g, '').slice(-4) || '0000';

    const payloadText = `SVN DHANARUA (1942) | ${name} | Roll:${roll} | ${cls} | ${pct} | ${result} | ID:XXXX-${pin}`;
    const svg = await QRCode.toString(payloadText, {
      type: 'svg',
      margin: 1,
      width: 120,
      color: { dark: '#0B192C', light: '#FFFFFF' }
    });

    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(svg);
  } catch (err) {
    res.status(500).send('QR error');
  }
});

// 7. Authenticated Excel Export (.xlsx) for Marks, Timetable, Teachers & Class Teachers
app.post('/api/export-excel', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;

  try {
    const type = String(req.body?.type || '').trim();
    const rawRows = Array.isArray(req.body?.rows) ? req.body.rows.slice(0, 3000) : [];

    const SCHEMAS = {
      marks: {
        sheetName: 'Students_Marks',
        fileName: 'Students_Marks_Export.xlsx',
        columns: MARKS_EXPORT_COLUMNS
      },
      timetable: {
        sheetName: 'Exam_Timetable',
        fileName: 'Exam_Timetable_Export.xlsx',
        columns: [
          { key: 'Timetable_ID', header: 'Timetable_ID', width: 15 },
          { key: 'Exam_Name', header: 'Exam_Name', width: 28 },
          { key: 'Class', header: 'Class', width: 10 },
          { key: 'Stream', header: 'Stream', width: 14 },
          { key: 'Date_Or_Day', header: 'Date_Or_Day', width: 26 },
          { key: 'First_Sitting', header: 'First_Sitting', width: 42 },
          { key: 'Second_Sitting', header: 'Second_Sitting', width: 42 },
          { key: 'Academic_Year', header: 'Academic_Year', width: 15 }
        ]
      },
      teachers: {
        sheetName: 'Teachers',
        fileName: 'Teachers_Directory_Export.xlsx',
        columns: [
          { key: 'Teacher_ID', header: 'Teacher_ID', width: 14 },
          { key: 'Teacher_Name', header: 'Teacher_Name', width: 28 },
          { key: 'Designation', header: 'Designation', width: 24 },
          { key: 'Subject', header: 'Subject', width: 22 },
          { key: 'Qualification', header: 'Qualification', width: 20 },
          { key: 'Is_Active', header: 'Is_Active', width: 12 }
        ]
      },
      classTeachers: {
        sheetName: 'Class_Teachers',
        fileName: 'Class_Teachers_Export.xlsx',
        columns: [
          { key: 'Assignment_ID', header: 'Assignment_ID', width: 15 },
          { key: 'Class', header: 'Class', width: 10 },
          { key: 'Stream', header: 'Stream', width: 14 },
          { key: 'Section', header: 'Section', width: 12 },
          { key: 'Class_Teacher_Name', header: 'Class_Teacher_Name', width: 28 },
          { key: 'Academic_Year', header: 'Academic_Year', width: 15 },
          { key: 'Is_Active', header: 'Is_Active', width: 12 }
        ]
      },
      alumni: {
        sheetName: 'Alumni',
        fileName: 'Alumni_Directory_Export.xlsx',
        columns: [
          { key: 'Alumni_ID', header: 'Alumni_ID', width: 18 },
          { key: 'Alumni_Name', header: 'Alumni_Name', width: 26 },
          { key: 'Father_Name', header: 'Father_Name', width: 24 },
          { key: 'Batch_Year', header: 'Batch_Year', width: 12 },
          { key: 'Last_Class', header: 'Last_Class', width: 24 },
          { key: 'Service_Status', header: 'Service_Status', width: 22 },
          { key: 'Post_Held', header: 'Post_Held', width: 26 },
          { key: 'Organization', header: 'Organization', width: 26 },
          { key: 'Current_Location', header: 'Current_Location', width: 20 },
          { key: 'Phone', header: 'Phone', width: 15 },
          { key: 'Email', header: 'Email', width: 24 },
          { key: 'School_Record_Ref', header: 'School_Record_Ref', width: 18 },
          { key: 'Alumni_Message', header: 'Alumni_Message', width: 38 },
          { key: 'Is_Verified', header: 'Is_Verified', width: 12 },
          { key: 'Submitted_At', header: 'Submitted_At', width: 18 }
        ]
      }
    };

    const schema = SCHEMAS[type];
    if (!schema) {
      return res.status(400).json({ ok: false, error: 'अमान्य निर्यात प्रकार (Invalid export type)।' });
    }

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Saraswati Vidya Niketan, Dhanarua';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet(schema.sheetName, {
      views: [{ state: 'frozen', ySplit: 1 }]
    });
    sheet.columns = schema.columns;

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B192C' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    rawRows.forEach((r) => {
      const safeRow = {};
      schema.columns.forEach((col) => {
        const v = r && r[col.key] !== undefined && r[col.key] !== null ? r[col.key] : '';
        if (typeof v === 'number' || typeof v === 'boolean') {
          safeRow[col.key] = v;
        } else {
          safeRow[col.key] = sanitizeSpreadsheetText(v, 240);
        }
      });
      sheet.addRow(safeRow);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${schema.fileName}"`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).json({ ok: false, error: 'Excel फ़ाइल निर्यात करने में त्रुटि हुई।' });
  }
});

// 8. Photo Gallery Fallback API (Public GET + Authenticated Admin CRUD)
app.get('/api/gallery', (req, res) => {
  const items = Array.from(localGalleryStore.values())
    .filter((g) => g.Is_Active !== false)
    .sort((a, b) => Number(a.Display_Order || 999) - Number(b.Display_Order || 999));
  res.json({ ok: true, gallery: items });
});

app.post('/api/gallery/upsert', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const rec = req.body?.record || {};
  const title = sanitizeSpreadsheetText(rec.Title, 140);
  if (!title) {
    return res.status(400).json({ ok: false, error: 'फ़ोटो का शीर्षक अनिवार्य है।' });
  }
  const cleanUrl = sanitizeHttpUrl(rec.Image_URL);
  if (cleanUrl === null) {
    return res.status(400).json({ ok: false, error: 'कृपया मान्य http:// या https:// इमेज URL दर्ज करें।' });
  }
  const id = sanitizeSpreadsheetText(rec.Image_ID, 40) || `GAL-${Date.now().toString(36).toUpperCase()}`;
  const stored = {
    Image_ID: id,
    Title: title,
    Description: sanitizeSpreadsheetText(rec.Description, 400),
    Image_URL: cleanUrl,
    Category: sanitizeSpreadsheetText(rec.Category, 40) || 'Campus',
    Display_Order: Number(rec.Display_Order) || (localGalleryStore.size + 1),
    Is_Active: parseBoolFlag(rec.Is_Active, true)
  };
  localGalleryStore.set(id, stored);
  res.json({ ok: true, record: stored });
});

app.delete('/api/gallery/:id', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const id = String(req.params.id || '').trim();
  if (!id || !localGalleryStore.has(id)) {
    return res.status(404).json({ ok: false, error: 'यह गैलरी प्रविष्टि नहीं मिली।' });
  }
  localGalleryStore.delete(id);
  res.json({ ok: true });
});

// 9. Alumni Corner Fallback API (Public Verified GET, Public Registration POST, Authenticated Admin CRUD)
const ALUMNI_STORE_PATH = path.join(ROOT_DIR, 'data', 'alumni-store.json');
const localAlumniStore = new Map();

function loadLocalAlumniStore() {
  try {
    if (!fs.existsSync(ALUMNI_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(ALUMNI_STORE_PATH, 'utf8'));
    if (Array.isArray(raw)) {
      raw.forEach((item) => {
        if (item && item.Alumni_ID) localAlumniStore.set(String(item.Alumni_ID), item);
      });
    }
  } catch (e) {}
}

function persistLocalAlumniStore() {
  try {
    fs.mkdirSync(path.dirname(ALUMNI_STORE_PATH), { recursive: true });
    fs.writeFileSync(ALUMNI_STORE_PATH, JSON.stringify(Array.from(localAlumniStore.values()), null, 2), 'utf8');
  } catch (e) {}
}

loadLocalAlumniStore();

app.get('/api/alumni', (req, res) => {
  const verified = Array.from(localAlumniStore.values())
    .filter((a) => parseBoolFlag(a.Is_Verified, false))
    .map((a) => ({
      Alumni_ID: a.Alumni_ID,
      Alumni_Name: a.Alumni_Name,
      Batch_Year: a.Batch_Year,
      Last_Class: a.Last_Class,
      Service_Status: a.Service_Status,
      Post_Held: a.Post_Held,
      Organization: a.Organization,
      Current_Location: a.Current_Location,
      Alumni_Message: a.Alumni_Message,
      Is_Verified: true
    }));
  res.json({ ok: true, alumni: verified });
});

app.post('/api/alumni/submit', alumniSubmitLimiter, (req, res) => {
  const rec = (req.body && req.body.record) || req.body || {};
  // Anti-spam honeypot: silently accept & discard bot submissions without persisting
  if (String(rec._hp || rec.website || '').trim()) {
    return res.json({ ok: true, id: 'ALM-FILTERED' });
  }
  const name = sanitizeSpreadsheetText(rec.Alumni_Name, 120);
  const father = sanitizeSpreadsheetText(rec.Father_Name, 120);
  const batchNum = Number(String(rec.Batch_Year || '').trim());
  const post = sanitizeSpreadsheetText(rec.Post_Held, 140);
  const phoneDigits = String(rec.Phone || '').replace(/\D/g, '').slice(-10);

  if (!name || !father || !post) {
    return res.status(400).json({ ok: false, error: 'नाम, पिता का नाम एवं पद अनिवार्य हैं।' });
  }
  if (!Number.isFinite(batchNum) || batchNum < 1942 || batchNum > 2030) {
    return res.status(400).json({ ok: false, error: 'कृपया मान्य उत्तीर्ण बैच वर्ष (1942–2030) दर्ज करें।' });
  }
  if (phoneDigits.length < 10) {
    return res.status(400).json({ ok: false, error: 'कृपया मान्य 10-अंकीय मोबाइल नंबर दर्ज करें।' });
  }

  const id = `ALM-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const stored = {
    Alumni_ID: id,
    Alumni_Name: name,
    Father_Name: father,
    Batch_Year: String(batchNum),
    Last_Class: sanitizeSpreadsheetText(rec.Last_Class, 80) || 'कक्षा 10वीं (Matric)',
    Service_Status: sanitizeSpreadsheetText(rec.Service_Status, 80) || 'Currently Serving',
    Post_Held: post,
    Organization: sanitizeSpreadsheetText(rec.Organization, 140),
    Current_Location: sanitizeSpreadsheetText(rec.Current_Location, 120),
    Phone: phoneDigits,
    Email: sanitizeSpreadsheetText(rec.Email, 120),
    School_Record_Ref: sanitizeSpreadsheetText(rec.School_Record_Ref, 80),
    Alumni_Message: sanitizeSpreadsheetText(rec.Alumni_Message, 240),
    Is_Verified: false,
    Submitted_At: new Date().toISOString().slice(0, 16).replace('T', ' ')
  };
  localAlumniStore.set(id, stored);
  persistLocalAlumniStore();
  res.json({ ok: true, id });
});

app.get('/api/admin/alumni', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  res.json({ ok: true, alumni: Array.from(localAlumniStore.values()).reverse() });
});

app.post('/api/admin/alumni', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const rec = (req.body && req.body.record) || req.body || {};
  const name = sanitizeSpreadsheetText(rec.Alumni_Name, 120);
  if (!name) return res.status(400).json({ ok: false, error: 'पूर्ववर्ती छात्र का नाम अनिवार्य है।' });

  const id = sanitizeSpreadsheetText(rec.Alumni_ID, 40) || `ALM-${Date.now().toString(36).toUpperCase()}`;
  const existing = localAlumniStore.get(id) || {};
  const stored = {
    Alumni_ID: id,
    Alumni_Name: name,
    Father_Name: sanitizeSpreadsheetText(rec.Father_Name, 120),
    Batch_Year: sanitizeSpreadsheetText(rec.Batch_Year, 10),
    Last_Class: sanitizeSpreadsheetText(rec.Last_Class, 80) || 'कक्षा 10वीं (Matric)',
    Service_Status: sanitizeSpreadsheetText(rec.Service_Status, 80) || 'Currently Serving',
    Post_Held: sanitizeSpreadsheetText(rec.Post_Held, 140),
    Organization: sanitizeSpreadsheetText(rec.Organization, 140),
    Current_Location: sanitizeSpreadsheetText(rec.Current_Location, 120),
    Phone: sanitizeSpreadsheetText(rec.Phone, 20),
    Email: sanitizeSpreadsheetText(rec.Email, 120),
    School_Record_Ref: sanitizeSpreadsheetText(rec.School_Record_Ref, 80),
    Alumni_Message: sanitizeSpreadsheetText(rec.Alumni_Message, 240),
    Is_Verified: parseBoolFlag(rec.Is_Verified, existing.Is_Verified || false),
    Submitted_At: existing.Submitted_At || new Date().toISOString().slice(0, 16).replace('T', ' ')
  };
  localAlumniStore.set(id, stored);
  persistLocalAlumniStore();
  res.json({ ok: true, id, record: stored });
});

app.patch('/api/admin/alumni/:id/verify', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const id = String(req.params.id || '').trim();
  const target = localAlumniStore.get(id);
  if (!target) return res.status(404).json({ ok: false, error: 'पूर्ववर्ती छात्र अभिलेख नहीं मिला।' });
  target.Is_Verified = parseBoolFlag(req.body && req.body.isVerified, true);
  localAlumniStore.set(id, target);
  persistLocalAlumniStore();
  res.json({ ok: true, record: target });
});

app.delete('/api/admin/alumni/:id', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  const id = String(req.params.id || '').trim();
  if (!id || !localAlumniStore.has(id)) {
    return res.status(404).json({ ok: false, error: 'पूर्ववर्ती छात्र अभिलेख नहीं मिला।' });
  }
  localAlumniStore.delete(id);
  persistLocalAlumniStore();
  res.json({ ok: true });
});

// 10. Help & Enquiry Dialog Fallback API (Public Rate-Limited POST, Authenticated Admin GET)
const ENQUIRIES_STORE_PATH = path.join(ROOT_DIR, 'data', 'enquiries-store.json');
const localEnquiriesStore = new Map();

function loadLocalEnquiriesStore() {
  try {
    if (!fs.existsSync(ENQUIRIES_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(ENQUIRIES_STORE_PATH, 'utf8'));
    if (Array.isArray(raw)) {
      raw.forEach((item) => {
        if (item && item.Enquiry_ID) localEnquiriesStore.set(String(item.Enquiry_ID), item);
      });
    }
  } catch (e) {}
}

function persistLocalEnquiriesStore() {
  try {
    fs.mkdirSync(path.dirname(ENQUIRIES_STORE_PATH), { recursive: true });
    fs.writeFileSync(ENQUIRIES_STORE_PATH, JSON.stringify(Array.from(localEnquiriesStore.values()), null, 2), 'utf8');
  } catch (e) {}
}

loadLocalEnquiriesStore();

app.post('/api/enquiries/submit', enquirySubmitLimiter, (req, res) => {
  const rec = (req.body && req.body.record) || req.body || {};
  // Anti-spam honeypot: silently accept & discard bot submissions
  if (String(rec._hp || rec.website || '').trim()) {
    return res.json({ ok: true, id: 'ENQ-FILTERED' });
  }
  const fullName = sanitizeSpreadsheetText(rec.Full_Name || rec.name, 100);
  const role = sanitizeSpreadsheetText(rec.Role || rec.role || 'अभिभावक (Parent/Guardian)', 60);
  const phoneDigits = String(rec.Phone || rec.phone || '').replace(/\D/g, '').slice(-10);
  const email = sanitizeSpreadsheetText(rec.Email || rec.email, 120);
  const classInfo = sanitizeSpreadsheetText(rec.Class_Info || rec.classInfo || 'लागू नहीं', 60);
  const topic = sanitizeSpreadsheetText(rec.Topic || rec.topic, 100);
  const message = sanitizeSpreadsheetText(rec.Message || rec.message, 500);

  if (!fullName || !topic || message.length < 5) {
    return res.status(400).json({ ok: false, error: 'कृपया पूरा नाम, पूछताछ का विषय एवं अपना प्रश्न दर्ज करें।' });
  }
  if (phoneDigits.length < 10) {
    return res.status(400).json({ ok: false, error: 'कृपया मान्य 10-अंकीय मोबाइल / व्हाट्सएप नंबर दर्ज करें।' });
  }

  const id = `ENQ-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
  const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const stored = {
    Enquiry_ID: id,
    Submitted_At: nowStr,
    Full_Name: fullName,
    Role: role,
    Phone: phoneDigits,
    Email: email,
    Class_Info: classInfo,
    Topic: topic,
    Message: message,
    Status: 'New',
    Admin_Notes: ''
  };
  localEnquiriesStore.set(id, stored);
  persistLocalEnquiriesStore();
  res.json({ ok: true, id, submittedAt: nowStr });
});

app.get('/api/admin/enquiries', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  res.json({ ok: true, enquiries: Array.from(localEnquiriesStore.values()).reverse() });
});

// ============================================================================
// High-Speed In-Memory Stale-While-Revalidate Google Sheets CMS Proxy Cache
// ============================================================================
const CMS_BUNDLE_FRESH_MS = 3 * 60 * 1000; // 3 minutes fresh
const CMS_BUNDLE_STALE_MS = 30 * 60 * 1000; // 30 minutes serve-stale window
const CMS_FORCE_REFRESH_COOLDOWN_MS = 15 * 1000; // 15s global cooldown on public ?refresh=1
const cmsBundleCache = {
  payload: null,
  fetchedAt: 0,
  lastForcedAt: 0,
  inflight: null
};

function sanitizePublicCmsPayload(json) {
  if (!json || !json.data || typeof json.data !== 'object') return json;
  if (Array.isArray(json.data.teachers)) {
    json.data.teachers = json.data.teachers.map((t) => {
      if (!t || typeof t !== 'object') return t;
      return {
        Teacher_ID: t.Teacher_ID || '',
        Teacher_Name: t.Teacher_Name || '',
        Designation: t.Designation || '',
        Subject: t.Subject || '',
        Qualification: t.Qualification || '',
        Photo_URL: t.Photo_URL || '',
        Is_Active: t.Is_Active
      };
    });
  }
  return json;
}

async function fetchFreshCmsBundleFromGas(forceNoCache = false) {
  if (!forceNoCache && cmsBundleCache.inflight) {
    return cmsBundleCache.inflight;
  }
  const appsScriptUrl = getConfiguredAppsScriptUrl();
  if (!appsScriptUrl) {
    throw new Error('Google Apps Script URL not configured');
  }

  const task = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const qs = forceNoCache
        ? `?action=getPublicBundle&nocache=1&_t=${Date.now()}`
        : `?action=getPublicBundle&_t=${Date.now()}`;
      const resp = await fetch(`${appsScriptUrl}${qs}`, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal
      });
      if (!resp.ok) throw new Error(`Apps Script HTTP ${resp.status}`);
      const rawJson = await resp.json();
      if (!rawJson || !rawJson.ok || !rawJson.data) {
        throw new Error((rawJson && rawJson.error) || 'Invalid Apps Script response');
      }
      const json = sanitizePublicCmsPayload(rawJson);
      cmsBundleCache.payload = json;
      cmsBundleCache.fetchedAt = Date.now();
      return json;
    } finally {
      clearTimeout(timer);
      if (cmsBundleCache.inflight === task) {
        cmsBundleCache.inflight = null;
      }
    }
  })();

  cmsBundleCache.inflight = task;
  return task;
}

app.get('/api/cms-bundle', async (req, res) => {
  const wantsForceRefresh = req.query.refresh === '1' || req.query.nocache === '1';
  const now = Date.now();
  const age = now - cmsBundleCache.fetchedAt;
  const hasCache = Boolean(cmsBundleCache.payload);

  // Throttle public ?refresh=1 calls to prevent upstream Apps Script quota exhaustion
  let forceRefresh = wantsForceRefresh;
  if (wantsForceRefresh && hasCache) {
    const authMatch = String(req.headers.authorization || '').match(/^Bearer\s+([A-Za-z0-9._-]{12,256})$/);
    const cachedAdmin = authMatch ? verifiedAdminTokenCache.get(authMatch[1]) : null;
    const isVerifiedAdmin = Boolean(cachedAdmin && now - cachedAdmin.verifiedAt < TOKEN_CACHE_TTL_MS);
    if (!isVerifiedAdmin && now - cmsBundleCache.lastForcedAt < CMS_FORCE_REFRESH_COOLDOWN_MS) {
      res.setHeader('X-CMS-Cache', 'HIT-THROTTLED');
      res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
      return res.json(cmsBundleCache.payload);
    }
    cmsBundleCache.lastForcedAt = now;
  }

  if (!forceRefresh && hasCache && age < CMS_BUNDLE_FRESH_MS) {
    res.setHeader('X-CMS-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    return res.json(cmsBundleCache.payload);
  }

  if (!forceRefresh && hasCache && age < CMS_BUNDLE_STALE_MS) {
    // Instant stale response while revalidating silently in the background
    fetchFreshCmsBundleFromGas(false).catch(() => {});
    res.setHeader('X-CMS-Cache', 'STALE');
    res.setHeader('Cache-Control', 'public, max-age=10, stale-while-revalidate=60');
    return res.json(cmsBundleCache.payload);
  }

  try {
    const fresh = await fetchFreshCmsBundleFromGas(forceRefresh);
    res.setHeader('X-CMS-Cache', 'MISS');
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    return res.json(fresh);
  } catch (err) {
    if (hasCache) {
      res.setHeader('X-CMS-Cache', 'FALLBACK');
      return res.json(cmsBundleCache.payload);
    }
    return res.status(502).json({ ok: false, error: err.message || 'Live CMS fetch failed' });
  }
});

app.post('/api/cms-cache/invalidate', async (req, res) => {
  const admin = await verifyAdminRequest(req, res);
  if (!admin) return;
  cmsBundleCache.fetchedAt = 0;
  cmsBundleCache.lastForcedAt = 0;
  fetchFreshCmsBundleFromGas(true).catch(() => {});
  res.json({ ok: true });
});

// ============================================================================
// PWA Manifest, Service Worker & Icons
// ============================================================================
app.get('/manifest.json', (req, res) => {
  res.type('application/manifest+json');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(ROOT_DIR, 'manifest.json'));
});

app.get('/sw.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(ROOT_DIR, 'sw.js'));
});

['icon.svg', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png', 'apple-touch-icon.png'].forEach((file) => {
  app.get(`/${file}`, (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.sendFile(path.join(ROOT_DIR, 'public', file));
  });
});

app.get('/robots.txt', (req, res) => {
  res.type('text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(ROOT_DIR, 'robots.txt'));
});

app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(path.join(ROOT_DIR, 'sitemap.xml'));
});

// ============================================================================
// Static Website & Admin Portal Hosting (Clean Extensionless URLs)
// ============================================================================
const staticCodeOpts = {
  etag: true,
  lastModified: true,
  setHeaders(res, filePath) {
    if (res.req && res.req.query && res.req.query.v) {
      res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    } else if (/\.(jpg|jpeg|png|webp|svg|ico)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=300, must-revalidate');
    }
  }
};

app.use('/css', express.static(path.join(ROOT_DIR, 'css'), staticCodeOpts));
app.use('/js', express.static(path.join(ROOT_DIR, 'js'), staticCodeOpts));
app.use('/src/assets/images', express.static(path.join(ROOT_DIR, 'src', 'assets', 'images'), { maxAge: '7d', etag: true }));

// Redirect legacy .html URLs to clean extensionless URLs
app.get('/index.html', (req, res) => {
  const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  res.redirect(301, `/index${qs}`);
});
app.get('/admin/login.html', (req, res) => {
  const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  res.redirect(301, `/admin/login${qs}`);
});
app.get('/admin/dashboard.html', (req, res) => {
  const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
  res.redirect(301, `/admin/dashboard${qs}`);
});

// Clean extensionless Admin routes
app.get(['/admin', '/admin/', '/admin/login'], (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(ROOT_DIR, 'admin', 'login.html'));
});
app.get('/admin/dashboard', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(ROOT_DIR, 'admin', 'dashboard.html'));
});
app.use('/admin', express.static(path.join(ROOT_DIR, 'admin'), { ...staticCodeOpts, index: false }));

// Clean extensionless Public Portal routes (index, marksheet, notice, etc.)
const PUBLIC_SPA_ROUTES = [
  '/',
  '/index',
  '/home',
  '/marksheet',
  '/result',
  '/notice',
  '/legacy',
  '/ncc',
  '/alumni',
  '/gallery',
  '/admission',
  '/timetable',
  '/portal',
  '/syllabus',
  '/calendar',
  '/forms',
  '/apaar',
  '/filo'
];
app.get(PUBLIC_SPA_ROUTES, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(ROOT_DIR, 'index.html'));
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', cmsCacheWarm: Boolean(cmsBundleCache.payload) });
});

app.use((req, res) => {
  res.status(404).send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
  // Pre-warm Google Sheets CMS bundle into RAM immediately on startup
  setTimeout(() => {
    fetchFreshCmsBundleFromGas(false).catch(() => {});
  }, 400);
});

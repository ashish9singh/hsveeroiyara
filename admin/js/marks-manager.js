/**
 * ============================================================================
 * Digital Marksheet / Students_Marks Management Module (admin/js/marks-manager.js)
 * ============================================================================
 * Supports BOTH BSEB Matric (Class 9-10) AND BSEB Intermediate (Class 11-12):
 * - Class 9-10: Hindi, Sanskrit, Maths, Social Science, Science (500) + English*
 * - Class 11-12: Compulsory Hindi (100) + Compulsory English (100) +
 *   3 Elective Papers (Practical 70 Th + 30 Pr OR Full Theory 100) = 500 +
 *   1 Optional Additional Paper (excluded from 500 total & division).
 * - 100% browser-based Excel (.xlsx) & CSV template generation and parsing via
 *   SheetJS so it works seamlessly on GitHub Pages AND Express.
 */
let adminMarksCache = [];
let pendingExcelMarksRows = [];
let pendingPreviewMode = "9-10";
let adminMarksCanWrite = false;
let adminMarksCanDelete = false;

const MARKS_TEMPLATE_HEADERS_9_10 = [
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

const MARKS_COLUMN_WIDTHS_9_10 = [
  15, 14, 32, 24, 22, 18, 10, 9, 10, 12, 24, 14, 16, 16, 10, 10, 10, 15, 10, 10, 13
];

const MARKS_TEMPLATE_HEADERS_11_12 = [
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
  "English",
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
  "Is_Published"
];

const MARKS_COLUMN_WIDTHS_11_12 = [
  15, 14, 32, 24, 22, 18, 10, 9, 10, 12, 24, 14, 16, 16,
  10, 10,
  20, 16, 18,
  20, 16, 18,
  20, 16, 18,
  20, 16, 18,
  13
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
  // Class 9-10 subjects
  hindi: "Hindi",
  comphindi: "Hindi",
  compulsoryhindi: "Hindi",
  sanskrit: "Sanskrit",
  maths: "Maths",
  math: "Maths",
  mathematics: "Maths",
  socialscience: "Social_Science",
  sst: "Social_Science",
  science: "Science",
  english: "English",
  compenglish: "Comp_English",
  compulsoryenglish: "Comp_English",
  // Class 11-12 elective & additional columns
  elective1subject: "Elective_1_Subject",
  elective1name: "Elective_1_Subject",
  elec1subject: "Elective_1_Subject",
  elective1theory: "Elective_1_Theory",
  elec1theory: "Elective_1_Theory",
  elective1th: "Elective_1_Theory",
  elective1practical: "Elective_1_Practical",
  elec1practical: "Elective_1_Practical",
  elective1pr: "Elective_1_Practical",
  elective1total: "Elective_1_Total",
  elective1marks: "Elective_1_Total",
  elective2subject: "Elective_2_Subject",
  elective2name: "Elective_2_Subject",
  elec2subject: "Elective_2_Subject",
  elective2theory: "Elective_2_Theory",
  elec2theory: "Elective_2_Theory",
  elective2th: "Elective_2_Theory",
  elective2practical: "Elective_2_Practical",
  elec2practical: "Elective_2_Practical",
  elective2pr: "Elective_2_Practical",
  elective2total: "Elective_2_Total",
  elective2marks: "Elective_2_Total",
  elective3subject: "Elective_3_Subject",
  elective3name: "Elective_3_Subject",
  elec3subject: "Elective_3_Subject",
  elective3theory: "Elective_3_Theory",
  elec3theory: "Elective_3_Theory",
  elective3th: "Elective_3_Theory",
  elective3practical: "Elective_3_Practical",
  elec3practical: "Elective_3_Practical",
  elective3pr: "Elective_3_Practical",
  elective3total: "Elective_3_Total",
  elective3marks: "Elective_3_Total",
  additionalsubject: "Additional_Subject",
  additionalname: "Additional_Subject",
  addsubject: "Additional_Subject",
  additionaltheory: "Additional_Theory",
  addtheory: "Additional_Theory",
  additionalth: "Additional_Theory",
  additionalpractical: "Additional_Practical",
  addpractical: "Additional_Practical",
  additionalpr: "Additional_Practical",
  additionaltotal: "Additional_Total",
  additionalmarks: "Additional_Total",
  subjectdetails: "Subject_Details",
  ispublished: "Is_Published",
  published: "Is_Published"
};

function getAllInterSubjectOptions(stream) {
  if (typeof BSEB_INTER_SUBJECTS === "undefined") {
    return [
      { name: "Physics", labelHi: "भौतिकी (Physics)", hasPractical: true, theoryMax: 70, practicalMax: 30 },
      { name: "Chemistry", labelHi: "रसायनशास्त्र (Chemistry)", hasPractical: true, theoryMax: 70, practicalMax: 30 },
      { name: "Mathematics", labelHi: "गणित (Mathematics)", hasPractical: false, theoryMax: 100, practicalMax: 0 },
      { name: "Biology", labelHi: "जीवविज्ञान (Biology)", hasPractical: true, theoryMax: 70, practicalMax: 30 },
      { name: "Computer Science", labelHi: "कंप्यूटर विज्ञान (Computer Science)", hasPractical: true, theoryMax: 70, practicalMax: 30 }
    ];
  }
  const primary = BSEB_INTER_SUBJECTS[stream] || BSEB_INTER_SUBJECTS.Science;
  const seen = new Set(primary.map((s) => s.name));
  const combined = [...primary];
  Object.values(BSEB_INTER_SUBJECTS).forEach((arr) => {
    arr.forEach((s) => {
      if (!seen.has(s.name)) {
        seen.add(s.name);
        combined.push(s);
      }
    });
  });
  return combined;
}

function populateSeniorSubjectDropdowns(stream, preserveValues = false) {
  const options = getAllInterSubjectOptions(stream);
  const defaults = typeof getDefaultInterElectivesForStream === "function"
    ? getDefaultInterElectivesForStream(stream)
    : ["Physics", "Chemistry", "Mathematics"];

  const slotConfigs = [
    { id: "markElec1Sub", defaultSub: defaults[0], isOptional: false },
    { id: "markElec2Sub", defaultSub: defaults[1], isOptional: false },
    { id: "markElec3Sub", defaultSub: defaults[2], isOptional: false },
    { id: "markAddSub", defaultSub: "", isOptional: true }
  ];

  slotConfigs.forEach((cfg, idx) => {
    const sel = document.getElementById(cfg.id);
    if (!sel) return;
    const prevVal = preserveValues ? sel.value : "";
    sel.innerHTML = "";
    if (cfg.isOptional) {
      const noneOpt = document.createElement("option");
      noneOpt.value = "";
      noneOpt.textContent = "— कोई अतिरिक्त विषय नहीं (None) —";
      sel.appendChild(noneOpt);
    }
    options.forEach((item) => {
      const opt = document.createElement("option");
      opt.value = item.name;
      opt.textContent = `${item.labelHi} ${item.hasPractical ? "[70+30]" : "[100]"}`;
      sel.appendChild(opt);
    });
    if (prevVal && Array.from(sel.options).some((o) => o.value === prevVal)) {
      sel.value = prevVal;
    } else {
      sel.value = cfg.defaultSub;
    }
    handleSeniorSubjectChange(idx + 1);
  });
}

function handleSeniorSubjectChange(slotNum) {
  const isAdd = slotNum === 4;
  const subEl = document.getElementById(isAdd ? "markAddSub" : `markElec${slotNum}Sub`);
  const thEl = document.getElementById(isAdd ? "markAddTh" : `markElec${slotNum}Th`);
  const prEl = document.getElementById(isAdd ? "markAddPr" : `markElec${slotNum}Pr`);
  const badgeEl = document.getElementById(isAdd ? "markAddModeBadge" : `markElec${slotNum}ModeBadge`);
  if (!subEl || !thEl || !prEl) return;

  const subName = String(subEl.value || "").trim();
  const isSenior = ["XI", "XII"].includes(document.getElementById("markClassInput")?.value || "");

  if (isAdd && !subName) {
    thEl.value = "";
    prEl.value = "";
    thEl.disabled = true;
    prEl.disabled = true;
    thEl.required = false;
    prEl.required = false;
    if (badgeEl) badgeEl.textContent = "वैकल्पिक (चयनित नहीं)";
    if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
    return;
  }

  const hasPractical = typeof isBsebPracticalSubject === "function" ? isBsebPracticalSubject(subName) : false;
  thEl.disabled = false;
  thEl.max = hasPractical ? "70" : "100";
  thEl.placeholder = hasPractical ? "0–70" : "0–100";
  thEl.required = isSenior && !isAdd;

  if (hasPractical) {
    prEl.disabled = false;
    prEl.max = "30";
    prEl.placeholder = "0–30";
    prEl.required = isSenior && !isAdd;
    if (badgeEl) badgeEl.textContent = "प्रायोगिक: 70 सैद्धांतिक + 30 प्रायोगिक";
  } else {
    prEl.value = "";
    prEl.disabled = true;
    prEl.placeholder = "लागू नहीं";
    prEl.required = false;
    if (badgeEl) badgeEl.textContent = "पूर्ण सैद्धांतिक: 100 अंक";
  }

  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
}

function handleMarkStreamChange() {
  const cls = document.getElementById("markClassInput")?.value || "IX";
  if (cls !== "XI" && cls !== "XII") return;
  const stream = document.getElementById("markStreamInput")?.value || "Science";
  populateSeniorSubjectDropdowns(stream, false);
  if (typeof updateLiveMarkSummaryPreview === "function") updateLiveMarkSummaryPreview();
}

function handleMarkClassChange() {
  const clsEl = document.getElementById("markClassInput");
  const streamEl = document.getElementById("markStreamInput");
  const sec910 = document.getElementById("marksSection9to10");
  const sec1112 = document.getElementById("marksSection11to12");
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

  if (sec910) {
    sec910.classList.toggle("hidden", isSenior);
    sec910.querySelectorAll("input[type='number']").forEach((inp) => {
      inp.required = !isSenior;
    });
  }
  if (sec1112) {
    sec1112.classList.toggle("hidden", !isSenior);
    const compHi = document.getElementById("markCompHindiInput");
    const compEn = document.getElementById("markCompEnglishInput");
    if (compHi) compHi.required = isSenior;
    if (compEn) compEn.required = isSenior;
    if (isSenior) {
      populateSeniorSubjectDropdowns(streamEl.value || "Science", true);
    } else {
      for (let i = 1; i <= 4; i++) {
        const th = document.getElementById(i === 4 ? "markAddTh" : `markElec${i}Th`);
        const pr = document.getElementById(i === 4 ? "markAddPr" : `markElec${i}Pr`);
        if (th) th.required = false;
        if (pr) pr.required = false;
      }
    }
  }

  if (typeof updateLiveMarkSummaryPreview === "function") {
    updateLiveMarkSummaryPreview();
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
 * Generates and downloads formatted Excel (.xlsx) templates completely in the
 * browser for BOTH Class 9-10 (Matric) and Class 11-12 (Inter +2).
 */
function downloadMarksExcelTemplate(level = "9-10") {
  clearAdminErrorBanner();
  const isSenior = String(level) === "11-12";
  const headers = isSenior ? MARKS_TEMPLATE_HEADERS_11_12 : MARKS_TEMPLATE_HEADERS_9_10;
  const colWidths = isSenior ? MARKS_COLUMN_WIDTHS_11_12 : MARKS_COLUMN_WIDTHS_9_10;
  const fileName = isSenior
    ? "Students_Marks_Class_11_12_Template.xlsx"
    : "Students_Marks_Class_9_10_Template.xlsx";

  try {
    if (typeof window.XLSX !== "undefined" && window.XLSX.utils) {
      const wb = window.XLSX.utils.book_new();
      const wsMarks = window.XLSX.utils.aoa_to_sheet([headers]);
      wsMarks["!cols"] = colWidths.map((wch) => ({ wch }));
      window.XLSX.utils.book_append_sheet(wb, wsMarks, "Students_Marks");

      const guideRows = isSenior
        ? [
            ["कॉलम / Column", "कक्षा 11वीं एवं 12वीं (BSEB Inter +2) भरने के नियम"],
            ["Class & Stream", "Class में XI या XII लिखें; Stream में Science, Arts या Commerce लिखें।"],
            ["Student_Name_English", "अनिवार्य — छात्र का पूरा नाम अंग्रेजी CAPITAL अक्षरों में लिखें।"],
            ["Verification_Code", "अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक लिखें।"],
            ["Hindi & English (अनिवार्य भाषा)", "दोनों अनिवार्य भाषा विषय हैं — प्रत्येक पूर्ण सैद्धांतिक 100 अंक (0–100)। कुल 200 अंक।"],
            ["Elective 1, 2, 3 (3 ऐच्छिक विषय)", "कुल 3 ऐच्छिक विषय चुनें (प्रत्येक 100 अंक = 300; हिन्दी+अंग्रेजी मिलाकर कुल 500 अंक)।"],
            ["प्रायोगिक विषय (70 Theory + 30 Practical)", "Physics, Chemistry, Biology, Computer Science, Agriculture, Geography, Psychology, Home Science, Music, Entrepreneurship — Theory (0–70) व Practical (0–30) भरें।"],
            ["पूर्ण सैद्धांतिक विषय (100 Theory)", "Mathematics, History, Political Science, Economics, Sociology, Philosophy, Accountancy, Business Studies — Theory (0–100) भरें और Practical खाली या 0 छोड़ें।"],
            ["Additional (अतिरिक्त विषय — वैकल्पिक)", "यदि छात्र ने अतिरिक्त विषय रखा है तो Additional_Subject, Additional_Theory व Additional_Practical भरें (अन्यथा खाली छोड़ें)। यह कुल 500 योग में नहीं जुड़ता।"],
            ["Is_Published", "ऑनलाइन अंकपत्र दिखाने हेतु TRUE और छिपाने हेतु FALSE लिखें।"]
          ]
        : [
            ["कॉलम / Column", "कक्षा 9वीं एवं 10वीं (BSEB Matric) भरने के नियम"],
            ["Result_ID", "अद्वितीय ID (जैसे MRK-01)। खाली छोड़ने पर सिस्टम स्वतः नया ID बना देगा।"],
            ["Class & Stream", "Class में IX या X (अथवा 9 या 10) लिखें; Stream में General लिखें।"],
            ["Student_Name_English", "अनिवार्य — छात्र का पूरा नाम अंग्रेजी CAPITAL अक्षरों में लिखें।"],
            ["Verification_Code", "अनिवार्य — ठीक 4 अंकों का सत्यापन पिन या आधार के अंतिम 4 अंक लिखें।"],
            ["5 मुख्य विषय (500 अंक)", "Hindi, Sanskrit, Maths, Social_Science, Science में 0 से 100 के बीच कुल प्राप्तांक भरें।"],
            ["English (अनिवार्य, योग से बाहर)", "English में 0 से 100 के बीच अंक भरें (बिहार बोर्ड मैट्रिक नियमानुसार 500 के योग में शामिल नहीं)।"],
            ["Is_Published", "ऑनलाइन अंकपत्र दिखाने हेतु TRUE और छिपाने हेतु FALSE लिखें।"]
          ];

      const wsGuide = window.XLSX.utils.aoa_to_sheet(guideRows);
      wsGuide["!cols"] = [{ wch: 30 }, { wch: 92 }];
      window.XLSX.utils.book_append_sheet(wb, wsGuide, "Instructions");

      const arrayOut = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([arrayOut], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      triggerClientBlobDownload(blob, fileName);
      showAdminToast(`Excel टेम्पलेट (${fileName}) सफलतापूर्वक डाउनलोड हो गया!`, "success");
      return;
    }

    downloadMarksCsvTemplate(level);
  } catch (err) {
    showAdminErrorBanner("Excel टेम्पलेट डाउनलोड करने में त्रुटि: " + (err.message || err));
  }
}

/**
 * Generates and downloads UTF-8 BOM CSV templates for Class 9-10 or 11-12.
 */
function downloadMarksCsvTemplate(level = "9-10") {
  clearAdminErrorBanner();
  const isSenior = String(level) === "11-12";
  const headers = isSenior ? MARKS_TEMPLATE_HEADERS_11_12 : MARKS_TEMPLATE_HEADERS_9_10;
  const fileName = isSenior
    ? "Students_Marks_Class_11_12.csv"
    : "Students_Marks_Class_9_10.csv";

  try {
    const csvContent = "\uFEFF" + headers.join(",") + "\r\n";
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerClientBlobDownload(blob, fileName);
    showAdminToast(`CSV टेम्पलेट (${fileName}) सफलतापूर्वक डाउनलोड हो गया!`, "success");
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

function parseClientMarkInRange(raw, maxVal = 100) {
  if (raw === undefined || raw === null || String(raw).trim() === "") return 0;
  const cleaned = String(raw).trim();
  if (cleaned === "-" || cleaned === "—" || cleaned.toUpperCase() === "NA" || cleaned.toUpperCase() === "N/A") {
    return 0;
  }
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0 || n > maxVal) return null;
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

function parseSeniorPaperSlot(subjectName, rawTheory, rawPractical, rawTotal, slotLabel, rowIndex, studentName) {
  const cleanSub = sanitizeClientSpreadsheetText(subjectName, 60);
  const hasPractical = typeof isBsebPracticalSubject === "function" ? isBsebPracticalSubject(cleanSub) : false;

  const hasTh = rawTheory !== undefined && rawTheory !== null && String(rawTheory).trim() !== "";
  const hasPr = rawPractical !== undefined && rawPractical !== null && String(rawPractical).trim() !== "";
  const hasTot = rawTotal !== undefined && rawTotal !== null && String(rawTotal).trim() !== "";

  if (!hasTh && !hasPr && hasTot) {
    const tot = parseClientMarkInRange(rawTotal, 100);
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
    const th = parseClientMarkInRange(rawTheory, 70);
    const pr = parseClientMarkInRange(rawPractical, 30);
    if (th === null) {
      return {
        error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} प्रायोगिक विषय है — सैद्धांतिक (Theory) अंक 0 से 70 के बीच होने चाहिए।`
      };
    }
    if (pr === null) {
      return {
        error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} प्रायोगिक विषय है — प्रायोगिक (Practical) अंक 0 से 30 के बीच होने चाहिए।`
      };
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

  const th = parseClientMarkInRange(rawTheory, 100);
  const pr = parseClientMarkInRange(rawPractical, 30);
  if (th === null) {
    return {
      error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} पूर्ण सैद्धांतिक विषय है — अंक 0 से 100 के बीच होने चाहिए।`
    };
  }
  if (pr === null || pr > 0) {
    return {
      error: `पंक्ति ${rowIndex} (${studentName}): ${cleanSub} पूर्ण सैद्धांतिक (100 अंक) विषय है — इसमें प्रायोगिक अंक 0 या खाली होने चाहिए।`
    };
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

function validateClientMarkRow(rawObj, rowIndex, isSeniorTemplate) {
  const nameEn = sanitizeClientSpreadsheetText(rawObj.Student_Name_English, 100).toUpperCase();
  const pinDigits = String(rawObj.Verification_Code ?? "").replace(/\D/g, "");
  const pin = pinDigits.length >= 4 ? pinDigits.slice(-4) : pinDigits;

  if (!nameEn) {
    return { record: null, warning: `पंक्ति ${rowIndex}: Student_Name_English खाली है (छोड़ दी गई)।` };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): Verification_Code ठीक 4 अंकों का होना चाहिए (छोड़ दी गई)।` };
  }

  const cls = normalizeClientClassValue(rawObj.Class || (isSeniorTemplate ? "XII" : "X"));
  const isSeniorClass = cls === "XI" || cls === "XII";
  const stream = normalizeClientStreamValue(cls, rawObj.Stream);
  const resultId = sanitizeClientSpreadsheetText(rawObj.Result_ID, 40) || `MRK-${Date.now().toString(36).toUpperCase()}-${rowIndex}`;

  const baseRecord = {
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
    Is_Published: isTruthyFlag(rawObj.Is_Published, true)
  };

  // Class 11-12 Intermediate Template Mode (Compulsory Hindi + English + 3 Electives + Optional Additional)
  const hasSeniorColumns =
    isSeniorTemplate ||
    rawObj.Elective_1_Subject !== undefined ||
    rawObj.Elective_1_Theory !== undefined ||
    rawObj.Comp_English !== undefined;

  if (isSeniorClass && hasSeniorColumns) {
    const compHindi = parseClientMarkInRange(rawObj.Hindi, 100);
    const compEnglish = parseClientMarkInRange(
      rawObj.Comp_English !== undefined ? rawObj.Comp_English : rawObj.English,
      100
    );
    if (compHindi === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): अनिवार्य हिन्दी (Hindi) के अंक 0 से 100 के बीच होने चाहिए।` };
    }
    if (compEnglish === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): अनिवार्य अंग्रेजी (English) के अंक 0 से 100 के बीच होने चाहिए।` };
    }

    const defaultElecs = typeof getDefaultInterElectivesForStream === "function"
      ? getDefaultInterElectivesForStream(stream)
      : ["Physics", "Chemistry", "Mathematics"];

    const e1 = parseSeniorPaperSlot(
      rawObj.Elective_1_Subject || defaultElecs[0],
      rawObj.Elective_1_Theory,
      rawObj.Elective_1_Practical,
      rawObj.Elective_1_Total,
      "Elective 1",
      rowIndex,
      nameEn
    );
    if (e1.error) return { record: null, warning: e1.error };

    const e2 = parseSeniorPaperSlot(
      rawObj.Elective_2_Subject || defaultElecs[1],
      rawObj.Elective_2_Theory,
      rawObj.Elective_2_Practical,
      rawObj.Elective_2_Total,
      "Elective 2",
      rowIndex,
      nameEn
    );
    if (e2.error) return { record: null, warning: e2.error };

    const e3 = parseSeniorPaperSlot(
      rawObj.Elective_3_Subject || defaultElecs[2],
      rawObj.Elective_3_Theory,
      rawObj.Elective_3_Practical,
      rawObj.Elective_3_Total,
      "Elective 3",
      rowIndex,
      nameEn
    );
    if (e3.error) return { record: null, warning: e3.error };

    const addName = sanitizeClientSpreadsheetText(rawObj.Additional_Subject, 60);
    let addSlot = null;
    if (addName) {
      const parsedAdd = parseSeniorPaperSlot(
        addName,
        rawObj.Additional_Theory,
        rawObj.Additional_Practical,
        rawObj.Additional_Total,
        "Additional",
        rowIndex,
        nameEn
      );
      if (parsedAdd.error) return { record: null, warning: parsedAdd.error };
      addSlot = parsedAdd;
    }

    const detailsObj = {
      format: "BSEB_11_12",
      compHindi: { subject: "Hindi", theory: compHindi, practical: 0, total: compHindi, hasPractical: false, theoryMax: 100, practicalMax: 0 },
      compEnglish: { subject: "English", theory: compEnglish, practical: 0, total: compEnglish, hasPractical: false, theoryMax: 100, practicalMax: 0 },
      electives: [e1, e2, e3],
      additional: addSlot
    };

    return {
      record: {
        ...baseRecord,
        // Backward-compatible 6 aggregate numeric columns (so existing Sheets never error!)
        Hindi: compHindi,
        Sanskrit: compEnglish,
        Maths: e1.total,
        Social_Science: e2.total,
        Science: e3.total,
        English: addSlot ? addSlot.total : 0,
        // Explicit Class 11-12 structured columns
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
        Additional_Subject: addSlot ? addSlot.subject : "",
        Additional_Theory: addSlot ? addSlot.theory : "",
        Additional_Practical: addSlot ? addSlot.practical : "",
        Subject_Details: JSON.stringify(detailsObj)
      },
      warning: null
    };
  }

  // Class 9-10 Matric Mode (or legacy 6-column format)
  const subjectKeys = ["Hindi", "Sanskrit", "Maths", "Social_Science", "Science", "English"];
  const marks = {};
  for (const key of subjectKeys) {
    const parsed = parseClientMarkInRange(rawObj[key], 100);
    if (parsed === null) {
      return { record: null, warning: `पंक्ति ${rowIndex} (${nameEn}): ${key} के अंक 0 से 100 के बीच होने चाहिए (छोड़ दी गई)।` };
    }
    marks[key] = parsed;
  }

  return {
    record: {
      ...baseRecord,
      ...marks,
      Subject_Details: rawObj.Subject_Details || ""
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
    throw new Error("फ़ाइल के कॉलम सही नहीं हैं। कृपया ऊपर से डाउनलोड किए गए कक्षा 9–10 या कक्षा 11–12 टेम्पलेट का उपयोग करें।");
  }

  const isSeniorTemplate =
    headers.includes("Elective_1_Subject") ||
    headers.includes("Elective_1_Theory") ||
    headers.includes("Elective_1_Total");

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

    const { record, warning } = validateClientMarkRow(rawObj, r + 1, isSeniorTemplate);
    if (warning) warnings.push(warning);
    if (record) validRows.push(record);
  }

  return { rows: validRows, warnings, mode: isSeniorTemplate ? "11-12" : "9-10" };
}

function clearMarksPreview() {
  pendingExcelMarksRows = [];
  pendingPreviewMode = "9-10";
  const box = document.getElementById("marksPreviewBox");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const fileInput = document.getElementById("marksExcelFileInput");
  if (box) box.classList.add("hidden");
  if (syncBtn) syncBtn.disabled = true;
  if (fileInput) fileInput.value = "";
}

function renderMarksPreviewTable(rows, mode) {
  const thead = document.getElementById("marksPreviewThead");
  const tbody = document.getElementById("marksPreviewTbody");
  if (!tbody) return;

  if (thead) {
    if (mode === "11-12") {
      thead.innerHTML = `
        <tr>
          <th class="px-2.5 py-2">नाम (English)</th>
          <th class="px-2.5 py-2">पिन</th>
          <th class="px-2.5 py-2">कक्षा / संकाय</th>
          <th class="px-2.5 py-2 text-center">हिन्दी</th>
          <th class="px-2.5 py-2 text-center">अंग्रेजी</th>
          <th class="px-2.5 py-2">ऐच्छिक 1</th>
          <th class="px-2.5 py-2">ऐच्छिक 2</th>
          <th class="px-2.5 py-2">ऐच्छिक 3</th>
          <th class="px-2.5 py-2">अतिरिक्त</th>
          <th class="px-2.5 py-2 text-center">योग / 500</th>
        </tr>
      `;
    } else {
      thead.innerHTML = `
        <tr>
          <th class="px-2.5 py-2">नाम (English)</th>
          <th class="px-2.5 py-2">पिन</th>
          <th class="px-2.5 py-2">कक्षा / संकाय</th>
          <th class="px-2.5 py-2 text-center">हिन्दी</th>
          <th class="px-2.5 py-2 text-center">संस्कृत</th>
          <th class="px-2.5 py-2 text-center">गणित</th>
          <th class="px-2.5 py-2 text-center">सा. वि.</th>
          <th class="px-2.5 py-2 text-center">विज्ञान</th>
          <th class="px-2.5 py-2 text-center">अंग्रेजी*</th>
        </tr>
      `;
    }
  }

  tbody.innerHTML = "";
  rows.slice(0, 100).forEach((r) => {
    const clsLabel = r.Class === "XI" || r.Class === "XII"
      ? `${r.Class} (${r.Stream || "Science"})`
      : `${r.Class} - ${r.Section || "A"}`;
    const tr = document.createElement("tr");

    if (mode === "11-12") {
      const total = Number(r.Hindi || 0) + Number(r.Sanskrit || 0) + Number(r.Maths || 0) + Number(r.Social_Science || 0) + Number(r.Science || 0);
      const fmtPaper = (sub, th, pr, tot) => {
        if (!sub) return "—";
        const isPr = typeof isBsebPracticalSubject === "function" && isBsebPracticalSubject(sub);
        return isPr ? `${sub}: ${th}+${pr}=${tot}` : `${sub}: ${tot}`;
      };
      tr.innerHTML = `
        <td class="px-2.5 py-1.5 font-extrabold">${escapeHtml(r.Student_Name_English)}</td>
        <td class="px-2.5 py-1.5 font-mono">${escapeHtml(r.Verification_Code)}</td>
        <td class="px-2.5 py-1.5">${escapeHtml(clsLabel)}</td>
        <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Hindi)}</td>
        <td class="px-2.5 py-1.5 text-center">${escapeHtml(r.Comp_English ?? r.Sanskrit)}</td>
        <td class="px-2.5 py-1.5 whitespace-nowrap">${escapeHtml(fmtPaper(r.Elective_1_Subject, r.Elective_1_Theory, r.Elective_1_Practical, r.Maths))}</td>
        <td class="px-2.5 py-1.5 whitespace-nowrap">${escapeHtml(fmtPaper(r.Elective_2_Subject, r.Elective_2_Theory, r.Elective_2_Practical, r.Social_Science))}</td>
        <td class="px-2.5 py-1.5 whitespace-nowrap">${escapeHtml(fmtPaper(r.Elective_3_Subject, r.Elective_3_Theory, r.Elective_3_Practical, r.Science))}</td>
        <td class="px-2.5 py-1.5 whitespace-nowrap t-text-muted">${escapeHtml(r.Additional_Subject ? fmtPaper(r.Additional_Subject, r.Additional_Theory, r.Additional_Practical, r.English) : "—")}</td>
        <td class="px-2.5 py-1.5 text-center font-black text-emerald-600">${total}</td>
      `;
    } else {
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
    }
    tbody.appendChild(tr);
  });
}

async function handleMarksExcelPreview() {
  const fileInput = document.getElementById("marksExcelFileInput");
  const previewBtn = document.getElementById("marksPreviewBtn");
  const syncBtn = document.getElementById("marksBulkSyncBtn");
  const box = document.getElementById("marksPreviewBox");
  const summary = document.getElementById("marksPreviewSummary");
  const warnBox = document.getElementById("marksPreviewWarnings");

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
    pendingPreviewMode = parsed.mode;

    renderMarksPreviewTable(pendingExcelMarksRows, pendingPreviewMode);

    if (summary) {
      const modeLabel = parsed.mode === "11-12" ? "कक्षा 11–12 इंटरमीडिएट प्रारूप" : "कक्षा 9–10 मैट्रिक प्रारूप";
      summary.textContent = `✓ ${modeLabel}: कुल ${pendingExcelMarksRows.length} मान्य छात्र रिकॉर्ड सिंक के लिए तैयार हैं।`;
    }

    if (warnBox) {
      const warns = Array.isArray(parsed.warnings) ? parsed.warnings : [];
      if (warns.length > 0) {
        warnBox.innerHTML = warns.slice(0, 10).map((w) => `<div>⚠ ${escapeHtml(w)}</div>`).join("");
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
      String(r.Stream || "").toLowerCase().includes(q) ||
      String(r.Elective_1_Subject || "").toLowerCase().includes(q) ||
      String(r.Elective_2_Subject || "").toLowerCase().includes(q) ||
      String(r.Elective_3_Subject || "").toLowerCase().includes(q)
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

    let subHint = "";
    if (isSenior && r.Elective_1_Subject) {
      subHint = `${r.Elective_1_Subject}, ${r.Elective_2_Subject || ""}, ${r.Elective_3_Subject || ""}`;
    }

    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2">
        <div class="font-extrabold">${escapeHtml(r.Student_Name_English || "")}</div>
        <div class="text-[11px] t-text-muted">${escapeHtml(r.Student_Name_Hindi || "")}</div>
      </td>
      <td class="px-3 py-2 font-mono font-bold">${escapeHtml(r.Verification_Code || "")}</td>
      <td class="px-3 py-2 text-xs">
        <div>${escapeHtml(classBadge)}</div>
        ${subHint ? `<div class="text-[10px] t-text-muted truncate max-w-[180px]">${escapeHtml(subHint)}</div>` : ""}
      </td>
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

function parseSavedSeniorDetails(r) {
  if (r && r.Subject_Details) {
    try {
      const parsed = typeof r.Subject_Details === "string" ? JSON.parse(r.Subject_Details) : r.Subject_Details;
      if (parsed && Array.isArray(parsed.electives)) return parsed;
    } catch (e) {}
  }
  if (r && (r.Elective_1_Subject || r.Elective_2_Subject || r.Elective_3_Subject)) {
    const build = (sub, th, pr, fallbackTot) => {
      if (!sub) return null;
      const isPr = typeof isBsebPracticalSubject === "function" && isBsebPracticalSubject(sub);
      const tVal = th !== undefined && th !== "" ? Number(th) : (isPr ? Math.min(Number(fallbackTot || 0), 70) : Number(fallbackTot || 0));
      const pVal = pr !== undefined && pr !== "" ? Number(pr) : (isPr ? Math.max(0, Number(fallbackTot || 0) - tVal) : 0);
      return { subject: sub, theory: tVal, practical: pVal, total: tVal + pVal, hasPractical: isPr };
    };
    return {
      compHindi: { total: Number(r.Hindi || 0) },
      compEnglish: { total: Number(r.Comp_English ?? r.Sanskrit ?? 0) },
      electives: [
        build(r.Elective_1_Subject, r.Elective_1_Theory, r.Elective_1_Practical, r.Maths),
        build(r.Elective_2_Subject, r.Elective_2_Theory, r.Elective_2_Practical, r.Social_Science),
        build(r.Elective_3_Subject, r.Elective_3_Theory, r.Elective_3_Practical, r.Science)
      ].filter(Boolean),
      additional: build(r.Additional_Subject, r.Additional_Theory, r.Additional_Practical, r.English)
    };
  }
  return null;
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

  const isSenior = r.Class === "XI" || r.Class === "XII";
  if (isSenior) {
    const streamEl = document.getElementById("markStreamInput");
    if (streamEl) streamEl.value = r.Stream || "Science";
    populateSeniorSubjectDropdowns(r.Stream || "Science", false);

    const details = parseSavedSeniorDetails(r);
    const defaultElecs = typeof getDefaultInterElectivesForStream === "function"
      ? getDefaultInterElectivesForStream(r.Stream || "Science")
      : ["Physics", "Chemistry", "Mathematics"];

    document.getElementById("markCompHindiInput").value = details?.compHindi?.total ?? r.Hindi ?? 0;
    document.getElementById("markCompEnglishInput").value = details?.compEnglish?.total ?? r.Comp_English ?? r.Sanskrit ?? 0;

    const legacyTotals = [r.Maths ?? 0, r.Social_Science ?? 0, r.Science ?? 0];
    for (let i = 0; i < 3; i++) {
      const slot = details?.electives?.[i];
      const subName = slot?.subject || defaultElecs[i];
      const subEl = document.getElementById(`markElec${i + 1}Sub`);
      const thEl = document.getElementById(`markElec${i + 1}Th`);
      const prEl = document.getElementById(`markElec${i + 1}Pr`);
      if (subEl) {
        if (!Array.from(subEl.options).some((o) => o.value === subName)) {
          const opt = document.createElement("option");
          opt.value = subName;
          opt.textContent = subName;
          subEl.appendChild(opt);
        }
        subEl.value = subName;
      }
      handleSeniorSubjectChange(i + 1);
      const isPr = typeof isBsebPracticalSubject === "function" && isBsebPracticalSubject(subName);
      if (slot) {
        if (thEl) thEl.value = slot.theory ?? 0;
        if (prEl && isPr) prEl.value = slot.practical ?? 0;
      } else {
        const tot = Number(legacyTotals[i] || 0);
        if (thEl) thEl.value = isPr ? Math.min(tot, 70) : tot;
        if (prEl && isPr) prEl.value = Math.max(0, tot - Math.min(tot, 70));
      }
    }

    const addSlot = details?.additional;
    const addSubEl = document.getElementById("markAddSub");
    const addThEl = document.getElementById("markAddTh");
    const addPrEl = document.getElementById("markAddPr");
    if (addSubEl) {
      if (addSlot && addSlot.subject) {
        if (!Array.from(addSubEl.options).some((o) => o.value === addSlot.subject)) {
          const opt = document.createElement("option");
          opt.value = addSlot.subject;
          opt.textContent = addSlot.subject;
          addSubEl.appendChild(opt);
        }
        addSubEl.value = addSlot.subject;
      } else {
        addSubEl.value = "";
      }
      handleSeniorSubjectChange(4);
      if (addSlot && addSlot.subject) {
        const isPr = typeof isBsebPracticalSubject === "function" && isBsebPracticalSubject(addSlot.subject);
        if (addThEl) addThEl.value = addSlot.theory ?? 0;
        if (addPrEl && isPr) addPrEl.value = addSlot.practical ?? 0;
      }
    }
  } else {
    document.getElementById("markHindiInput").value = r.Hindi ?? 0;
    document.getElementById("markSanskritInput").value = r.Sanskrit ?? 0;
    document.getElementById("markMathsInput").value = r.Maths ?? 0;
    document.getElementById("markSstInput").value = r.Social_Science ?? 0;
    document.getElementById("markScienceInput").value = r.Science ?? 0;
    document.getElementById("markEnglishInput").value = r.English ?? 0;
  }

  document.getElementById("markSectionInput").value = r.Section || "A";
  document.getElementById("markRollInput").value = r.Roll_No || "";
  document.getElementById("markFatherInput").value = r.Father_Name_Hindi || "";
  document.getElementById("markDobInput").value = r.DOB || "";
  document.getElementById("markEskInput").value = r.ESK_ID || "";
  document.getElementById("markPenInput").value = r.PEN_Number || "";
  document.getElementById("markExamNameInput").value = r.Exam_Name || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र";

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
    const stream = isSenior ? (document.getElementById("markStreamInput").value || "Science") : "General";

    const base = {
      Result_ID: document.getElementById("markEditId").value.trim(),
      Academic_Year: "2026-27",
      Exam_Name: document.getElementById("markExamNameInput").value.trim() || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
      Student_Name_English: document.getElementById("markNameEnInput").value.trim().toUpperCase(),
      Student_Name_Hindi: document.getElementById("markNameHiInput").value.trim(),
      Verification_Code: document.getElementById("markPinInput").value.replace(/\D/g, "").slice(-4),
      Roll_No: document.getElementById("markRollInput").value.trim(),
      Class: cls,
      Section: document.getElementById("markSectionInput").value.trim() || "A",
      Stream: stream,
      Father_Name_Hindi: document.getElementById("markFatherInput").value.trim(),
      DOB: document.getElementById("markDobInput").value.trim(),
      ESK_ID: document.getElementById("markEskInput").value.trim(),
      PEN_Number: document.getElementById("markPenInput").value.trim(),
      Is_Published: true
    };

    let record;
    if (isSenior) {
      const compHi = parseClientMarkInRange(document.getElementById("markCompHindiInput")?.value, 100);
      const compEn = parseClientMarkInRange(document.getElementById("markCompEnglishInput")?.value, 100);
      if (compHi === null || compEn === null) {
        throw new Error("अनिवार्य हिन्दी और अंग्रेजी के अंक 0 से 100 के बीच होने चाहिए।");
      }

      const electives = [];
      for (let i = 1; i <= 3; i++) {
        const sub = document.getElementById(`markElec${i}Sub`)?.value || "";
        const thRaw = document.getElementById(`markElec${i}Th`)?.value;
        const prRaw = document.getElementById(`markElec${i}Pr`)?.value;
        const parsed = parseSeniorPaperSlot(sub, thRaw, prRaw, null, `Elective ${i}`, 1, base.Student_Name_English);
        if (parsed.error) throw new Error(parsed.error);
        electives.push(parsed);
      }

      let addSlot = null;
      const addSub = document.getElementById("markAddSub")?.value || "";
      if (addSub) {
        const parsedAdd = parseSeniorPaperSlot(
          addSub,
          document.getElementById("markAddTh")?.value,
          document.getElementById("markAddPr")?.value,
          null,
          "Additional",
          1,
          base.Student_Name_English
        );
        if (parsedAdd.error) throw new Error(parsedAdd.error);
        addSlot = parsedAdd;
      }

      const detailsObj = {
        format: "BSEB_11_12",
        compHindi: { subject: "Hindi", theory: compHi, practical: 0, total: compHi, hasPractical: false, theoryMax: 100, practicalMax: 0 },
        compEnglish: { subject: "English", theory: compEn, practical: 0, total: compEn, hasPractical: false, theoryMax: 100, practicalMax: 0 },
        electives,
        additional: addSlot
      };

      record = {
        ...base,
        Hindi: compHi,
        Sanskrit: compEn,
        Maths: electives[0].total,
        Social_Science: electives[1].total,
        Science: electives[2].total,
        English: addSlot ? addSlot.total : 0,
        Comp_English: compEn,
        Elective_1_Subject: electives[0].subject,
        Elective_1_Theory: electives[0].theory,
        Elective_1_Practical: electives[0].practical,
        Elective_2_Subject: electives[1].subject,
        Elective_2_Theory: electives[1].theory,
        Elective_2_Practical: electives[1].practical,
        Elective_3_Subject: electives[2].subject,
        Elective_3_Theory: electives[2].theory,
        Elective_3_Practical: electives[2].practical,
        Additional_Subject: addSlot ? addSlot.subject : "",
        Additional_Theory: addSlot ? addSlot.theory : "",
        Additional_Practical: addSlot ? addSlot.practical : "",
        Subject_Details: JSON.stringify(detailsObj)
      };
    } else {
      record = {
        ...base,
        Hindi: Number(document.getElementById("markHindiInput").value || 0),
        Sanskrit: Number(document.getElementById("markSanskritInput").value || 0),
        Maths: Number(document.getElementById("markMathsInput").value || 0),
        Social_Science: Number(document.getElementById("markSstInput").value || 0),
        Science: Number(document.getElementById("markScienceInput").value || 0),
        English: Number(document.getElementById("markEnglishInput").value || 0),
        Subject_Details: ""
      };
    }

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

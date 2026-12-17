/**
 * ============================================================================
 * CMS Settings Schema & Board Syllabus Reference (js/data.js)
 * ============================================================================
 * All dynamic school records (Notices, Teachers, Class Teachers, Timetable,
 * Academic Calendar, Forms, Quick Links, Gallery, Student Marks, Enrollment
 * stats, and Website Settings) are managed exclusively through Admin Login
 * (Google Sheets CMS). No hardcoded school records or demo entries live here.
 */
const CMS_SETTINGS_SCHEMA = {
  // 1. School Identity & Codes
  schoolNameHi: "",
  schoolOfficialNameHi: "",
  establishedYear: "",
  bsebSecondaryCode: "",
  bsebHigherSecondaryCode: "",
  udiseCode: "",
  tickerText: "",
  // 2. Website Photos & Banners (All editable via Admin Login)
  heroCampusImageUrl: "",
  smartClassImageUrl: "",
  libraryImageUrl: "",
  principalPhotoUrl: "",
  schoolLogoUrl: "",
  // 3. Homepage Hero & Storytelling Content
  heroKickerHi: "",
  heroHeadlineHi: "",
  heroSubheadingHi: "",
  heroCardMottoHi: "",
  heroCardDescHi: "",
  smartClassTitleHi: "",
  smartClassDescHi: "",
  libraryTitleHi: "",
  libraryDescHi: "",
  // 4. About, Legacy, NCC & Admission Content
  aboutSchoolTextHi: "",
  legacyPara1Hi: "",
  legacyPara2Hi: "",
  nccUnitInfo: "",
  nccIntroHi: "",
  nccUnitDescHi: "",
  admissionSessionHi: "",
  // 5. Principal's Desk
  principalNameHi: "",
  principalTitleHi: "",
  principalMessageHi: "",
  // 6. Contact, Location, Timing & Footer
  addressHi: "",
  schoolTimingHi: "",
  phoneWhatsApp: "",
  schoolEmail: "",
  googleMapsUrl: "",
  mapEmbedUrl: "",
  footerCopyrightHi: "",
  developerCreditHi: "",
  // 7. Official Service Portals & Links
  whatsappDirectUrl: "",
  whatsappChannelUrl: "",
  enquiryFormUrl: "",
  onlineAdmissionUrl: "",
  bonafidePortalUrl: "",
  filoPortalUrl: "",
  apaarScriptUrl: "",
  // 8. Class-wise Enrollment Numbers
  enr9Boys: "",
  enr9Girls: "",
  enr10Boys: "",
  enr10Girls: "",
  enr11Boys: "",
  enr11Girls: "",
  enr12Boys: "",
  enr12Girls: "",
  // 9. Examination Timetable Display & Sitting Timing Controls
  timetableExamName: "",
  timetableFirstSittingTime: "",
  timetableSecondSittingTime: "",
  timetableShowTime: "",
  timetableRowMeta: "",
  calendarDateRangesJson: "",
  alumniDirectoryJson: ""
};

// Official school service portal endpoints (can be overridden anytime via Admin Website Settings)
const OFFICIAL_PORTAL_URLS = {
  whatsappChannelUrl: "https://whatsapp.com/channel/0029Vb6pCEc72WU4Pax9CM35",
  onlineAdmissionUrl: "https://script.google.com/macros/s/AKfycbxWiRSEJ3GYQxPRqf_Ca-E2i36vOgaYuS_9zLR3HJcKxAYiAk5KTZmbdkNNI5_VHLW2/exec",
  bonafidePortalUrl: "https://ashish9singh.github.io/bseb/",
  filoPortalUrl: "https://script.google.com/macros/s/AKfycbx2KTS5nD3ZwNTVSJon7-YNguJlYHYsPzhJSGjJh6Rf8ZzAdUeVnFrssixdv71u3JUwjQ/exec",
  apaarScriptUrl: "https://script.google.com/macros/s/AKfycbwBgDlMWpbThHqSBKw-tmp9B16S9qonrNb-y3Vd_r-Bo6N6deD9ckwD5So6-S1T-IEP/exec"
};

const SYLLABUS_DATABASE = [
  { stream: "9-10", code: "101 / 106", subject: "हिन्दी (मातृभाषा / द्वितीय भाषा)", marks: "100 सैद्धांतिक", units: "गोधूलि भाग 1 व 2 (गद्य एवं काव्य खंड), वर्णिका पूरक पाठ्यपुस्तक तथा हिन्दी व्याकरण" },
  { stream: "9-10", code: "105", subject: "संस्कृत (द्वितीय भारतीय भाषा)", marks: "100 सैद्धांतिक", units: "पीयूषम् भाग 1 व 2, अनुवाद, पत्र-लेखन, अपठित गद्यांश तथा संस्कृत व्याकरण" },
  { stream: "9-10", code: "110", subject: "गणित (Mathematics)", marks: "100 सैद्धांतिक", units: "संख्या पद्धति, बीजगणित, निर्देशांक ज्यामिति, ज्यामिति, त्रिकोणमिति, क्षेत्रमिति एवं सांख्यिकी" },
  { stream: "9-10", code: "112", subject: "विज्ञान (Science)", marks: "80 सैद्धांतिक + 20 प्रायोगिक", units: "भौतिकी (प्रकाश, विद्युत, चुंबकत्व), रसायनशास्त्र (अम्ल-क्षार, धातु, कार्बन), जीवविज्ञान (जैव प्रक्रम, आनुवंशिकता)" },
  { stream: "9-10", code: "111", subject: "सामाजिक विज्ञान (Social Science)", marks: "80 सैद्धांतिक + 20 आंतरिक", units: "इतिहास, भूगोल, राजनीति विज्ञान, अर्थशास्त्र एवं आपदा प्रबंधन" },
  { stream: "9-10", code: "113", subject: "अंग्रेजी (English - अनिवार्य)", marks: "100 सैद्धांतिक", units: "Panorama Part I & II गद्य एवं पद्य, Reading Comprehension, Grammar एवं रचना" },

  { stream: "11-12-sc", code: "117", subject: "भौतिकी (Physics - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "स्थिरवैद्युतिकी, धारा विद्युत, चुंबकत्व, विद्युतचुंबकीय तरंगें, प्रकाशिकी एवं आधुनिक भौतिकी" },
  { stream: "11-12-sc", code: "118", subject: "रसायनशास्त्र (Chemistry - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "भौतिक रसायन (विलयन, वैद्युतरसायन), अकार्बनिक रसायन एवं कार्बनिक रसायन" },
  { stream: "11-12-sc", code: "121", subject: "गणित (Mathematics - I.Sc)", marks: "100 सैद्धांतिक", units: "संबंध एवं फलन, बीजगणित (आव्यूह व सारणिक), कलन (Calculus), सदिश एवं त्रिविमीय ज्यामिति, प्रायिकता" },
  { stream: "11-12-sc", code: "119", subject: "जीवविज्ञान (Biology - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "जनन, आनुवंशिकी एवं विकास, मानव कल्याण में जीवविज्ञान, जैव प्रौद्योगिकी एवं पारिस्थितिकी" },
  { stream: "11-12-sc", code: "122", subject: "कंप्यूटर विज्ञान (Computer Science - I.Sc)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "कंप्यूटर सिस्टम व बूलियन बीजगणित, C++/Python प्रोग्रामिंग, डेटा संरचना (Data Structures), DBMS एवं SQL, कंप्यूटर नेटवर्किंग व साइबर सुरक्षा" },
  { stream: "11-12-sc", code: "105 / 106", subject: "अनिवार्य भाषा (अंग्रेजी एवं हिन्दी)", marks: "100 + 100 सैद्धांतिक", units: "Rainbow Part I/II (अंग्रेजी) एवं दिगंत भाग 1/2 (हिन्दी)" },

  { stream: "11-12-art", code: "321", subject: "इतिहास (History - I.A)", marks: "100 सैद्धांतिक", units: "प्राचीन भारतीय इतिहास, मध्यकालीन भारत तथा आधुनिक भारतीय इतिहास एवं स्वतंत्रता संग्राम" },
  { stream: "11-12-art", code: "322", subject: "राजनीति विज्ञान (Political Science - I.A)", marks: "100 सैद्धांतिक", units: "भारतीय संविधान, समकालीन विश्व राजनीति तथा स्वतंत्र भारत में राजनीति" },
  { stream: "11-12-art", code: "323", subject: "भूगोल (Geography - I.A)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "भौतिक भूगोल के मूल सिद्धांत, भारत: लोग और अर्थव्यवस्था तथा प्रायोगिक मानचित्र कला" },
  { stream: "11-12-art", code: "326", subject: "अर्थशास्त्र (Economics - I.A)", marks: "100 सैद्धांतिक", units: "व्यष्टि अर्थशास्त्र एवं समष्टि अर्थशास्त्र का परिचय" },
  { stream: "11-12-art", code: "324 / 325", subject: "मनोविज्ञान एवं समाजशास्त्र (I.A)", marks: "70/100 सैद्धांतिक", units: "मनोविज्ञान (70 सैद्धांतिक + 30 प्रायोगिक) तथा समाजशास्त्र (100 सैद्धांतिक)" },
  { stream: "11-12-art", code: "328", subject: "कंप्यूटर विज्ञान (Computer Science - I.A)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "कंप्यूटर फंडामेंटल्स, ऑपरेटिंग सिस्टम, C++/Python प्रोग्रामिंग, डेटाबेस प्रबंधन (DBMS एवं SQL) तथा इंटरनेट व साइबर सुरक्षा" },

  { stream: "11-12-com", code: "220", subject: "लेखाशास्त्र (Accountancy - I.Com)", marks: "100 सैद्धांतिक", units: "वित्तीय लेखांकन, साझेदारी खाते, कंपनी लेखे एवं वित्तीय विवरणों का विश्लेषण" },
  { stream: "11-12-com", code: "219", subject: "व्यावसायिक अध्ययन (Business Studies - I.Com)", marks: "100 सैद्धांतिक", units: "प्रबंध के सिद्धांत, नियोजन, संगठन, निर्देशन, वित्तीय प्रबंध एवं विपणन प्रबंधन" },
  { stream: "11-12-com", code: "218", subject: "उद्यमिता (Entrepreneurship - I.Com)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "उद्यमी अवसर, परियोजना निर्माण, संसाधन मूल्यांकन एवं व्यवसाय प्रबंधन" },
  { stream: "11-12-com", code: "221", subject: "अर्थशास्त्र (Economics - I.Com)", marks: "100 सैद्धांतिक", units: "व्यष्टि एवं समष्टि अर्थशास्त्र, राष्ट्रीय आय, मुद्रा एवं बैंकिंग प्रणाली" },
  { stream: "11-12-com", code: "222", subject: "कंप्यूटर विज्ञान (Computer Science - I.Com)", marks: "70 सैद्धांतिक + 30 प्रायोगिक", units: "कंप्यूटर अनुप्रयोग, स्प्रेडशीट एवं डेटा विश्लेषण, C++/Python प्रोग्रामिंग, DBMS/SQL तथा ई-कॉमर्स एवं नेटवर्किंग" },
  { stream: "11-12-com", code: "105 / 106", subject: "अनिवार्य भाषा (अंग्रेजी एवं हिन्दी)", marks: "100 + 100 सैद्धांतिक", units: "Rainbow Part I/II (अंग्रेजी) एवं दिगंत भाग 1/2 (हिन्दी)" }
];

/**
 * Official BSEB Intermediate (Class XI & XII) Subject Rules:
 * - Compulsory Languages (200): Hindi (100 Theory) + English (100 Theory)
 * - 3 Electives (300 -> Total 500) + 1 Optional Additional (100, excluded from 500)
 * - Practical Papers: 70 Theory + 30 Practical = 100
 * - Full Theory Papers: 100 Theory + 0 Practical = 100
 */
const BSEB_INTER_SUBJECTS = {
  Science: [
    { name: "Physics", labelHi: "भौतिकी (Physics)", code: "117", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Chemistry", labelHi: "रसायनशास्त्र (Chemistry)", code: "118", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Mathematics", labelHi: "गणित (Mathematics)", code: "121", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Biology", labelHi: "जीवविज्ञान (Biology)", code: "119", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Computer Science", labelHi: "कंप्यूटर विज्ञान (Computer Science)", code: "122", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Agriculture", labelHi: "कृषि विज्ञान (Agriculture)", code: "120", hasPractical: true, theoryMax: 70, practicalMax: 30 }
  ],
  Arts: [
    { name: "History", labelHi: "इतिहास (History)", code: "321", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Political Science", labelHi: "राजनीति विज्ञान (Political Science)", code: "322", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Geography", labelHi: "भूगोल (Geography)", code: "323", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Economics", labelHi: "अर्थशास्त्र (Economics)", code: "326", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Psychology", labelHi: "मनोविज्ञान (Psychology)", code: "324", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Sociology", labelHi: "समाजशास्त्र (Sociology)", code: "325", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Home Science", labelHi: "गृह विज्ञान (Home Science)", code: "319", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Music", labelHi: "संगीत (Music)", code: "318", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Philosophy", labelHi: "दर्शनशास्त्र (Philosophy)", code: "320", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Computer Science", labelHi: "कंप्यूटर विज्ञान (Computer Science)", code: "328", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Mathematics", labelHi: "गणित (Mathematics)", code: "327", hasPractical: false, theoryMax: 100, practicalMax: 0 }
  ],
  Commerce: [
    { name: "Accountancy", labelHi: "लेखाशास्त्र (Accountancy)", code: "220", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Business Studies", labelHi: "व्यावसायिक अध्ययन (Business Studies)", code: "219", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Entrepreneurship", labelHi: "उद्यमिता (Entrepreneurship)", code: "218", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Economics", labelHi: "अर्थशास्त्र (Economics)", code: "221", hasPractical: false, theoryMax: 100, practicalMax: 0 },
    { name: "Computer Science", labelHi: "कंप्यूटर विज्ञान (Computer Science)", code: "222", hasPractical: true, theoryMax: 70, practicalMax: 30 },
    { name: "Mathematics", labelHi: "गणित (Mathematics)", code: "223", hasPractical: false, theoryMax: 100, practicalMax: 0 }
  ]
};

const BSEB_PRACTICAL_SUBJECT_KEYWORDS = [
  "physics", "भौतिकी",
  "chemistry", "रसायन",
  "biology", "जीवविज्ञान",
  "computer", "कंप्यूटर", "multimedia", "web tech",
  "geography", "भूगोल",
  "psychology", "मनोविज्ञान",
  "home science", "homescience", "गृह विज्ञान",
  "music", "संगीत",
  "entrepreneurship", "उद्यमिता",
  "agriculture", "कृषि",
  "yoga", "योग"
];

function isBsebPracticalSubject(subjectName) {
  const s = String(subjectName || "").trim().toLowerCase();
  if (!s) return false;
  if (/\b(cs|eps|bio)\b/.test(s)) return true;
  return BSEB_PRACTICAL_SUBJECT_KEYWORDS.some((kw) => s.includes(kw));
}

function getBsebSubjectMeta(subjectName, stream) {
  const raw = String(subjectName || "").trim();
  const norm = raw.toLowerCase();
  const list = BSEB_INTER_SUBJECTS[stream] || [
    ...BSEB_INTER_SUBJECTS.Science,
    ...BSEB_INTER_SUBJECTS.Arts,
    ...BSEB_INTER_SUBJECTS.Commerce
  ];
  const found = list.find(
    (item) => item.name.toLowerCase() === norm || item.labelHi.toLowerCase().includes(norm)
  );
  if (found) return found;

  const hasPractical = isBsebPracticalSubject(raw);
  return {
    name: raw || "Elective",
    labelHi: raw || "ऐच्छिक विषय",
    code: "",
    hasPractical,
    theoryMax: hasPractical ? 70 : 100,
    practicalMax: hasPractical ? 30 : 0
  };
}

function getDefaultInterElectivesForStream(stream) {
  const st = String(stream || "Science").trim();
  if (st === "Arts") return ["History", "Political Science", "Geography"];
  if (st === "Commerce") return ["Accountancy", "Business Studies", "Entrepreneurship"];
  return ["Physics", "Chemistry", "Mathematics"];
}

/**
 * Safely parses the Admin-saved JSON map of per-row timetable metadata
 * ({ [Timetable_ID]: { stream, examName } }) stored in Website_Settings.
 */
function parseTimetableRowMeta(rawMeta) {
  if (!rawMeta) return {};
  if (typeof rawMeta === "object" && !Array.isArray(rawMeta)) return rawMeta;
  try {
    const parsed = JSON.parse(String(rawMeta));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

/**
 * Normalizes a user-fed Senior Secondary stream string into canonical codes
 * (SCIENCE / ARTS / COMMERCE / ALL) while preserving any custom user label.
 */
function normalizeUserTimetableStream(rawStream) {
  const raw = String(rawStream || "").trim();
  if (!raw) return "";
  const upper = raw.toUpperCase();
  if (upper === "ALL" || upper === "ALL STREAMS" || upper === "GENERAL" || upper === "COMMON" || upper === "सभी संकाय") {
    return "ALL";
  }
  if (upper.includes("SCI") || upper === "I.SC" || upper === "ISC" || upper.includes("विज्ञान")) return "SCIENCE";
  if (upper.includes("ART") || upper === "I.A" || upper === "IA" || upper.includes("कला")) return "ARTS";
  if (upper.includes("COM") || upper === "I.COM" || upper === "ICOM" || upper.includes("वाणिज्य")) return "COMMERCE";
  return raw;
}

/**
 * Resolves a timetable row's Stream strictly from user-fed data:
 * 1) Sheet's Stream column
 * 2) Admin CMS timetableRowMeta entry for this Timetable_ID
 * 3) Sheet's Section column
 * Never guesses from hardcoded subject codes.
 */
function resolveSeniorTimetableStream(row, metaMap) {
  if (!row || typeof row !== "object") return "ALL";
  const id = String(row.Timetable_ID || "").trim();
  const metaEntry = id && metaMap && typeof metaMap === "object" ? metaMap[id] : null;
  const candidates = [
    row.Stream,
    metaEntry && metaEntry.stream,
    row.Section
  ];
  for (let i = 0; i < candidates.length; i++) {
    const val = normalizeUserTimetableStream(candidates[i]);
    if (val) return val;
  }
  return "ALL";
}

/**
 * Resolves a timetable row's Exam Name strictly from user-fed data:
 * 1) Sheet's Exam_Name column
 * 2) Admin CMS timetableRowMeta entry for this Timetable_ID
 * 3) Optional fallback exam name
 */
function resolveTimetableRowExamName(row, metaMap, fallbackExamName) {
  if (!row || typeof row !== "object") return String(fallbackExamName || "").trim();
  const direct = String(row.Exam_Name || "").trim();
  if (direct) return direct;
  const id = String(row.Timetable_ID || "").trim();
  const metaEntry = id && metaMap && typeof metaMap === "object" ? metaMap[id] : null;
  const fromMeta = metaEntry ? String(metaEntry.examName || "").trim() : "";
  if (fromMeta) return fromMeta;
  return String(fallbackExamName || "").trim();
}

/**
 * Safely parses Alumni records stored in Website_Settings.alumniDirectoryJson
 * (enables immediate zero-redeploy Admin Alumni publishing across GitHub Pages & Express).
 */
function parseAlumniDirectoryJson(rawJson) {
  if (!rawJson) return [];
  if (Array.isArray(rawJson)) return rawJson.filter((item) => item && typeof item === "object");
  try {
    const parsed = JSON.parse(String(rawJson));
    return Array.isArray(parsed) ? parsed.filter((item) => item && typeof item === "object") : [];
  } catch (e) {
    return [];
  }
}


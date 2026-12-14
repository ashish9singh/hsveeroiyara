/**
 * ============================================================================
 * Examination Timetable Module (js/timetable.js)
 * ============================================================================
 * Renders classes, streams, exam name, and configurable sitting times
 * exclusively from Admin CMS data.
 * Supports Stream (Science / Arts / Commerce) strictly for Class XI & XII;
 * Class IX & X do not have streams.
 */
let timetableList = [];
let activeTimetableClass = "";
let activeTimetableStream = "ALL";
let timetableRowMetaMap = {};
let timetableDisplaySettings = {
  examName: "",
  firstSittingTime: "09:30 AM – 12:45 PM",
  secondSittingTime: "02:00 PM – 05:15 PM",
  showTime: true
};

function isSeniorSecondaryTimetableClass(classCode) {
  return classCode === "XI" || classCode === "XII";
}

function normalizeTimetableStream(rawStream) {
  const s = String(rawStream || "").trim().toUpperCase();
  if (!s || s === "ALL" || s === "ALL STREAMS" || s === "GENERAL" || s === "COMMON") return "ALL";
  if (s.includes("SCI") || s === "I.SC" || s === "ISC") return "SCIENCE";
  if (s.includes("ART") || s === "I.A" || s === "IA") return "ARTS";
  if (s.includes("COM") || s === "I.COM" || s === "ICOM") return "COMMERCE";
  return s;
}

function getTimetableStreamLabel(streamCode) {
  const norm = normalizeTimetableStream(streamCode);
  if (norm === "SCIENCE") return "विज्ञान (Science)";
  if (norm === "ARTS") return "कला (Arts)";
  if (norm === "COMMERCE") return "वाणिज्य (Commerce)";
  if (norm === "ALL") return "सभी संकाय";
  return String(streamCode || "सभी संकाय").trim();
}

function getTimetableStreamBadgeClass(streamCode) {
  const norm = normalizeTimetableStream(streamCode);
  if (norm === "SCIENCE") return "bg-sky-500/15 text-sky-700";
  if (norm === "ARTS") return "bg-amber-500/15 text-amber-700";
  if (norm === "COMMERCE") return "bg-emerald-500/15 text-emerald-700";
  if (norm === "ALL") return "bg-slate-500/15 text-slate-600";
  return "bg-saffron-500/15 text-saffron-600";
}

function getTimetableClassButtonLabel(classCode) {
  if (classCode === "IX") return "कक्षा 9वीं (Class 9)";
  if (classCode === "X") return "कक्षा 10वीं (Class 10)";
  if (classCode === "XI") return "कक्षा 11वीं (Class 11)";
  if (classCode === "XII") return "कक्षा 12वीं (Class 12)";
  return `कक्षा ${classCode}`;
}

function getTimetableRowStream(row) {
  if (typeof resolveSeniorTimetableStream === "function") {
    return resolveSeniorTimetableStream(row, timetableRowMetaMap);
  }
  return normalizeTimetableStream((row && (row.Stream || row.Section)) || "ALL");
}

function getTimetableRowExamName(row, fallbackName = "") {
  if (typeof resolveTimetableRowExamName === "function") {
    return resolveTimetableRowExamName(row, timetableRowMetaMap, fallbackName);
  }
  return String((row && row.Exam_Name) || fallbackName || "").trim();
}

function applyTimetableDisplaySettings(settingsMap) {
  const s = settingsMap && typeof settingsMap === "object" ? settingsMap : {};
  const rawExam = s.timetableExamName !== undefined ? String(s.timetableExamName || "").trim() : "";
  const rawFirst = s.timetableFirstSittingTime !== undefined ? String(s.timetableFirstSittingTime || "").trim() : "";
  const rawSecond = s.timetableSecondSittingTime !== undefined ? String(s.timetableSecondSittingTime || "").trim() : "";
  const rawShow = s.timetableShowTime;
  const showTime = rawShow === undefined || rawShow === null || String(rawShow).trim() === ""
    ? true
    : (typeof isTruthyFlag === "function"
      ? isTruthyFlag(rawShow, true)
      : !["false", "0", "no", "off", "hide"].includes(String(rawShow).trim().toLowerCase()));

  timetableRowMetaMap = typeof parseTimetableRowMeta === "function"
    ? parseTimetableRowMeta(s.timetableRowMeta)
    : {};

  timetableDisplaySettings = {
    examName: rawExam,
    firstSittingTime: rawFirst || "09:30 AM – 12:45 PM",
    secondSittingTime: rawSecond || "02:00 PM – 05:15 PM",
    showTime
  };

  if (typeof document !== "undefined" && document.getElementById("timetableTableBody")) {
    renderTimetableByClass(activeTimetableClass);
  }
}

function getTimetableSittingHeaders() {
  const show = Boolean(timetableDisplaySettings.showTime);
  const firstTime = String(timetableDisplaySettings.firstSittingTime || "").trim();
  const secondTime = String(timetableDisplaySettings.secondSittingTime || "").trim();
  return {
    firstHeader: show && firstTime ? `प्रथम पाली (${firstTime})` : "प्रथम पाली",
    secondHeader: show && secondTime ? `द्वितीय पाली (${secondTime})` : "द्वितीय पाली"
  };
}

function getAvailableTimetableClasses() {
  const order = { IX: 1, X: 2, XI: 3, XII: 4 };
  const activeRows = (Array.isArray(timetableList) ? timetableList : []).filter(
    (r) => isTruthyFlag(r.Is_Active, true)
  );
  const classes = Array.from(
    new Set(
      activeRows
        .map((r) => (typeof normalizeClassCode === "function" ? normalizeClassCode(r.Class) : String(r.Class || "").trim().toUpperCase()))
        .filter(Boolean)
    )
  );
  return classes.sort((a, b) => (order[a] || 99) - (order[b] || 99) || a.localeCompare(b));
}

function renderDynamicTimetableTabs() {
  const tabsWrap = document.getElementById("ttClassTabs");
  if (!tabsWrap) return;

  const availableClasses = getAvailableTimetableClasses();
  tabsWrap.innerHTML = "";

  if (availableClasses.length === 0) {
    activeTimetableClass = "";
    return;
  }

  if (!activeTimetableClass || !availableClasses.includes(activeTimetableClass)) {
    activeTimetableClass = availableClasses[0];
  }

  availableClasses.forEach((cls) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("data-tt-class", cls);
    const isMatch = cls === activeTimetableClass;
    btn.className = isMatch
      ? "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm bg-saffron-500 text-white shadow transition"
      : "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm t-surface border hover:border-saffron-500 transition";
    btn.textContent = getTimetableClassButtonLabel(cls);
    btn.addEventListener("click", () => renderTimetableByClass(cls));
    tabsWrap.appendChild(btn);
  });
}

function setTimetableStream(streamCode) {
  activeTimetableStream = normalizeTimetableStream(streamCode);
  renderTimetableByClass(activeTimetableClass);
}

function getFilteredTimetableRows(classCode, streamCode) {
  if (!classCode) return [];
  const isSenior = isSeniorSecondaryTimetableClass(classCode);
  const targetStream = isSenior ? normalizeTimetableStream(streamCode) : "ALL";
  return (Array.isArray(timetableList) ? timetableList : []).filter((r) => {
    const rowCls = typeof normalizeClassCode === "function" ? normalizeClassCode(r.Class) : r.Class;
    if (rowCls !== classCode || !isTruthyFlag(r.Is_Active, true)) return false;
    if (!isSenior || targetStream === "ALL") return true;
    const rowStream = getTimetableRowStream(r);
    return rowStream === targetStream || rowStream === "ALL";
  });
}

function resolveDisplayedExamTitle(rows) {
  const distinctRowExams = Array.from(
    new Set(
      (Array.isArray(rows) ? rows : [])
        .map((r) => getTimetableRowExamName(r, ""))
        .filter(Boolean)
    )
  );
  const globalExam = String(timetableDisplaySettings.examName || "").trim();
  return {
    distinctRowExams,
    showExamColumn: distinctRowExams.length > 1,
    activeExamName: distinctRowExams.length === 1 ? distinctRowExams[0] : globalExam
  };
}

function renderTimetableByClass(classCode) {
  const availableClasses = getAvailableTimetableClasses();
  const tbody = document.getElementById("timetableTableBody");
  const subtitle = document.getElementById("ttActiveSubtitle");
  const banner = document.getElementById("ttExamBanner");
  const streamBar = document.getElementById("ttStreamFilterBar");
  const streamColHeader = document.getElementById("ttStreamColHeader");
  const examColHeader = document.getElementById("ttExamColHeader");
  const firstSittingHeader = document.getElementById("ttFirstSittingHeader");
  const secondSittingHeader = document.getElementById("ttSecondSittingHeader");
  if (!tbody) return;

  const { firstHeader, secondHeader } = getTimetableSittingHeaders();
  if (firstSittingHeader) firstSittingHeader.textContent = firstHeader;
  if (secondSittingHeader) secondSittingHeader.textContent = secondHeader;

  if (availableClasses.length === 0) {
    activeTimetableClass = "";
    renderDynamicTimetableTabs();
    if (streamBar) streamBar.classList.add("hidden");
    if (streamColHeader) streamColHeader.classList.add("hidden");
    if (examColHeader) examColHeader.classList.add("hidden");
    if (banner) {
      banner.textContent = timetableDisplaySettings.examName
        ? `बिहार विद्यालय परीक्षा समिति, पटना • ${timetableDisplaySettings.examName}`
        : "बिहार विद्यालय परीक्षा समिति, पटना • परीक्षा कार्यक्रम";
    }
    if (subtitle) {
      subtitle.textContent = "अभी कोई परीक्षा समय-सारणी प्रकाशित नहीं की गई है।";
    }
    tbody.innerHTML = '<tr><td colspan="3" class="p-6 text-center t-text-muted">अभी कोई परीक्षा समय-सारणी उपलब्ध नहीं है। प्रशासक लॉगिन (Admin) से समय-सारणी जोड़ें।</td></tr>';
    return;
  }

  let normalizedTarget = classCode
    ? (typeof normalizeClassCode === "function" ? normalizeClassCode(classCode) : classCode)
    : activeTimetableClass;
  if (!availableClasses.includes(normalizedTarget)) {
    normalizedTarget = availableClasses[0];
  }

  const isSenior = isSeniorSecondaryTimetableClass(normalizedTarget);
  if (!isSenior) {
    activeTimetableStream = "ALL";
  }
  activeTimetableClass = normalizedTarget;
  renderDynamicTimetableTabs();

  const rows = getFilteredTimetableRows(normalizedTarget, activeTimetableStream);
  const { showExamColumn, activeExamName } = resolveDisplayedExamTitle(rows);

  if (streamBar) {
    streamBar.classList.toggle("hidden", !isSenior);
  }
  if (streamColHeader) {
    streamColHeader.classList.toggle("hidden", !isSenior);
  }
  if (examColHeader) {
    examColHeader.classList.toggle("hidden", !showExamColumn);
  }

  if (banner) {
    banner.textContent = activeExamName
      ? `बिहार विद्यालय परीक्षा समिति, पटना • ${activeExamName}`
      : "बिहार विद्यालय परीक्षा समिति, पटना • परीक्षा कार्यक्रम";
  }

  if (subtitle) {
    const streamSuffix = isSenior && activeTimetableStream !== "ALL"
      ? ` — ${getTimetableStreamLabel(activeTimetableStream)}`
      : "";
    const examPrefix = activeExamName ? `${activeExamName} • ` : "";
    subtitle.textContent = `${examPrefix}${getTimetableClassButtonLabel(normalizedTarget)} परीक्षा कार्यक्रम${streamSuffix}`;
  }

  if (isSenior) {
    document.querySelectorAll("#ttStreamFilterBar .tt-stream-btn").forEach((btn) => {
      const isMatch = btn.getAttribute("data-tt-stream") === activeTimetableStream;
      btn.className = isMatch
        ? "tt-stream-btn px-3 py-1.5 rounded-xl text-xs font-extrabold bg-navy-900 text-white shadow transition"
        : "tt-stream-btn px-3 py-1.5 rounded-xl text-xs font-extrabold t-surface border hover:border-saffron-500 transition";
    });
  }

  tbody.innerHTML = "";

  if (rows.length === 0) {
    const colSpan = 3 + (isSenior ? 1 : 0) + (showExamColumn ? 1 : 0);
    tbody.innerHTML = `<tr><td colspan="${colSpan}" class="p-6 text-center t-text-muted">इस कक्षा / संकाय के लिए अभी समय-सारणी उपलब्ध नहीं है।</td></tr>`;
    return;
  }

  rows.forEach((r) => {
    const tr = document.createElement("tr");
    const rowStream = getTimetableRowStream(r);
    const examCell = showExamColumn
      ? `<td class="px-4 py-3 text-xs font-bold t-text-sec">${escapeHtml(getTimetableRowExamName(r, timetableDisplaySettings.examName) || "—")}</td>`
      : "";
    const streamBadge = isSenior
      ? `<td class="px-4 py-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-md ${getTimetableStreamBadgeClass(rowStream)} text-[11px] font-extrabold">${escapeHtml(getTimetableStreamLabel(rowStream))}</span></td>`
      : "";
    tr.innerHTML = `
      <td class="px-4 py-3 font-extrabold whitespace-nowrap">${escapeHtml(r.Date_Or_Day || r.Day || "")}</td>
      ${examCell}
      ${streamBadge}
      <td class="px-4 py-3">${escapeHtml(r.First_Sitting || r.Subject || "")}</td>
      <td class="px-4 py-3">${escapeHtml(r.Second_Sitting || "—")}</td>
    `;
    tbody.appendChild(tr);
  });
}

function initTimeTableTabs() {
  renderTimetableByClass(activeTimetableClass);
}

function printCurrentTimeTable() {
  document.body.classList.add("print-routine-mode");
  window.print();
  setTimeout(() => document.body.classList.remove("print-routine-mode"), 600);
}

function downloadTimeTableFile() {
  const title = document.getElementById("ttActiveSubtitle")?.textContent || "परीक्षा समय-सारणी";
  const bannerText = document.getElementById("ttExamBanner")?.textContent || "बिहार विद्यालय परीक्षा समिति, पटना • परीक्षा कार्यक्रम";
  const isSenior = isSeniorSecondaryTimetableClass(activeTimetableClass);
  const rows = getFilteredTimetableRows(activeTimetableClass, activeTimetableStream);
  const { showExamColumn } = resolveDisplayedExamTitle(rows);
  const { firstHeader, secondHeader } = getTimetableSittingHeaders();
  const examTh = showExamColumn ? "<th>परीक्षा का नाम</th>" : "";
  const streamTh = isSenior ? "<th>संकाय (Stream)</th>" : "";
  const rowsHtml = rows.map((r) => {
    const examTd = showExamColumn ? `<td>${escapeHtml(getTimetableRowExamName(r, timetableDisplaySettings.examName) || "—")}</td>` : "";
    const streamTd = isSenior ? `<td>${escapeHtml(getTimetableStreamLabel(getTimetableRowStream(r)))}</td>` : "";
    return `<tr><td><strong>${escapeHtml(r.Date_Or_Day || r.Day || "")}</strong></td>${examTd}${streamTd}<td>${escapeHtml(r.First_Sitting || r.Subject || "")}</td><td>${escapeHtml(r.Second_Sitting || "—")}</td></tr>`;
  }).join("");
  const docContent = `<!DOCTYPE html><html lang="hi"><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}h1{color:#0b192c;font-size:20px;margin-bottom:4px}.banner{color:#ea580c;font-size:12px;font-weight:700;margin:0 0 6px}p{color:#475569;font-size:13px;margin:0 0 12px}table{width:100%;border-collapse:collapse;margin-top:14px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#f1f5f9}</style></head><body><div class="banner">${escapeHtml(bannerText)}</div><h1>सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)</h1><p><strong>${escapeHtml(title)}</strong></p><table><thead><tr><th>परीक्षा की तिथि / दिन</th>${examTh}${streamTh}<th>${escapeHtml(firstHeader)}</th><th>${escapeHtml(secondHeader)}</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
  const blob = new Blob([docContent], { type: "text/html;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  const streamSlug = isSenior && activeTimetableStream !== "ALL" ? `_${activeTimetableStream}` : "";
  link.download = `TimeTable_Class_${activeTimetableClass || "All"}${streamSlug}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

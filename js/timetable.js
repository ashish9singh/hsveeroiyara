/**
 * ============================================================================
 * Examination Timetable Module (js/timetable.js)
 * ============================================================================
 * Supports Stream (Science / Arts / Commerce) strictly for Class XI & XII;
 * Class IX & X do not have streams.
 */
let timetableList = [...DEFAULT_TIMETABLE];
let activeTimetableClass = "IX";
let activeTimetableStream = "ALL";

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
  return "सभी संकाय";
}

function getTimetableRowStream(row) {
  return normalizeTimetableStream(row.Stream || row.Section || "ALL");
}

function setTimetableStream(streamCode) {
  activeTimetableStream = normalizeTimetableStream(streamCode);
  renderTimetableByClass(activeTimetableClass);
}

function getFilteredTimetableRows(classCode, streamCode) {
  const isSenior = isSeniorSecondaryTimetableClass(classCode);
  const targetStream = isSenior ? normalizeTimetableStream(streamCode) : "ALL";
  return timetableList.filter((r) => {
    const rowCls = typeof normalizeClassCode === "function" ? normalizeClassCode(r.Class) : r.Class;
    if (rowCls !== classCode || !isTruthyFlag(r.Is_Active, true)) return false;
    if (!isSenior || targetStream === "ALL") return true;
    const rowStream = getTimetableRowStream(r);
    return rowStream === targetStream || rowStream === "ALL";
  });
}

function renderTimetableByClass(classCode) {
  const normalizedTarget = typeof normalizeClassCode === "function" ? normalizeClassCode(classCode) : classCode;
  const isSenior = isSeniorSecondaryTimetableClass(normalizedTarget);

  if (!isSenior) {
    activeTimetableStream = "ALL";
  }
  activeTimetableClass = normalizedTarget;

  const tbody = document.getElementById("timetableTableBody");
  const subtitle = document.getElementById("ttActiveSubtitle");
  const streamBar = document.getElementById("ttStreamFilterBar");
  const streamColHeader = document.getElementById("ttStreamColHeader");
  if (!tbody) return;

  if (streamBar) {
    streamBar.classList.toggle("hidden", !isSenior);
  }
  if (streamColHeader) {
    streamColHeader.classList.toggle("hidden", !isSenior);
  }

  const classTitles = {
    IX: "कक्षा 9वीं परीक्षा कार्यक्रम (सितम्बर 2026)",
    X: "कक्षा 10वीं मैट्रिक सावधिक परीक्षा कार्यक्रम (सितम्बर 2026)",
    XI: "कक्षा 11वीं त्रैमासिक परीक्षा कार्यक्रम (सितम्बर 2026)",
    XII: "कक्षा 12वीं अर्द्धवार्षिक परीक्षा कार्यक्रम (सितम्बर 2026)"
  };

  if (subtitle) {
    const streamSuffix = isSenior && activeTimetableStream !== "ALL"
      ? ` — ${getTimetableStreamLabel(activeTimetableStream)}`
      : "";
    subtitle.textContent = `${classTitles[normalizedTarget] || `कक्षा ${normalizedTarget} परीक्षा कार्यक्रम`}${streamSuffix} • प्रथम पाली: 09:30 AM | द्वितीय पाली: 02:00 PM`;
  }

  document.querySelectorAll("#view-timetable .tt-tab-btn").forEach((btn) => {
    const isMatch = btn.getAttribute("data-tt-class") === normalizedTarget;
    btn.className = isMatch
      ? "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm bg-saffron-500 text-white shadow transition"
      : "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm t-surface border hover:border-saffron-500 transition";
  });

  if (isSenior) {
    document.querySelectorAll("#ttStreamFilterBar .tt-stream-btn").forEach((btn) => {
      const isMatch = btn.getAttribute("data-tt-stream") === activeTimetableStream;
      btn.className = isMatch
        ? "tt-stream-btn px-3 py-1.5 rounded-xl text-xs font-extrabold bg-navy-900 text-white shadow transition"
        : "tt-stream-btn px-3 py-1.5 rounded-xl text-xs font-extrabold t-surface border hover:border-saffron-500 transition";
    });
  }

  const rows = getFilteredTimetableRows(normalizedTarget, activeTimetableStream);
  tbody.innerHTML = "";

  if (rows.length === 0) {
    const colSpan = isSenior ? 4 : 3;
    tbody.innerHTML = `<tr><td colspan="${colSpan}" class="p-6 text-center t-text-muted">इस कक्षा / संकाय के लिए अभी समय-सारणी उपलब्ध नहीं है।</td></tr>`;
    return;
  }

  rows.forEach((r) => {
    const tr = document.createElement("tr");
    const streamBadge = isSenior
      ? `<td class="px-4 py-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-md bg-saffron-500/15 text-saffron-600 text-[11px] font-extrabold">${escapeHtml(getTimetableStreamLabel(getTimetableRowStream(r)))}</span></td>`
      : "";
    tr.innerHTML = `
      <td class="px-4 py-3 font-extrabold">${escapeHtml(r.Date_Or_Day || r.Day || "")}</td>
      ${streamBadge}
      <td class="px-4 py-3">${escapeHtml(r.First_Sitting || r.Subject || "")}</td>
      <td class="px-4 py-3">${escapeHtml(r.Second_Sitting || "—")}</td>
    `;
    tbody.appendChild(tr);
  });
}

function initTimeTableTabs() {
  document.querySelectorAll("#view-timetable .tt-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cls = btn.getAttribute("data-tt-class");
      if (cls) renderTimetableByClass(cls);
    });
  });
  renderTimetableByClass("IX");
}

function printCurrentTimeTable() {
  document.body.classList.add("print-routine-mode");
  window.print();
  setTimeout(() => document.body.classList.remove("print-routine-mode"), 600);
}

function downloadTimeTableFile() {
  const title = document.getElementById("ttActiveSubtitle")?.textContent || "परीक्षा समय-सारणी 2026";
  const isSenior = isSeniorSecondaryTimetableClass(activeTimetableClass);
  const rows = getFilteredTimetableRows(activeTimetableClass, activeTimetableStream);
  const streamTh = isSenior ? "<th>संकाय (Stream)</th>" : "";
  const rowsHtml = rows.map((r) => {
    const streamTd = isSenior ? `<td>${escapeHtml(getTimetableStreamLabel(getTimetableRowStream(r)))}</td>` : "";
    return `<tr><td><strong>${escapeHtml(r.Date_Or_Day || r.Day || "")}</strong></td>${streamTd}<td>${escapeHtml(r.First_Sitting || r.Subject || "")}</td><td>${escapeHtml(r.Second_Sitting || "—")}</td></tr>`;
  }).join("");
  const docContent = `<!DOCTYPE html><html lang="hi"><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}h1{color:#0b192c;font-size:20px;margin-bottom:4px}p{color:#475569;font-size:13px}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#f1f5f9}</style></head><body><h1>सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)</h1><p><strong>${escapeHtml(title)}</strong></p><table><thead><tr><th>परीक्षा की तिथि / दिन</th>${streamTh}<th>प्रथम पाली (09:30 AM – 12:45 PM)</th><th>द्वितीय पाली (02:00 PM – 05:15 PM)</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
  const blob = new Blob([docContent], { type: "text/html;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  const streamSlug = isSenior && activeTimetableStream !== "ALL" ? `_${activeTimetableStream}` : "";
  link.download = `TimeTable_Class_${activeTimetableClass}${streamSlug}_2026.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

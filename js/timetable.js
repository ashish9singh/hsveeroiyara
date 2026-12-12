/**
 * ============================================================================
 * Examination Timetable Module (js/timetable.js)
 * ============================================================================
 */
let timetableList = [...DEFAULT_TIMETABLE];
let activeTimetableClass = "IX";

function renderTimetableByClass(classCode) {
  const normalizedTarget = typeof normalizeClassCode === "function" ? normalizeClassCode(classCode) : classCode;
  activeTimetableClass = normalizedTarget;
  const tbody = document.getElementById("timetableTableBody");
  const subtitle = document.getElementById("ttActiveSubtitle");
  if (!tbody) return;

  const classTitles = {
    IX: "कक्षा 9वीं परीक्षा कार्यक्रम (सितम्बर 2026)",
    X: "कक्षा 10वीं मैट्रिक सावधिक परीक्षा कार्यक्रम (सितम्बर 2026)",
    XI: "कक्षा 11वीं त्रैमासिक परीक्षा कार्यक्रम (सितम्बर 2026)",
    XII: "कक्षा 12वीं अर्द्धवार्षिक परीक्षा कार्यक्रम (सितम्बर 2026)"
  };

  if (subtitle) {
    subtitle.textContent = `${classTitles[normalizedTarget] || `कक्षा ${normalizedTarget} परीक्षा कार्यक्रम`} • प्रथम पाली: 09:30 AM | द्वितीय पाली: 02:00 PM`;
  }

  document.querySelectorAll("#view-timetable .tt-tab-btn").forEach((btn) => {
    const isMatch = btn.getAttribute("data-tt-class") === normalizedTarget;
    btn.className = isMatch
      ? "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm bg-saffron-500 text-white shadow transition"
      : "tt-tab-btn py-2.5 px-3 rounded-xl font-extrabold text-xs sm:text-sm t-surface border hover:border-saffron-500 transition";
  });

  const rows = timetableList.filter((r) => {
    const rowCls = typeof normalizeClassCode === "function" ? normalizeClassCode(r.Class) : r.Class;
    return rowCls === normalizedTarget && isTruthyFlag(r.Is_Active, true);
  });
  tbody.innerHTML = "";

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="3" class="p-6 text-center t-text-muted">इस कक्षा के लिए अभी समय-सारणी उपलब्ध नहीं है।</td></tr>';
    return;
  }

  rows.forEach((r) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="px-4 py-3 font-extrabold">${escapeHtml(r.Date_Or_Day || r.Day || "")}</td>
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
  const rows = timetableList.filter((r) => {
    const rowCls = typeof normalizeClassCode === "function" ? normalizeClassCode(r.Class) : r.Class;
    return rowCls === activeTimetableClass && isTruthyFlag(r.Is_Active, true);
  });
  const rowsHtml = rows.map((r) =>
    `<tr><td><strong>${escapeHtml(r.Date_Or_Day || r.Day || "")}</strong></td><td>${escapeHtml(r.First_Sitting || r.Subject || "")}</td><td>${escapeHtml(r.Second_Sitting || "—")}</td></tr>`
  ).join("");
  const docContent = `<!DOCTYPE html><html lang="hi"><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title><style>body{font-family:sans-serif;padding:24px;color:#0f172a}h1{color:#0b192c;font-size:20px;margin-bottom:4px}p{color:#475569;font-size:13px}table{width:100%;border-collapse:collapse;margin-top:16px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:10px;text-align:left}th{background:#f1f5f9}</style></head><body><h1>सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)</h1><p><strong>${escapeHtml(title)}</strong></p><table><thead><tr><th>परीक्षा की तिथि / दिन</th><th>प्रथम पाली (09:30 AM – 12:45 PM)</th><th>द्वितीय पाली (02:00 PM – 05:15 PM)</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`;
  const blob = new Blob([docContent], { type: "text/html;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `TimeTable_Class_${activeTimetableClass}_2026.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

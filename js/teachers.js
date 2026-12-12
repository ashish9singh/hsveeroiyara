/**
 * ============================================================================
 * Teachers & Class Teacher Finder Module (js/teachers.js)
 * ============================================================================
 */
let classTeacherList = [...DEFAULT_TEACHERS_AND_CLASSES];

function normalizeClassCode(raw) {
  const val = String(raw || "").trim().toUpperCase();
  if (val === "9" || val === "9TH" || val === "IX") return "IX";
  if (val === "10" || val === "10TH" || val === "X") return "X";
  if (val === "11" || val === "11TH" || val === "XI") return "XI";
  if (val === "12" || val === "12TH" || val === "XII") return "XII";
  return val;
}

function handleClassDropdownChange() {
  const selectedClass = normalizeClassCode(document.getElementById("finderClass").value);
  const sectionDropdown = document.getElementById("finderSection");
  sectionDropdown.innerHTML = '<option value="" selected disabled>-- सेक्शन चुनें --</option>';

  const sourceList = (Array.isArray(classTeacherList) && classTeacherList.length > 0)
    ? classTeacherList
    : DEFAULT_TEACHERS_AND_CLASSES;

  const matches = sourceList.filter(
    (item) => normalizeClassCode(item.Class) === selectedClass && item.Is_Active !== false && String(item.Is_Active).toUpperCase() !== "FALSE"
  );

  if (matches.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.disabled = true;
    opt.textContent = "इस कक्षा के लिए कोई सेक्शन उपलब्ध नहीं है";
    sectionDropdown.appendChild(opt);
    sectionDropdown.disabled = true;
    return;
  }

  matches.forEach((record) => {
    const opt = document.createElement("option");
    opt.value = String(record.Section || "").trim();
    const streamLabel = record.Stream_Hi || (record.Stream === "SCIENCE" ? "विज्ञान (Science)" : record.Stream === "ARTS" ? "कला (Arts)" : "");
    const streamSuffix = streamLabel && record.Stream !== "General" ? ` (${streamLabel})` : "";
    opt.textContent = `सेक्शन ${record.Section}${streamSuffix}`;
    sectionDropdown.appendChild(opt);
  });

  sectionDropdown.disabled = false;
  sectionDropdown.removeAttribute("disabled");
}

function triggerTeacherModalLaunch() {
  const cls = normalizeClassCode(document.getElementById("finderClass").value);
  const sec = String(document.getElementById("finderSection").value || "").trim();
  const match = classTeacherList.find(
    (item) => normalizeClassCode(item.Class) === cls && String(item.Section || "").trim() === sec
  );
  if (!match) return;

  document.getElementById("modalTeacherName").textContent = match.Class_Teacher_Name;
  document.getElementById("modalMetaClass").textContent = normalizeClassCode(match.Class);
  document.getElementById("modalMetaSection").textContent = match.Section;
  document.getElementById("modalMetaStream").textContent = match.Stream_Hi || match.Stream || "सामान्य";
  document.getElementById("teacherModalOverlay").classList.remove("hidden");
}

function closeTeacherModal() {
  const modal = document.getElementById("teacherModalOverlay");
  if (modal) modal.classList.add("hidden");
  const sec = document.getElementById("finderSection");
  if (sec) sec.value = "";
}

function renderDirectoryTable() {
  const clsSelect = document.getElementById("dirClassFilter");
  const streamSelect = document.getElementById("dirStreamFilter");
  const tbody = document.getElementById("directoryTableBody");
  if (!clsSelect || !streamSelect || !tbody) return;

  const clsVal = clsSelect.value;
  let streamVal = streamSelect.value;

  if (clsVal === "IX" || clsVal === "X") {
    streamSelect.disabled = true;
    streamSelect.value = "ALL";
    streamVal = "ALL";
  } else {
    streamSelect.disabled = false;
  }

  const keyword = (document.getElementById("dirSearchInput")?.value || "").trim().toLowerCase();
  tbody.innerHTML = "";

  const activeRows = classTeacherList.filter((r) => r.Is_Active !== false && String(r.Is_Active).toUpperCase() !== "FALSE");
  const filtered = activeRows.filter((row) => {
    const matchCls = clsVal === "ALL" || normalizeClassCode(row.Class) === clsVal;
    const matchStr = streamVal === "ALL" || String(row.Stream || "").toUpperCase() === streamVal.toUpperCase();
    const matchKey = !keyword ||
      String(row.Class_Teacher_Name || "").toLowerCase().includes(keyword) ||
      String(row.Section || "").toLowerCase().includes(keyword);
    return matchCls && matchStr && matchKey;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center t-text-muted">चयनित विकल्पों के लिए कोई शिक्षक नहीं मिला।</td></tr>';
    return;
  }

  filtered.forEach((row, idx) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5 transition-colors";
    tr.innerHTML = `
      <td class="px-4 py-3 text-center">${idx + 1}</td>
      <td class="px-4 py-3">${row.Stream_Hi || row.Stream || "सामान्य"}</td>
      <td class="px-4 py-3 text-center font-extrabold">${normalizeClassCode(row.Class)}</td>
      <td class="px-4 py-3 text-center">${row.Section}</td>
      <td class="px-4 py-3 font-black text-saffron-600">${row.Class_Teacher_Name}</td>
    `;
    tbody.appendChild(tr);
  });
}

/**
 * ============================================================================
 * Teachers & Class Teacher Finder Module (js/teachers.js)
 * ============================================================================
 */
let classTeacherList = [...DEFAULT_TEACHERS_AND_CLASSES];
let teacherProfilesList = typeof DEFAULT_TEACHER_PROFILES !== "undefined" ? [...DEFAULT_TEACHER_PROFILES] : [];
let currentFinderMatches = [];

function normalizeClassCode(raw) {
  const val = String(raw || "").trim().toUpperCase();
  if (val === "9" || val === "9TH" || val === "IX" || val === "CLASS 9" || val === "CLASS IX") return "IX";
  if (val === "10" || val === "10TH" || val === "X" || val === "CLASS 10" || val === "CLASS X") return "X";
  if (val === "11" || val === "11TH" || val === "XI" || val === "CLASS 11" || val === "CLASS XI") return "XI";
  if (val === "12" || val === "12TH" || val === "XII" || val === "CLASS 12" || val === "CLASS XII") return "XII";
  return val;
}

function getStreamDisplayHindi(record) {
  if (record.Stream_Hi && String(record.Stream_Hi).trim()) {
    return String(record.Stream_Hi).trim();
  }
  const st = String(record.Stream || "General").trim().toUpperCase();
  if (st === "SCIENCE") return "विज्ञान (Science)";
  if (st === "ARTS") return "कला (Arts)";
  if (st === "COMMERCE") return "वाणिज्य (Commerce)";
  return "सामान्य (General)";
}

function handleClassDropdownChange() {
  const classEl = document.getElementById("finderClass");
  const sectionDropdown = document.getElementById("finderSection");
  if (!classEl || !sectionDropdown) return;

  const selectedClass = normalizeClassCode(classEl.value);
  sectionDropdown.innerHTML = '<option value="" selected disabled>-- सेक्शन चुनें --</option>';

  if (!selectedClass) {
    currentFinderMatches = [];
    sectionDropdown.disabled = true;
    return;
  }

  const sourceList = (Array.isArray(classTeacherList) && classTeacherList.length > 0)
    ? classTeacherList
    : DEFAULT_TEACHERS_AND_CLASSES;

  currentFinderMatches = sourceList.filter(
    (item) => normalizeClassCode(item.Class) === selectedClass && isTruthyFlag(item.Is_Active, true)
  );

  if (currentFinderMatches.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.disabled = true;
    opt.textContent = "इस कक्षा के लिए कोई सेक्शन उपलब्ध नहीं है";
    sectionDropdown.appendChild(opt);
    sectionDropdown.disabled = true;
    return;
  }

  currentFinderMatches.forEach((record, idx) => {
    const opt = document.createElement("option");
    opt.value = String(idx);
    const streamLabel = getStreamDisplayHindi(record);
    const isGeneral = String(record.Stream || "General").trim().toUpperCase() === "GENERAL";
    const streamSuffix = !isGeneral ? ` (${streamLabel})` : "";
    opt.textContent = `सेक्शन ${record.Section || ""}${streamSuffix}`;
    sectionDropdown.appendChild(opt);
  });

  sectionDropdown.disabled = false;
  sectionDropdown.removeAttribute("disabled");
}

function triggerTeacherModalLaunch() {
  const secDropdown = document.getElementById("finderSection");
  if (!secDropdown) return;
  const idx = Number(secDropdown.value);
  const match = Number.isInteger(idx) ? currentFinderMatches[idx] : null;
  if (!match) return;

  document.getElementById("modalTeacherName").textContent = match.Class_Teacher_Name || "--";
  document.getElementById("modalMetaClass").textContent = normalizeClassCode(match.Class) || "--";
  document.getElementById("modalMetaSection").textContent = match.Section || "--";
  document.getElementById("modalMetaStream").textContent = getStreamDisplayHindi(match);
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

  const activeRows = classTeacherList.filter((r) => isTruthyFlag(r.Is_Active, true));
  const filtered = activeRows.filter((row) => {
    const matchCls = clsVal === "ALL" || normalizeClassCode(row.Class) === clsVal;
    const matchStr = streamVal === "ALL" || String(row.Stream || "General").trim().toUpperCase() === streamVal.toUpperCase();
    const matchKey = !keyword ||
      String(row.Class_Teacher_Name || "").toLowerCase().includes(keyword) ||
      String(row.Section || "").toLowerCase().includes(keyword) ||
      normalizeClassCode(row.Class).toLowerCase().includes(keyword);
    return matchCls && matchStr && matchKey;
  });

  const countBadge = document.getElementById("dirVisibleCount");
  if (countBadge) {
    countBadge.textContent = `कुल प्रदर्शित: ${filtered.length}`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center t-text-muted">चयनित विकल्पों के लिए कोई शिक्षक नहीं मिला।</td></tr>';
    return;
  }

  filtered.forEach((row, idx) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5 transition-colors";
    tr.innerHTML = `
      <td class="px-4 py-3 text-center">${idx + 1}</td>
      <td class="px-4 py-3">${escapeHtml(getStreamDisplayHindi(row))}</td>
      <td class="px-4 py-3 text-center font-extrabold">${escapeHtml(normalizeClassCode(row.Class))}</td>
      <td class="px-4 py-3 text-center">${escapeHtml(row.Section)}</td>
      <td class="px-4 py-3 font-black text-saffron-600">${escapeHtml(row.Class_Teacher_Name)}</td>
    `;
    tbody.appendChild(tr);
  });
}

function getTeacherInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function renderFacultyProfilesGrid() {
  const grid = document.getElementById("facultyProfilesGrid");
  if (!grid) return;

  const activeTeachers = (Array.isArray(teacherProfilesList) ? teacherProfilesList : [])
    .filter((t) => isTruthyFlag(t.Is_Active, true));

  const countEl = document.getElementById("facultyProfilesCount");
  if (countEl) {
    countEl.textContent = `कुल सक्रिय शिक्षक प्रोफ़ाइल: ${activeTeachers.length}`;
  }

  grid.innerHTML = "";
  if (activeTeachers.length === 0) {
    grid.innerHTML = '<div class="col-span-full t-subtle border rounded-2xl p-6 text-center t-text-muted text-xs font-bold">शिक्षक प्रोफ़ाइल उपलब्ध नहीं है।</div>';
    return;
  }

  activeTeachers.forEach((t) => {
    const photoHref = safeUrl(t.Photo_URL, "");
    const initials = getTeacherInitials(t.Teacher_Name);
    const avatarHtml = photoHref
      ? `<img src="${escapeHtml(photoHref)}" alt="${escapeHtml(t.Teacher_Name)}" referrerpolicy="no-referrer" loading="lazy" class="w-14 h-14 rounded-2xl object-cover border t-border shrink-0" />`
      : `<div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-navy-900 to-saffron-600 text-white font-black text-base flex items-center justify-center shrink-0 shadow-sm">${escapeHtml(initials)}</div>`;

    const card = document.createElement("article");
    card.className = "t-subtle border rounded-2xl p-4 flex items-start gap-3.5 hover:border-saffron-500 transition";
    card.innerHTML = `
      ${avatarHtml}
      <div class="min-w-0 flex-1 space-y-1">
        <h4 class="font-black text-sm truncate">${escapeHtml(t.Teacher_Name || "--")}</h4>
        <div class="inline-block px-2 py-0.5 rounded-md bg-saffron-500/15 text-saffron-600 text-[10px] font-extrabold">${escapeHtml(t.Designation || "शिक्षक")}</div>
        <p class="t-text-sec text-xs font-bold truncate">${escapeHtml(t.Subject || "सामान्य विषय")}</p>
        ${t.Qualification ? `<p class="t-text-muted text-[11px] font-semibold truncate">योग्यता: ${escapeHtml(t.Qualification)}</p>` : ""}
      </div>
    `;
    grid.appendChild(card);
  });
}

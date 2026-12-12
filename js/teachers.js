/**
 * ============================================================================
 * Teachers & Class Teacher Finder Module (js/teachers.js)
 * ============================================================================
 * Populates classes, streams, sections, class teachers, and faculty profiles
 * exclusively from live Admin CMS records (zero hardcoded teachers/classes).
 */
let classTeacherList = [];
let teacherProfilesList = [];
let currentFinderMatches = [];

function normalizeClassCode(raw) {
  const val = String(raw || "").trim().toUpperCase();
  if (val === "9" || val === "9TH" || val === "IX" || val === "CLASS 9" || val === "CLASS IX") return "IX";
  if (val === "10" || val === "10TH" || val === "X" || val === "CLASS 10" || val === "CLASS X") return "X";
  if (val === "11" || val === "11TH" || val === "XI" || val === "CLASS 11" || val === "CLASS XI") return "XI";
  if (val === "12" || val === "12TH" || val === "XII" || val === "CLASS 12" || val === "CLASS XII") return "XII";
  return val;
}

function getClassDisplayLabelHindi(classCode) {
  const norm = normalizeClassCode(classCode);
  if (norm === "IX") return "कक्षा 9वीं (Class IX)";
  if (norm === "X") return "कक्षा 10वीं (Class X)";
  if (norm === "XI") return "कक्षा 11वीं (Class XI)";
  if (norm === "XII") return "कक्षा 12वीं (Class XII)";
  return norm ? `कक्षा ${norm}` : "--";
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

function sortClassCodes(codes) {
  const order = { IX: 1, X: 2, XI: 3, XII: 4 };
  return [...codes].sort((a, b) => {
    const oa = order[a] || 99;
    const ob = order[b] || 99;
    if (oa !== ob) return oa - ob;
    return String(a).localeCompare(String(b));
  });
}

function populateDynamicClassSelectors() {
  const activeRows = (Array.isArray(classTeacherList) ? classTeacherList : []).filter(
    (item) => isTruthyFlag(item.Is_Active, true) && String(item.Class || "").trim()
  );

  const uniqueClasses = sortClassCodes(
    Array.from(new Set(activeRows.map((item) => normalizeClassCode(item.Class)).filter(Boolean)))
  );
  const uniqueStreams = Array.from(
    new Set(activeRows.map((item) => String(item.Stream || "General").trim().toUpperCase()).filter(Boolean))
  );

  // 1. Populate Class Teacher Finder class dropdown
  const finderClassEl = document.getElementById("finderClass");
  const finderSectionEl = document.getElementById("finderSection");
  if (finderClassEl) {
    const prevVal = finderClassEl.value;
    finderClassEl.innerHTML = "";

    if (uniqueClasses.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.selected = true;
      opt.disabled = true;
      opt.textContent = "-- अभी कोई कक्षा डेटा उपलब्ध नहीं है (एडमिन से जोड़ें) --";
      finderClassEl.appendChild(opt);
      finderClassEl.disabled = true;

      if (finderSectionEl) {
        finderSectionEl.innerHTML = '<option value="" selected disabled>-- कोई सेक्शन उपलब्ध नहीं है --</option>';
        finderSectionEl.disabled = true;
      }
      currentFinderMatches = [];
    } else {
      const placeholder = document.createElement("option");
      placeholder.value = "";
      placeholder.disabled = true;
      placeholder.selected = !uniqueClasses.includes(prevVal);
      placeholder.textContent = "-- कक्षा चुनें --";
      finderClassEl.appendChild(placeholder);

      uniqueClasses.forEach((cls) => {
        const opt = document.createElement("option");
        opt.value = cls;
        opt.textContent = getClassDisplayLabelHindi(cls);
        if (cls === prevVal) opt.selected = true;
        finderClassEl.appendChild(opt);
      });
      finderClassEl.disabled = false;
      finderClassEl.removeAttribute("disabled");
    }
  }

  // 2. Populate Directory Class filter
  const dirClassEl = document.getElementById("dirClassFilter");
  if (dirClassEl) {
    const prevDirCls = dirClassEl.value || "ALL";
    dirClassEl.innerHTML = '<option value="ALL">सभी कक्षाएं</option>';
    uniqueClasses.forEach((cls) => {
      const opt = document.createElement("option");
      opt.value = cls;
      opt.textContent = getClassDisplayLabelHindi(cls);
      dirClassEl.appendChild(opt);
    });
    dirClassEl.value = uniqueClasses.includes(prevDirCls) ? prevDirCls : "ALL";
  }

  // 3. Populate Directory Stream filter dynamically from active records
  const dirStreamEl = document.getElementById("dirStreamFilter");
  if (dirStreamEl) {
    const prevDirStream = dirStreamEl.value || "ALL";
    dirStreamEl.innerHTML = '<option value="ALL">सभी संकाय</option>';
    uniqueStreams.forEach((st) => {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = getStreamDisplayHindi({ Stream: st });
      dirStreamEl.appendChild(opt);
    });
    dirStreamEl.value = uniqueStreams.includes(prevDirStream) ? prevDirStream : "ALL";
  }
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

  const sourceList = Array.isArray(classTeacherList) ? classTeacherList : [];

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

  const activeRows = (Array.isArray(classTeacherList) ? classTeacherList : []).filter(
    (r) => isTruthyFlag(r.Is_Active, true)
  );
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

  if (activeRows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="p-6 text-center t-text-muted">अभी कोई वर्ग शिक्षक डेटा दर्ज नहीं है। कृपया प्रशासक लॉगिन (Admin) के माध्यम से डेटा जोड़ें।</td></tr>';
    return;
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
    grid.innerHTML = '<div class="col-span-full t-subtle border rounded-2xl p-6 text-center t-text-muted text-xs font-bold">अभी कोई शिक्षक प्रोफ़ाइल दर्ज नहीं है। प्रशासक लॉगिन (Admin) से शिक्षक जोड़ें।</div>';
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

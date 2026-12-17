/**
 * ============================================================================
 * Academics Module: Syllabus, Portals, Forms, Calendar & Report Card (js/academics.js)
 * ============================================================================
 */
let formsList = [];
let quickLinksList = [];
let activeSyllabusStream = "9-10";

function renderFormsSection() {
  const grid = document.getElementById("formsCategoriesGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const categories = [
    { key: "Class 9", title: "कक्षा 9वीं (Class 9) प्रपत्र", borderCls: "border-t-blue-600", textCls: "text-blue-600", hoverCls: "hover:border-blue-500" },
    { key: "Class 10", title: "कक्षा 10वीं (Class 10) प्रपत्र", borderCls: "border-t-emerald-600", textCls: "text-emerald-600", hoverCls: "hover:border-emerald-500" },
    { key: "Class 11", title: "कक्षा 11वीं (Class 11) प्रपत्र", borderCls: "border-t-pink-600", textCls: "text-pink-600", hoverCls: "hover:border-pink-500" },
    { key: "Class 12", title: "कक्षा 12वीं संकाय प्रपत्र", borderCls: "border-t-purple-600", textCls: "text-purple-600", hoverCls: "hover:border-purple-500" },
    { key: "Office", title: "कार्यालय एवं पंजीकरण प्रपत्र", borderCls: "border-t-amber-600", textCls: "text-amber-600", hoverCls: "hover:border-amber-500" }
  ];

  const activeForms = formsList.filter((f) => isTruthyFlag(f.Is_Active, true));
  if (activeForms.length === 0) {
    grid.innerHTML = '<div class="md:col-span-2 t-surface border rounded-2xl p-8 text-center t-text-muted text-sm font-bold">अभी कोई डाउनलोड प्रपत्र उपलब्ध नहीं है। प्रशासक लॉगिन (Admin) से प्रपत्र जोड़ें।</div>';
    return;
  }
  const renderedKeys = new Set();

  categories.forEach((cat) => {
    const items = activeForms.filter((f) => String(f.Category || "").trim() === cat.key);
    if (!items.length) return;
    renderedKeys.add(cat.key);
    grid.appendChild(buildFormCategoryCard(cat, items));
  });

  const otherItems = activeForms.filter((f) => !renderedKeys.has(String(f.Category || "").trim()));
  if (otherItems.length > 0) {
    grid.appendChild(
      buildFormCategoryCard(
        { title: "अन्य आधिकारिक प्रपत्र", borderCls: "border-t-sky-600", textCls: "text-sky-600", hoverCls: "hover:border-sky-500" },
        otherItems
      )
    );
  }
}

function buildFormCategoryCard(cat, items) {
  const card = document.createElement("div");
  card.className = `t-surface border border-t-4 ${cat.borderCls} rounded-2xl p-5 space-y-3`;
  card.innerHTML = `<h3 class="font-black text-base ${cat.textCls}">${escapeHtml(cat.title)}</h3>`;

  items.forEach((f) => {
    const href = safeUrl(f.File_URL, "#");
    const a = document.createElement("a");
    a.href = href;
    if (href.startsWith("http")) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    a.className = `t-subtle border rounded-xl p-3.5 flex items-center justify-between gap-3 ${cat.hoverCls} transition`;
    a.innerHTML = `
      <div class="min-w-0">
        <div class="font-extrabold text-sm">${escapeHtml(f.Form_Name)}</div>
        <div class="t-text-muted text-xs">${escapeHtml(f.Form_Description || "PDF डाउनलोड")}</div>
      </div>
      <span class="font-black shrink-0 ${cat.textCls}">↓</span>
    `;
    card.appendChild(a);
  });

  return card;
}

function renderWebPortals() {
  const container = document.getElementById("webPortalsContainer");
  if (!container) return;
  const query = (document.getElementById("portalSearchInput")?.value || "").trim().toLowerCase();
  container.innerHTML = "";

  const groups = [
    { key: "School", title: "विद्यालय एवं प्रमुख छात्र सेवा पोर्टल" },
    { key: "Government", title: "बिहार बोर्ड एवं बिहार सरकार शिक्षा पोर्टल" }
  ];

  let renderedCount = 0;

  groups.forEach((grp) => {
    const items = quickLinksList.filter((item) => {
      if (!isTruthyFlag(item.Is_Active, true)) return false;
      const cat = String(item.Category || "School").trim();
      const catMatch = grp.key === "Government"
        ? cat.toLowerCase() === "government"
        : cat.toLowerCase() !== "government";
      const textMatch = !query ||
        String(item.Link_Title || "").toLowerCase().includes(query) ||
        String(item.Link_Description || "").toLowerCase().includes(query);
      return catMatch && textMatch;
    });

    if (!items.length) return;
    renderedCount += items.length;

    const sec = document.createElement("div");
    sec.className = "space-y-4";
    sec.innerHTML = `<h3 class="text-base sm:text-lg font-black border-b t-border pb-2">${escapeHtml(grp.title)}</h3>`;

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";

    items.forEach((p) => {
      const iconClass = /^ph-[a-z0-9-]+$/i.test(String(p.Icon || "")) ? p.Icon : "ph-globe";
      const internalView = p.Internal_View || (String(p.Link_URL || "").startsWith("#") ? String(p.Link_URL).slice(1) : "");

      if (internalView && document.getElementById(`view-${internalView}`)) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.onclick = () => navigateTo(internalView);
        btn.className = "tilt-card t-surface border rounded-2xl p-5 flex items-start gap-3.5 text-left hover:border-saffron-500 transition";
        btn.innerHTML = `
          <div class="w-11 h-11 rounded-xl t-subtle border flex items-center justify-center text-2xl shrink-0 text-sky-600">
            <i class="ph ${iconClass}"></i>
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-extrabold text-sm flex items-center justify-between gap-2">
              <span class="truncate">${escapeHtml(p.Link_Title)}</span>
              <i class="ph ph-arrow-right text-saffron-500 shrink-0"></i>
            </div>
            <p class="t-text-muted text-xs mt-1 leading-relaxed font-medium">${escapeHtml(p.Link_Description || "")}</p>
          </div>
        `;
        grid.appendChild(btn);
      } else {
        const href = safeUrl(p.Link_URL, "#");
        const a = document.createElement("a");
        a.href = href;
        if (href.startsWith("http")) {
          a.target = "_blank";
          a.rel = "noopener noreferrer";
        }
        a.className = "tilt-card t-surface border rounded-2xl p-5 flex items-start gap-3.5 hover:border-saffron-500 transition";
        a.innerHTML = `
          <div class="w-11 h-11 rounded-xl t-subtle border flex items-center justify-center text-2xl shrink-0 text-saffron-600">
            <i class="ph ${iconClass}"></i>
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-extrabold text-sm flex items-center justify-between gap-2">
              <span class="truncate">${escapeHtml(p.Link_Title)}</span>
              <i class="ph ph-arrow-up-right text-saffron-500 shrink-0"></i>
            </div>
            <p class="t-text-muted text-xs mt-1 leading-relaxed font-medium">${escapeHtml(p.Link_Description || "")}</p>
          </div>
        `;
        grid.appendChild(a);
      }
    });

    sec.appendChild(grid);
    container.appendChild(sec);
  });

  if (renderedCount === 0) {
    const emptyText = query
      ? "खोज से मेल खाने वाला कोई पोर्टल नहीं मिला।"
      : "अभी कोई वेब पोर्टल लिंक दर्ज नहीं है। प्रशासक लॉगिन (Admin) से पोर्टल लिंक जोड़ें।";
    container.innerHTML = `<div class="t-surface border rounded-2xl p-8 text-center t-text-muted text-sm font-bold">${escapeHtml(emptyText)}</div>`;
  }
}

function filterSyllabus(stream, btnEl) {
  activeSyllabusStream = stream;
  document.querySelectorAll(".syl-btn").forEach((b) => {
    b.className = "syl-btn t-subtle border px-4 py-2 rounded-xl text-xs font-extrabold";
  });
  if (btnEl) {
    btnEl.className = "syl-btn px-4 py-2 rounded-xl text-xs font-extrabold bg-saffron-500 text-white";
  }
  renderSyllabusCards();
}

function renderSyllabusCards() {
  const grid = document.getElementById("syllabusCardsGrid");
  if (!grid) return;
  grid.innerHTML = "";
  SYLLABUS_DATABASE
    .filter((s) => s.stream === activeSyllabusStream)
    .forEach((sub) => {
      const card = document.createElement("div");
      card.className = "t-surface border rounded-2xl p-5 space-y-2.5";
      card.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="px-2.5 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-xs font-extrabold">विषय कोड: ${escapeHtml(sub.code)}</span>
          <span class="t-text-muted text-[11px] font-bold">${escapeHtml(sub.marks)}</span>
        </div>
        <h3 class="font-black text-base">${escapeHtml(sub.subject)}</h3>
        <p class="t-text-sec text-xs leading-relaxed font-medium">${escapeHtml(sub.units)}</p>
      `;
      grid.appendChild(card);
    });
}

/* Academic Calendar (Driven exclusively by Admin CMS Academic_Calendar sheet) */
function buildBaseCalendarMaps() {
  return {
    holidays: {},
    exams: {},
    results: {},
    ptms: {}
  };
}

let calendarMaps = buildBaseCalendarMaps();

function applyDynamicCalendarEvents(eventsArray, settingsMap) {
  calendarMaps = buildBaseCalendarMaps();
  if (!Array.isArray(eventsArray)) return;

  let rangeFallbackMap = {};
  if (settingsMap && typeof settingsMap === "object" && settingsMap.calendarDateRangesJson) {
    try {
      const parsed = JSON.parse(String(settingsMap.calendarDateRangesJson));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        rangeFallbackMap = parsed;
      }
    } catch (e) {}
  }

  eventsArray.forEach((ev) => {
    if (!isTruthyFlag(ev.Is_Published, true)) return;
    const startIso = normalizeIsoDate(ev.Event_Date);
    if (!startIso || !/^\d{4}-\d{2}-\d{2}$/.test(startIso)) return;
    const title = String(ev.Event_Title || "").trim();
    if (!title) return;

    const rawEnd = ev.End_Date || (ev.Event_ID ? rangeFallbackMap[ev.Event_ID] : "") || "";
    const endIso = normalizeIsoDate(rawEnd);
    const hasRange = Boolean(endIso && /^\d{4}-\d{2}-\d{2}$/.test(endIso) && endIso > startIso);

    const cat = String(ev.Event_Category || ev.Event_Type || "").toLowerCase();
    let bucket = "exams";
    if (isTruthyFlag(ev.Is_Holiday, false) || cat.includes("holiday")) {
      bucket = "holidays";
    } else if (cat.includes("result")) {
      bucket = "results";
    } else if (cat.includes("ptm")) {
      bucket = "ptms";
    }

    if (!hasRange) {
      calendarMaps[bucket][startIso] = title;
      return;
    }

    const cursor = new Date(`${startIso}T00:00:00Z`);
    const endDate = new Date(`${endIso}T00:00:00Z`);
    let safety = 0;
    while (cursor <= endDate && safety < 366) {
      const isoKey = cursor.toISOString().slice(0, 10);
      calendarMaps[bucket][isoKey] = title;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      safety++;
    }
  });
}

function showCalendarDateDetail(dateKey, label, typeLabel) {
  const infoBox = document.getElementById("calendarSelectedInfo");
  if (!infoBox) return;
  infoBox.classList.remove("hidden");
  infoBox.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <span class="px-2 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-[11px] font-extrabold">${escapeHtml(typeLabel)}</span>
        <strong class="ml-2 text-sm font-black">${escapeHtml(formatHindiDate(dateKey))}:</strong>
        <span class="text-sm font-bold t-text-sec ml-1">${escapeHtml(label)}</span>
      </div>
      <button type="button" onclick="document.getElementById('calendarSelectedInfo').classList.add('hidden')" class="text-xs font-extrabold t-text-muted hover:text-saffron-500">बंद करें ✕</button>
    </div>
  `;
}

function renderAcademicCalendar() {
  const container = document.getElementById("calendarMonthsGrid");
  const select = document.getElementById("calMonthSelect");
  if (!container || !select) return;
  const selected = select.value;
  const hindiMonths = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितम्बर", "अक्टूबर", "नवम्बर", "दिसम्बर"];
  const hindiWeekDays = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];
  container.innerHTML = "";

  for (let m = 0; m < 12; m++) {
    if (selected !== "year" && parseInt(selected, 10) !== m) continue;
    const firstDay = new Date(2026, m, 1).getDay();
    const daysInMonth = new Date(2026, m + 1, 0).getDate();
    const card = document.createElement("div");
    card.className = "t-surface border rounded-2xl p-4 space-y-3 flex flex-col justify-between";

    const headerDiv = document.createElement("div");
    headerDiv.className = "text-center font-black text-base text-saffron-500 border-b t-border pb-2";
    headerDiv.textContent = `${hindiMonths[m]} 2026`;

    const gridDiv = document.createElement("div");
    gridDiv.className = "grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold t-text-muted";

    hindiWeekDays.forEach((d) => {
      const wd = document.createElement("div");
      wd.textContent = d;
      gridDiv.appendChild(wd);
    });

    for (let i = 0; i < firstDay; i++) {
      gridDiv.appendChild(document.createElement("div"));
    }

    const monthHighlights = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `2026-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      let cellCls = "t-subtle";
      let tip = "";
      let typeLabel = "";

      if (calendarMaps.holidays[dateKey]) {
        cellCls = "bg-rose-500/20 text-rose-600 font-black";
        tip = calendarMaps.holidays[dateKey];
        typeLabel = "अवकाश";
      } else if (calendarMaps.exams[dateKey]) {
        cellCls = "bg-amber-500/25 text-amber-700 font-black";
        tip = calendarMaps.exams[dateKey];
        typeLabel = "परीक्षा";
      } else if (calendarMaps.results[dateKey]) {
        cellCls = "bg-emerald-500/25 text-emerald-700 font-black";
        tip = calendarMaps.results[dateKey];
        typeLabel = "परिणाम";
      } else if (calendarMaps.ptms[dateKey]) {
        cellCls = "bg-purple-500/25 text-purple-700 font-black";
        tip = calendarMaps.ptms[dateKey];
        typeLabel = "PTM";
      }

      const cell = document.createElement(tip ? "button" : "div");
      if (tip) {
        cell.type = "button";
        cell.title = tip;
        cell.addEventListener("click", () => showCalendarDateDetail(dateKey, tip, typeLabel));
        const lastH = monthHighlights[monthHighlights.length - 1];
        if (lastH && lastH.label === tip && lastH.endDay === day - 1) {
          lastH.endDay = day;
        } else {
          monthHighlights.push({ startDay: day, endDay: day, label: tip });
        }
      }
      cell.className = `aspect-square rounded-lg flex items-center justify-center text-xs ${cellCls} ${tip ? "cursor-pointer ring-1 ring-current/25 hover:scale-105 transition" : ""}`;
      cell.textContent = String(day);
      gridDiv.appendChild(cell);
    }

    const topWrap = document.createElement("div");
    topWrap.className = "space-y-2.5";
    topWrap.appendChild(headerDiv);
    topWrap.appendChild(gridDiv);
    card.appendChild(topWrap);

    if (monthHighlights.length > 0) {
      const list = document.createElement("ul");
      list.className = "pt-2 border-t t-border space-y-1 text-[11px] font-semibold t-text-sec";
      monthHighlights.slice(0, 4).forEach((item) => {
        const li = document.createElement("li");
        li.className = "truncate";
        const dayStr = item.endDay > item.startDay ? `${item.startDay}–${item.endDay}` : `${item.startDay}`;
        li.innerHTML = `<strong class="text-saffron-600">${dayStr} ${hindiMonths[m]}:</strong> ${escapeHtml(item.label)}`;
        list.appendChild(li);
      });
      if (monthHighlights.length > 4) {
        const more = document.createElement("li");
        more.className = "text-[10px] t-text-muted font-bold";
        more.textContent = `+ ${monthHighlights.length - 4} अन्य तिथियाँ (तिथि पर क्लिक करें)`;
        list.appendChild(more);
      }
      card.appendChild(list);
    }

    container.appendChild(card);
  }
}

/* Report Card Generator (Official BSEB Subject Codes + Live Students_Marks Sync) */

function getReportCardSubjectSchema(classCode, stream) {
  const cls = String(classCode || "").trim().toUpperCase();
  const st = String(stream || "").trim().toUpperCase();
  const isSenior = cls === "XI" || cls === "XII" || cls === "11" || cls === "12";

  if (isSenior && st === "SCIENCE") {
    return {
      isSenior: true,
      footnote: "* अतिरिक्त विषय के प्राप्तांक कुल योग (500) एवं श्रेणी गणना में शामिल नहीं हैं (BSEB इंटरमीडिएट विज्ञान नियम)।",
      subjects: [
        { key: "hindi", label: "अनिवार्य हिन्दी (106)", excluded: false },
        { key: "sanskrit", label: "अनिवार्य अंग्रेजी (105)", excluded: false },
        { key: "maths", label: "भौतिकी / Physics (117)", excluded: false },
        { key: "social_science", label: "रसायनशास्त्र / Chemistry (118)", excluded: false },
        { key: "science", label: "गणित / जीवविज्ञान (121 / 119)", excluded: false },
        { key: "english", label: "अतिरिक्त विषय / Additional *", excluded: true }
      ]
    };
  }

  if (isSenior && st === "ARTS") {
    return {
      isSenior: true,
      footnote: "* अतिरिक्त विषय के प्राप्तांक कुल योग (500) एवं श्रेणी गणना में शामिल नहीं हैं (BSEB इंटरमीडिएट कला नियम)।",
      subjects: [
        { key: "hindi", label: "अनिवार्य हिन्दी (306)", excluded: false },
        { key: "sanskrit", label: "अनिवार्य अंग्रेजी (305)", excluded: false },
        { key: "maths", label: "इतिहास / History (321)", excluded: false },
        { key: "social_science", label: "राजनीति विज्ञान / Political Science (322)", excluded: false },
        { key: "science", label: "भूगोल / अर्थशास्त्र (323 / 326)", excluded: false },
        { key: "english", label: "अतिरिक्त विषय / Additional *", excluded: true }
      ]
    };
  }

  if (isSenior && st === "COMMERCE") {
    return {
      isSenior: true,
      footnote: "* अतिरिक्त विषय के प्राप्तांक कुल योग (500) एवं श्रेणी गणना में शामिल नहीं हैं (BSEB इंटरमीडिएट वाणिज्य नियम)।",
      subjects: [
        { key: "hindi", label: "अनिवार्य हिन्दी (206)", excluded: false },
        { key: "sanskrit", label: "अनिवार्य अंग्रेजी (205)", excluded: false },
        { key: "maths", label: "लेखाशास्त्र / Accountancy (220)", excluded: false },
        { key: "social_science", label: "व्यावसायिक अध्ययन / Business Studies (219)", excluded: false },
        { key: "science", label: "उद्यमिता / अर्थशास्त्र (218 / 221)", excluded: false },
        { key: "english", label: "अतिरिक्त विषय / Additional *", excluded: true }
      ]
    };
  }

  return {
    isSenior: false,
    footnote: "* अंग्रेजी विषय के प्राप्तांक कुल योग (500) एवं प्रतिशत में शामिल नहीं हैं (बिहार बोर्ड मैट्रिक नियम)।",
    subjects: [
      { key: "hindi", label: "हिन्दी - मातृभाषा (101)", excluded: false },
      { key: "sanskrit", label: "संस्कृत - द्वितीय भाषा (105)", excluded: false },
      { key: "maths", label: "गणित (110)", excluded: false },
      { key: "social_science", label: "सामाजिक विज्ञान (111)", excluded: false },
      { key: "science", label: "विज्ञान (112)", excluded: false },
      { key: "english", label: "अंग्रेजी सामान्य (113) *", excluded: true }
    ]
  };
}

function inferClassAndStreamFromLabel(label) {
  const txt = String(label || "").toUpperCase();
  let classCode = "";
  if (txt.includes("XII") || txt.includes("12")) classCode = "XII";
  else if (txt.includes("XI") || txt.includes("11")) classCode = "XI";
  else if (txt.includes("10") || /\bX\b/.test(txt)) classCode = "X";
  else if (txt.includes("9") || txt.includes("IX")) classCode = "IX";

  let stream = "General";
  if (txt.includes("SCIENCE") || txt.includes("I.SC") || txt.includes("विज्ञान")) stream = "Science";
  else if (txt.includes("COMMERCE") || txt.includes("I.COM") || txt.includes("वाणिज्य")) stream = "Commerce";
  else if (txt.includes("ARTS") || txt.includes("I.A") || txt.includes("कला")) stream = "Arts";
  return { classCode, stream };
}

function parseSubjectDetailsSafe(rawDetails) {
  if (!rawDetails) return null;
  if (typeof rawDetails === "object") return rawDetails;
  try {
    const parsed = JSON.parse(String(rawDetails));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (e) {
    return null;
  }
}

function formatSeniorSubjectDisplayLabel(subjectName, stream, categoryTag) {
  const clean = String(subjectName || "").trim();
  if (!clean) return categoryTag || "विषय";
  const meta = typeof getBsebSubjectMeta === "function" ? getBsebSubjectMeta(clean, stream) : null;
  const baseLabel = meta && meta.labelHi ? meta.labelHi : clean;
  return categoryTag ? `${baseLabel} (${categoryTag})` : baseLabel;
}

function buildSeniorReportCardRows(match) {
  const stream = match.stream || "Science";
  const details = match.subjectDetails;
  const rows = [];

  const isPracticalName = (name) =>
    typeof isBsebPracticalSubject === "function" ? isBsebPracticalSubject(name) : false;

  const makeRow = (label, paperObj, fallbackTotal, fallbackSubName, excluded) => {
    const subName = (paperObj && paperObj.subject) || fallbackSubName || "";
    const hasPractical = paperObj && typeof paperObj.hasPractical === "boolean"
      ? paperObj.hasPractical
      : isPracticalName(subName);
    const hasSplit = paperObj && paperObj.theory !== undefined && paperObj.theory !== "" && paperObj.theory !== null;
    const theory = hasSplit ? Number(paperObj.theory || 0) : null;
    const practical = hasSplit && hasPractical ? Number(paperObj.practical || 0) : null;
    const total = paperObj && paperObj.total !== undefined && paperObj.total !== null
      ? Number(paperObj.total || 0)
      : (hasSplit ? Math.round(((theory || 0) + (practical || 0)) * 100) / 100 : Number(fallbackTotal || 0));

    return {
      label,
      hasPractical,
      hasSplit,
      theoryMax: hasPractical ? 70 : 100,
      practicalMax: hasPractical ? 30 : 0,
      theory,
      practical,
      total,
      excluded: Boolean(excluded)
    };
  };

  // 1 & 2. Compulsory Language Papers (100 Full Theory each)
  const compHindiMark = details && details.compHindi ? Number(details.compHindi.total || 0) : Number(match.marks.hindi || 0);
  const compEnglishMark = details && details.compEnglish
    ? Number(details.compEnglish.total || 0)
    : (match.compEnglish !== undefined && match.compEnglish !== "" ? Number(match.compEnglish) : Number(match.marks.sanskrit || 0));

  rows.push({
    label: "अनिवार्य हिन्दी / Compulsory Hindi (भाषा-1)",
    hasPractical: false,
    hasSplit: true,
    theoryMax: 100,
    practicalMax: 0,
    theory: compHindiMark,
    practical: null,
    total: compHindiMark,
    excluded: false
  });
  rows.push({
    label: "अनिवार्य अंग्रेजी / Compulsory English (भाषा-2)",
    hasPractical: false,
    hasSplit: true,
    theoryMax: 100,
    practicalMax: 0,
    theory: compEnglishMark,
    practical: null,
    total: compEnglishMark,
    excluded: false
  });

  // 3, 4, 5. Three Elective Papers (100 marks each; 70+30 for practical or 100 Theory)
  const defaultElecs = typeof getDefaultInterElectivesForStream === "function"
    ? getDefaultInterElectivesForStream(stream)
    : ["Physics", "Chemistry", "Mathematics"];
  const legacyElecTotals = [match.marks.maths, match.marks.social_science, match.marks.science];

  for (let i = 0; i < 3; i++) {
    const slotNum = i + 1;
    let paper = null;
    if (details && Array.isArray(details.electives) && details.electives[i]) {
      paper = details.electives[i];
    } else if (match.electives && match.electives[i] && match.electives[i].subject) {
      paper = match.electives[i];
    }
    const subName = (paper && paper.subject) || defaultElecs[i];
    const displayLabel = formatSeniorSubjectDisplayLabel(subName, stream, `ऐच्छिक-${slotNum}`);
    rows.push(makeRow(displayLabel, paper, legacyElecTotals[i], subName, false));
  }

  // 6. Optional Additional Paper (Excluded from 500 Grand Total & Division)
  let addPaper = null;
  if (details && details.additional && details.additional.subject) {
    addPaper = details.additional;
  } else if (match.additional && match.additional.subject) {
    addPaper = match.additional;
  }

  if (addPaper && addPaper.subject) {
    const addLabel = formatSeniorSubjectDisplayLabel(addPaper.subject, stream, "अतिरिक्त विषय *");
    rows.push(makeRow(addLabel, addPaper, match.marks.english, addPaper.subject, true));
  } else if (Number(match.marks.english || 0) > 0) {
    rows.push(makeRow("अतिरिक्त विषय / Additional *", null, match.marks.english, "", true));
  }

  return rows;
}

function evaluateRowPassAndRemark(row, isSenior) {
  let isFail = false;
  if (isSenior && row.hasPractical) {
    if (row.hasSplit) {
      isFail = Number(row.theory || 0) < 21 || Number(row.practical || 0) < 12 || Number(row.total || 0) < 33;
    } else {
      isFail = Number(row.total || 0) < 33;
    }
  } else {
    isFail = Number(row.total || 0) < 30;
  }

  if (isFail) {
    return { isFail: true, remark: "अनुत्तीर्ण / सुधार योग्य" };
  }
  const m = Number(row.total || 0);
  const remark = m >= 90 ? "उत्कृष्ट (Distinction)" : m >= 75 ? "बहुत अच्छा" : m >= 60 ? "प्रथम स्तर" : m >= 45 ? "अच्छा" : "उत्तीर्ण";
  return { isFail: false, remark };
}

function normalizeStudentMarkRecord(raw) {
  if (!raw) return null;
  if (raw.marks && raw.nameEnglish) {
    const inferred = inferClassAndStreamFromLabel(raw.classNameHindi);
    return {
      examName: raw.examName || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र",
      nameHindi: raw.nameHindi || raw.nameEnglish,
      nameEnglish: String(raw.nameEnglish || "").trim().toUpperCase(),
      verificationCode: String(raw.verificationCode || "").trim(),
      rollNo: String(raw.rollNo || "—"),
      classCode: raw.classCode || inferred.classCode || "IX",
      stream: raw.stream || inferred.stream || "General",
      classNameHindi: raw.classNameHindi || "—",
      fatherNameHindi: raw.fatherNameHindi || "—",
      dob: raw.dob || "—",
      eskId: raw.eskId || "—",
      penNumber: raw.penNumber || "—",
      compEnglish: raw.compEnglish,
      electives: raw.electives || null,
      additional: raw.additional || null,
      subjectDetails: parseSubjectDetailsSafe(raw.subjectDetails || raw.Subject_Details),
      marks: {
        hindi: Number(raw.marks.hindi || 0),
        sanskrit: Number(raw.marks.sanskrit || 0),
        maths: Number(raw.marks.maths || 0),
        social_science: Number(raw.marks.social_science || 0),
        science: Number(raw.marks.science || 0),
        english: Number(raw.marks.english || 0)
      }
    };
  }

  const cls = String(raw.Class || "").trim();
  const sec = String(raw.Section || "").trim();
  const stream = String(raw.Stream || "General").trim();
  const classParts = [];
  if (cls) classParts.push(`कक्षा ${cls}`);
  if (stream && stream.toLowerCase() !== "general" && stream.toLowerCase() !== "all") {
    classParts.push(`(${stream})`);
  }
  if (sec) classParts.push(`सेक्शन - ${sec}`);

  const buildExplicitSlot = (sub, th, pr, legacyTotal) => {
    const cleanSub = String(sub || "").trim();
    if (!cleanSub) return null;
    const hasPr = typeof isBsebPracticalSubject === "function" ? isBsebPracticalSubject(cleanSub) : false;
    const hasTh = th !== undefined && th !== null && String(th).trim() !== "";
    const theoryVal = hasTh ? Number(th) : undefined;
    const practicalVal = hasPr && pr !== undefined && pr !== null && String(pr).trim() !== "" ? Number(pr) : (hasPr ? 0 : 0);
    const totalVal = hasTh
      ? Math.round(((theoryVal || 0) + (hasPr ? practicalVal : 0)) * 100) / 100
      : Number(legacyTotal || 0);
    return {
      subject: cleanSub,
      hasPractical: hasPr,
      theory: theoryVal,
      practical: hasPr ? practicalVal : 0,
      total: totalVal
    };
  };

  const electives = [
    buildExplicitSlot(raw.Elective_1_Subject, raw.Elective_1_Theory, raw.Elective_1_Practical, raw.Maths),
    buildExplicitSlot(raw.Elective_2_Subject, raw.Elective_2_Theory, raw.Elective_2_Practical, raw.Social_Science),
    buildExplicitSlot(raw.Elective_3_Subject, raw.Elective_3_Theory, raw.Elective_3_Practical, raw.Science)
  ];
  const additional = buildExplicitSlot(raw.Additional_Subject, raw.Additional_Theory, raw.Additional_Practical, raw.English);

  return {
    examName: String(raw.Exam_Name || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र").trim(),
    nameHindi: String(raw.Student_Name_Hindi || raw.Student_Name_English || "").trim(),
    nameEnglish: String(raw.Student_Name_English || "").trim().toUpperCase(),
    verificationCode: String(raw.Verification_Code || "").trim(),
    rollNo: String(raw.Roll_No || "—").trim(),
    classCode: cls || "IX",
    stream: stream || "General",
    classNameHindi: classParts.join(" ") || "—",
    fatherNameHindi: String(raw.Father_Name_Hindi || "—").trim(),
    dob: String(raw.DOB || "—").trim(),
    eskId: String(raw.ESK_ID || "—").trim(),
    penNumber: String(raw.PEN_Number || "—").trim(),
    compEnglish: raw.Comp_English !== undefined && raw.Comp_English !== "" ? Number(raw.Comp_English) : undefined,
    electives,
    additional,
    subjectDetails: parseSubjectDetailsSafe(raw.Subject_Details),
    marks: {
      hindi: Number(raw.Hindi || 0),
      sanskrit: Number(raw.Sanskrit || 0),
      maths: Number(raw.Maths || 0),
      social_science: Number(raw.Social_Science || 0),
      science: Number(raw.Science || 0),
      english: Number(raw.English || 0)
    }
  };
}

async function lookupStudentMarkServerSide(nameInput, pinInput) {
  // 1. Try Google Apps Script live Students_Marks sheet lookup
  if (
    typeof APP_CONFIG !== "undefined" &&
    APP_CONFIG.googleAppsScriptUrl &&
    !APP_CONFIG.googleAppsScriptUrl.includes("REPLACE_WITH")
  ) {
    try {
      const resp = await fetch(APP_CONFIG.googleAppsScriptUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "lookupStudentResult",
          studentName: nameInput,
          verificationCode: pinInput
        })
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json && json.ok && json.record) {
          return normalizeStudentMarkRecord(json.record);
        }
      }
    } catch (e) {}
  }

  // 2. Try local Express backend store (synced via Admin Excel upload)
  try {
    const resp = await fetch("/api/marks/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentName: nameInput,
        verificationCode: pinInput
      })
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json && json.ok && json.record) {
        return normalizeStudentMarkRecord(json.record);
      }
    }
  } catch (e) {}

  return null;
}

function initReportCardPortal() {
  const form = document.getElementById("resultSearchForm");
  if (!form) return;

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    const nameInput = document.getElementById("resStudentName").value.trim().toUpperCase();
    const pinInput = document.getElementById("resVerificationCode").value.replace(/\D/g, "").slice(-4);
    const errBox = document.getElementById("resErrorMsg");
    const wrapper = document.getElementById("reportCardWrapper");
    const printBar = document.getElementById("rcPrintActionBar");
    const submitBtn = document.getElementById("resSubmitBtn");

    errBox.classList.add("hidden");
    wrapper.classList.add("hidden");
    printBar.classList.add("hidden");

    if (!nameInput || pinInput.length !== 4) {
      errBox.textContent = "कृपया अंग्रेजी CAPITAL अक्षरों में छात्र का नाम एवं सही 4-अंकीय सत्यापन पिन दर्ज करें।";
      errBox.classList.remove("hidden");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "प्रगति पत्र खोजा जा रहा है...";
    }

    let match = null;
    try {
      match = await lookupStudentMarkServerSide(nameInput, pinInput);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "प्रगति पत्र देखें (View Progress Report)";
      }
    }

    if (!match) {
      errBox.textContent = "विवरण मेल नहीं खाता। कृपया अंग्रेजी CAPITAL अक्षरों में छात्र का नाम एवं सही 4-अंकीय सत्यापन पिन जांचें।";
      errBox.classList.remove("hidden");
      return;
    }

    const examTitleEl = document.getElementById("rcExamTitle");
    if (examTitleEl) {
      examTitleEl.textContent = match.examName || "प्रथम त्रैमासिक परीक्षा प्रगति पत्र";
    }
    document.getElementById("rcName").textContent = match.nameHindi && match.nameHindi !== match.nameEnglish
      ? `${match.nameHindi} (${match.nameEnglish})`
      : match.nameEnglish;
    document.getElementById("rcRoll").textContent = match.rollNo;
    document.getElementById("rcFather").textContent = match.fatherNameHindi;
    document.getElementById("rcClass").textContent = match.classNameHindi;
    document.getElementById("rcDOB").textContent = match.dob;
    document.getElementById("rcESK").textContent = match.eskId;
    document.getElementById("rcPEN").textContent = match.penNumber;
    document.getElementById("rcVerifyId").textContent = `XXXX-${match.verificationCode}`;
    document.getElementById("rcTimestamp").textContent = new Date().toLocaleString("hi-IN");

    const clsUpper = String(match.classCode || "").trim().toUpperCase();
    const isSenior = clsUpper === "XI" || clsUpper === "XII" || clsUpper === "11" || clsUpper === "12";
    const schema = getReportCardSubjectSchema(match.classCode, match.stream);

    const footnoteEl = document.getElementById("rcFootnote");
    if (footnoteEl) {
      footnoteEl.textContent = isSenior
        ? "* अनिवार्य हिन्दी + अंग्रेजी (200) एवं 3 ऐच्छिक विषय (300) = कुल 500 अंक। प्रायोगिक विषय: 70 सैद्धांतिक + 30 प्रायोगिक; अतिरिक्त विषय (Additional) कुल योग व श्रेणी में शामिल नहीं है।"
        : schema.footnote;
    }

    const thead = document.getElementById("marksTableHead");
    const tbody = document.getElementById("marksTableBody");
    tbody.innerHTML = "";
    let grandTotal = 0;
    let failed = false;

    if (isSenior) {
      if (thead) {
        thead.innerHTML = `
          <tr class="bg-red-50 font-bold text-center">
            <th class="border border-slate-800 px-3 py-2 text-left">विषय विवरण (BSEB इंटर +2)</th>
            <th class="border border-slate-800 px-2.5 py-2">सैद्धांतिक (Theory)</th>
            <th class="border border-slate-800 px-2.5 py-2">प्रायोगिक (Practical)</th>
            <th class="border border-slate-800 px-2.5 py-2">कुल प्राप्तांक (100)</th>
            <th class="border border-slate-800 px-2.5 py-2">अभ्युक्ति</th>
          </tr>
        `;
      }

      const seniorRows = buildSeniorReportCardRows(match);
      seniorRows.forEach((row) => {
        if (!row.excluded) grandTotal += Number(row.total || 0);
        const evalRes = evaluateRowPassAndRemark(row, true);
        if (!row.excluded && evalRes.isFail) failed = true;

        const theoryCell = row.hasSplit
          ? `${escapeHtml(row.theory)} / ${row.theoryMax}`
          : (row.hasPractical ? `— / 70` : `${escapeHtml(row.total)} / 100`);
        const practicalCell = row.hasPractical
          ? (row.hasSplit ? `${escapeHtml(row.practical)} / 30` : `— / 30`)
          : "लागू नहीं";

        const tr = document.createElement("tr");
        tr.className = row.excluded ? "bg-slate-50 italic text-slate-500 text-center" : "text-center";
        tr.innerHTML = `
          <td class="border border-slate-800 px-3 py-2 text-left">${escapeHtml(row.label)}</td>
          <td class="border border-slate-800 px-2.5 py-2">${theoryCell}</td>
          <td class="border border-slate-800 px-2.5 py-2">${practicalCell}</td>
          <td class="border border-slate-800 px-2.5 py-2 font-bold">${escapeHtml(row.total)}</td>
          <td class="border border-slate-800 px-2.5 py-2 text-xs ${evalRes.isFail && !row.excluded ? "text-red-600 font-bold" : ""}">${escapeHtml(evalRes.remark)}</td>
        `;
        tbody.appendChild(tr);
      });
    } else {
      if (thead) {
        thead.innerHTML = `
          <tr class="bg-red-50 font-bold text-center">
            <th class="border border-slate-800 px-3 py-2 text-left">विषय विवरण</th>
            <th class="border border-slate-800 px-3 py-2">अधिकतम अंक</th>
            <th class="border border-slate-800 px-3 py-2">प्राप्तांक</th>
            <th class="border border-slate-800 px-3 py-2">अभ्युक्ति</th>
          </tr>
        `;
      }

      schema.subjects.forEach((sub) => {
        const mark = Number(match.marks[sub.key] || 0);
        if (!sub.excluded) grandTotal += mark;
        const evalRes = evaluateRowPassAndRemark({ total: mark, hasPractical: false }, false);
        if (!sub.excluded && evalRes.isFail) failed = true;

        const tr = document.createElement("tr");
        tr.className = sub.excluded ? "bg-slate-50 italic text-slate-500 text-center" : "text-center";
        tr.innerHTML = `
          <td class="border border-slate-800 px-3 py-2 text-left">${escapeHtml(sub.label)}</td>
          <td class="border border-slate-800 px-3 py-2">100</td>
          <td class="border border-slate-800 px-3 py-2 font-bold">${escapeHtml(mark)}</td>
          <td class="border border-slate-800 px-3 py-2 text-xs ${evalRes.isFail && !sub.excluded ? "text-red-600 font-bold" : ""}">${escapeHtml(evalRes.remark)}</td>
        `;
        tbody.appendChild(tr);
      });
    }

    grandTotal = Math.round(grandTotal * 100) / 100;
    const pctNum = grandTotal / 5;
    const pct = pctNum.toFixed(2);
    document.getElementById("rcGrandTotal").textContent = `${grandTotal} / 500`;
    document.getElementById("rcPercentage").textContent = `${pct}%`;

    const resEl = document.getElementById("rcResult");
    resEl.textContent = failed ? "अनुत्तीर्ण (FAIL)" : "उत्तीर्ण (PASS)";
    resEl.className = `ml-1 font-black ${failed ? "text-red-600" : "text-emerald-600"}`;

    let divisionText = "अनुत्तीर्ण (FAIL)";
    let divisionColor = "text-red-600";
    if (!failed) {
      if (pctNum >= 60) {
        divisionText = "प्रथम श्रेणी (1st Division)";
        divisionColor = "text-emerald-700";
      } else if (pctNum >= 45) {
        divisionText = "द्वितीय श्रेणी (2nd Division)";
        divisionColor = "text-sky-700";
      } else if (pctNum >= 30) {
        divisionText = "तृतीय श्रेणी (3rd Division)";
        divisionColor = "text-amber-700";
      }
    }
    const divEl = document.getElementById("rcDivision");
    if (divEl) {
      divEl.textContent = divisionText;
      divEl.className = `ml-1 font-black ${divisionColor}`;
    }

    // Scannable QR Verification Stamp via server SVG endpoint
    const qrImg = document.getElementById("rcQrImg");
    const qrBox = document.getElementById("rcQrBox");
    if (qrImg && qrBox) {
      const qs = new URLSearchParams({
        name: match.nameEnglish,
        roll: match.rollNo,
        cls: `${match.classCode || ""}${match.stream && match.stream !== "General" ? "-" + match.stream : ""}`,
        pct: `${pct}%`,
        res: failed ? "FAIL" : "PASS",
        pin: match.verificationCode
      });
      qrBox.classList.remove("hidden");
      qrImg.onerror = () => {
        qrBox.classList.add("hidden");
      };
      qrImg.src = `/api/marks/qr?${qs.toString()}`;
    }

    wrapper.classList.remove("hidden");
    printBar.classList.remove("hidden");
    setTimeout(() => wrapper.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  });
}

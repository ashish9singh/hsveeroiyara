/**
 * ============================================================================
 * Academics Module: Syllabus, Portals, Forms, Calendar & Report Card (js/academics.js)
 * ============================================================================
 */
let formsList = [...DEFAULT_FORMS];
let quickLinksList = [...DEFAULT_QUICK_LINKS];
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
    container.innerHTML = '<div class="t-surface border rounded-2xl p-8 text-center t-text-muted text-sm font-bold">खोज से मेल खाने वाला कोई पोर्टल नहीं मिला।</div>';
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

/* 2026 Bihar School Academic & Holiday Calendar */
function buildBaseCalendarMaps() {
  const holidays = {
    "2026-01-14": "मकर संक्रांति", "2026-01-23": "बसंत पंचमी", "2026-01-26": "गणतंत्र दिवस",
    "2026-02-01": "संत रविदास जयंती", "2026-02-04": "शब-ए-बरात", "2026-02-15": "महाशिवरात्रि",
    "2026-03-03": "होली", "2026-03-04": "होली", "2026-03-13": "रमज़ान अंतिम जुम्मा",
    "2026-03-21": "ईद-उल-फितर", "2026-03-22": "बिहार दिवस", "2026-03-27": "राम नवमी",
    "2026-03-31": "महावीर जयंती", "2026-04-03": "गुड फ्राइडे", "2026-04-14": "डॉ. भीमराव अम्बेडकर जयंती",
    "2026-04-23": "वीर कुंवर सिंह जयंती", "2026-04-25": "जानकी नवमी", "2026-05-01": "मई दिवस / बुद्ध पूर्णिमा",
    "2026-05-28": "बकरीद / ईद-उल-अजहा", "2026-06-26": "मुहर्रम", "2026-06-29": "कबीर जयंती",
    "2026-08-04": "चेहल्लुम", "2026-08-15": "स्वतंत्रता दिवस", "2026-08-24": "श्रावणी सोमवार",
    "2026-08-26": "हज़रत मोहम्मद साहब जन्मदिवस", "2026-08-28": "रक्षा बंधन", "2026-09-04": "श्रीकृष्ण जन्माष्टमी",
    "2026-09-14": "हरितालिका तीज व्रत", "2026-09-25": "अनंत चतुर्दशी", "2026-10-02": "महात्मा गांधी जयंती",
    "2026-10-05": "जितिया व्रत", "2026-10-11": "दुर्गा पूजा (कलश स्थापना)", "2026-11-24": "गुरु नानक जयंती"
  };

  // Explicit local year/month/day to avoid UTC timezone off-by-one shifts
  const addRange = (sy, sm, sd, ey, em, ed, label) => {
    const cur = new Date(sy, sm - 1, sd);
    const end = new Date(ey, em - 1, ed);
    while (cur <= end) {
      const k = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
      holidays[k] = label;
      cur.setDate(cur.getDate() + 1);
    }
  };
  addRange(2026, 6, 1, 2026, 6, 20, "ग्रीष्मावकाश (Summer Vacation)");
  addRange(2026, 10, 17, 2026, 10, 21, "दुर्गा पूजा अवकाश");
  addRange(2026, 11, 7, 2026, 11, 17, "दीपावली एवं छठ महापर्व अवकाश");
  addRange(2026, 12, 25, 2026, 12, 31, "शीतकालीन अवकाश / क्रिसमस");

  return {
    holidays,
    exams: {
      "2026-05-11": "यूनिट टेस्ट 1 प्रारंभ",
      "2026-05-15": "यूनिट टेस्ट 1 समापन",
      "2026-09-18": "त्रैमासिक / अर्द्धवार्षिक परीक्षा प्रारंभ",
      "2026-09-21": "कक्षा 9वीं व 10वीं परीक्षा प्रारंभ"
    },
    results: {
      "2026-05-25": "यूनिट टेस्ट 1 प्रगति पत्र वितरण",
      "2026-10-10": "अर्द्धवार्षिक परीक्षा परिणाम घोषणा"
    },
    ptms: {
      "2026-05-30": "अभिभावक-शिक्षक बैठक (PTM - 10:00 AM)",
      "2026-10-15": "मेगा PTM एवं परिणाम समीक्षा"
    }
  };
}

let calendarMaps = buildBaseCalendarMaps();

function applyDynamicCalendarEvents(eventsArray) {
  calendarMaps = buildBaseCalendarMaps();
  if (!Array.isArray(eventsArray)) return;
  eventsArray.forEach((ev) => {
    if (!isTruthyFlag(ev.Is_Published, true)) return;
    const d = normalizeIsoDate(ev.Event_Date);
    if (!d) return;
    const title = String(ev.Event_Title || "").trim();
    if (!title) return;
    const cat = String(ev.Event_Category || "").toLowerCase();
    if (isTruthyFlag(ev.Is_Holiday, false) || cat.includes("holiday")) {
      calendarMaps.holidays[d] = title;
    } else if (cat.includes("exam")) {
      calendarMaps.exams[d] = title;
    } else if (cat.includes("result")) {
      calendarMaps.results[d] = title;
    } else if (cat.includes("ptm")) {
      calendarMaps.ptms[d] = title;
    } else {
      calendarMaps.exams[d] = title;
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
        if (!monthHighlights.some((h) => h.label === tip)) {
          monthHighlights.push({ day, label: tip });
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
        li.innerHTML = `<strong class="text-saffron-600">${item.day} ${hindiMonths[m]}:</strong> ${escapeHtml(item.label)}`;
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
function fillDemoResult(studentName, pin) {
  const nameEl = document.getElementById("resStudentName");
  const pinEl = document.getElementById("resVerificationCode");
  if (nameEl) nameEl.value = studentName;
  if (pinEl) pinEl.value = pin;
  const form = document.getElementById("resultSearchForm");
  if (form) form.requestSubmit();
}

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

  // 3. Fallback to verified demo records
  const localMatch = STUDENT_DEMO_RESULTS.find(
    (s) => s.nameEnglish === nameInput && s.verificationCode === pinInput
  );
  return normalizeStudentMarkRecord(localMatch);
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
      errBox.textContent = "विवरण मेल नहीं खाता। कृपया अंग्रेजी CAPITAL अक्षरों में छात्र का नाम एवं सही 4-अंकीय सत्यापन पिन जांचें। (डेमो: AARAV SHARMA / 1001, PRIYA PATEL / 1002 या ROHIT KUMAR / 1003)";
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

    const schema = getReportCardSubjectSchema(match.classCode, match.stream);
    const footnoteEl = document.getElementById("rcFootnote");
    if (footnoteEl) {
      footnoteEl.textContent = schema.footnote;
    }

    const tbody = document.getElementById("marksTableBody");
    tbody.innerHTML = "";
    let grandTotal = 0;

    schema.subjects.forEach((sub) => {
      const mark = Number(match.marks[sub.key] || 0);
      if (!sub.excluded) grandTotal += mark;
      const remark = mark >= 90 ? "उत्कृष्ट" : mark >= 75 ? "बहुत अच्छा" : mark >= 50 ? "अच्छा" : mark >= 30 ? "उत्तीर्ण" : "सुधार योग्य";

      const tr = document.createElement("tr");
      tr.className = sub.excluded ? "bg-slate-50 italic text-slate-500 text-center" : "text-center";
      tr.innerHTML = `
        <td class="border border-slate-800 px-3 py-2 text-left">${escapeHtml(sub.label)}</td>
        <td class="border border-slate-800 px-3 py-2">100</td>
        <td class="border border-slate-800 px-3 py-2 font-bold">${escapeHtml(mark)}</td>
        <td class="border border-slate-800 px-3 py-2 text-xs">${escapeHtml(remark)}</td>
      `;
      tbody.appendChild(tr);
    });

    const pctNum = grandTotal / 5;
    const pct = pctNum.toFixed(2);
    document.getElementById("rcGrandTotal").textContent = `${grandTotal} / 500`;
    document.getElementById("rcPercentage").textContent = `${pct}%`;

    const failed = schema.subjects
      .filter((sub) => !sub.excluded)
      .some((sub) => Number(match.marks[sub.key] || 0) < 30);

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

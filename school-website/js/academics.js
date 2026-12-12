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
    { key: "Class 9", title: "कक्षा 9वीं (Class 9) प्रपत्र", color: "blue" },
    { key: "Class 10", title: "कक्षा 10वीं (Class 10) प्रपत्र", color: "emerald" },
    { key: "Class 11", title: "कक्षा 11वीं (Class 11) प्रपत्र", color: "pink" },
    { key: "Class 12", title: "कक्षा 12वीं संकाय प्रपत्र", color: "purple" },
    { key: "Office", title: "कार्यालय एवं पंजीकरण प्रपत्र", color: "amber" }
  ];

  categories.forEach((cat) => {
    const items = formsList.filter((f) => f.Category === cat.key && f.Is_Active !== false && f.Is_Active !== "FALSE");
    if (!items.length) return;

    const card = document.createElement("div");
    card.className = `t-surface border border-t-4 border-t-${cat.color}-600 rounded-2xl p-5 space-y-3`;
    card.innerHTML = `<h3 class="font-black text-base text-${cat.color}-600">${cat.title}</h3>`;

    items.forEach((f) => {
      const a = document.createElement("a");
      a.href = f.File_URL;
      a.target = "_blank";
      a.rel = "noopener";
      a.className = `t-subtle border rounded-xl p-3.5 flex items-center justify-between hover:border-${cat.color}-500 transition`;
      a.innerHTML = `
        <div>
          <div class="font-extrabold text-sm">${f.Form_Name}</div>
          <div class="t-text-muted text-xs">${f.Form_Description || "PDF डाउनलोड"}</div>
        </div>
        <span class="font-black text-${cat.color}-600">↓</span>
      `;
      card.appendChild(a);
    });

    grid.appendChild(card);
  });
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

  groups.forEach((grp) => {
    const items = quickLinksList.filter((item) => {
      if (item.Is_Active === false || item.Is_Active === "FALSE") return false;
      const catMatch = (item.Category || "School") === grp.key;
      const textMatch = !query ||
        String(item.Link_Title || "").toLowerCase().includes(query) ||
        String(item.Link_Description || "").toLowerCase().includes(query);
      return catMatch && textMatch;
    });

    if (!items.length) return;
    const sec = document.createElement("div");
    sec.className = "space-y-4";
    sec.innerHTML = `<h3 class="text-base sm:text-lg font-black border-b t-border pb-2">${grp.title}</h3>`;

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4";

    items.forEach((p) => {
      if (p.Internal_View) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.onclick = () => navigateTo(p.Internal_View);
        btn.className = "tilt-card t-surface border rounded-2xl p-5 flex items-start gap-3.5 text-left hover:border-saffron-500 transition";
        btn.innerHTML = `
          <div class="w-11 h-11 rounded-xl t-subtle border flex items-center justify-center text-2xl shrink-0 text-sky-600">
            <i class="ph ${p.Icon || "ph-globe"}"></i>
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-extrabold text-sm flex items-center justify-between gap-2">
              <span class="truncate">${p.Link_Title}</span>
              <i class="ph ph-arrow-right text-saffron-500 shrink-0"></i>
            </div>
            <p class="t-text-muted text-xs mt-1 leading-relaxed font-medium">${p.Link_Description || ""}</p>
          </div>
        `;
        grid.appendChild(btn);
      } else {
        const a = document.createElement("a");
        a.href = p.Link_URL;
        a.target = "_blank";
        a.rel = "noopener";
        a.className = "tilt-card t-surface border rounded-2xl p-5 flex items-start gap-3.5 hover:border-saffron-500 transition";
        a.innerHTML = `
          <div class="w-11 h-11 rounded-xl t-subtle border flex items-center justify-center text-2xl shrink-0 text-saffron-600">
            <i class="ph ${p.Icon || "ph-globe"}"></i>
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-extrabold text-sm flex items-center justify-between gap-2">
              <span class="truncate">${p.Link_Title}</span>
              <i class="ph ph-arrow-up-right text-saffron-500 shrink-0"></i>
            </div>
            <p class="t-text-muted text-xs mt-1 leading-relaxed font-medium">${p.Link_Description || ""}</p>
          </div>
        `;
        grid.appendChild(a);
      }
    });

    sec.appendChild(grid);
    container.appendChild(sec);
  });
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
          <span class="px-2.5 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-xs font-extrabold">विषय कोड: ${sub.code}</span>
          <span class="t-text-muted text-[11px] font-bold">${sub.marks}</span>
        </div>
        <h3 class="font-black text-base">${sub.subject}</h3>
        <p class="t-text-sec text-xs leading-relaxed font-medium">${sub.units}</p>
      `;
      grid.appendChild(card);
    });
}

/* 2026 Bihar School Academic & Holiday Calendar */
const biharHolidays2026 = {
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

(function fillHolidayRanges() {
  const addRange = (s, e, label) => {
    let cur = new Date(s);
    const end = new Date(e);
    while (cur <= end) {
      const k = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
      biharHolidays2026[k] = label;
      cur.setDate(cur.getDate() + 1);
    }
  };
  addRange("2026-06-01", "2026-06-20", "ग्रीष्मावकाश (Summer Vacation)");
  addRange("2026-10-17", "2026-10-21", "दुर्गा पूजा अवकाश");
  addRange("2026-11-07", "2026-11-17", "दीपावली एवं छठ महापर्व अवकाश");
  addRange("2026-12-25", "2026-12-31", "शीतकालीन अवकाश / क्रिसमस");
})();

const schoolExamDates2026 = { "2026-05-11": "यूनिट टेस्ट 1 प्रारंभ", "2026-05-15": "यूनिट टेस्ट 1 समापन", "2026-09-18": "त्रैमासिक / अर्द्धवार्षिक परीक्षा प्रारंभ", "2026-09-21": "कक्षा 9वीं व 10वीं परीक्षा प्रारंभ" };
const schoolResultDates2026 = { "2026-05-25": "यूनिट टेस्ट 1 प्रगति पत्र वितरण", "2026-10-10": "अर्द्धवार्षिक परीक्षा परिणाम घोषणा" };
const schoolPtmDates2026 = { "2026-05-30": "अभिभावक-शिक्षक बैठक (PTM - 10:00 AM)", "2026-10-15": "मेगा PTM एवं परिणाम समीक्षा" };

function applyDynamicCalendarEvents(eventsArray) {
  if (!Array.isArray(eventsArray)) return;
  eventsArray.forEach((ev) => {
    if (ev.Is_Published === false || ev.Is_Published === "FALSE") return;
    const d = String(ev.Event_Date || "").trim();
    if (!d) return;
    const cat = String(ev.Event_Category || "").toLowerCase();
    if (ev.Is_Holiday === true || ev.Is_Holiday === "TRUE" || cat.includes("holiday")) {
      biharHolidays2026[d] = ev.Event_Title;
    } else if (cat.includes("exam")) {
      schoolExamDates2026[d] = ev.Event_Title;
    } else if (cat.includes("result")) {
      schoolResultDates2026[d] = ev.Event_Title;
    } else if (cat.includes("ptm")) {
      schoolPtmDates2026[d] = ev.Event_Title;
    }
  });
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
    card.className = "t-surface border rounded-2xl p-4 space-y-3";

    let gridHtml = `<div class="text-center font-black text-base text-saffron-500 border-b t-border pb-2">${hindiMonths[m]} 2026</div>`;
    gridHtml += `<div class="grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold t-text-muted">`;
    hindiWeekDays.forEach((d) => { gridHtml += `<div>${d}</div>`; });
    for (let i = 0; i < firstDay; i++) gridHtml += `<div></div>`;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `2026-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      let cellCls = "t-subtle";
      let tip = "";

      if (biharHolidays2026[dateKey]) { cellCls = "bg-rose-500/20 text-rose-600 font-black"; tip = biharHolidays2026[dateKey]; }
      else if (schoolExamDates2026[dateKey]) { cellCls = "bg-amber-500/25 text-amber-700 font-black"; tip = schoolExamDates2026[dateKey]; }
      else if (schoolResultDates2026[dateKey]) { cellCls = "bg-emerald-500/25 text-emerald-700 font-black"; tip = schoolResultDates2026[dateKey]; }
      else if (schoolPtmDates2026[dateKey]) { cellCls = "bg-purple-500/25 text-purple-700 font-black"; tip = schoolPtmDates2026[dateKey]; }

      gridHtml += `<div class="aspect-square rounded-lg flex items-center justify-center text-xs ${cellCls} ${tip ? "cursor-pointer ring-1 ring-current/25" : ""}" ${tip ? `title="${tip}"` : ""}>${day}</div>`;
    }
    gridHtml += `</div>`;
    card.innerHTML = gridHtml;
    container.appendChild(card);
  }
}

/* Report Card Generator */
function initReportCardPortal() {
  const form = document.getElementById("resultSearchForm");
  if (!form) return;

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const nameInput = document.getElementById("resStudentName").value.trim().toUpperCase();
    const pinInput = document.getElementById("resVerificationCode").value.trim();
    const errBox = document.getElementById("resErrorMsg");
    const wrapper = document.getElementById("reportCardWrapper");
    const printBar = document.getElementById("rcPrintActionBar");

    errBox.classList.add("hidden");
    wrapper.classList.add("hidden");
    printBar.classList.add("hidden");

    const match = STUDENT_DEMO_RESULTS.find((s) => s.nameEnglish === nameInput && s.verificationCode === pinInput);
    if (!match) {
      errBox.textContent = "विवरण मेल नहीं खाता। कृपया अंग्रेजी CAPITAL अक्षरों में छात्र का नाम एवं सही 4-अंकीय सत्यापन पिन जांचें। (डेमो: AARAV SHARMA / 1001 या PRIYA PATEL / 1002)";
      errBox.classList.remove("hidden");
      return;
    }

    document.getElementById("rcName").textContent = `${match.nameHindi} (${match.nameEnglish})`;
    document.getElementById("rcRoll").textContent = match.rollNo;
    document.getElementById("rcFather").textContent = match.fatherNameHindi;
    document.getElementById("rcClass").textContent = match.classNameHindi;
    document.getElementById("rcDOB").textContent = match.dob;
    document.getElementById("rcESK").textContent = match.eskId;
    document.getElementById("rcPEN").textContent = match.penNumber;
    document.getElementById("rcVerifyId").textContent = `XXXX-${match.verificationCode}`;
    document.getElementById("rcTimestamp").textContent = new Date().toLocaleString("hi-IN");

    const labels = {
      hindi: "हिन्दी (002)",
      maths: "गणित (041)",
      science: "विज्ञान (086)",
      social_science: "सामाजिक विज्ञान (087)",
      sanskrit: "संस्कृत (122)",
      english: "अंग्रेजी (184) *"
    };

    const tbody = document.getElementById("marksTableBody");
    tbody.innerHTML = "";
    let grandTotal = 0;

    Object.keys(labels).forEach((key) => {
      const mark = match.marks[key];
      const isEnglish = key === "english";
      if (!isEnglish) grandTotal += mark;
      const remark = mark >= 90 ? "उत्कृष्ट" : mark >= 75 ? "बहुत अच्छा" : mark >= 50 ? "अच्छा" : mark >= 33 ? "उत्तीर्ण" : "सुधार योग्य";

      const tr = document.createElement("tr");
      tr.className = isEnglish ? "bg-slate-50 italic text-slate-500 text-center" : "text-center";
      tr.innerHTML = `
        <td class="border border-slate-800 px-3 py-2 text-left">${labels[key]}</td>
        <td class="border border-slate-800 px-3 py-2">100</td>
        <td class="border border-slate-800 px-3 py-2 font-bold">${mark}</td>
        <td class="border border-slate-800 px-3 py-2 text-xs">${remark}</td>
      `;
      tbody.appendChild(tr);
    });

    const pct = (grandTotal / 5).toFixed(2);
    document.getElementById("rcGrandTotal").textContent = `${grandTotal} / 500`;
    document.getElementById("rcPercentage").textContent = `${pct}%`;

    const failed = ["hindi", "maths", "science", "social_science", "sanskrit"].some((k) => match.marks[k] < 33);
    const resEl = document.getElementById("rcResult");
    resEl.textContent = failed ? "अनुत्तीर्ण (FAIL)" : "उत्तीर्ण (PASS)";
    resEl.className = `ml-2 font-black ${failed ? "text-red-600" : "text-emerald-600"}`;

    wrapper.classList.remove("hidden");
    printBar.classList.remove("hidden");
    setTimeout(() => wrapper.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  });
}

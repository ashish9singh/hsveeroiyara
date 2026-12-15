/**
 * ============================================================================
 * Independent Small-Window Smart School Assistant (js/chatbot.js)
 * ============================================================================
 * 100% Free, No Login Required, Zero External Dependencies, GitHub Pages Ready.
 * Answers Hindi, Hinglish & English school questions directly from live Admin
 * CMS data (notices, class teachers, exam timetable, calendar, forms, gallery,
 * school settings, and BSEB syllabus) inside a compact floating chat window.
 */
(function () {
  "use strict";

  const QUICK_CHIPS = [
    { label: "सूचनाएं", query: "ताज़ा सूचनाएं दिखाएं" },
    { label: "वर्ग शिक्षक", query: "वर्ग शिक्षक सूची बताएं" },
    { label: "समय-सारणी", query: "परीक्षा समय-सारणी दिखाएं" },
    { label: "अंकपत्र", query: "डिजिटल अंकपत्र कैसे देखें" },
    { label: "नामांकन", query: "नामांकन प्रक्रिया और दस्तावेज़" },
    { label: "पाठ्यक्रम", query: "कक्षा 9 से 12 पाठ्यक्रम बताएं" },
    { label: "छुट्टी / कैलेंडर", query: "कैलेंडर और अवकाश बताएं" },
    { label: "APAAR / प्रपत्र", query: "APAAR ID और प्रपत्र डाउनलोड" },
    { label: "पूर्ववर्ती छात्र", query: "पूर्ववर्ती छात्र कोना (Alumni)" },
    { label: "संपर्क / कोड", query: "विद्यालय संपर्क और BSEB कोड" }
  ];

  let isChatOpen = false;
  let hasGreeted = false;

  function escapeChatHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isAdminPageContext() {
    return /\/admin(\/|$)/i.test(window.location.pathname || "");
  }

  function readLiveCmsSnapshot() {
    let cached = {};
    try {
      const key = typeof APP_CONFIG !== "undefined" && APP_CONFIG.storageKeys
        ? APP_CONFIG.storageKeys.cmsCache
        : "svn_cms_cache_v1";
      const raw = localStorage.getItem(key);
      if (raw) cached = JSON.parse(raw) || {};
    } catch (e) {}

    const notices = typeof noticeList !== "undefined" && Array.isArray(noticeList) && noticeList.length
      ? noticeList
      : (Array.isArray(cached.notices) ? cached.notices : []);

    const classTeachers = typeof classTeacherList !== "undefined" && Array.isArray(classTeacherList) && classTeacherList.length
      ? classTeacherList
      : (Array.isArray(cached.classTeachers) ? cached.classTeachers : []);

    const teachers = typeof teacherProfilesList !== "undefined" && Array.isArray(teacherProfilesList) && teacherProfilesList.length
      ? teacherProfilesList
      : (Array.isArray(cached.teachers) ? cached.teachers : []);

    const timetable = typeof timetableList !== "undefined" && Array.isArray(timetableList) && timetableList.length
      ? timetableList
      : (Array.isArray(cached.timetable) ? cached.timetable : []);

    const forms = typeof formsList !== "undefined" && Array.isArray(formsList) && formsList.length
      ? formsList
      : (Array.isArray(cached.forms) ? cached.forms : []);

    const quickLinks = typeof quickLinksList !== "undefined" && Array.isArray(quickLinksList) && quickLinksList.length
      ? quickLinksList
      : (Array.isArray(cached.quickLinks) ? cached.quickLinks : []);

    const gallery = typeof galleryList !== "undefined" && Array.isArray(galleryList) && galleryList.length
      ? galleryList
      : (Array.isArray(cached.gallery) ? cached.gallery : []);

    const alumni = typeof verifiedAlumniList !== "undefined" && Array.isArray(verifiedAlumniList) && verifiedAlumniList.length
      ? verifiedAlumniList
      : (Array.isArray(cached.alumni) ? cached.alumni : []);

    const calendarEvents = Array.isArray(cached.calendarEvents) ? cached.calendarEvents : [];
    const settings = cached.settings && typeof cached.settings === "object" ? cached.settings : {};

    return {
      notices,
      classTeachers,
      teachers,
      timetable,
      forms,
      quickLinks,
      gallery,
      alumni,
      calendarEvents,
      settings
    };
  }

  function extractMentionedClass(text) {
    const t = text.toLowerCase();
    if (/(?:^|\b)(?:12|12th|xii|12वीं|बारहवीं)(?:\b|$)/i.test(t)) return "XII";
    if (/(?:^|\b)(?:11|11th|xi|11वीं|ग्यारहवीं)(?:\b|$)/i.test(t)) return "XI";
    if (/(?:^|\b)(?:10|10th|x|10वीं|दसवीं)(?:\b|$)/i.test(t)) return "X";
    if (/(?:^|\b)(?:9|9th|ix|9वीं|नौवीं)(?:\b|$)/i.test(t)) return "IX";
    return "";
  }

  function extractMentionedStream(text) {
    const t = text.toLowerCase();
    if (/science|sci|विज्ञान|i\.?sc/i.test(t)) return "SCIENCE";
    if (/arts|art|कला|i\.?a\b/i.test(t)) return "ARTS";
    if (/commerce|com|वाणिज्य|i\.?com/i.test(t)) return "COMMERCE";
    return "";
  }

  function buildBotReply(rawQuery) {
    const q = String(rawQuery || "").trim();
    const t = q.toLowerCase();
    const cms = readLiveCmsSnapshot();

    // 1. Greetings
    if (/^(hi|hello|hey|namaste|namaskar|pranam|नमस्ते|नमस्कार|प्रणाम|हेलो|हाय)\b/i.test(t)) {
      return {
        text: "नमस्ते! मैं सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ का निःशुल्क स्मार्ट सहायक हूँ। आप बिना किसी लॉगिन के सूचना, वर्ग शिक्षक, परीक्षा समय-सारणी, अंकपत्र, नामांकन या विद्यालय संबंधी कोई भी प्रश्न पूछ सकते हैं।",
        actions: [
          { label: "सूचना पट्ट", view: "notice" },
          { label: "अंकपत्र पोर्टल", view: "result" }
        ]
      };
    }

    // 2. Thanks / Bye
    if (/(thank|thanks|dhanyawad|shukriya|धन्यवाद|शुक्रिया|थैंक्स|bye|अलविदा)/i.test(t)) {
      return {
        text: "आपका बहुत-बहुत धन्यवाद! यदि विद्यालय से जुड़ा कोई और प्रश्न हो तो कभी भी यहाँ पूछ सकते हैं।",
        actions: []
      };
    }

    // 3. Notices / Circulars
    if (/(notice|notices|सूचना|खबर|अपडेट|news|announcement|घोषणा|पंजीकरण|registration)/i.test(t)) {
      if (cms.notices.length > 0) {
        const top = cms.notices.slice(0, 4).map((n) => {
          const dt = n.Publish_Date ? ` (${n.Publish_Date})` : "";
          return `📌 ${n.Notice_Title || "सूचना"}${dt}`;
        });
        return {
          text: `लाइव विद्यालय डेटाबेस में वर्तमान में ${cms.notices.length} सक्रिय सूचना(एं) उपलब्ध हैं:`,
          items: top,
          actions: [{ label: "सभी सूचनाएं देखें →", view: "notice" }]
        };
      }
      return {
        text: "वर्तमान में प्रशासक (Admin) द्वारा कोई सक्रिय सूचना प्रकाशित नहीं की गई है। नई सूचना जुड़ते ही यहाँ और सूचना पट्ट पर स्वतः दिखाई देगी।",
        actions: [{ label: "सूचना पट्ट खोलें", view: "notice" }]
      };
    }

    // 4. Class Teachers & Faculty
    if (/(teacher|teachers|faculty|sir|madam|वर्ग शिक्षक|शिक्षक|अध्यापक|टीचर|class teacher)/i.test(t)) {
      const cls = extractMentionedClass(q);
      const strm = extractMentionedStream(q);

      if (cms.classTeachers.length > 0) {
        let filtered = cms.classTeachers.slice();
        if (cls) {
          filtered = filtered.filter((c) => String(c.Class || "").toUpperCase() === cls);
        }
        if (strm) {
          filtered = filtered.filter((c) => {
            const s = `${c.Stream || ""} ${c.Stream_Hi || ""}`.toUpperCase();
            return s.includes(strm);
          });
        }
        if (filtered.length > 0) {
          const items = filtered.slice(0, 6).map((c) => {
            const st = c.Stream_Hi || c.Stream || "";
            return `कक्षा ${c.Class || ""}${c.Section ? " (" + c.Section + ")" : ""}${st ? " • " + st : ""} — ${c.Class_Teacher_Name || "—"}`;
          });
          return {
            text: cls
              ? `कक्षा ${cls}${strm ? " (" + strm + ")" : ""} के लाइव वर्ग शिक्षक विवरण:`
              : `कुल ${cms.classTeachers.length} वर्ग शिक्षक प्रविष्टियाँ सक्रिय हैं (प्रमुख परिणाम):`,
            items,
            actions: [
              { label: "वर्ग शिक्षक खोजक", view: "home" },
              { label: "शिक्षक निर्देशिका", view: "legacy" }
            ]
          };
        }
        return {
          text: `कक्षा ${cls}${strm ? " (" + strm + ")" : ""} के लिए अभी कोई वर्ग शिक्षक रिकॉर्ड नहीं मिला। आप निर्देशिका में सभी उपलब्ध प्रविष्टियाँ देख सकते हैं।`,
          actions: [{ label: "शिक्षक निर्देशिका देखें", view: "legacy" }]
        };
      }

      if (cms.teachers.length > 0) {
        const items = cms.teachers.slice(0, 5).map((tr) =>
          `${tr.Teacher_Name || "—"} — ${tr.Designation || ""}${tr.Subject ? " (" + tr.Subject + ")" : ""}`
        );
        return {
          text: `विद्यालय डेटाबेस में ${cms.teachers.length} सक्रिय शिक्षक प्रोफ़ाइल उपलब्ध हैं:`,
          items,
          actions: [{ label: "शिक्षक सूची देखें →", view: "legacy" }]
        };
      }

      return {
        text: "अभी प्रशासक (Admin Login) द्वारा वर्ग शिक्षक या शिक्षक प्रोफ़ाइल डेटा नहीं जोड़ा गया है। जैसे ही Admin से डेटा जोड़ा जाएगा, मैं यहाँ तुरंत सटीक जानकारी दूँगा।",
        actions: [{ label: "शिक्षक पृष्ठ देखें", view: "legacy" }]
      };
    }

    // 5. Exam Timetable / Routine
    if (/(timetable|routine|exam|परीक्षा|समय-सारणी|समय सारणी|date sheet|datesheet|schedule|sitting|पाली)/i.test(t)) {
      const cls = extractMentionedClass(q);
      const strm = extractMentionedStream(q);
      if (cms.timetable.length > 0) {
        let rows = cms.timetable.slice();
        if (cls) {
          rows = rows.filter((r) => String(r.Class || "").toUpperCase() === cls);
        }
        if (strm) {
          rows = rows.filter((r) => String(r.Stream || "").toUpperCase().includes(strm));
        }
        if (rows.length > 0) {
          const items = rows.slice(0, 5).map((r) => {
            const label = r.Date_Or_Day || r.Day || "";
            const sub = r.First_Sitting || r.Subject || "—";
            return `कक्षा ${r.Class || ""}${r.Stream && r.Stream !== "General" ? " (" + r.Stream + ")" : ""} • ${label}: ${sub}`;
          });
          return {
            text: `लाइव परीक्षा समय-सारणी से ${rows.length} प्रविष्टि(याँ) मिलीं:`,
            items,
            actions: [{ label: "पूर्ण समय-सारणी देखें →", view: "timetable" }]
          };
        }
        return {
          text: `कक्षा ${cls || "चयनित"} के लिए अभी समय-सारणी उपलब्ध नहीं है। आप समय-सारणी पृष्ठ पर सभी उपलब्ध कक्षाएं देख सकते हैं।`,
          actions: [{ label: "समय-सारणी खोलें", view: "timetable" }]
        };
      }
      return {
        text: "वर्तमान में प्रशासक द्वारा कोई परीक्षा समय-सारणी प्रकाशित नहीं की गई है।",
        actions: [{ label: "समय-सारणी पृष्ठ खोलें", view: "timetable" }]
      };
    }

    // 6. Digital Marksheet / Result
    if (/(marksheet|mark sheet|result|अंकपत्र|परिणाम|रिजल्ट|रिज़ल्ट|प्रगति पत्र|pin|पिन|report card)/i.test(t)) {
      return {
        text: "डिजिटल अंकपत्र एवं प्रगति पत्र देखने के लिए 'अंकपत्र पोर्टल' खोलें, अंग्रेजी CAPITAL अक्षरों में विद्यार्थी का नाम तथा 4-अंकीय सत्यापन पिन दर्ज करें। आप A4 प्रारूप में प्रिंट/PDF भी निकाल सकते हैं।",
        actions: [{ label: "अंकपत्र पोर्टल खोलें →", view: "result" }]
      };
    }

    // 7. Admission
    if (/(admission|नामांकन|दाखिला|form|document|दस्तावेज़|दस्तावेज|eligibility|पात्रता|11th|9th)/i.test(t) && !/(apaar|bonafide|प्रपत्र डाउनलोड)/i.test(t)) {
      return {
        text: "बिहार बोर्ड (BSEB) के अंतर्गत कक्षा 9वीं एवं कक्षा 11वीं (विज्ञान, कला एवं वाणिज्य संकाय) में नामांकन हेतु प्रमुख आवश्यक दस्तावेज़:",
        items: [
          "पूर्व विद्यालय का स्थानांतरण प्रमाण पत्र (TC / SLC)",
          "पूर्व कक्षा का अंकपत्र एवं पंजीकरण प्रमाण (कक्षा 11वीं हेतु मैट्रिक अंकपत्र व OFSS पत्र)",
          "आधार कार्ड, पासपोर्ट साइज फ़ोटो एवं बैंक पासबुक की छायाप्रति",
          "जाति / आय / निवास प्रमाण पत्र (यदि लागू हो)"
        ],
        actions: [{ label: "नामांकन पृष्ठ खोलें →", view: "admission" }]
      };
    }

    // 8. Syllabus (including Computer Science for Class 11-12)
    if (/(syllabus|पाठ्यक्रम|subject|विषय|book|किताब|computer|कंप्यूटर|bseb)/i.test(t) && !/(code|कोड)/i.test(t)) {
      const cls = extractMentionedClass(q);
      const strm = extractMentionedStream(q);
      const db = typeof SYLLABUS_DATABASE !== "undefined" && Array.isArray(SYLLABUS_DATABASE) ? SYLLABUS_DATABASE : [];

      if (/computer|कंप्यूटर/i.test(t)) {
        const csItems = db
          .filter((s) => /computer|कंप्यूटर/i.test(s.subject || ""))
          .map((s) => `${s.subject} (कोड: ${s.code}) — ${s.marks}`);
        return {
          text: "कक्षा 11वीं–12वीं (विज्ञान, कला एवं वाणिज्य) में कंप्यूटर विज्ञान (Computer Science) पाठ्यक्रम उपलब्ध है:",
          items: csItems,
          actions: [{ label: "पाठ्यक्रम पृष्ठ खोलें →", view: "syllabus" }]
        };
      }

      if (db.length > 0 && cls) {
        let matches = [];
        if (cls === "IX" || cls === "X") {
          matches = db.filter((s) => s.stream === "9-10");
        } else if (strm === "ARTS") {
          matches = db.filter((s) => s.stream === "11-12-art");
        } else if (strm === "COMMERCE") {
          matches = db.filter((s) => s.stream === "11-12-com");
        } else {
          matches = db.filter((s) => s.stream === "11-12-sc");
        }
        return {
          text: `बिहार बोर्ड कक्षा ${cls}${strm ? " (" + strm + ")" : ""} के प्रमुख विषय:`,
          items: matches.slice(0, 6).map((s) => `${s.subject} (कोड: ${s.code})`),
          actions: [{ label: "पूर्ण पाठ्यक्रम देखें →", view: "syllabus" }]
        };
      }

      return {
        text: "कक्षा 9वीं–10वीं तथा कक्षा 11वीं–12वीं (विज्ञान, कला, वाणिज्य एवं कंप्यूटर विज्ञान सहित) का विषय-वार बिहार बोर्ड पाठ्यक्रम उपलब्ध है।",
        actions: [{ label: "पाठ्यक्रम पृष्ठ खोलें →", view: "syllabus" }]
      };
    }

    // 9. Calendar & Holidays
    if (/(calendar|holiday|chutti|छुट्टी|अवकाश|कैलेंडर|event|कार्यक्रम|ptm)/i.test(t)) {
      if (cms.calendarEvents.length > 0) {
        const items = cms.calendarEvents.slice(0, 5).map((ev) =>
          `${ev.Event_Date || "—"} — ${ev.Event_Title || ""} (${ev.Event_Category || ""})`
        );
        return {
          text: `शैक्षणिक कैलेंडर में ${cms.calendarEvents.length} प्रविष्टि(याँ) उपलब्ध हैं:`,
          items,
          actions: [{ label: "शैक्षणिक कैलेंडर देखें →", view: "calendar" }]
        };
      }
      return {
        text: "आप शैक्षणिक कैलेंडर पृष्ठ पर माह-वार विद्यालय गतिविधियाँ एवं प्रशासक द्वारा जोड़े गए अवकाश देख सकते हैं।",
        actions: [{ label: "कैलेंडर खोलें →", view: "calendar" }]
      };
    }

    // 10. APAAR ID / Forms / Bonafide / Filo
    if (/(apaar|अपार|bonafide|बोनाफाइड|download|प्रपत्र|डाउनलोड|filo|फिलो)/i.test(t)) {
      const items = [];
      if (cms.forms.length > 0) {
        items.push(`डाउनलोड पोर्टल में ${cms.forms.length} सक्रिय प्रपत्र उपलब्ध हैं।`);
      }
      items.push("APAAR ID खोज हेतु आधार के अनुसार नाम व अंतिम 4 अंक दर्ज करें।");
      items.push("Filo ऐप एवं बोनाफाइड पोर्टल सीधे 'डाउनलोड' मेनू से खोले जा सकते हैं।");
      return {
        text: "छात्र दस्तावेज़, APAAR ID एवं ऑनलाइन सेवाएं:",
        items,
        actions: [
          { label: "APAAR ID पोर्टल", view: "apaar" },
          { label: "प्रपत्र व बोनाफाइड", view: "forms" },
          { label: "Filo ऐप", view: "filo" }
        ]
      };
    }

    // 11. Alumni Corner
    if (/(alumni|पूर्ववर्ती|पूर्व छात्र|old student|ex-student|ex student|एलुमनी|बैच)/i.test(t)) {
      return {
        text: cms.alumni.length > 0
          ? `विद्यालय के पूर्ववर्ती छात्र कोने (Alumni Corner) में वर्तमान में ${cms.alumni.length} सत्यापित पूर्व छात्र सूचीबद्ध हैं। यदि आप इस विद्यालय के पूर्व विद्यार्थी हैं, तो आप ऑनलाइन पंजीकरण फ़ॉर्म भरकर जुड़ सकते हैं।`
          : "पूर्ववर्ती छात्र कोने (Alumni Corner) में 1942 से अब तक के पूर्व विद्यार्थी अपना नाम, बैच एवं वर्तमान पद पंजीकृत कर सकते हैं। विद्यालय सत्यापन के बाद विवरण सूची में प्रकाशित होता है।",
        actions: [{ label: "पूर्ववर्ती छात्र कोना खोलें →", view: "alumni" }]
      };
    }

    // 12. Gallery & NCC
    if (/(gallery|photo|फोटो|फ़ोटो|गैलरी|ncc|एनसीसी|कैडेट)/i.test(t)) {
      if (/ncc|एनसीसी|कैडेट/i.test(t)) {
        return {
          text: "विद्यालय में सक्रिय एनसीसी (NCC) इकाई संचालित है, जहाँ विद्यार्थियों को अनुशासन, नेतृत्व और राष्ट्र सेवा का प्रशिक्षण दिया जाता है।",
          actions: [{ label: "NCC पृष्ठ देखें →", view: "ncc" }]
        };
      }
      return {
        text: cms.gallery.length > 0
          ? `विद्यालय फोटो गैलरी में वर्तमान में ${cms.gallery.length} फ़ोटो उपलब्ध हैं।`
          : "विद्यालय फोटो गैलरी में प्रशासक द्वारा जोड़ी गई परिसर एवं कार्यक्रमों की तस्वीरें प्रदर्शित होती हैं।",
        actions: [{ label: "फोटो गैलरी खोलें →", view: "gallery" }]
      };
    }

    // 12. School Contact, Address, BSEB & UDISE Codes
    if (/(contact|phone|whatsapp|email|address|पता|संपर्क|फोन|मोबाइल|ईमेल|code|कोड|udise|यू-डाइस|location|कहाँ)/i.test(t)) {
      const s = cms.settings || {};
      const items = [
        "विद्यालय: सरस्वती विद्या निकेतन / राजकीयकृत उच्च विद्यालय वीर ओइयारा, धनरुआ (पटना)"
      ];
      if (s.bsebSecondaryCode) items.push(`माध्यमिक BSEB कोड: ${s.bsebSecondaryCode}`);
      if (s.bsebHigherSecondaryCode) items.push(`उच्च माध्यमिक कोड: ${s.bsebHigherSecondaryCode}`);
      if (s.udiseCode) items.push(`UDISE कोड: ${s.udiseCode}`);
      if (s.phoneWhatsApp) items.push(`फ़ोन / व्हाट्सएप: ${s.phoneWhatsApp}`);
      if (s.schoolEmail) items.push(`ईमेल: ${s.schoolEmail}`);
      return {
        text: "विद्यालय संपर्क एवं आधिकारिक पहचान विवरण:",
        items,
        actions: [{ label: "मुख्य पृष्ठ व मानचित्र", view: "home" }]
      };
    }

    // 13. Admin Login / CMS
    if (/(admin|login|dashboard|प्रशासक|लॉगिन|एडमिन|डैशबोर्ड)/i.test(t)) {
      return {
        text: "विद्यालय के अधिकृत प्रशासक (Admin) सूचनाएं, शिक्षक सूची, समय-सारणी, अंकपत्र (Excel अपलोड सहित), गैलरी एवं वेबसाइट सेटिंग्स सीधे Admin Dashboard से प्रबंधित कर सकते हैं।",
        actions: [{ label: "प्रशासक लॉगिन →", href: isAdminPageContext() ? "login" : "admin/login" }]
      };
    }

    // 14. Polite apology & redirect back to website resources for unrecognized input
    const snippet = q.length > 36 ? q.slice(0, 36) + "…" : q;
    return {
      text: `क्षमा कीजिए, मैं "${snippet}" को पूरी तरह समझ नहीं पाया। मैं केवल विद्यालय से संबंधित प्रश्नों (सूचना, वर्ग शिक्षक, परीक्षा समय-सारणी, अंकपत्र, नामांकन, पाठ्यक्रम, APAAR, Filo, प्रपत्र व संपर्क) में सहायता कर सकता हूँ। कृपया नीचे दिए गए बटन से सीधे वेबसाइट के संबंधित संसाधन पर जाएं:`,
      items: [
        "सुझाव: आप 'ताज़ा सूचनाएं', 'कक्षा 10 समय-सारणी', 'कंप्यूटर विज्ञान पाठ्यक्रम' या 'वर्ग शिक्षक' लिखकर भी पूछ सकते हैं।"
      ],
      actions: [
        { label: "मुख्य पृष्ठ", view: "home" },
        { label: "सूचना पट्ट", view: "notice" },
        { label: "अंकपत्र पोर्टल", view: "result" },
        { label: "समय-सारणी", view: "timetable" },
        { label: "नामांकन", view: "admission" },
        { label: "Filo पोर्टल", view: "filo" },
        { label: "APAAR आईडी", view: "apaar" },
        { label: "प्रपत्र / संपर्क", view: "forms" }
      ]
    };
  }

  function handleActionNavigation(viewId, explicitHref) {
    if (explicitHref) {
      window.location.href = explicitHref;
      return;
    }
    if (!viewId) return;
    if (typeof navigateTo === "function" && document.getElementById(`view-${viewId}`)) {
      navigateTo(viewId);
      if (window.innerWidth < 640) {
        toggleSchoolChatbot(false);
      }
      return;
    }
    const slugMap = {
      home: "index",
      result: "marksheet",
      notice: "notice",
      legacy: "legacy",
      ncc: "ncc",
      gallery: "gallery",
      admission: "admission",
      timetable: "timetable",
      portal: "portal",
      syllabus: "syllabus",
      calendar: "calendar",
      forms: "forms",
      apaar: "apaar",
      filo: "filo"
    };
    const slug = slugMap[viewId] || "index";
    const prefix = isAdminPageContext() ? "../" : "./";
    window.location.href = `${prefix}${slug}`;
  }

  function appendMessage(role, payload) {
    const listEl = document.getElementById("schoolChatMessages");
    if (!listEl) return;

    const row = document.createElement("div");
    row.className = `school-chat-row ${role === "user" ? "is-user" : "is-bot"}`;

    const bubble = document.createElement("div");
    bubble.className = "school-chat-bubble";

    if (role === "user") {
      bubble.textContent = String(payload || "");
    } else {
      let html = `<div>${escapeChatHtml(payload.text || "")}</div>`;
      if (Array.isArray(payload.items) && payload.items.length > 0) {
        html += `<div class="school-chat-list">${payload.items
          .map((item) => `<div class="school-chat-list-item">${escapeChatHtml(item)}</div>`)
          .join("")}</div>`;
      }
      bubble.innerHTML = html;

      if (Array.isArray(payload.actions) && payload.actions.length > 0) {
        const actionsWrap = document.createElement("div");
        actionsWrap.className = "school-chat-actions";
        payload.actions.forEach((act) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "school-chat-action-btn";
          btn.textContent = act.label;
          btn.addEventListener("click", () => handleActionNavigation(act.view, act.href));
          actionsWrap.appendChild(btn);
        });
        bubble.appendChild(actionsWrap);
      }
    }

    row.appendChild(bubble);
    listEl.appendChild(row);
    listEl.scrollTop = listEl.scrollHeight;
  }

  function sendUserQuery(rawText) {
    const query = String(rawText || "").trim();
    if (!query) return;

    appendMessage("user", query);

    const listEl = document.getElementById("schoolChatMessages");
    const typingRow = document.createElement("div");
    typingRow.className = "school-chat-row is-bot";
    typingRow.innerHTML = `<div class="school-chat-bubble" style="opacity:0.75;">उत्तर तैयार हो रहा है...</div>`;
    if (listEl) {
      listEl.appendChild(typingRow);
      listEl.scrollTop = listEl.scrollHeight;
    }

    setTimeout(() => {
      if (typingRow.parentNode) typingRow.parentNode.removeChild(typingRow);
      const reply = buildBotReply(query);
      appendMessage("bot", reply);
    }, 220);
  }

  function resetChatConversation() {
    const listEl = document.getElementById("schoolChatMessages");
    if (!listEl) return;
    listEl.innerHTML = "";
    appendMessage("bot", {
      text: "नमस्ते! मैं विद्यालय का निःशुल्क स्मार्ट सहायक हूँ (कोई लॉगिन आवश्यक नहीं)। आप नीचे के बटन चुनें या हिन्दी/English में कोई भी प्रश्न पूछें:",
      actions: [
        { label: "ताज़ा सूचनाएं", view: "notice" },
        { label: "अंकपत्र पोर्टल", view: "result" },
        { label: "समय-सारणी", view: "timetable" }
      ]
    });
    hasGreeted = true;
  }

  function toggleSchoolChatbot(forceState) {
    const win = document.getElementById("schoolChatWindow");
    const icon = document.getElementById("schoolChatFabIconGlyph");
    const fab = document.getElementById("schoolChatFabBtn");
    if (!win) return;

    isChatOpen = typeof forceState === "boolean" ? forceState : !isChatOpen;
    win.classList.toggle("is-hidden", !isChatOpen);
    if (fab) fab.setAttribute("aria-expanded", String(isChatOpen));
    if (icon) {
      icon.className = isChatOpen ? "ph-bold ph-x text-sm" : "ph-fill ph-chats-circle text-sm";
    }

    if (isChatOpen) {
      if (!hasGreeted) {
        resetChatConversation();
      }
      const input = document.getElementById("schoolChatInput");
      if (input) setTimeout(() => input.focus(), 120);
    }
  }

  function mountSchoolChatbotWidget() {
    if (document.getElementById("schoolChatRoot")) return;

    const root = document.createElement("div");
    root.id = "schoolChatRoot";
    root.className = "school-chat-root no-print";
    root.innerHTML = `
      <section id="schoolChatWindow" class="school-chat-window is-hidden" role="dialog" aria-label="विद्यालय स्मार्ट सहायक चैट" aria-modal="false">
        <div class="school-chat-header">
          <div style="display:flex;align-items:center;gap:0.55rem;min-width:0;">
            <span style="width:2.1rem;height:2.1rem;border-radius:0.75rem;background:rgba(255,255,255,0.16);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
              <i class="ph-fill ph-robot text-lg" style="color:#facc15;"></i>
            </span>
            <div style="min-width:0;">
              <div style="font-size:0.84rem;font-weight:900;line-height:1.2;">विद्यालय स्मार्ट सहायक</div>
              <div style="font-size:0.66rem;font-weight:700;opacity:0.85;">निःशुल्क • बिना लॉगिन • लाइव CMS</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:0.3rem;flex-shrink:0;">
            <button type="button" id="schoolChatResetBtn" class="school-chat-header-btn" title="चैट साफ़ करें" aria-label="चैट साफ़ करें">
              <i class="ph ph-arrows-clockwise text-sm"></i>
            </button>
            <button type="button" id="schoolChatCloseBtn" class="school-chat-header-btn" title="बंद करें" aria-label="चैट बंद करें">
              <i class="ph-bold ph-x text-sm"></i>
            </button>
          </div>
        </div>

        <div id="schoolChatMessages" class="school-chat-messages" aria-live="polite"></div>

        <div id="schoolChatChips" class="school-chat-chips" aria-label="त्वरित विषय"></div>

        <form id="schoolChatForm" class="school-chat-form" autocomplete="off">
          <input
            type="text"
            id="schoolChatInput"
            class="school-chat-input"
            placeholder="हिन्दी या English में प्रश्न पूछें..."
            aria-label="अपना प्रश्न लिखें"
            maxlength="240"
          />
          <button type="submit" class="school-chat-send" aria-label="संदेश भेजें" title="भेजें">
            <i class="ph-fill ph-paper-plane-tilt text-base"></i>
          </button>
        </form>
      </section>

      <button
        type="button"
        id="schoolChatFabBtn"
        class="school-chat-fab"
        aria-expanded="false"
        aria-controls="schoolChatWindow"
        aria-label="विद्यालय स्मार्ट सहायक खोलें"
        title="विद्यालय स्मार्ट सहायक (निःशुल्क, बिना लॉगिन)"
      >
        <span class="school-chat-fab-icon" aria-hidden="true">
          <i id="schoolChatFabIconGlyph" class="ph-fill ph-chats-circle text-sm"></i>
          <span class="school-chat-fab-dot"></span>
        </span>
        <span class="school-chat-fab-label">विद्यालय सहायक</span>
      </button>
    `;

    document.body.appendChild(root);

    const chipsWrap = document.getElementById("schoolChatChips");
    QUICK_CHIPS.forEach((chip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "school-chat-chip";
      btn.textContent = chip.label;
      btn.addEventListener("click", () => sendUserQuery(chip.query));
      chipsWrap.appendChild(btn);
    });

    document.getElementById("schoolChatFabBtn").addEventListener("click", () => toggleSchoolChatbot());
    document.getElementById("schoolChatCloseBtn").addEventListener("click", () => toggleSchoolChatbot(false));
    document.getElementById("schoolChatResetBtn").addEventListener("click", resetChatConversation);

    document.getElementById("schoolChatForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = document.getElementById("schoolChatInput");
      if (!input) return;
      const val = input.value.trim();
      if (!val) return;
      input.value = "";
      sendUserQuery(val);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isChatOpen) {
        toggleSchoolChatbot(false);
      }
    });
  }

  window.toggleSchoolChatbot = toggleSchoolChatbot;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSchoolChatbotWidget);
  } else {
    mountSchoolChatbotWidget();
  }
})();

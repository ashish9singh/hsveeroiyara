/**
 * ============================================================================
 * Alumni Corner Module (js/alumni.js)
 * ============================================================================
 * Manages verified alumni directory (search, status filter, seamless marquee
 * with pause/play control) and public alumni registration with validation,
 * full HTML escaping (XSS-safe), and Apps Script + Express fallback support.
 */
let verifiedAlumniList = [];
let alumniSearchQuery = "";
let alumniStatusFilter = "ALL";
let alumniScrollPaused = false;

function getAlumniInitials(name) {
  const cleaned = String(name || "").replace(/^(श्री|श्रीमती|डॉ\.?|प्रो\.?|सुश्री|mr\.?|mrs\.?|ms\.?|dr\.?|prof\.?)\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "पू";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAlumniStatusMeta(rawStatus) {
  const s = String(rawStatus || "").trim();
  const lower = s.toLowerCase();
  if (lower.includes("retired") || lower.includes("सेवानिवृत्त")) {
    return { label: "सेवानिवृत्त (Retired)", toneClass: "text-amber-700" };
  }
  if (lower.includes("business") || lower.includes("self") || lower.includes("व्यवसाय")) {
    return { label: "व्यवसाय / स्वरोजगार", toneClass: "text-sky-700" };
  }
  if (lower.includes("higher") || lower.includes("research") || lower.includes("अध्ययन")) {
    return { label: "उच्च अध्ययन / शोध", toneClass: "text-indigo-700" };
  }
  if (lower.includes("social") || lower.includes("homemaker") || lower.includes("समाज")) {
    return { label: "समाज सेवा / गृहिणी", toneClass: "text-saffron-600" };
  }
  return { label: s || "वर्तमान में कार्यरत", toneClass: "text-emerald-700" };
}

function mergeVerifiedAlumniSources(primaryList, settingsMap, localFallbackList) {
  const byKey = new Map();
  const addItems = (list, requireVerifiedFlag) => {
    if (!Array.isArray(list)) return;
    list.forEach((item) => {
      if (!item || typeof item !== "object") return;
      const name = String(item.Alumni_Name || "").trim();
      if (!name) return;
      if (requireVerifiedFlag) {
        if (!isTruthyFlag(item.Is_Verified, false)) return;
      } else if (item.Is_Verified !== undefined && !isTruthyFlag(item.Is_Verified, true)) {
        return;
      }
      const key = String(item.Alumni_ID || `${name.toLowerCase()}_${item.Batch_Year || ""}`).trim();
      if (!byKey.has(key)) {
        byKey.set(key, {
          Alumni_ID: item.Alumni_ID || key,
          Alumni_Name: name,
          Batch_Year: String(item.Batch_Year || "").trim(),
          Last_Class: String(item.Last_Class || "").trim(),
          Service_Status: String(item.Service_Status || "").trim(),
          Post_Held: String(item.Post_Held || "").trim(),
          Organization: String(item.Organization || "").trim(),
          Current_Location: String(item.Current_Location || "").trim(),
          Alumni_Message: String(item.Alumni_Message || "").trim(),
          Is_Verified: true
        });
      }
    });
  };

  addItems(primaryList, false);
  if (settingsMap && typeof settingsMap === "object" && typeof parseAlumniDirectoryJson === "function") {
    addItems(parseAlumniDirectoryJson(settingsMap.alumniDirectoryJson), true);
  }
  addItems(localFallbackList, true);

  verifiedAlumniList = Array.from(byKey.values()).sort((a, b) => {
    const yb = Number(b.Batch_Year) || 0;
    const ya = Number(a.Batch_Year) || 0;
    return yb - ya || a.Alumni_Name.localeCompare(b.Alumni_Name);
  });
  renderVerifiedAlumniScroller();
  return verifiedAlumniList;
}

function setAlumniSearchQuery(val) {
  alumniSearchQuery = String(val || "").trim().toLowerCase();
  renderVerifiedAlumniScroller();
}

function setAlumniStatusFilter(val) {
  alumniStatusFilter = String(val || "ALL").trim();
  renderVerifiedAlumniScroller();
}

function toggleAlumniAutoScroll() {
  alumniScrollPaused = !alumniScrollPaused;
  renderVerifiedAlumniScroller();
}

function getFilteredVerifiedAlumni() {
  return verifiedAlumniList.filter((a) => {
    if (alumniStatusFilter !== "ALL") {
      const st = String(a.Service_Status || "").toLowerCase();
      if (alumniStatusFilter === "RETIRED" && !st.includes("retired") && !st.includes("सेवानिवृत्त")) return false;
      if (alumniStatusFilter === "SERVING" && !st.includes("serving") && !st.includes("कार्यरत")) return false;
      if (alumniStatusFilter === "BUSINESS" && !st.includes("business") && !st.includes("self") && !st.includes("व्यवसाय")) return false;
      if (alumniStatusFilter === "HIGHER" && !st.includes("higher") && !st.includes("research") && !st.includes("अध्ययन")) return false;
    }
    if (alumniSearchQuery) {
      const hay = `${a.Alumni_Name} ${a.Batch_Year} ${a.Last_Class} ${a.Post_Held} ${a.Organization} ${a.Current_Location} ${a.Alumni_Message}`.toLowerCase();
      if (!hay.includes(alumniSearchQuery)) return false;
    }
    return true;
  });
}

function buildAlumniCardHtml(a) {
  const statusMeta = getAlumniStatusMeta(a.Service_Status);
  const initials = getAlumniInitials(a.Alumni_Name);
  const metaParts = [];
  if (a.Batch_Year) metaParts.push(`बैच ${escapeHtml(a.Batch_Year)}`);
  if (a.Last_Class) metaParts.push(escapeHtml(a.Last_Class));
  if (a.Current_Location) metaParts.push(escapeHtml(a.Current_Location));

  const postLine = [
    a.Post_Held ? `<span class="font-extrabold t-text">${escapeHtml(a.Post_Held)}</span>` : "",
    a.Organization ? `<span class="t-text-sec font-semibold">${escapeHtml(a.Organization)}</span>` : ""
  ].filter(Boolean).join(' <span class="t-text-muted" aria-hidden="true">·</span> ');

  return `
    <article class="t-subtle border rounded-2xl p-4 space-y-2 transition hover:border-saffron-500/60">
      <div class="flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center text-xs font-black shrink-0 tracking-tight" aria-hidden="true">${escapeHtml(initials)}</div>
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <h4 class="font-black text-sm sm:text-base leading-snug">${escapeHtml(a.Alumni_Name)}</h4>
            <span class="text-[11px] font-extrabold ${statusMeta.toneClass} whitespace-nowrap">${escapeHtml(statusMeta.label)}</span>
          </div>
          ${metaParts.length > 0 ? `<div class="text-[11px] font-bold t-text-muted tabular-nums mt-0.5">${metaParts.join(' <span aria-hidden="true">·</span> ')}</div>` : ""}
        </div>
      </div>
      ${postLine ? `<div class="text-xs sm:text-sm leading-snug pl-[52px]">${postLine}</div>` : ""}
      ${a.Alumni_Message ? `<p class="t-text-sec text-xs italic leading-relaxed pt-2 mt-1 border-t t-border">“${escapeHtml(a.Alumni_Message)}”</p>` : ""}
    </article>`;
}

function renderVerifiedAlumniScroller() {
  const track = document.getElementById("alumniScrollTrack");
  const viewport = document.getElementById("alumniScrollViewport");
  const countText = document.getElementById("verifiedAlumniCount");
  const toggleBtn = document.getElementById("alumniScrollToggleBtn");
  if (!track) return;

  const filtered = getFilteredVerifiedAlumni();
  if (countText) {
    countText.textContent = alumniSearchQuery || alumniStatusFilter !== "ALL"
      ? `${filtered.length} / ${verifiedAlumniList.length} सत्यापित`
      : `${verifiedAlumniList.length} सत्यापित पूर्व छात्र`;
  }

  const shouldAnimate = !alumniScrollPaused && !alumniSearchQuery && alumniStatusFilter === "ALL" && filtered.length >= 3;

  if (toggleBtn) {
    const canToggle = !alumniSearchQuery && alumniStatusFilter === "ALL" && filtered.length >= 3;
    toggleBtn.classList.toggle("hidden", !canToggle);
    toggleBtn.setAttribute("aria-pressed", alumniScrollPaused ? "true" : "false");
    toggleBtn.innerHTML = alumniScrollPaused
      ? '<i class="ph ph-play"></i><span>स्क्रॉल चालू करें</span>'
      : '<i class="ph ph-pause"></i><span>स्क्रॉल रोकें</span>';
  }

  if (viewport) {
    viewport.classList.toggle("is-scrollable", !shouldAnimate);
    viewport.classList.toggle("is-animating", shouldAnimate);
  }

  if (verifiedAlumniList.length === 0) {
    track.innerHTML = `
      <div class="t-subtle border rounded-2xl p-6 text-center space-y-2">
        <p class="font-extrabold text-sm">अभी कोई सत्यापित पूर्ववर्ती छात्र सूचीबद्ध नहीं है।</p>
        <p class="t-text-muted text-xs leading-relaxed">बाईं ओर दिए गए फ़ॉर्म से पंजीकरण करें; विद्यालय प्रशासन द्वारा सत्यापन के बाद आपका नाम यहाँ प्रदर्शित होगा।</p>
      </div>`;
    track.style.animation = "none";
    return;
  }

  if (filtered.length === 0) {
    track.innerHTML = `
      <div class="t-subtle border rounded-2xl p-6 text-center space-y-2">
        <p class="font-extrabold text-sm">इस खोज / फ़िल्टर से कोई पूर्ववर्ती छात्र नहीं मिला।</p>
        <button type="button" onclick="resetAlumniFilters()" class="px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-extrabold">फ़िल्टर रीसेट करें</button>
      </div>`;
    track.style.animation = "none";
    return;
  }

  const cardsHtml = filtered.map(buildAlumniCardHtml).join("");
  if (shouldAnimate) {
    // Wrap two identical sibling groups with equal bottom padding for a zero-jump -50% loop
    track.innerHTML = `
      <div class="space-y-3 pb-3">${cardsHtml}</div>
      <div class="space-y-3 pb-3" aria-hidden="true">${cardsHtml}</div>
    `;
    track.style.animation = `alumni-vertical-scroll ${Math.max(20, filtered.length * 5)}s linear infinite`;
  } else {
    track.innerHTML = `<div class="space-y-3 pb-2">${cardsHtml}</div>`;
    track.style.animation = "none";
  }
}

function resetAlumniFilters() {
  alumniSearchQuery = "";
  alumniStatusFilter = "ALL";
  const searchEl = document.getElementById("alumniSearchInput");
  const filterEl = document.getElementById("alumniStatusFilter");
  if (searchEl) searchEl.value = "";
  if (filterEl) filterEl.value = "ALL";
  renderVerifiedAlumniScroller();
}

function initAlumniRegistrationForm() {
  const form = document.getElementById("alumniRegistrationForm");
  if (!form || form.dataset.alumniBound === "1") return;
  form.dataset.alumniBound = "1";

  const msgEl = document.getElementById("almMessage");
  const msgCountEl = document.getElementById("almMessageCount");
  if (msgEl && msgCountEl) {
    const syncCount = () => {
      msgCountEl.textContent = `${msgEl.value.length} / 220`;
    };
    msgEl.addEventListener("input", syncCount);
    syncCount();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("alumniSubmitBtn");
    const statusBox = document.getElementById("alumniFormStatus");

    const showStatus = (type, message) => {
      if (!statusBox) return;
      statusBox.className = type === "success"
        ? "p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 text-xs font-extrabold text-center"
        : "p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 text-xs font-extrabold text-center";
      statusBox.textContent = message;
      statusBox.classList.remove("hidden");
    };

    const hpVal = String(document.getElementById("almWebsiteHp")?.value || "").trim();
    if (hpVal) {
      form.reset();
      if (msgCountEl) msgCountEl.textContent = "0 / 220";
      showStatus("success", "✓ धन्यवाद! आपका पूर्ववर्ती छात्र विवरण सुरक्षित रूप से प्राप्त हो गया है। विद्यालय प्रशासन द्वारा सत्यापन के बाद आपका नाम सूची में प्रकाशित किया जाएगा।");
      return;
    }

    const name = String(document.getElementById("almName")?.value || "").trim();
    const father = String(document.getElementById("almFather")?.value || "").trim();
    const batchRaw = String(document.getElementById("almBatch")?.value || "").trim();
    const batchNum = Number(batchRaw);
    const post = String(document.getElementById("almPost")?.value || "").trim();
    const phoneDigits = String(document.getElementById("almPhone")?.value || "").replace(/\D/g, "");

    if (!name || !father || !post) {
      showStatus("error", "कृपया पूरा नाम, पिता का नाम एवं वर्तमान/पूर्व पद अनिवार्य रूप से भरें।");
      return;
    }
    if (!Number.isFinite(batchNum) || batchNum < 1942 || batchNum > 2030) {
      showStatus("error", "कृपया मान्य उत्तीर्ण बैच वर्ष (1942 से 2030 के बीच) दर्ज करें।");
      return;
    }
    if (phoneDigits.length < 10) {
      showStatus("error", "कृपया मान्य 10-अंकीय मोबाइल / WhatsApp नंबर दर्ज करें।");
      return;
    }

    if (statusBox) statusBox.classList.add("hidden");
    if (btn) {
      btn.disabled = true;
      btn.textContent = "पंजीकरण भेजा जा रहा है...";
    }

    const record = {
      _hp: hpVal,
      Alumni_Name: name,
      Father_Name: father,
      Batch_Year: String(batchNum),
      Last_Class: document.getElementById("almClass")?.value || "कक्षा 10वीं (Matric)",
      Service_Status: document.getElementById("almStatus")?.value || "Currently Serving",
      Post_Held: post,
      Organization: String(document.getElementById("almOrg")?.value || "").trim(),
      Current_Location: String(document.getElementById("almLocation")?.value || "").trim(),
      Phone: phoneDigits.slice(-10),
      Email: String(document.getElementById("almEmail")?.value || "").trim(),
      School_Record_Ref: String(document.getElementById("almRecordRef")?.value || "").trim(),
      Alumni_Message: String(document.getElementById("almMessage")?.value || "").trim()
    };

    try {
      const apiUrl = APP_CONFIG.googleAppsScriptUrl;
      let submitted = false;
      let lastError = "";

      if (apiUrl && !apiUrl.includes("REPLACE_WITH_DEPLOYED")) {
        for (const actionName of ["submitAlumni", "submitAlumniRegistration"]) {
          try {
            const res = await fetch(apiUrl, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ action: actionName, record })
            });
            const json = await res.json();
            if (json && json.ok) {
              submitted = true;
              break;
            }
            lastError = (json && json.error) || "";
            if (!/unsupported post action/i.test(lastError)) {
              break;
            }
          } catch (gasErr) {
            lastError = gasErr.message || "";
            break;
          }
        }
      }

      // Fallback to local Express API when hosted on Node server and Apps Script Alumni.gs is not yet redeployed
      if (!submitted) {
        try {
          const localRes = await fetch("/api/alumni/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ record })
          });
          if (localRes.ok) {
            const localJson = await localRes.json();
            if (localJson && localJson.ok) {
              submitted = true;
            }
          }
        } catch (localErr) {}
      }

      if (!submitted) {
        if (/unsupported post action/i.test(lastError)) {
          throw new Error("ऑनलाइन स्व-पंजीकरण सक्रिय करने हेतु प्रशासक को Google Apps Script में Alumni.gs अपडेट करना आवश्यक है। तब तक विद्यालय कार्यालय / एडमिन पोर्टल के माध्यम से पंजीकरण जोड़ा जा सकता है।");
        }
        throw new Error(lastError || "पंजीकरण सर्वर से संपर्क नहीं हो सका। कृपया कुछ देर बाद पुनः प्रयास करें।");
      }

      form.reset();
      if (msgCountEl) msgCountEl.textContent = "0 / 220";
      showStatus("success", "✓ धन्यवाद! आपका पूर्ववर्ती छात्र विवरण सुरक्षित रूप से प्राप्त हो गया है। विद्यालय प्रशासन द्वारा सत्यापन के बाद आपका नाम सूची में प्रकाशित किया जाएगा।");
    } catch (err) {
      showStatus("error", err.message || "पंजीकरण विफल रहा। कृपया पुनः प्रयास करें।");
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = "पंजीकरण सबमिट करें";
      }
    }
  });
}

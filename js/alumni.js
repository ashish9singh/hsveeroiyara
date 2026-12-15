/**
 * ============================================================================
 * Alumni Corner Module (js/alumni.js)
 * ============================================================================
 */
let verifiedAlumniList = [];

function renderVerifiedAlumniScroller() {
  const track = document.getElementById("alumniScrollTrack");
  const countBadge = document.getElementById("verifiedAlumniCount");
  if (!track) return;

  if (countBadge) countBadge.textContent = `${verifiedAlumniList.length} सत्यापित`;

  if (verifiedAlumniList.length === 0) {
    track.innerHTML = `
      <div class="t-subtle border rounded-2xl p-6 text-center space-y-2">
        <p class="font-extrabold text-sm">अभी कोई सत्यापित पूर्ववर्ती छात्र सूचीबद्ध नहीं है।</p>
        <p class="t-text-muted text-xs">बाईं ओर दिए गए फ़ॉर्म से पंजीकरण करें; विद्यालय सत्यापन के बाद आपका नाम यहाँ प्रदर्शित होगा।</p>
      </div>`;
    track.style.animation = "none";
    return;
  }

  const buildCardHtml = (a) => {
    const isRetired = String(a.Service_Status || "").toLowerCase().includes("retired");
    const statusBadge = isRetired
      ? `<span class="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 text-[10px] font-extrabold">सेवानिवृत्त (Retired)</span>`
      : `<span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 text-[10px] font-extrabold">${a.Service_Status || "कार्यरत"}</span>`;

    return `
      <article class="t-surface border border-l-4 border-l-saffron-500 rounded-2xl p-4 space-y-1.5 shadow-sm">
        <div class="flex items-start justify-between gap-2">
          <div>
            <h4 class="font-black text-sm sm:text-base">${a.Alumni_Name}</h4>
            <span class="text-xs font-extrabold text-saffron-600">बैच: ${a.Batch_Year} ${a.Last_Class ? `• ${a.Last_Class}` : ""}</span>
          </div>
          ${statusBadge}
        </div>
        <div class="text-xs sm:text-sm font-bold t-text">
          ${a.Post_Held} ${a.Organization ? `<span class="t-text-muted font-semibold">— ${a.Organization}</span>` : ""}
        </div>
        ${a.Alumni_Message ? `<p class="t-text-sec text-xs italic pt-1 border-t t-border">"${a.Alumni_Message}"</p>` : ""}
      </article>`;
  };

  const cardsHtml = verifiedAlumniList.map(buildCardHtml).join("");
  // Duplicate items when >= 3 so vertical marquee loops seamlessly
  if (verifiedAlumniList.length >= 3) {
    track.innerHTML = cardsHtml + cardsHtml;
    track.style.animation = `alumni-vertical-scroll ${Math.max(18, verifiedAlumniList.length * 4)}s linear infinite`;
  } else {
    track.innerHTML = cardsHtml;
    track.style.animation = "none";
  }
}

function initAlumniRegistrationForm() {
  const form = document.getElementById("alumniRegistrationForm");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = document.getElementById("alumniSubmitBtn");
    const statusBox = document.getElementById("alumniFormStatus");

    statusBox.classList.add("hidden");
    btn.disabled = true;
    btn.textContent = "पंजीकरण भेजा जा रहा है...";

    try {
      const apiUrl = APP_CONFIG.googleAppsScriptUrl;
      if (!apiUrl || apiUrl.includes("REPLACE_WITH_DEPLOYED")) {
        throw new Error("Apps Script Web App URL कॉन्फ़िगर नहीं है।");
      }

      const payload = {
        action: "submitAlumni",
        record: {
          Alumni_Name: document.getElementById("almName").value.trim(),
          Father_Name: document.getElementById("almFather").value.trim(),
          Batch_Year: document.getElementById("almBatch").value.trim(),
          Last_Class: document.getElementById("almClass").value,
          Service_Status: document.getElementById("almStatus").value,
          Post_Held: document.getElementById("almPost").value.trim(),
          Organization: document.getElementById("almOrg").value.trim(),
          Current_Location: document.getElementById("almLocation").value.trim(),
          Phone: document.getElementById("almPhone").value.trim(),
          Email: document.getElementById("almEmail").value.trim(),
          School_Record_Ref: document.getElementById("almRecordRef").value.trim(),
          Alumni_Message: document.getElementById("almMessage").value.trim()
        }
      };

      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error || "पंजीकरण विफल रहा।");

      form.reset();
      statusBox.className = "p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 text-xs font-extrabold text-center";
      statusBox.textContent = "✓ धन्यवाद! आपका विवरण प्राप्त हो गया है। विद्यालय प्रशासन द्वारा सत्यापन के बाद आपका नाम सूची में प्रकाशित किया जाएगा।";
      statusBox.classList.remove("hidden");
    } catch (err) {
      statusBox.className = "p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 text-xs font-extrabold text-center";
      statusBox.textContent = err.message;
      statusBox.classList.remove("hidden");
    } finally {
      btn.disabled = false;
      btn.textContent = "पंजीकरण सबमिट करें";
    }
  });
}

/**
 * ============================================================================
 * Help & Enquiry Dialog Webform Module (js/enquiry.js)
 * ============================================================================
 * Opens an accessible modal dialog for the "प्रश्न पूछना है?" helpdesk form
 * and submits structured enquiries directly to Google Sheets via Apps Script,
 * with seamless Express API fallback when hosted on Node.
 */
let enquiryLastFocusedEl = null;

function openEnquiryModal(prefillTopic) {
  const modal = document.getElementById("enquiryModalOverlay");
  if (!modal) return;

  enquiryLastFocusedEl = document.activeElement;
  resetEnquiryFormView(false);

  if (prefillTopic) {
    const topicEl = document.getElementById("enqTopic");
    if (topicEl) {
      const opt = Array.from(topicEl.options).find((o) => o.value === prefillTopic);
      if (opt) topicEl.value = prefillTopic;
    }
  }

  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  const firstInput = document.getElementById("enqName");
  if (firstInput) {
    setTimeout(() => firstInput.focus(), 40);
  }
}

function closeEnquiryModal() {
  const modal = document.getElementById("enquiryModalOverlay");
  if (!modal) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
  if (enquiryLastFocusedEl && typeof enquiryLastFocusedEl.focus === "function") {
    enquiryLastFocusedEl.focus();
  }
  enquiryLastFocusedEl = null;
}

function resetEnquiryFormView(clearFields = true) {
  const form = document.getElementById("enquiryDialogForm");
  const successPane = document.getElementById("enquirySuccessPane");
  const statusBox = document.getElementById("enquiryFormStatus");
  const msgCountEl = document.getElementById("enqMessageCount");

  if (clearFields && form) {
    form.reset();
    if (msgCountEl) msgCountEl.textContent = "0 / 500";
  }
  if (statusBox) {
    statusBox.classList.add("hidden");
    statusBox.textContent = "";
  }
  if (form) form.classList.remove("hidden");
  if (successPane) successPane.classList.add("hidden");
}

function showEnquiryFormError(message) {
  const statusBox = document.getElementById("enquiryFormStatus");
  if (!statusBox) return;
  statusBox.className = "p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-extrabold flex items-center gap-2";
  statusBox.innerHTML = `<i class="ph ph-warning-circle text-base shrink-0" aria-hidden="true"></i><span>${escapeHtml(message)}</span>`;
  statusBox.classList.remove("hidden");
}

function showEnquirySuccessPane(referenceId, syncedTarget) {
  const form = document.getElementById("enquiryDialogForm");
  const successPane = document.getElementById("enquirySuccessPane");
  const refEl = document.getElementById("enquiryReferenceId");
  const noteEl = document.getElementById("enquirySuccessNote");

  if (refEl) refEl.textContent = referenceId || "ENQ-RECEIVED";
  if (noteEl) {
    noteEl.textContent = syncedTarget === "sheets"
      ? "आपका प्रश्न सीधे विद्यालय के Google Sheet हेल्पडेस्क रजिस्टर में दर्ज हो गया है। कार्यालय द्वारा शीघ्र संपर्क किया जाएगा।"
      : "आपका प्रश्न सुरक्षित रूप से विद्यालय हेल्पडेस्क में दर्ज हो गया है। कार्यालय द्वारा शीघ्र संपर्क किया जाएगा।";
  }
  if (form) form.classList.add("hidden");
  if (successPane) successPane.classList.remove("hidden");
}

function initEnquiryModalForm() {
  const form = document.getElementById("enquiryDialogForm");
  if (!form || form.dataset.enquiryBound === "1") return;
  form.dataset.enquiryBound = "1";

  const msgEl = document.getElementById("enqMessage");
  const msgCountEl = document.getElementById("enqMessageCount");
  if (msgEl && msgCountEl) {
    const syncCount = () => {
      msgCountEl.textContent = `${msgEl.value.length} / 500`;
    };
    msgEl.addEventListener("input", syncCount);
    syncCount();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const modal = document.getElementById("enquiryModalOverlay");
      if (modal && !modal.classList.contains("hidden")) {
        closeEnquiryModal();
      }
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const statusBox = document.getElementById("enquiryFormStatus");
    const submitBtn = document.getElementById("enquirySubmitBtn");

    if (statusBox) statusBox.classList.add("hidden");

    const hpVal = String(document.getElementById("enqWebsiteHp")?.value || "").trim();
    if (hpVal) {
      form.reset();
      if (msgCountEl) msgCountEl.textContent = "0 / 500";
      showEnquirySuccessPane("ENQ-RECEIVED", "sheets");
      return;
    }

    const fullName = String(document.getElementById("enqName")?.value || "").trim();
    const role = String(document.getElementById("enqRole")?.value || "अभिभावक (Parent/Guardian)").trim();
    const phoneDigits = String(document.getElementById("enqPhone")?.value || "").replace(/\D/g, "");
    const email = String(document.getElementById("enqEmail")?.value || "").trim();
    const classInfo = String(document.getElementById("enqClass")?.value || "लागू नहीं").trim();
    const topic = String(document.getElementById("enqTopic")?.value || "").trim();
    const message = String(document.getElementById("enqMessage")?.value || "").trim();

    if (!fullName) {
      showEnquiryFormError("कृपया अपना पूरा नाम दर्ज करें।");
      return;
    }
    if (phoneDigits.length < 10) {
      showEnquiryFormError("कृपया मान्य 10-अंकीय मोबाइल / व्हाट्सएप नंबर दर्ज करें।");
      return;
    }
    if (!topic) {
      showEnquiryFormError("कृपया पूछताछ का विषय चुनें।");
      return;
    }
    if (message.length < 5) {
      showEnquiryFormError("कृपया अपना प्रश्न कम से कम 5 अक्षरों में विस्तार से लिखें।");
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="ph ph-spinner animate-spin text-base" aria-hidden="true"></i><span>भेजा जा रहा है...</span>';
    }

    const record = {
      _hp: hpVal,
      Full_Name: fullName,
      Role: role,
      Phone: phoneDigits.slice(-10),
      Email: email,
      Class_Info: classInfo,
      Topic: topic,
      Message: message
    };

    try {
      const apiUrl = APP_CONFIG.googleAppsScriptUrl;
      let submitted = false;
      let referenceId = "";
      let syncedTarget = "sheets";
      let lastError = "";

      if (apiUrl && !apiUrl.includes("REPLACE_WITH_DEPLOYED")) {
        try {
          const res = await fetch(apiUrl, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "submitEnquiry", record })
          });
          const json = await res.json();
          if (json && json.ok) {
            submitted = true;
            referenceId = json.id || "";
            syncedTarget = "sheets";
          } else {
            lastError = (json && json.error) || "";
          }
        } catch (gasErr) {
          lastError = gasErr.message || "";
        }
      }

      // Automatic Express API fallback when hosted on Node server and Enquiries.gs is pending redeploy
      if (!submitted && typeof window !== "undefined" && !window.location.hostname.endsWith("github.io")) {
        try {
          const localRes = await fetch("/api/enquiries/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ record })
          });
          const localJson = await localRes.json().catch(() => null);
          if (localRes.ok && localJson && localJson.ok) {
            submitted = true;
            referenceId = localJson.id || "";
            syncedTarget = "local";
          } else if (localJson && localJson.error) {
            lastError = localJson.error;
          }
        } catch (localErr) {}
      }

      if (!submitted) {
        if (/unsupported post action/i.test(lastError)) {
          throw new Error("Google Sheet में पूछताछ सहेजने हेतु प्रशासक को Google Apps Script में Enquiries.gs अपडेट करना आवश्यक है।");
        }
        throw new Error(lastError || "पूछताछ सर्वर से संपर्क नहीं हो सका। कृपया कुछ देर बाद पुनः प्रयास करें।");
      }

      form.reset();
      if (msgCountEl) msgCountEl.textContent = "0 / 500";
      showEnquirySuccessPane(referenceId, syncedTarget);
    } catch (err) {
      showEnquiryFormError(err.message || "फ़ॉर्म सबमिट करने में त्रुटि हुई। कृपया पुनः प्रयास करें।");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="ph ph-paper-plane-tilt text-base" aria-hidden="true"></i><span>पूछताछ सबमिट करें</span>';
      }
    }
  });
}

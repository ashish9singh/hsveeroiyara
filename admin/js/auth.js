/**
 * ============================================================================
 * Admin Authentication, Session Control & UI Helpers (admin/js/auth.js)
 * ============================================================================
 * Communicates with Google Apps Script backend for salted SHA-256 credential
 * verification and short-lived server-issued session tokens.
 */
let adminToastTimer = null;

function getStoredAdminSession() {
  try {
    const raw = sessionStorage.getItem(APP_CONFIG.storageKeys.adminSession);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !session.token || Date.now() > Number(session.expiresAt || 0)) {
      sessionStorage.removeItem(APP_CONFIG.storageKeys.adminSession);
      return null;
    }
    return session;
  } catch (e) {
    return null;
  }
}

function saveAdminSession(sessionObj) {
  sessionStorage.setItem(APP_CONFIG.storageKeys.adminSession, JSON.stringify(sessionObj));
}

function clearAdminSession() {
  sessionStorage.removeItem(APP_CONFIG.storageKeys.adminSession);
}

function invalidatePublicCmsCache() {
  try {
    localStorage.removeItem(APP_CONFIG.storageKeys.cmsCache);
    localStorage.removeItem(APP_CONFIG.storageKeys.cmsCacheTimestamp);
    const session = getStoredAdminSession();
    if (
      session &&
      session.token &&
      typeof window !== "undefined" &&
      window.location &&
      !window.location.hostname.endsWith("github.io")
    ) {
      fetch("/api/cms-cache/invalidate", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.token}` }
      }).catch(() => {});
    }
  } catch (e) {}
}

function showAdminToast(message, type = "success") {
  const toast = document.getElementById("adminToast");
  if (!toast) return;
  if (adminToastTimer) clearTimeout(adminToastTimer);

  const styles = {
    success: "bg-emerald-600 text-white border-emerald-500",
    error: "bg-rose-600 text-white border-rose-500",
    info: "bg-navy-900 text-white border-saffron-500"
  };
  const icons = {
    success: "ph-check-circle",
    error: "ph-warning-circle",
    info: "ph-info"
  };

  toast.className = `fixed bottom-20 right-5 z-50 max-w-sm px-4 py-3 rounded-2xl shadow-2xl border text-xs font-extrabold flex items-center gap-2.5 ${styles[type] || styles.info}`;
  toast.innerHTML = `<i class="ph ${icons[type] || icons.info} text-base shrink-0"></i><span>${escapeHtml(message)}</span>`;
  toast.classList.remove("hidden");

  adminToastTimer = setTimeout(() => {
    toast.classList.add("hidden");
  }, 4000);
}

function showAdminErrorBanner(message) {
  const banner = document.getElementById("adminGlobalError");
  if (banner) {
    banner.textContent = message;
    banner.classList.remove("hidden");
  }
  showAdminToast(message, "error");
}

function clearAdminErrorBanner() {
  const banner = document.getElementById("adminGlobalError");
  if (banner) {
    banner.textContent = "";
    banner.classList.add("hidden");
  }
}

function showAdminConfirmModal(title, message) {
  return new Promise((resolve) => {
    const modal = document.getElementById("adminConfirmModal");
    const titleEl = document.getElementById("adminConfirmTitle");
    const msgEl = document.getElementById("adminConfirmMessage");
    const okBtn = document.getElementById("adminConfirmOkBtn");
    const cancelBtn = document.getElementById("adminConfirmCancelBtn");

    if (!modal || !okBtn || !cancelBtn) {
      resolve(false);
      return;
    }

    if (titleEl) titleEl.textContent = title || "डेटा हटाने की पुष्टि";
    if (msgEl) msgEl.textContent = message || "क्या आप वाकई यह रिकॉर्ड हटाना चाहते हैं?";
    modal.classList.remove("hidden");

    const cleanup = (result) => {
      modal.classList.add("hidden");
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      modal.removeEventListener("click", onBackdrop);
      resolve(result);
    };

    const onOk = () => cleanup(true);
    const onCancel = () => cleanup(false);
    const onBackdrop = (ev) => {
      if (ev.target === modal) cleanup(false);
    };

    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
    modal.addEventListener("click", onBackdrop);
  });
}

function isUnsupportedActionError(err) {
  const msg = String(err?.message || err || "").toLowerCase();
  return msg.includes("unsupported post action") || msg.includes("unsupported action");
}

async function adminApiRequest(payload) {
  const apiUrl = APP_CONFIG.googleAppsScriptUrl;
  if (!apiUrl || apiUrl.includes("REPLACE_WITH_DEPLOYED")) {
    throw new Error("Google Apps Script Web App URL कॉन्फ़िगर नहीं है। कृपया js/config.js में अपना /exec URL दर्ज करें।");
  }

  const session = getStoredAdminSession();
  const body = {
    ...payload,
    token: session ? session.token : ""
  };

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`सर्वर त्रुटि (HTTP ${response.status})`);
  }
  const json = await response.json();
  if (!json.ok) {
    if (json.code === "UNAUTHORIZED" || json.code === "SESSION_EXPIRED") {
      clearAdminSession();
      if (!/\/login(\.html)?$/i.test(window.location.pathname)) {
        window.location.href = "login?expired=1";
      }
    }
    throw new Error(json.error || "अनुरोध अस्वीकृत कर दिया गया।");
  }
  return json;
}

if (typeof window !== "undefined" && /\.html$/i.test(window.location.pathname)) {
  try {
    history.replaceState(null, "", window.location.pathname.replace(/\.html$/i, "") + window.location.search + window.location.hash);
  } catch (e) {}
}

function initLoginPage() {
  const form = document.getElementById("adminLoginForm");
  if (!form) return;

  if (getStoredAdminSession()) {
    window.location.href = "dashboard";
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const msgBox = document.getElementById("loginAlertBox");
  if (params.get("expired") === "1" && msgBox) {
    msgBox.textContent = "आपका सत्र समाप्त हो गया है। कृपया पुनः लॉगिन करें।";
    msgBox.classList.remove("hidden");
  }

  const togglePwdBtn = document.getElementById("togglePasswordVisibility");
  const pwdInput = document.getElementById("adminPassword");
  if (togglePwdBtn && pwdInput) {
    togglePwdBtn.addEventListener("click", () => {
      const isPwd = pwdInput.type === "password";
      pwdInput.type = isPwd ? "text" : "password";
      togglePwdBtn.innerHTML = isPwd ? '<i class="ph ph-eye-slash text-lg"></i>' : '<i class="ph ph-eye text-lg"></i>';
    });
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("adminUsername").value.trim();
    const password = document.getElementById("adminPassword").value;
    const submitBtn = document.getElementById("adminLoginSubmitBtn");

    msgBox.classList.add("hidden");
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="ph ph-spinner animate-spin text-lg"></i> <span>सत्यापन हो रहा है...</span>';

    try {
      const res = await adminApiRequest({
        action: "adminLogin",
        username,
        password
      });
      saveAdminSession(res.session);
      window.location.href = "dashboard";
    } catch (err) {
      msgBox.textContent = err.message || "लॉगिन विफल रहा। कृपया पुनः प्रयास करें।";
      msgBox.classList.remove("hidden");
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="ph ph-sign-in text-lg"></i> <span>सुरक्षित लॉगिन करें</span>';
    }
  });
}

async function handleAdminLogout() {
  try {
    await adminApiRequest({ action: "adminLogout" });
  } catch (e) {}
  clearAdminSession();
  window.location.href = "login";
}

async function exportAdminDataToExcel(type, rows, defaultFilename) {
  clearAdminErrorBanner();
  if (!Array.isArray(rows) || rows.length === 0) {
    showAdminToast("निर्यात करने के लिए अभी कोई रिकॉर्ड उपलब्ध नहीं है।", "info");
    return;
  }

  const EXPORT_SCHEMAS = {
    marks: {
      sheetName: "Students_Marks",
      keys: [
        "Result_ID", "Academic_Year", "Exam_Name", "Student_Name_English", "Student_Name_Hindi",
        "Verification_Code", "Roll_No", "Class", "Section", "Stream", "Father_Name_Hindi",
        "DOB", "ESK_ID", "PEN_Number", "Hindi", "Sanskrit", "Maths", "Social_Science",
        "Science", "English", "Comp_English",
        "Elective_1_Subject", "Elective_1_Theory", "Elective_1_Practical",
        "Elective_2_Subject", "Elective_2_Theory", "Elective_2_Practical",
        "Elective_3_Subject", "Elective_3_Theory", "Elective_3_Practical",
        "Additional_Subject", "Additional_Theory", "Additional_Practical",
        "Is_Published"
      ]
    },
    timetable: {
      sheetName: "Exam_Timetable",
      keys: ["Timetable_ID", "Exam_Name", "Class", "Stream", "Date_Or_Day", "First_Sitting", "Second_Sitting", "Academic_Year"]
    },
    teachers: {
      sheetName: "Teachers",
      keys: ["Teacher_ID", "Teacher_Name", "Designation", "Subject", "Qualification", "Is_Active"]
    },
    classTeachers: {
      sheetName: "Class_Teachers",
      keys: ["Assignment_ID", "Class", "Stream", "Section", "Class_Teacher_Name", "Academic_Year", "Is_Active"]
    },
    alumni: {
      sheetName: "Alumni",
      keys: [
        "Alumni_ID", "Alumni_Name", "Father_Name", "Batch_Year", "Last_Class",
        "Service_Status", "Post_Held", "Organization", "Current_Location",
        "Phone", "Email", "School_Record_Ref", "Alumni_Message", "Is_Verified", "Submitted_At"
      ]
    }
  };

  // Primary: 100% client-side Excel generation (works on GitHub Pages & Express)
  if (typeof window.XLSX !== "undefined" && window.XLSX.utils && EXPORT_SCHEMAS[type]) {
    try {
      const schema = EXPORT_SCHEMAS[type];
      const aoa = [schema.keys];
      rows.slice(0, 3000).forEach((r) => {
        aoa.push(schema.keys.map((k) => {
          const v = r && r[k] !== undefined && r[k] !== null ? r[k] : "";
          return typeof v === "number" || typeof v === "boolean" ? v : String(v);
        }));
      });
      const wb = window.XLSX.utils.book_new();
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = schema.keys.map((k) => ({ wch: Math.max(14, k.length + 4) }));
      window.XLSX.utils.book_append_sheet(wb, ws, schema.sheetName);
      const out = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
      const blob = new Blob([out], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = defaultFilename || `${type}_export.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showAdminToast(`${rows.length} रिकॉर्ड Excel (.xlsx) में डाउनलोड किए गए!`, "success");
      return;
    } catch (clientErr) {}
  }

  const session = getStoredAdminSession();
  if (!session || !session.token) {
    showAdminErrorBanner("निर्यात के लिए सक्रिय प्रशासक सत्र आवश्यक है।");
    return;
  }

  try {
    const resp = await fetch("/api/export-excel", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.token}`
      },
      body: JSON.stringify({ type, rows })
    });

    if (!resp.ok) {
      const errJson = await resp.json().catch(() => ({}));
      throw new Error(errJson.error || `Excel निर्यात विफल (HTTP ${resp.status})`);
    }

    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = defaultFilename || `${type}_export.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showAdminToast(`${rows.length} रिकॉर्ड Excel (.xlsx) में डाउनलोड किए गए!`, "success");
  } catch (err) {
    showAdminErrorBanner("Excel निर्यात त्रुटि: " + (err.message || err));
  }
}

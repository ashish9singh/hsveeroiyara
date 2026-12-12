/**
 * ============================================================================
 * Admin Authentication & Session Control Module (admin/js/auth.js)
 * ============================================================================
 * Communicates with Google Apps Script backend for salted SHA-256 credential
 * verification and short-lived server-issued session tokens.
 */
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
      if (!window.location.pathname.endsWith("login.html")) {
        window.location.href = "login.html?expired=1";
      }
    }
    throw new Error(json.error || "अनुरोध अस्वीकृत कर दिया गया।");
  }
  return json;
}

function initLoginPage() {
  const form = document.getElementById("adminLoginForm");
  if (!form) return;

  if (getStoredAdminSession()) {
    window.location.href = "dashboard.html";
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
      window.location.href = "dashboard.html";
    } catch (err) {
      msgBox.textContent = err.message;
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
  window.location.href = "login.html";
}

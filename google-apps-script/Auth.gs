/**
 * ============================================================================
 * Server-Side Salted SHA-256 Authentication, RBAC & Rate Limiting (Auth.gs)
 * ============================================================================
 * Password hashes and salts are stored in ScriptProperties (never in public
 * sheets). Session tokens expire automatically via CacheService (2 hours).
 */
const SESSION_TTL_SECONDS = 7200; // 2 hours
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 900; // 15 minutes

function computeSaltedSha256(password, salt) {
  const rawBytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + "::" + password,
    Utilities.Charset.UTF_8
  );
  return rawBytes.map(function (b) {
    const v = (b < 0) ? b + 256 : b;
    return ("0" + v.toString(16)).slice(-2);
  }).join("");
}

/**
 * Run this function ONCE from the Apps Script Editor to bootstrap the first
 * Super Admin account securely without storing passwords in code or sheets.
 */
function bootstrapInitialSuperAdmin() {
  const username = "superadmin";
  const initialPassword = "ChangeMe@2026!"; // Change immediately after first login
  const salt = Utilities.getUuid();
  const hash = computeSaltedSha256(initialPassword, salt);

  const props = PropertiesService.getScriptProperties();
  props.setProperty("CRED_" + username.toLowerCase(), JSON.stringify({ salt: salt, hash: hash }));

  upsertSheetRowById("Admin_Users", "Admin_ID", {
    Admin_ID: "ADM-001",
    Admin_Name: "प्राचार्य / मुख्य प्रशासक",
    Username: username,
    Role: "Super Admin",
    Is_Active: true,
    Created_Date: Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd"),
    Last_Login: ""
  }, "ADM");
}

function handleAdminLogin(username, password) {
  const cleanUser = String(username || "").trim().toLowerCase();
  if (!cleanUser || !password) {
    return jsonResponse({ ok: false, error: "कृपया यूज़रनेम और पासवर्ड दोनों दर्ज करें।" });
  }

  const cache = CacheService.getScriptCache();
  const lockKey = "LOGIN_FAIL_" + cleanUser;
  const attempts = Number(cache.get(lockKey) || 0);
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    appendActivityLog(cleanUser, "LOGIN_BLOCKED_RATE_LIMIT", "Auth", "", "BLOCKED");
    return jsonResponse({ ok: false, error: "अत्यधिक विफल प्रयास। कृपया 15 मिनट बाद पुनः प्रयास करें।" });
  }

  const users = getSheetObjects("Admin_Users");
  const userRow = users.find(function (u) {
    return String(u.Username || "").trim().toLowerCase() === cleanUser;
  });

  const props = PropertiesService.getScriptProperties();
  const credRaw = props.getProperty("CRED_" + cleanUser);

  if (!userRow || !credRaw || userRow.Is_Active === false || userRow.Is_Active === "FALSE") {
    cache.put(lockKey, String(attempts + 1), LOCKOUT_SECONDS);
    appendActivityLog(cleanUser, "LOGIN_FAILED", "Auth", "", "FAILED");
    return jsonResponse({ ok: false, error: "अमान्य यूज़रनेम या पासवर्ड।" });
  }

  const cred = JSON.parse(credRaw);
  const computedHash = computeSaltedSha256(password, cred.salt);
  if (computedHash !== cred.hash) {
    cache.put(lockKey, String(attempts + 1), LOCKOUT_SECONDS);
    appendActivityLog(userRow.Admin_ID, "LOGIN_FAILED_BAD_PASSWORD", "Auth", "", "FAILED");
    return jsonResponse({ ok: false, error: "अमान्य यूज़रनेम या पासवर्ड।" });
  }

  // Clear failure counter and issue short-lived session token
  cache.remove(lockKey);
  const token = Utilities.getUuid() + "-" + Utilities.getUuid();
  const expiresAt = Date.now() + (SESSION_TTL_SECONDS * 1000);
  const sessionData = {
    token: token,
    adminId: userRow.Admin_ID,
    adminName: userRow.Admin_Name,
    username: userRow.Username,
    role: userRow.Role,
    expiresAt: expiresAt
  };
  cache.put("SESSION_" + token, JSON.stringify(sessionData), SESSION_TTL_SECONDS);

  userRow.Last_Login = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");
  upsertSheetRowById("Admin_Users", "Admin_ID", userRow, "ADM");
  appendActivityLog(userRow.Admin_ID, "LOGIN_SUCCESS", "Auth", userRow.Admin_ID, "SUCCESS");

  return jsonResponse({ ok: true, session: sessionData });
}

function requireAuthorizedRole(token, allowedRoles) {
  if (!token) {
    throw { code: "UNAUTHORIZED", message: "प्रमाणीकरण टोकन अनुपस्थित है।" };
  }
  const cache = CacheService.getScriptCache();
  const raw = cache.get("SESSION_" + token);
  if (!raw) {
    throw { code: "SESSION_EXPIRED", message: "आपका सत्र समाप्त हो गया है। पुनः लॉगिन करें।" };
  }
  const session = JSON.parse(raw);
  if (Date.now() > Number(session.expiresAt)) {
    cache.remove("SESSION_" + token);
    throw { code: "SESSION_EXPIRED", message: "सत्र की समय-सीमा समाप्त हो गई है।" };
  }
  if (allowedRoles && allowedRoles.indexOf(session.role) === -1) {
    throw { code: "FORBIDDEN", message: "आपकी भूमिका (" + session.role + ") को इस कार्य की अनुमति नहीं है।" };
  }
  return session;
}

function handleAdminLogout(token) {
  if (token) {
    CacheService.getScriptCache().remove("SESSION_" + token);
  }
  return jsonResponse({ ok: true });
}

function handleChangeAdminPassword(session, currentPassword, newPassword, targetAdminId) {
  const newPwd = String(newPassword || "");
  if (newPwd.length < 8) {
    throw new Error("नया पासवर्ड कम से कम 8 अक्षरों का होना चाहिए।");
  }

  const props = PropertiesService.getScriptProperties();
  const users = getSheetObjects("Admin_Users");
  const isResettingOther = targetAdminId && String(targetAdminId) !== String(session.adminId);

  if (isResettingOther) {
    if (session.role !== "Super Admin") {
      throw { code: "FORBIDDEN", message: "अन्य उपयोगकर्ता का पासवर्ड रीसेट करने की अनुमति केवल Super Admin को है।" };
    }
    const targetUser = users.find(function (u) {
      return String(u.Admin_ID) === String(targetAdminId);
    });
    if (!targetUser || !targetUser.Username) {
      throw new Error("लक्षित प्रशासक खाता नहीं मिला।");
    }
    const cleanTargetUser = String(targetUser.Username).trim().toLowerCase();
    const newSalt = Utilities.getUuid();
    const newHash = computeSaltedSha256(newPwd, newSalt);
    props.setProperty("CRED_" + cleanTargetUser, JSON.stringify({ salt: newSalt, hash: newHash }));
    appendActivityLog(session.adminId, "RESET_ADMIN_PASSWORD", "Auth", targetUser.Admin_ID, "SUCCESS");
    return jsonResponse({ ok: true });
  }

  // Self password change: strictly verify current password first
  const cleanSelf = String(session.username || "").trim().toLowerCase();
  const credRaw = props.getProperty("CRED_" + cleanSelf);
  if (!credRaw) {
    throw new Error("आपके खाते की सुरक्षा जानकारी नहीं मिली।");
  }
  const cred = JSON.parse(credRaw);
  const currentHash = computeSaltedSha256(String(currentPassword || ""), cred.salt);
  if (currentHash !== cred.hash) {
    appendActivityLog(session.adminId, "CHANGE_PASSWORD_BAD_CURRENT", "Auth", session.adminId, "FAILED");
    throw new Error("वर्तमान पासवर्ड गलत है। कृपया सही वर्तमान पासवर्ड दर्ज करें।");
  }

  const freshSalt = Utilities.getUuid();
  const freshHash = computeSaltedSha256(newPwd, freshSalt);
  props.setProperty("CRED_" + cleanSelf, JSON.stringify({ salt: freshSalt, hash: freshHash }));
  appendActivityLog(session.adminId, "CHANGE_OWN_PASSWORD", "Auth", session.adminId, "SUCCESS");
  return jsonResponse({ ok: true });
}

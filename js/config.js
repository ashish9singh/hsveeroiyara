/**
 * ============================================================================
 * Central Configuration & Shared Safe Utilities (js/config.js)
 * ============================================================================
 * Configure your Google Apps Script Web App URL and fallback spreadsheet ID here.
 * Do NOT store passwords, tokens, or private API keys in this file.
 */
const APP_CONFIG = {
  // Replace with your deployed Google Apps Script Web App URL (ends with /exec)
  googleAppsScriptUrl: "https://script.google.com/macros/s/AKfycbx6LE_B6m-myqpgMqBINw5Q4q5d8-I92ZZK-r2aZVFB5tAvbCGDCUQI_FLC6YK-oRhYTg/exec",

  // Existing public read-only spreadsheet ID for APAAR lookup & fallback sync
  legacySheetId: "1cjcqNGr7nDOP29VLc8EacRBaQx1o3ve60xZVJCMVt1M",

  // Cache TTL in milliseconds (5 minutes) and auto-refresh interval (10 minutes)
  cacheTtlMs: 5 * 60 * 1000,
  autoRefreshIntervalMs: 10 * 60 * 1000,

  // LocalStorage / SessionStorage keys
  storageKeys: {
    theme: "svn_theme",
    cmsCache: "svn_cms_public_cache_v2",
    cmsCacheTimestamp: "svn_cms_public_cache_ts_v2",
    apaarCache: "svn_cached_apaar_rows",
    adminSession: "svn_admin_session_v1"
  }
};

/**
 * Escapes HTML special characters to prevent markup injection in dynamic templates.
 */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Validates URLs so only safe web, mailto, or hash links are rendered in href/src.
 */
function safeUrl(rawUrl, fallback = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("#") || trimmed.startsWith("/")) return trimmed;
  if (trimmed.startsWith("src/") || trimmed.startsWith("assets/") || trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || parsed.protocol === "mailto:") {
      return parsed.href;
    }
  } catch (e) {}
  return fallback;
}

/**
 * Normalizes image URLs and automatically converts Google Drive share links
 * into direct embeddable image URLs.
 */
function normalizeImageUrl(rawUrl, fallback = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return fallback;
  const gdriveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (gdriveFileMatch) {
    return `https://lh3.googleusercontent.com/d/${gdriveFileMatch[1]}`;
  }
  const gdriveOpenMatch = trimmed.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
  if (gdriveOpenMatch) {
    return `https://lh3.googleusercontent.com/d/${gdriveOpenMatch[1]}`;
  }
  return safeUrl(trimmed, fallback);
}

/**
 * Normalizes spreadsheet Date / ISO strings into YYYY-MM-DD (local-safe).
 */
function normalizeIsoDate(rawDate) {
  if (!rawDate) return "";
  const str = String(rawDate).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})T/);
  if (isoMatch) {
    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }
    return isoMatch[1];
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
  }
  return str;
}

/**
 * Formats an ISO or spreadsheet date string into clean Hindi format (e.g., "7 सितम्बर 2026").
 */
function formatHindiDate(rawDate) {
  const iso = normalizeIsoDate(rawDate);
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(rawDate || "").trim();
  const monthsHi = [
    "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
    "जुलाई", "अगस्त", "सितम्बर", "अक्टूबर", "नवम्बर", "दिसम्बर"
  ];
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11) return iso;
  return `${day} ${monthsHi[monthIdx]} ${year}`;
}

/**
 * Parses boolean flags reliably from Sheets values (true, "TRUE", "true", 1).
 */
function isTruthyFlag(val, defaultVal = true) {
  if (val === undefined || val === null || val === "") return defaultVal;
  if (typeof val === "boolean") return val;
  const upper = String(val).trim().toUpperCase();
  if (upper === "FALSE" || upper === "0" || upper === "NO") return false;
  if (upper === "TRUE" || upper === "1" || upper === "YES") return true;
  return defaultVal;
}

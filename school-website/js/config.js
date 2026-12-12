/**
 * ============================================================================
 * Central Configuration Module (js/config.js)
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

  // LocalStorage keys
  storageKeys: {
    theme: "svn_theme",
    cmsCache: "svn_cms_public_cache_v2",
    cmsCacheTimestamp: "svn_cms_public_cache_ts_v2",
    apaarCache: "svn_cached_apaar_rows",
    adminSession: "svn_admin_session_v1"
  }
};

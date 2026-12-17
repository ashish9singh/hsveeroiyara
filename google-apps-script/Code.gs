/**
 * ============================================================================
 * Main Google Apps Script Router (Code.gs)
 * ============================================================================
 * Separates public read endpoints (doGet) from authenticated write & lookup
 * endpoints (doPost) with role-based access control.
 */
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) ? e.parameter.action : "getPublicBundle";

    if (action === "getPublicBundle") {
      const bypassCache = e && e.parameter && (e.parameter.nocache === "1" || e.parameter.refresh === "1");
      if (!bypassCache && typeof getCachedPublicBundleJson === "function") {
        const cachedJson = getCachedPublicBundleJson();
        if (cachedJson) {
          return ContentService.createTextOutput(cachedJson).setMimeType(ContentService.MimeType.JSON);
        }
      }

      const payload = {
        ok: true,
        timestamp: new Date().toISOString(),
        data: {
          notices: getPublishedNotices(),
          teachers: (typeof getPublicTeachers === "function")
            ? getPublicTeachers()
            : getSheetObjects("Teachers")
                .filter(function (r) { return r.Is_Active === true || String(r.Is_Active).toUpperCase() === "TRUE"; })
                .map(function (r) {
                  return {
                    Teacher_ID: r.Teacher_ID || "",
                    Teacher_Name: r.Teacher_Name || "",
                    Designation: r.Designation || "",
                    Subject: r.Subject || "",
                    Qualification: r.Qualification || "",
                    Photo_URL: r.Photo_URL || "",
                    Is_Active: true
                  };
                }),
          classTeachers: getPublicClassTeachers(),
          timetable: getPublicTimetable(),
          calendarEvents: getPublicCalendarEvents(),
          forms: getSheetObjects("Downloads_Forms").filter(function (f) { return f.Is_Active !== false && f.Is_Active !== "FALSE"; }),
          quickLinks: getSheetObjects("Quick_Links").filter(function (q) { return q.Is_Active !== false && q.Is_Active !== "FALSE"; }),
          gallery: getSheetObjects("Gallery").filter(function (g) { return g.Is_Active !== false && g.Is_Active !== "FALSE"; }),
          alumni: (typeof getPublicAlumni === "function") ? getPublicAlumni() : [],
          settings: getPublicSettingsMap()
        }
      };
      const serialized = JSON.stringify(payload);
      if (typeof setCachedPublicBundleJson === "function") {
        setCachedPublicBundleJson(serialized);
      }
      return ContentService.createTextOutput(serialized).setMimeType(ContentService.MimeType.JSON);
    }

    if (action === "health") {
      return jsonResponse({
        ok: true,
        modules: {
          notices: typeof getPublishedNotices === "function",
          teachers: typeof getPublicTeachers === "function" && typeof getPublicClassTeachers === "function",
          timetable: typeof getPublicTimetable === "function" && typeof getPublicCalendarEvents === "function",
          settings: typeof getPublicSettingsMap === "function" && typeof handleUpsertGallery === "function",
          batchSettings: typeof handleBatchUpdateSettings === "function",
          marks: typeof handleServerResultLookup === "function" && typeof handleBulkUpsertStudentMarks === "function",
          alumni: typeof getPublicAlumni === "function" && typeof handleSubmitAlumni === "function" && typeof handleUpsertAlumni === "function",
          enquiries: typeof handleSubmitEnquiry === "function",
          auth: typeof handleAdminLogin === "function" && typeof requireAuthorizedRole === "function"
        }
      });
    }

    return jsonResponse({ ok: false, error: "Unsupported GET action" });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : "{}");
    const action = body.action || "";

    // 1. Public APAAR & Digital Marksheet Lookups (server-side matching without exposing entire sheets)
    if (action === "lookupApaar") {
      return handleServerApaarLookup(body.studentName, body.last4Digits);
    }
    if (action === "lookupStudentResult") {
      return handleServerResultLookup(body.studentName, body.verificationCode);
    }
    if (action === "submitAlumni" || action === "submitAlumniRegistration") {
      return handleSubmitAlumni(body.record);
    }
    if (action === "submitEnquiry") {
      return handleSubmitEnquiry(body.record);
    }

    // 2. Admin Authentication
    if (action === "adminLogin") {
      return handleAdminLogin(body.username, body.password);
    }
    if (action === "adminLogout") {
      return handleAdminLogout(body.token);
    }

    // 3. Authenticated Dashboard Read
    if (action === "getAdminDashboardBundle") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor", "Viewer"]);
      const bundle = {
        notices: getSheetObjects("Notices"),
        teachers: getSheetObjects("Teachers"),
        classTeachers: getSheetObjects("Class_Teachers"),
        timetable: getSheetObjects("Timetable"),
        calendarEvents: getSheetObjects("Academic_Calendar"),
        forms: getSheetObjects("Downloads_Forms"),
        quickLinks: getSheetObjects("Quick_Links"),
        gallery: getSheetObjects("Gallery"),
        alumni: (typeof getAllAlumniForAdmin === "function") ? getAllAlumniForAdmin() : getSheetObjects("Alumni").reverse(),
        enquiries: (typeof getAllEnquiriesForAdmin === "function") ? getAllEnquiriesForAdmin() : [],
        studentMarks: getSheetObjects("Students_Marks"),
        settings: getPublicSettingsMap(),
        activityLogs: getSheetObjects("Activity_Log").reverse()
      };
      if (session.role === "Super Admin") {
        bundle.adminUsers = getSheetObjects("Admin_Users");
      }
      return jsonResponse({ ok: true, data: bundle });
    }

    // 4. Role-Verified Write Operations (each invalidates public ScriptCache immediately)
    const bustCache = function () {
      if (typeof invalidatePublicBundleCache === "function") invalidatePublicBundleCache();
    };

    if (action === "upsertNotice") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      const out = handleUpsertNotice(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteNotice") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteNotice(session, body.noticeId);
      bustCache();
      return out;
    }
    if (action === "upsertTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleUpsertTeacher(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteTeacher(session, body.teacherId);
      bustCache();
      return out;
    }
    if (action === "upsertClassTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleUpsertClassTeacher(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteClassTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteClassTeacher(session, body.assignmentId);
      bustCache();
      return out;
    }
    if (action === "upsertTimetable") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      const out = handleUpsertTimetable(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteTimetable") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteTimetable(session, body.timetableId);
      bustCache();
      return out;
    }
    if (action === "upsertCalendarEvent") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      const out = handleUpsertCalendarEvent(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteCalendarEvent") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteCalendarEvent(session, body.eventId);
      bustCache();
      return out;
    }
    if (action === "updateSetting") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleUpdateSetting(session, body.key, body.value);
      bustCache();
      return out;
    }
    if (action === "batchUpdateSettings") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      let out;
      if (typeof handleBatchUpdateSettings === "function") {
        out = handleBatchUpdateSettings(session, body.updates);
      } else {
        const list = Array.isArray(body.updates) ? body.updates : [];
        let applied = 0;
        list.forEach(function (item) {
          if (item && item.key) {
            handleUpdateSetting(session, item.key, item.value !== undefined && item.value !== null ? item.value : "");
            applied++;
          }
        });
        out = jsonResponse({ ok: true, count: applied });
      }
      bustCache();
      return out;
    }
    if (action === "deleteSetting") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteSetting(session, body.key);
      bustCache();
      return out;
    }
    if (action === "upsertForm") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleUpsertForm(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteForm") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteForm(session, body.formId);
      bustCache();
      return out;
    }
    if (action === "upsertQuickLink") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleUpsertQuickLink(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteQuickLink") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteQuickLink(session, body.linkId);
      bustCache();
      return out;
    }
    if (action === "bulkUpsertStudentMarks") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleBulkUpsertStudentMarks(session, body.records);
    }
    if (action === "upsertStudentMark") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpsertStudentMark(session, body.record);
    }
    if (action === "deleteStudentMark") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteStudentMark(session, body.resultId);
    }
    if (action === "upsertGallery") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      const out = handleUpsertGallery(session, body.record);
      bustCache();
      return out;
    }
    if (action === "deleteGallery") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteGallery(session, body.imageId);
      bustCache();
      return out;
    }
    if (action === "upsertAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      const out = handleUpsertAlumni(session, body.record);
      bustCache();
      return out;
    }
    if (action === "verifyAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleVerifyAlumni(session, body.alumniId, body.isVerified);
      bustCache();
      return out;
    }
    if (action === "deleteAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      const out = handleDeleteAlumni(session, body.alumniId);
      bustCache();
      return out;
    }
    if (action === "updateEnquiryStatus") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpdateEnquiryStatus(session, body.enquiryId, body.status, body.adminNotes);
    }
    if (action === "deleteEnquiry") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteEnquiry(session, body.enquiryId);
    }
    if (action === "changeAdminPassword") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor", "Viewer"]);
      return handleChangeAdminPassword(session, body.currentPassword, body.newPassword, body.targetAdminId);
    }
    if (action === "createAdminUser") {
      const session = requireAuthorizedRole(body.token, ["Super Admin"]);
      return handleCreateAdminUser(session, body);
    }
    if (action === "setAdminUserActive") {
      const session = requireAuthorizedRole(body.token, ["Super Admin"]);
      return handleSetAdminUserActive(session, body.adminId, body.isActive);
    }
    if (action === "deleteAdminUser") {
      const session = requireAuthorizedRole(body.token, ["Super Admin"]);
      return handleDeleteAdminUser(session, body.adminId);
    }

    return jsonResponse({ ok: false, error: "Unsupported POST action" });
  } catch (err) {
    return jsonResponse({
      ok: false,
      code: err.code || "ERROR",
      error: err.message || String(err)
    });
  }
}

function handleServerApaarLookup(studentName, last4Digits) {
  const cleanName = String(studentName || "").trim().toUpperCase();
  const cleanLast4 = String(last4Digits || "").replace(/\D/g, "").slice(-4);
  if (!cleanName || cleanLast4.length !== 4) {
    return jsonResponse({ ok: false, error: "कृपया विद्यार्थी का नाम और आधार के अंतिम 4 अंक दर्ज करें।" });
  }

  const ss = SpreadsheetApp.openById(LEGACY_APAAR_SPREADSHEET_ID);
  const sheet = ss.getSheetByName("data") || ss.getSheets()[0];
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) {
    return jsonResponse({ ok: false, error: "APAAR डेटा शीट रिक्त है।" });
  }

  const headers = values[0].map(function (h) { return String(h).trim(); });
  let matchedObj = null;
  let apaarId = "";

  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    let nameMatch = false;
    let digitMatch = false;
    const rowObj = {};

    headers.forEach(function (h, idx) {
      const val = String(row[idx] || "").trim();
      rowObj[h] = val;
      const kl = h.toLowerCase();
      if (kl.indexOf("name") !== -1 && kl.indexOf("father") === -1 && kl.indexOf("mother") === -1) {
        if (val.toUpperCase() === cleanName) nameMatch = true;
      }
      if (kl.indexOf("aadhar") !== -1 || kl.indexOf("aadhaar") !== -1 || kl.indexOf("last") !== -1 || kl.indexOf("digit") !== -1) {
        const d = val.replace(/\D/g, "");
        if (d.length >= 4 && d.slice(-4) === cleanLast4) digitMatch = true;
      }
      if (kl.indexOf("apaar") !== -1) {
        apaarId = val;
      }
    });

    if (nameMatch && digitMatch) {
      matchedObj = rowObj;
      break;
    }
  }

  appendActivityLog("PUBLIC_PORTAL", "APAAR_LOOKUP", "APAAR", cleanName + "_" + cleanLast4, matchedObj ? "MATCHED" : "NOT_FOUND");

  if (!matchedObj) {
    return jsonResponse({ ok: false, error: "कोई मिलान अभिलेख नहीं मिला। कृपया आधार के अनुसार नाम एवं अंतिम 4 अंक जांचें।" });
  }
  return jsonResponse({ ok: true, apaarId: apaarId, record: matchedObj });
}

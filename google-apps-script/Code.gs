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
      return jsonResponse({
        ok: true,
        timestamp: new Date().toISOString(),
        data: {
          notices: getPublishedNotices(),
          teachers: (typeof getPublicTeachers === "function")
            ? getPublicTeachers()
            : getSheetObjects("Teachers").filter(function (r) { return r.Is_Active === true || String(r.Is_Active).toUpperCase() === "TRUE"; }),
          classTeachers: getPublicClassTeachers(),
          timetable: getPublicTimetable(),
          calendarEvents: getPublicCalendarEvents(),
          forms: getSheetObjects("Downloads_Forms").filter(function (f) { return f.Is_Active !== false && f.Is_Active !== "FALSE"; }),
          quickLinks: getSheetObjects("Quick_Links").filter(function (q) { return q.Is_Active !== false && q.Is_Active !== "FALSE"; }),
          gallery: getSheetObjects("Gallery").filter(function (g) { return g.Is_Active !== false && g.Is_Active !== "FALSE"; }),
          alumni: (typeof getPublicAlumni === "function") ? getPublicAlumni() : [],
          settings: getPublicSettingsMap()
        }
      });
    }

    if (action === "health") {
      return jsonResponse({
        ok: true,
        modules: {
          notices: typeof getPublishedNotices === "function",
          teachers: typeof getPublicTeachers === "function" && typeof getPublicClassTeachers === "function",
          timetable: typeof getPublicTimetable === "function" && typeof getPublicCalendarEvents === "function",
          settings: typeof getPublicSettingsMap === "function" && typeof handleUpsertGallery === "function",
          marks: typeof handleServerResultLookup === "function" && typeof handleBulkUpsertStudentMarks === "function",
          alumni: typeof getPublicAlumni === "function" && typeof handleSubmitAlumni === "function" && typeof handleUpsertAlumni === "function",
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
        studentMarks: getSheetObjects("Students_Marks"),
        settings: getPublicSettingsMap(),
        activityLogs: getSheetObjects("Activity_Log").reverse()
      };
      if (session.role === "Super Admin") {
        bundle.adminUsers = getSheetObjects("Admin_Users");
      }
      return jsonResponse({ ok: true, data: bundle });
    }

    // 4. Role-Verified Write Operations
    if (action === "upsertNotice") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpsertNotice(session, body.record);
    }
    if (action === "deleteNotice") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteNotice(session, body.noticeId);
    }
    if (action === "upsertTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleUpsertTeacher(session, body.record);
    }
    if (action === "deleteTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteTeacher(session, body.teacherId);
    }
    if (action === "upsertClassTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleUpsertClassTeacher(session, body.record);
    }
    if (action === "deleteClassTeacher") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteClassTeacher(session, body.assignmentId);
    }
    if (action === "upsertTimetable") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpsertTimetable(session, body.record);
    }
    if (action === "deleteTimetable") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteTimetable(session, body.timetableId);
    }
    if (action === "upsertCalendarEvent") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpsertCalendarEvent(session, body.record);
    }
    if (action === "deleteCalendarEvent") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteCalendarEvent(session, body.eventId);
    }
    if (action === "updateSetting") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleUpdateSetting(session, body.key, body.value);
    }
    if (action === "deleteSetting") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteSetting(session, body.key);
    }
    if (action === "upsertForm") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleUpsertForm(session, body.record);
    }
    if (action === "deleteForm") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteForm(session, body.formId);
    }
    if (action === "upsertQuickLink") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleUpsertQuickLink(session, body.record);
    }
    if (action === "deleteQuickLink") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteQuickLink(session, body.linkId);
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
      return handleUpsertGallery(session, body.record);
    }
    if (action === "deleteGallery") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteGallery(session, body.imageId);
    }
    if (action === "upsertAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator", "Editor"]);
      return handleUpsertAlumni(session, body.record);
    }
    if (action === "verifyAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleVerifyAlumni(session, body.alumniId, body.isVerified);
    }
    if (action === "deleteAlumni") {
      const session = requireAuthorizedRole(body.token, ["Super Admin", "Administrator"]);
      return handleDeleteAlumni(session, body.alumniId);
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

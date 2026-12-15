/**
 * ============================================================================
 * Teachers & Class Teacher Assignments CRUD (Teachers.gs)
 * ============================================================================
 */
function getPublicTeachers() {
  return getSheetObjects("Teachers")
    .filter(function (r) {
      return r.Is_Active === true || String(r.Is_Active).toUpperCase() === "TRUE";
    })
    .map(function (r) {
      // Return ONLY public-safe directory fields (strip private Mobile & Email)
      return {
        Teacher_ID: r.Teacher_ID || "",
        Teacher_Name: r.Teacher_Name || "",
        Designation: r.Designation || "",
        Subject: r.Subject || "",
        Qualification: r.Qualification || "",
        Photo_URL: r.Photo_URL || "",
        Is_Active: true
      };
    });
}

function getPublicClassTeachers() {
  return getSheetObjects("Class_Teachers").filter(function (r) {
    return r.Is_Active === true || String(r.Is_Active).toUpperCase() === "TRUE";
  });
}

function handleUpsertTeacher(session, record) {
  if (!record || !record.Teacher_Name) {
    throw new Error("शिक्षक का नाम अनिवार्य है।");
  }
  const id = upsertSheetRowById("Teachers", "Teacher_ID", record, "TCH");
  appendActivityLog(session.adminId, "UPSERT_TEACHER", "Teachers", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleUpsertClassTeacher(session, record) {
  if (!record || !record.Class || !record.Section || !record.Class_Teacher_Name) {
    throw new Error("कक्षा, सेक्शन और वर्ग शिक्षक का नाम अनिवार्य है।");
  }
  const id = upsertSheetRowById("Class_Teachers", "Assignment_ID", record, "CT");
  appendActivityLog(session.adminId, "UPSERT_CLASS_TEACHER", "Class_Teachers", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteTeacher(session, teacherId) {
  if (!teacherId) throw new Error("Teacher_ID अनिवार्य है।");
  deleteSheetRowById("Teachers", "Teacher_ID", teacherId);
  appendActivityLog(session.adminId, "DELETE_TEACHER", "Teachers", teacherId, "SUCCESS");
  return jsonResponse({ ok: true });
}

function handleDeleteClassTeacher(session, assignmentId) {
  if (!assignmentId) throw new Error("Assignment_ID अनिवार्य है।");
  deleteSheetRowById("Class_Teachers", "Assignment_ID", assignmentId);
  appendActivityLog(session.adminId, "DELETE_CLASS_TEACHER", "Class_Teachers", assignmentId, "SUCCESS");
  return jsonResponse({ ok: true });
}


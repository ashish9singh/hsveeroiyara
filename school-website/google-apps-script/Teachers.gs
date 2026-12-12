/**
 * ============================================================================
 * Teachers & Class Teacher Assignments CRUD (Teachers.gs)
 * ============================================================================
 */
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

/**
 * ============================================================================
 * Timetable & Academic Calendar Operations (Timetable.gs)
 * ============================================================================
 */
function getPublicTimetable() {
  return getSheetObjects("Timetable").filter(function (r) {
    return r.Is_Active === true || String(r.Is_Active).toUpperCase() === "TRUE";
  });
}

function handleUpsertTimetable(session, record) {
  if (!record || !record.Class || !record.Date_Or_Day) {
    throw new Error("कक्षा और तिथि/दिन अनिवार्य हैं।");
  }
  ensureSheetColumn("Timetable", "Stream");
  ensureSheetColumn("Timetable", "Exam_Name");
  if (record.Class === "IX" || record.Class === "X") {
    record.Stream = "General";
  } else if (!record.Stream) {
    record.Stream = "All";
  }
  record.Exam_Name = String(record.Exam_Name || "").trim();
  const id = upsertSheetRowById("Timetable", "Timetable_ID", record, "TT");
  appendActivityLog(session.adminId, "UPSERT_TIMETABLE", "Timetable", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteTimetable(session, timetableId) {
  deleteSheetRowById("Timetable", "Timetable_ID", timetableId);
  appendActivityLog(session.adminId, "DELETE_TIMETABLE", "Timetable", timetableId, "SUCCESS");
  return jsonResponse({ ok: true });
}

function getPublicCalendarEvents() {
  return getSheetObjects("Academic_Calendar").filter(function (e) {
    return e.Is_Published === true || String(e.Is_Published).toUpperCase() === "TRUE";
  });
}

function handleUpsertCalendarEvent(session, record) {
  if (!record || !record.Event_Title || !record.Event_Date) {
    throw new Error("कार्यक्रम शीर्षक और तिथि अनिवार्य हैं।");
  }
  ensureSheetColumn("Academic_Calendar", "End_Date");
  record.End_Date = String(record.End_Date || "").trim();
  const id = upsertSheetRowById("Academic_Calendar", "Event_ID", record, "EVT");
  appendActivityLog(session.adminId, "UPSERT_CALENDAR", "Academic_Calendar", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteCalendarEvent(session, eventId) {
  deleteSheetRowById("Academic_Calendar", "Event_ID", eventId);
  appendActivityLog(session.adminId, "DELETE_CALENDAR", "Academic_Calendar", eventId, "SUCCESS");
  return jsonResponse({ ok: true });
}

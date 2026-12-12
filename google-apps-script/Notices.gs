/**
 * ============================================================================
 * Notices CRUD Operations (Notices.gs)
 * ============================================================================
 */
function getPublishedNotices() {
  return getSheetObjects("Notices").filter(function (n) {
    return n.Is_Published === true || String(n.Is_Published).toUpperCase() === "TRUE";
  });
}

function handleUpsertNotice(session, record) {
  if (!record || !record.Notice_Title || !record.Notice_Description) {
    throw new Error("सूचना शीर्षक और विवरण अनिवार्य हैं।");
  }
  const id = upsertSheetRowById("Notices", "Notice_ID", record, "NTC");
  appendActivityLog(session.adminId, "UPSERT_NOTICE", "Notices", id, "SUCCESS");
  return jsonResponse({ ok: true, id: id });
}

function handleDeleteNotice(session, noticeId) {
  deleteSheetRowById("Notices", "Notice_ID", noticeId);
  appendActivityLog(session.adminId, "DELETE_NOTICE", "Notices", noticeId, "SUCCESS");
  return jsonResponse({ ok: true });
}

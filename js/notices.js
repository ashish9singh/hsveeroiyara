/**
 * ============================================================================
 * Notice Board Module (js/notices.js)
 * ============================================================================
 * Renders pinned homepage notices & full searchable notice board with
 * category filtering, formatted Hindi dates, and direct WhatsApp share links.
 */
let noticeList = [];
let activeNoticeCategory = "all";

function filterNotices(category, btnEl) {
  activeNoticeCategory = String(category || "all").toLowerCase();
  document.querySelectorAll(".notice-fbtn").forEach((b) => {
    const btnCat = (b.getAttribute("data-cat") || "").toLowerCase();
    if (b === btnEl || btnCat === activeNoticeCategory) {
      b.className = "notice-fbtn px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-saffron-500 text-white shadow-sm";
    } else {
      b.className = "notice-fbtn t-subtle border px-3.5 py-1.5 rounded-full text-xs font-extrabold hover:border-saffron-500 transition";
    }
  });
  renderNoticesGrid();
}

function getNoticeCategoryMeta(catRaw) {
  const c = String(catRaw || "general").toLowerCase();
  if (c.includes("urgent") || c.includes("आवश्यक")) {
    return { key: "urgent", label: "आवश्यक", badgeClass: "bg-amber-500/15 text-amber-600 border-amber-500/30", borderClass: "border-l-amber-500" };
  }
  if (c.includes("exam") || c.includes("परीक्षा")) {
    return { key: "exam", label: "परीक्षा", badgeClass: "bg-purple-500/15 text-purple-600 border-purple-500/30", borderClass: "border-l-purple-600" };
  }
  if (c.includes("admission") || c.includes("नामांकन")) {
    return { key: "admission", label: "नामांकन", badgeClass: "bg-indigo-500/15 text-indigo-600 border-indigo-500/30", borderClass: "border-l-indigo-600" };
  }
  if (c.includes("holiday") || c.includes("अवकाश")) {
    return { key: "holiday", label: "अवकाश", badgeClass: "bg-rose-500/15 text-rose-600 border-rose-500/30", borderClass: "border-l-rose-600" };
  }
  return { key: "general", label: "सामान्य", badgeClass: "bg-sky-500/15 text-sky-600 border-sky-500/30", borderClass: "border-l-sky-600" };
}

function getNoticeDisplayDate(item) {
  if (item.Display_Date && !String(item.Display_Date).includes("T")) {
    return String(item.Display_Date).trim();
  }
  const formatted = formatHindiDate(item.Publish_Date);
  return formatted || "2026";
}

function isNoticeExpired(item) {
  const expiryIso = normalizeIsoDate(item.Expiry_Date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryIso)) return false;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return expiryIso < todayIso;
}

function openNoticeById(noticeId) {
  activeNoticeCategory = "all";
  filterNotices("all");
  navigateTo("notice");
  setTimeout(() => renderNoticesGrid(noticeId), 120);
}

function renderHomepagePinnedNotices() {
  const container = document.getElementById("homePinnedNoticesGrid");
  if (!container) return;
  container.innerHTML = "";

  const published = noticeList.filter((n) => isTruthyFlag(n.Is_Published, true) && !isNoticeExpired(n));
  const sorted = [...published].sort((a, b) => {
    const impA = isTruthyFlag(a.Is_Important, false) ? 1 : 0;
    const impB = isTruthyFlag(b.Is_Important, false) ? 1 : 0;
    if (impB !== impA) return impB - impA;
    return Number(a.Display_Order || 99) - Number(b.Display_Order || 99);
  });
  const topThree = sorted.slice(0, 3);

  if (topThree.length === 0) {
    container.innerHTML = '<div class="md:col-span-3 t-surface border rounded-2xl p-6 text-center t-text-muted text-sm font-bold">वर्तमान में कोई प्रकाशित सूचना उपलब्ध नहीं है।</div>';
    return;
  }

  topThree.forEach((item) => {
    const meta = getNoticeCategoryMeta(item.Notice_Category);
    const displayDate = getNoticeDisplayDate(item);
    const article = document.createElement("article");
    article.className = "tilt-card t-surface border border-t-4 border-t-saffron-500 rounded-2xl p-5 space-y-2 flex flex-col justify-between";
    article.innerHTML = `
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded border ${meta.badgeClass}">${escapeHtml(meta.label)}</span>
          <span class="t-text-muted text-[11px] font-bold">${escapeHtml(displayDate)}</span>
        </div>
        <h3 class="font-extrabold text-base leading-snug">${escapeHtml(item.Notice_Title)}</h3>
        <p class="t-text-sec text-xs sm:text-sm leading-relaxed line-clamp-3">${escapeHtml(item.Notice_Description)}</p>
      </div>
      <div class="pt-2">
        <button type="button" class="read-notice-btn text-xs font-extrabold text-saffron-500 hover:underline">पूरा विवरण पढ़ें →</button>
      </div>
    `;
    const btn = article.querySelector(".read-notice-btn");
    if (btn) {
      btn.addEventListener("click", () => openNoticeById(item.Notice_ID || ""));
    }
    container.appendChild(article);
  });
}

function renderNoticesGrid(highlightId = "") {
  const container = document.getElementById("noticesGridContainer");
  const emptyMsg = document.getElementById("noticeEmptyMsg");
  if (!container) return;

  const query = (document.getElementById("noticeSearchInput")?.value || "").trim().toLowerCase();
  container.innerHTML = "";

  const published = noticeList.filter((n) => isTruthyFlag(n.Is_Published, true) && !isNoticeExpired(n));
  const sorted = [...published].sort((a, b) => {
    const impA = isTruthyFlag(a.Is_Important, false) ? 1 : 0;
    const impB = isTruthyFlag(b.Is_Important, false) ? 1 : 0;
    if (impB !== impA) return impB - impA;
    return Number(a.Display_Order || 99) - Number(b.Display_Order || 99);
  });

  const filtered = sorted.filter((n) => {
    const meta = getNoticeCategoryMeta(n.Notice_Category);
    const displayDate = getNoticeDisplayDate(n);
    const catMatch = activeNoticeCategory === "all" || meta.key === activeNoticeCategory;
    const textMatch = !query ||
      String(n.Notice_Title || "").toLowerCase().includes(query) ||
      String(n.Notice_Description || "").toLowerCase().includes(query) ||
      displayDate.toLowerCase().includes(query) ||
      normalizeIsoDate(n.Publish_Date).toLowerCase().includes(query);
    return catMatch && textMatch;
  });

  if (filtered.length === 0) {
    if (emptyMsg) emptyMsg.classList.remove("hidden");
    return;
  }
  if (emptyMsg) emptyMsg.classList.add("hidden");

  filtered.forEach((item) => {
    const meta = getNoticeCategoryMeta(item.Notice_Category);
    const displayDate = getNoticeDisplayDate(item);
    const card = document.createElement("article");
    const safeId = String(item.Notice_ID || "");
    card.id = `card-${safeId}`;
    const isHighlighted = highlightId && safeId === highlightId;
    card.className = `t-surface border border-l-4 ${meta.borderClass} rounded-2xl p-5 flex flex-col justify-between gap-4${isHighlighted ? " ring-2 ring-saffron-500" : ""}`;

    const basePath = typeof getSiteBasePath === "function" ? getSiteBasePath() : "/";
    const shareUrl = `${window.location.origin}${basePath}notice?n=${encodeURIComponent(safeId)}`;
    const waPayload = `📌 *${item.Notice_Title || ""}*\n🗓️ _${displayDate}_\n\n${item.Notice_Description || ""}\n\n🔗 *सीधा लिंक:* ${shareUrl}`;
    const waHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(waPayload)}`;
    const attachmentHref = safeUrl(item.Attachment_URL, "");

    card.innerHTML = `
      <div class="space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <h3 class="font-extrabold text-sm sm:text-base leading-snug">${escapeHtml(item.Notice_Title)}</h3>
          <span class="px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${meta.badgeClass}">${escapeHtml(meta.label)}</span>
        </div>
        <div class="t-text-muted text-[11px] font-bold flex items-center gap-2">
          <span>दिनांक: ${escapeHtml(displayDate)}</span>
          ${isTruthyFlag(item.Is_Important, false) ? '<span class="px-1.5 py-0.5 rounded bg-saffron-500/15 text-saffron-600 text-[10px] font-extrabold">★ महत्वपूर्ण</span>' : ""}
        </div>
        <p class="t-text-sec text-xs leading-relaxed whitespace-pre-line font-medium">${escapeHtml(item.Notice_Description)}</p>
      </div>
      <div class="pt-3 border-t t-border flex flex-wrap items-center justify-between gap-2">
        ${attachmentHref ? `<a href="${escapeHtml(attachmentHref)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-saffron-500 text-white text-xs font-extrabold transition">${escapeHtml(item.Action_Label || "दस्तावेज़ खोलें")}</a>` : "<span></span>"}
        <a href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition ml-auto">
          <i class="ph ph-whatsapp-logo text-base"></i>
          <span>WhatsApp</span>
        </a>
      </div>
    `;
    container.appendChild(card);
  });

  if (highlightId) {
    const targetCard = document.getElementById(`card-${highlightId}`);
    if (targetCard) {
      setTimeout(() => targetCard.scrollIntoView({ behavior: "smooth", block: "center" }), 200);
    }
  }
}

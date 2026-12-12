/**
 * ============================================================================
 * Notice Board Module (js/notices.js)
 * ============================================================================
 * Renders pinned homepage notices & full searchable notice board with
 * category filtering and direct WhatsApp share links.
 */
let noticeList = [...DEFAULT_NOTICES];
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
  if (c.includes("holiday") || c.includes("अवकाश")) {
    return { key: "holiday", label: "अवकाश", badgeClass: "bg-rose-500/15 text-rose-600 border-rose-500/30", borderClass: "border-l-rose-600" };
  }
  return { key: "general", label: "सामान्य", badgeClass: "bg-sky-500/15 text-sky-600 border-sky-500/30", borderClass: "border-l-sky-600" };
}

function renderHomepagePinnedNotices() {
  const container = document.getElementById("homePinnedNoticesGrid");
  if (!container) return;
  container.innerHTML = "";

  const published = noticeList.filter((n) => n.Is_Published !== false && n.Is_Published !== "FALSE");
  const sorted = [...published].sort((a, b) => Number(a.Display_Order || 99) - Number(b.Display_Order || 99));
  const topThree = sorted.slice(0, 3);

  topThree.forEach((item) => {
    const meta = getNoticeCategoryMeta(item.Notice_Category);
    const article = document.createElement("article");
    article.className = "tilt-card t-surface border border-t-4 border-t-saffron-500 rounded-2xl p-5 space-y-2 flex flex-col justify-between";
    article.innerHTML = `
      <div class="space-y-2">
        <div class="flex items-center justify-between gap-2">
          <span class="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded border ${meta.badgeClass}">${meta.label}</span>
          <span class="t-text-muted text-[11px] font-bold">${item.Display_Date || item.Publish_Date || ""}</span>
        </div>
        <h3 class="font-extrabold text-base leading-snug">${item.Notice_Title}</h3>
        <p class="t-text-sec text-xs sm:text-sm leading-relaxed line-clamp-3">${item.Notice_Description}</p>
      </div>
      <div class="pt-2">
        <button type="button" onclick="navigateTo('notice')" class="text-xs font-extrabold text-saffron-500 hover:underline">पूरा विवरण पढ़ें →</button>
      </div>
    `;
    container.appendChild(article);
  });
}

function renderNoticesGrid(highlightId = "") {
  const container = document.getElementById("noticesGridContainer");
  const emptyMsg = document.getElementById("noticeEmptyMsg");
  if (!container) return;

  const query = (document.getElementById("noticeSearchInput")?.value || "").trim().toLowerCase();
  container.innerHTML = "";

  const published = noticeList.filter((n) => n.Is_Published !== false && n.Is_Published !== "FALSE");
  const sorted = [...published].sort((a, b) => {
    if (Boolean(b.Is_Important) !== Boolean(a.Is_Important)) return b.Is_Important ? 1 : -1;
    return Number(a.Display_Order || 99) - Number(b.Display_Order || 99);
  });

  const filtered = sorted.filter((n) => {
    const meta = getNoticeCategoryMeta(n.Notice_Category);
    const catMatch = activeNoticeCategory === "all" || meta.key === activeNoticeCategory;
    const textMatch = !query ||
      String(n.Notice_Title || "").toLowerCase().includes(query) ||
      String(n.Notice_Description || "").toLowerCase().includes(query) ||
      String(n.Display_Date || n.Publish_Date || "").toLowerCase().includes(query);
    return catMatch && textMatch;
  });

  if (filtered.length === 0) {
    if (emptyMsg) emptyMsg.classList.remove("hidden");
    return;
  }
  if (emptyMsg) emptyMsg.classList.add("hidden");

  filtered.forEach((item) => {
    const meta = getNoticeCategoryMeta(item.Notice_Category);
    const card = document.createElement("article");
    card.id = `card-${item.Notice_ID}`;
    card.className = `t-surface border border-l-4 ${meta.borderClass} rounded-2xl p-5 flex flex-col justify-between gap-4`;

    const shareUrl = `${window.location.origin}${window.location.pathname}#notice?n=${encodeURIComponent(item.Notice_ID)}`;
    const waPayload = `📌 *${item.Notice_Title}*
🗓️ _${item.Display_Date || item.Publish_Date}_

${item.Notice_Description}

🔗 *सीधा लिंक:* ${shareUrl}`;
    const waHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(waPayload)}`;

    card.innerHTML = `
      <div class="space-y-2.5">
        <div class="flex items-start justify-between gap-2">
          <h3 class="font-extrabold text-sm sm:text-base leading-snug">${item.Notice_Title}</h3>
          <span class="px-2 py-0.5 rounded border text-[10px] font-extrabold shrink-0 ${meta.badgeClass}">${meta.label}</span>
        </div>
        <div class="t-text-muted text-[11px] font-bold">दिनांक: ${item.Display_Date || item.Publish_Date || "2026"}</div>
        <p class="t-text-sec text-xs leading-relaxed whitespace-pre-line font-medium">${item.Notice_Description}</p>
      </div>
      <div class="pt-3 border-t t-border flex flex-wrap items-center justify-between gap-2">
        ${item.Attachment_URL ? `<a href="${item.Attachment_URL}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-saffron-500 text-white text-xs font-extrabold transition">${item.Action_Label || "दस्तावेज़ खोलें"}</a>` : "<span></span>"}
        <a href="${waHref}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 transition ml-auto">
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

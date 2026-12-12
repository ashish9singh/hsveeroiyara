/**
 * ============================================================================
 * Photo Gallery & Lightbox Module (js/gallery.js)
 * ============================================================================
 * Syncs with Google Sheets "Gallery" tab (or local Express gallery store) and
 * provides category filtering + accessible Lightbox modal.
 */
let galleryList = typeof DEFAULT_GALLERY !== "undefined" ? [...DEFAULT_GALLERY] : [];
let activeGalleryCategory = "ALL";

function getGalleryCategoryMeta(catRaw) {
  const key = String(catRaw || "Campus").trim().toLowerCase();
  if (key.includes("ncc")) {
    return { label: "एनसीसी (NCC)", badgeCls: "bg-emerald-500/15 text-emerald-700", icon: "ph-medal-military", grad: "from-emerald-800 via-teal-900 to-navy-900" };
  }
  if (key.includes("smart") || key.includes("lab") || key.includes("ai")) {
    return { label: "स्मार्ट क्लास / लैब", badgeCls: "bg-sky-500/15 text-sky-700", icon: "ph-cpu", grad: "from-sky-800 via-blue-900 to-navy-900" };
  }
  if (key.includes("event") || key.includes("program") || key.includes("cultural")) {
    return { label: "कार्यक्रम (Events)", badgeCls: "bg-purple-500/15 text-purple-700", icon: "ph-confetti", grad: "from-purple-800 via-indigo-900 to-navy-900" };
  }
  return { label: "परिसर (Campus)", badgeCls: "bg-saffron-500/15 text-saffron-600", icon: "ph-buildings", grad: "from-navy-900 via-slate-800 to-saffron-600" };
}

function filterGallery(category, btnEl) {
  activeGalleryCategory = category || "ALL";
  document.querySelectorAll(".gal-fbtn").forEach((b) => {
    b.className = "gal-fbtn t-subtle border px-3.5 py-1.5 rounded-full text-xs font-extrabold transition";
  });
  if (btnEl) {
    btnEl.className = "gal-fbtn px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-saffron-500 text-white shadow-sm transition";
  }
  renderGalleryGrid();
}

function renderGalleryGrid() {
  const grid = document.getElementById("galleryGridContainer");
  const emptyEl = document.getElementById("galleryEmptyMsg");
  if (!grid) return;

  const activeItems = (Array.isArray(galleryList) ? galleryList : [])
    .filter((item) => isTruthyFlag(item.Is_Active, true))
    .sort((a, b) => Number(a.Display_Order || 999) - Number(b.Display_Order || 999));

  const filtered = activeItems.filter((item) => {
    if (activeGalleryCategory === "ALL") return true;
    return String(item.Category || "Campus").trim().toLowerCase() === activeGalleryCategory.toLowerCase();
  });

  grid.innerHTML = "";
  if (filtered.length === 0) {
    if (emptyEl) emptyEl.classList.remove("hidden");
    return;
  }
  if (emptyEl) emptyEl.classList.add("hidden");

  filtered.forEach((item) => {
    const meta = getGalleryCategoryMeta(item.Category);
    const imgHref = safeUrl(item.Image_URL, "");

    const card = document.createElement("article");
    card.className = "tilt-card t-surface border rounded-2xl overflow-hidden flex flex-col justify-between hover:border-saffron-500 transition cursor-pointer group";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.addEventListener("click", () => openGalleryLightbox(item.Image_ID));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openGalleryLightbox(item.Image_ID);
      }
    });

    const mediaHtml = imgHref
      ? `<div class="relative h-48 overflow-hidden bg-slate-900">
           <img src="${escapeHtml(imgHref)}" alt="${escapeHtml(item.Title || "विद्यालय झलक")}" referrerpolicy="no-referrer" loading="lazy" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
           <span class="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/60 text-white backdrop-blur-sm text-[10px] font-extrabold">${escapeHtml(meta.label)}</span>
         </div>`
      : `<div class="relative h-48 bg-gradient-to-br ${meta.grad} flex flex-col items-center justify-center text-white p-5 text-center">
           <i class="ph ${meta.icon} text-5xl text-gold-400/90 mb-2 group-hover:scale-110 transition-transform"></i>
           <span class="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold tracking-wide">${escapeHtml(meta.label)}</span>
           <span class="text-[10px] text-white/75 mt-2 font-semibold">एडमिन डैशबोर्ड से फ़ोटो लिंक जोड़ें</span>
         </div>`;

    card.innerHTML = `
      ${mediaHtml}
      <div class="p-4 space-y-1.5 flex-1 flex flex-col justify-between">
        <div class="space-y-1">
          <h3 class="font-black text-sm sm:text-base leading-snug">${escapeHtml(item.Title || "विद्यालय गतिविधि")}</h3>
          <p class="t-text-sec text-xs leading-relaxed font-medium">${escapeHtml(item.Description || "")}</p>
        </div>
        <div class="pt-2.5 mt-2 border-t t-border flex items-center justify-between text-[11px] font-extrabold text-saffron-500">
          <span>विस्तार से देखें</span>
          <i class="ph ph-magnifying-glass-plus text-sm"></i>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });
}

function openGalleryLightbox(imageId) {
  const modal = document.getElementById("galleryLightboxModal");
  if (!modal) return;
  const item = (galleryList || []).find((g) => String(g.Image_ID) === String(imageId));
  if (!item) return;

  const meta = getGalleryCategoryMeta(item.Category);
  const imgHref = safeUrl(item.Image_URL, "");

  const mediaWrap = document.getElementById("galLightboxMedia");
  if (mediaWrap) {
    if (imgHref) {
      mediaWrap.innerHTML = `<img src="${escapeHtml(imgHref)}" alt="${escapeHtml(item.Title || "")}" referrerpolicy="no-referrer" class="w-full max-h-[60vh] object-contain bg-slate-950 rounded-2xl" />`;
    } else {
      mediaWrap.innerHTML = `
        <div class="h-56 sm:h-64 rounded-2xl bg-gradient-to-br ${meta.grad} flex flex-col items-center justify-center text-white p-6 text-center">
          <i class="ph ${meta.icon} text-6xl text-gold-400 mb-3"></i>
          <div class="text-sm font-black">${escapeHtml(item.Title || "")}</div>
          <div class="text-xs text-white/75 mt-1">इस प्रविष्टि के लिए फोटो URL अभी अपलोड नहीं किया गया है</div>
        </div>
      `;
    }
  }

  const catEl = document.getElementById("galLightboxCat");
  const titleEl = document.getElementById("galLightboxTitle");
  const descEl = document.getElementById("galLightboxDesc");
  if (catEl) catEl.textContent = meta.label;
  if (titleEl) titleEl.textContent = item.Title || "";
  if (descEl) descEl.textContent = item.Description || "";

  modal.classList.remove("hidden");
}

function closeGalleryLightbox() {
  const modal = document.getElementById("galleryLightboxModal");
  if (modal) modal.classList.add("hidden");
}

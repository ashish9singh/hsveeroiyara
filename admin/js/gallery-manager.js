/**
 * ============================================================================
 * Photo Gallery Management Module (admin/js/gallery-manager.js)
 * ============================================================================
 * Full Add, Edit, Delete & Thumbnail Preview for the Google Sheets Gallery tab
 * with authenticated local backend fallback so changes go live immediately.
 */
let adminGalleryCache = [];

function getGalleryAuthHeaders() {
  const session = getStoredAdminSession();
  return {
    "Content-Type": "application/json",
    Authorization: session && session.token ? `Bearer ${session.token}` : ""
  };
}

function renderAdminGalleryTable(items, canWrite, canDelete) {
  adminGalleryCache = Array.isArray(items) ? items : [];
  const tbody = document.getElementById("adminGalleryTbody");
  const countEl = document.getElementById("adminGalleryCount");
  if (countEl) {
    countEl.textContent = `${adminGalleryCache.length} फ़ोटो`;
  }
  if (!tbody) return;

  tbody.innerHTML = "";
  if (adminGalleryCache.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="p-5 text-center t-text-muted">अभी कोई गैलरी प्रविष्टि नहीं है। ऊपर से नई फ़ोटो जोड़ें।</td></tr>';
    return;
  }

  const sorted = [...adminGalleryCache].sort(
    (a, b) => Number(a.Display_Order || 999) - Number(b.Display_Order || 999)
  );

  sorted.forEach((g) => {
    const imgHref = typeof normalizeImageUrl === "function"
      ? normalizeImageUrl(g.Image_URL, "")
      : safeUrl(g.Image_URL, "");
    const thumbHtml = imgHref
      ? `<img src="${escapeHtml(imgHref)}" alt="${escapeHtml(g.Title || "")}" referrerpolicy="no-referrer" class="w-14 h-10 rounded-lg object-cover border t-border" />`
      : `<div class="w-14 h-10 rounded-lg bg-navy-900 text-gold-400 flex items-center justify-center text-lg"><i class="ph ph-image"></i></div>`;

    const tr = document.createElement("tr");
    tr.className = "hover:bg-saffron-500/5";
    tr.innerHTML = `
      <td class="px-3 py-2">${thumbHtml}</td>
      <td class="px-3 py-2">
        <div class="font-extrabold text-xs">${escapeHtml(g.Title || "")}</div>
        <div class="text-[11px] t-text-muted truncate max-w-[260px]">${escapeHtml(g.Description || "")}</div>
      </td>
      <td class="px-3 py-2 text-xs font-bold">${escapeHtml(g.Category || "Campus")}</td>
      <td class="px-3 py-2 text-center font-mono text-xs">${escapeHtml(g.Display_Order ?? "—")}</td>
      <td class="px-3 py-2 text-right space-x-1.5 whitespace-nowrap"></td>
    `;

    const actionCell = tr.lastElementChild;
    if (canWrite) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold";
      editBtn.textContent = "संपादित";
      editBtn.addEventListener("click", () => fillGalleryEdit(g.Image_ID));
      actionCell.appendChild(editBtn);
    }
    if (canDelete) {
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold";
      delBtn.textContent = "हटाएं";
      delBtn.addEventListener("click", () => deleteGalleryRecord(g.Image_ID, g.Title));
      actionCell.appendChild(delBtn);
    }
    if (!canWrite && !canDelete) {
      actionCell.textContent = "—";
    }
    tbody.appendChild(tr);
  });
}

function fillGalleryEdit(imageId) {
  const g = adminGalleryCache.find((item) => String(item.Image_ID) === String(imageId));
  if (!g) return;
  document.getElementById("galEditId").value = g.Image_ID || "";
  document.getElementById("galTitleInput").value = g.Title || "";
  document.getElementById("galCategoryInput").value = g.Category || "Campus";
  document.getElementById("galOrderInput").value = g.Display_Order || "";
  document.getElementById("galUrlInput").value = g.Image_URL || "";
  document.getElementById("galDescInput").value = g.Description || "";
  const heading = document.getElementById("galFormHeading");
  if (heading) heading.textContent = `फ़ोटो प्रविष्टि संपादित करें (${g.Image_ID})`;
  document.getElementById("adminGalleryForm")?.scrollIntoView({ behavior: "smooth", block: "center" });
}

function resetGalleryForm() {
  document.getElementById("adminGalleryForm")?.reset();
  const editEl = document.getElementById("galEditId");
  if (editEl) editEl.value = "";
  const heading = document.getElementById("galFormHeading");
  if (heading) heading.textContent = "नई फ़ोटो गैलरी प्रविष्टि जोड़ें (Photo Gallery)";
}

async function saveGalleryRecord(e) {
  e.preventDefault();
  const btn = document.getElementById("galSubmitBtn");
  clearAdminErrorBanner();
  if (btn) {
    btn.disabled = true;
    btn.textContent = "सहेजा जा रहा है...";
  }

  try {
    const rawImgUrl = document.getElementById("galUrlInput").value.trim();
    const imgUrl = rawImgUrl
      ? (typeof normalizeImageUrl === "function" ? normalizeImageUrl(rawImgUrl, "") : safeUrl(rawImgUrl, ""))
      : "";
    if (rawImgUrl && !imgUrl) {
      throw new Error("कृपया मान्य इमेज URL (https://...) या Google Drive लिंक दर्ज करें या खाली छोड़ें।");
    }

    const record = {
      Image_ID: document.getElementById("galEditId").value.trim(),
      Title: document.getElementById("galTitleInput").value.trim(),
      Description: document.getElementById("galDescInput").value.trim(),
      Image_URL: imgUrl,
      Category: document.getElementById("galCategoryInput").value || "Campus",
      Display_Order: Number(document.getElementById("galOrderInput").value) || (adminGalleryCache.length + 1),
      Is_Active: true
    };

    let syncedToGas = false;
    try {
      await adminApiRequest({ action: "upsertGallery", record });
      syncedToGas = true;
    } catch (gasErr) {
      if (!isUnsupportedActionError(gasErr)) {
        throw gasErr;
      }
    }

    try {
      const resp = await fetch("/api/gallery/upsert", {
        method: "POST",
        headers: getGalleryAuthHeaders(),
        body: JSON.stringify({ record })
      });
      if (!resp.ok && !syncedToGas) {
        const j = await resp.json().catch(() => ({}));
        throw new Error(j.error || "गैलरी प्रविष्टि सहेजने में त्रुटि हुई।");
      }
    } catch (localErr) {
      if (!syncedToGas) {
        throw localErr;
      }
    }

    invalidatePublicCmsCache();
    resetGalleryForm();
    await loadAdminDashboardData();
    showAdminToast("फ़ोटो गैलरी प्रविष्टि सफलतापूर्वक सहेजी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("गैलरी सहेजने में त्रुटि: " + (err.message || err));
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "गैलरी में सहेजें";
    }
  }
}

async function deleteGalleryRecord(imageId, title) {
  if (!imageId) return;
  const confirmed = await showAdminConfirmModal(
    "फ़ोटो गैलरी प्रविष्टि हटाएं?",
    `क्या आप वाकई "${title || imageId}" को गैलरी से हटाना चाहते हैं?`
  );
  if (!confirmed) return;

  clearAdminErrorBanner();
  try {
    let deletedInGas = false;
    try {
      await adminApiRequest({ action: "deleteGallery", imageId });
      deletedInGas = true;
    } catch (gasErr) {
      if (!isUnsupportedActionError(gasErr)) {
        throw gasErr;
      }
    }

    try {
      const resp = await fetch(`/api/gallery/${encodeURIComponent(imageId)}`, {
        method: "DELETE",
        headers: getGalleryAuthHeaders()
      });
      if (!resp.ok && !deletedInGas) {
        const j = await resp.json().catch(() => ({}));
        throw new Error(j.error || "गैलरी प्रविष्टि हटाने में त्रुटि हुई।");
      }
    } catch (localErr) {
      if (!deletedInGas) {
        throw localErr;
      }
    }

    invalidatePublicCmsCache();
    await loadAdminDashboardData();
    showAdminToast("फ़ोटो गैलरी प्रविष्टि हटा दी गई!", "success");
  } catch (err) {
    showAdminErrorBanner("गैलरी हटाने में त्रुटि: " + (err.message || err));
  }
}

async function fetchAdminGalleryFallback() {
  try {
    const resp = await fetch("/api/gallery", { cache: "no-store" });
    if (!resp.ok) return [];
    const json = await resp.json();
    return Array.isArray(json.gallery) ? json.gallery : [];
  } catch (e) {
    return [];
  }
}

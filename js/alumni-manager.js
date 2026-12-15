function renderAdminAlumniTable(alumniList, canApprove) {
  const tbody = document.getElementById("adminAlumniTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (!alumniList || alumniList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center t-text-muted">कोई पूर्ववर्ती छात्र आवेदन नहीं है।</td></tr>';
    return;
  }

  alumniList.forEach((a) => {
    const verified = a.Is_Verified === true || String(a.Is_Verified).toUpperCase() === "TRUE";
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="px-3 py-2 font-extrabold">${a.Alumni_Name}<div class="t-text-muted text-[11px]">पिता: ${a.Father_Name || "—"}</div></td>
      <td class="px-3 py-2 text-xs font-bold">${a.Batch_Year} (${a.Last_Class})</td>
      <td class="px-3 py-2 text-xs">${a.Post_Held} <span class="t-text-muted">[${a.Service_Status}]</span></td>
      <td class="px-3 py-2 text-xs font-mono">${a.Phone || "—"}<div class="text-[10px]">Ref: ${a.School_Record_Ref || "—"}</div></td>
      <td class="px-3 py-2 text-center">
        <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${verified ? "bg-emerald-500/15 text-emerald-600" : "bg-amber-500/15 text-amber-700"}">
          ${verified ? "सत्यापित" : "लंबित"}
        </span>
      </td>
      <td class="px-3 py-2 text-right space-x-1">
        ${canApprove ? `
          <button type="button" onclick="toggleAlumniVerify('${a.Alumni_ID}', ${!verified})" class="px-2.5 py-1 rounded-lg ${verified ? "bg-amber-600" : "bg-emerald-600"} text-white text-xs font-bold">
            ${verified ? "रोकें" : "सत्यापित करें"}
          </button>
          <button type="button" onclick="deleteAlumniRecord('${a.Alumni_ID}')" class="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold">हटाएं</button>
        ` : "—"}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

async function toggleAlumniVerify(alumniId, isVerified) {
  await adminApiRequest({ action: "verifyAlumni", alumniId, isVerified });
  await loadAdminDashboardData();
}

async function deleteAlumniRecord(alumniId) {
  if (!confirm("क्या आप वाकई इस पूर्ववर्ती छात्र अभिलेख को हटाना चाहते हैं?")) return;
  await adminApiRequest({ action: "deleteAlumni", alumniId });
  await loadAdminDashboardData();
}

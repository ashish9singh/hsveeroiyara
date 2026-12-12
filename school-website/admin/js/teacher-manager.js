/**
 * ============================================================================
 * Teacher & Class Teacher Assignment Module (admin/js/teacher-manager.js)
 * ============================================================================
 */
function renderAdminTeachersAndClasses(teachers, assignments, canWrite) {
  const tBody = document.getElementById("adminTeachersTbody");
  if (tBody) {
    tBody.innerHTML = "";
    (teachers || []).forEach((t) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs">${t.Teacher_ID}</td>
        <td class="px-3 py-2 font-extrabold">${t.Teacher_Name}</td>
        <td class="px-3 py-2 text-xs">${t.Designation || "शिक्षक"}</td>
        <td class="px-3 py-2 text-xs">${t.Subject || "—"}</td>
        <td class="px-3 py-2 text-center text-xs">${t.Is_Active === false || t.Is_Active === "FALSE" ? "निष्क्रिय" : "सक्रिय"}</td>
        <td class="px-3 py-2 text-right">
          ${canWrite ? `<button type="button" onclick='fillTeacherEdit(${JSON.stringify(t).replace(/'/g, "&#39;")})' class="px-2.5 py-1 rounded-lg bg-sky-600 text-white text-xs font-bold">संपादित</button>` : "—"}
        </td>
      `;
      tBody.appendChild(tr);
    });
  }

  const ctBody = document.getElementById("adminClassTeachersTbody");
  if (ctBody) {
    ctBody.innerHTML = "";
    (assignments || []).forEach((a) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="px-3 py-2 font-mono text-xs">${a.Assignment_ID}</td>
        <td class="px-3 py-2 font-bold">${a.Class} - ${a.Section} (${a.Stream || "General"})</td>
        <td class="px-3 py-2 font-extrabold text-saffron-600">${a.Class_Teacher_Name}</td>
        <td class="px-3 py-2 text-xs">${a.Academic_Year || "2026-27"}</td>
        <td class="px-3 py-2 text-right">
          ${canWrite ? `<button type="button" onclick='fillClassTeacherEdit(${JSON.stringify(a).replace(/'/g, "&#39;")})' class="px-2.5 py-1 rounded-lg bg-amber-600 text-white text-xs font-bold">बदलें</button>` : "—"}
        </td>
      `;
      ctBody.appendChild(tr);
    });
  }
}

function fillTeacherEdit(t) {
  document.getElementById("teacherEditId").value = t.Teacher_ID || "";
  document.getElementById("teacherNameInput").value = t.Teacher_Name || "";
  document.getElementById("teacherDesigInput").value = t.Designation || "";
  document.getElementById("teacherSubjectInput").value = t.Subject || "";
  document.getElementById("teacherQualInput").value = t.Qualification || "";
  document.getElementById("teacherPhotoInput").value = t.Photo_URL || "";
  document.getElementById("teacherActiveInput").checked = t.Is_Active !== false && t.Is_Active !== "FALSE";
}

async function saveTeacherRecord(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "upsertTeacher",
    record: {
      Teacher_ID: document.getElementById("teacherEditId").value.trim(),
      Teacher_Name: document.getElementById("teacherNameInput").value.trim(),
      Designation: document.getElementById("teacherDesigInput").value.trim(),
      Subject: document.getElementById("teacherSubjectInput").value.trim(),
      Qualification: document.getElementById("teacherQualInput").value.trim(),
      Photo_URL: document.getElementById("teacherPhotoInput").value.trim(),
      Is_Active: document.getElementById("teacherActiveInput").checked
    }
  });
  document.getElementById("adminTeacherForm")?.reset();
  document.getElementById("teacherEditId").value = "";
  await loadAdminDashboardData();
}

function fillClassTeacherEdit(a) {
  document.getElementById("ctEditId").value = a.Assignment_ID || "";
  document.getElementById("ctClassInput").value = a.Class || "IX";
  document.getElementById("ctSectionInput").value = a.Section || "";
  document.getElementById("ctStreamInput").value = a.Stream || "General";
  document.getElementById("ctTeacherNameInput").value = a.Class_Teacher_Name || "";
  document.getElementById("ctYearInput").value = a.Academic_Year || "2026-27";
}

async function saveClassTeacherAssignment(e) {
  e.preventDefault();
  await adminApiRequest({
    action: "upsertClassTeacher",
    record: {
      Assignment_ID: document.getElementById("ctEditId").value.trim(),
      Class: document.getElementById("ctClassInput").value,
      Section: document.getElementById("ctSectionInput").value.trim(),
      Stream: document.getElementById("ctStreamInput").value,
      Class_Teacher_Name: document.getElementById("ctTeacherNameInput").value.trim(),
      Academic_Year: document.getElementById("ctYearInput").value.trim() || "2026-27",
      Is_Active: true
    }
  });
  document.getElementById("adminClassTeacherForm")?.reset();
  document.getElementById("ctEditId").value = "";
  await loadAdminDashboardData();
}

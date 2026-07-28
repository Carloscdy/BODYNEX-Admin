/* reports.js — Health Reports */
App.register("reports", loadReports);
let allReports = [];

async function loadReports() {
    const tbody = document.getElementById("reportsBody");
    try {
        const { data } = await api("/api/admin/reports");
        allReports = data || [];
        filterReports();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-row">Could not load reports.</td></tr>';
    }
}

function renderReports(list) {
    const tbody = document.getElementById("reportsBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-row">No users match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((r) => `
        <tr>
            <td>${userCell(r.userName, r.userEmail)}</td>
            <td><span class="pill ${r.profileComplete ? "on" : "off"}">${r.profileComplete ? "Complete" : "Incomplete"}</span></td>
            <td>${fmtNum(r.recordCount)}</td>
            <td>${fmtDate(r.lastActivity)}</td>
            <td>${fmtDate(r.joinedAt)}</td>
            <td style="text-align:right"><button class="btn-mini" data-id="${r.userId}">View report</button></td>
        </tr>`).join("");
    tbody.querySelectorAll(".btn-mini").forEach((b) =>
        b.addEventListener("click", () => openReport(b.dataset.id)));
}

async function openReport(id) {
    openModal(modalShell("Health Report", "Generating…", '<div class="loading-row">Building report…</div>'));
    try {
        const { data, message } = await api(`/api/admin/reports/${id}`);
        if (!data) {
            openModal(modalShell("Health Report", "", `<div class="loading-row">${escapeHtml(message || "Report unavailable.")}</div>`));
            return;
        }
        openModal(modalShell(data.fullName || "Health Report", `Generated ${fmtDateTime(data.generatedAt)}`, reportBody(data)));
    } catch (e) {
        openModal(modalShell("Health Report", "", '<div class="loading-row">Could not load report.</div>'));
    }
}

function reportBody(d) {
    const lvl = String(d.riskLevel || "").toLowerCase();
    const lvlClass = lvl === "high" ? "high" : (lvl === "moderate" ? "moderate" : "good");
    const sleepHrs = d.sleepMinutes != null ? (d.sleepMinutes / 60).toFixed(1) + "h" : "—";
    const vital = (k, v, status) => `
        <div class="kv">
            <div class="k">${escapeHtml(k)}</div>
            <div class="v">${escapeHtml(v == null || v === "" ? "—" : v)}${status ? ` <span class="pill ${statusClass(status)}" style="margin-left:6px">${escapeHtml(status)}</span>` : ""}</div>
        </div>`;
    const factors = (d.factors || []).map((f) => `
        <div class="factor">
            <div class="fname">${escapeHtml(f.name)}</div>
            <div style="flex:1">
                <span class="pill ${statusClass(f.status)}">${escapeHtml(f.status || "—")}</span>
                ${f.recommendation ? `<div class="frec">${escapeHtml(f.recommendation)}</div>` : ""}
            </div>
        </div>`).join("");
    const recs = (d.recommendations || []).length
        ? `<ul class="rec-list">${d.recommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : "";
    return `
        <div class="mini-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:18px">
            <div class="mini"><div class="k">Risk Score</div><div class="v ${lvlClass === "good" ? "green" : (lvlClass === "moderate" ? "amber" : "red")}">${fmtNum(d.riskScore)}</div></div>
            <div class="mini"><div class="k">Risk Level</div><div class="v"><span class="pill ${lvlClass}">${escapeHtml(d.headline || d.riskLevel || "—")}</span></div></div>
        </div>
        ${d.summary ? `<p style="font-size:13.5px;color:#46505E;line-height:1.65;margin-bottom:16px">${escapeHtml(d.summary)}</p>` : ""}
        <div class="kv-card" style="margin:0 0 18px;padding:4px 18px">
            ${vital("Age", d.age)}
            ${vital("Gender", d.gender)}
            ${vital("BMI", d.bmiValue != null ? d.bmiValue : null, d.bmiCategory)}
            ${vital("Blood Pressure", d.bloodPressure, d.bloodPressureStatus)}
            ${vital("Blood Sugar", d.bloodSugar, d.bloodSugarStatus)}
            ${vital("Sleep", sleepHrs, d.sleepQuality)}
        </div>
        ${factors ? `<h3 style="font-size:15px;margin:0 0 6px">Contributing Factors</h3>${factors}` : ""}
        ${recs ? `<h3 style="font-size:15px;margin:18px 0 4px">Recommendations</h3>${recs}` : ""}
    `;
}

document.getElementById("reportSearch").addEventListener("input", debounce(filterReports));
function filterReports() {
    const q = document.getElementById("reportSearch").value.trim().toLowerCase();
    const list = !q ? allReports : allReports.filter((r) =>
        (r.userName || "").toLowerCase().includes(q) ||
        (r.userEmail || "").toLowerCase().includes(q));
    renderReports(list);
}
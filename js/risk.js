/* risk.js — Risk Predictions */
App.register("risk", loadRisk);
let allRisk = [];

async function loadRisk() {
    const tbody = document.getElementById("riskBody");
    try {
        const { data } = await api("/api/admin/risk-predictions");
        allRisk = data || [];
        const count = (lvl) => allRisk.filter((r) => r.riskLevel === lvl).length;
        document.getElementById("kHigh").textContent = fmtNum(count("HIGH"));
        document.getElementById("kMod").textContent = fmtNum(count("MODERATE"));
        document.getElementById("kLow").textContent = fmtNum(count("LOW"));
        document.getElementById("kNoData").textContent = fmtNum(allRisk.filter((r) => !r.hasAnyData).length);
        filterRisk();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">Could not calculate risk.</td></tr>';
    }
}

function levelKey(level) {
    const s = String(level || "").toUpperCase();
    if (s === "HIGH") return "high";
    if (s === "MODERATE") return "mod";
    return "low";
}

function renderRisk(list) {
    const tbody = document.getElementById("riskBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">No users match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((r) => {
        const key = levelKey(r.riskLevel);
        const pillClass = key === "high" ? "high" : (key === "mod" ? "moderate" : "good");
        const score = r.riskScore || 0;
        return `<tr>
            <td>${userCell(r.userName, r.userEmail)}</td>
            <td>
                <div class="score-cell">
                    <span class="score-num">${score}</span>
                    <span class="score-track"><span class="score-fill ${key}" style="width:${Math.min(score, 100)}%"></span></span>
                </div>
            </td>
            <td><span class="pill ${pillClass}">${escapeHtml(r.headline || r.riskLevel || "—")}</span></td>
            <td>${r.hasAnyData ? escapeHtml(r.topFactor || "—") : '<span style="color:var(--muted)">No data yet</span>'}</td>
            <td style="text-align:right"><button class="btn-mini" data-id="${r.userId}">Details</button></td>
        </tr>`;
    }).join("");
    tbody.querySelectorAll(".btn-mini").forEach((b) =>
        b.addEventListener("click", () => openRisk(b.dataset.id)));
}

async function openRisk(id) {
    openModal(modalShell("Risk Breakdown", "Loading…", '<div class="loading-row">Calculating…</div>'));
    try {
        const { data, message } = await api(`/api/admin/risk-predictions/${id}`);
        if (!data) {
            openModal(modalShell("Risk Breakdown", "", `<div class="loading-row">${escapeHtml(message || "Unavailable.")}</div>`));
            return;
        }
        const lvl = levelKey(data.riskLevel);
        const pillClass = lvl === "high" ? "high" : (lvl === "mod" ? "moderate" : "good");
        const factors = (data.factors || []).map((f) => `
            <div class="factor">
                <div class="fname">${escapeHtml(f.name)}</div>
                <div style="flex:1">
                    <span class="pill ${statusClass(f.status)}">${escapeHtml(f.status || "—")}</span>
                    <span style="color:var(--muted);font-size:12.5px;margin-left:8px">score ${fmtNum(f.score)}</span>
                    ${f.recommendation ? `<div class="frec">${escapeHtml(f.recommendation)}</div>` : ""}
                </div>
            </div>`).join("");
        const recs = (data.recommendations || []).length
            ? `<h3 style="font-size:15px;margin:18px 0 4px">Recommendations</h3>
               <ul class="rec-list">${data.recommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>` : "";
        openModal(modalShell(data.headline || "Risk Breakdown", data.summary || "", `
            <div class="mini-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:18px">
                <div class="mini"><div class="k">Risk Score</div><div class="v ${pillClass === "good" ? "green" : (pillClass === "moderate" ? "amber" : "red")}">${fmtNum(data.riskScore)}</div></div>
                <div class="mini"><div class="k">Level</div><div class="v"><span class="pill ${pillClass}">${escapeHtml(data.riskLevel || "—")}</span></div></div>
            </div>
            ${factors ? `<h3 style="font-size:15px;margin:0 0 6px">Factors</h3>${factors}` : ""}
            ${recs}
        `));
    } catch (e) {
        openModal(modalShell("Risk Breakdown", "", '<div class="loading-row">Could not load breakdown.</div>'));
    }
}

const _kLevel = document.getElementById("riskLevelFilter");
const _kSearch = document.getElementById("riskSearch");
_kLevel.addEventListener("change", filterRisk);
_kSearch.addEventListener("input", debounce(filterRisk));
function filterRisk() {
    const level = _kLevel.value;
    const q = _kSearch.value.trim().toLowerCase();
    let list = allRisk;
    if (level) list = list.filter((r) => r.riskLevel === level);
    if (q) list = list.filter((r) =>
        (r.userName || "").toLowerCase().includes(q) ||
        (r.userEmail || "").toLowerCase().includes(q));
    renderRisk(list);
}
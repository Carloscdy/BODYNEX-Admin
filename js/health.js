/* health.js — Health Data */
App.register("health", loadHealth);
let allHealth = [];

async function loadHealth() { loadHealthStats(); loadHealthRecords(); }

async function loadHealthStats() {
    try {
        const { data } = await api("/api/admin/health-stats");
        if (!data) return;
        document.getElementById("hAvgBmi").textContent = fmt1(data.averageBmi);
        document.getElementById("hAbnormalBp").textContent = fmtNum(data.abnormalBpCount);
        document.getElementById("hAvgSleep").textContent = data.averageSleepHours == null ? "—" : fmt1(data.averageSleepHours) + "h";
        document.getElementById("hTotalSteps").textContent = fmtNum(data.totalStepsAllUsers);

        mountChart("bmiChart", {
            type: "doughnut",
            data: { labels: ["Underweight", "Normal", "Overweight", "Obese"], datasets: [{
                data: [data.underweightCount || 0, data.normalCount || 0, data.overweightCount || 0, data.obeseCount || 0],
                backgroundColor: [PALETTE.blue, PALETTE.green, PALETTE.amber, PALETTE.red], borderWidth: 0,
            }]},
            options: { ...NO_LEGEND, cutout: "62%" },
        });

        mountChart("recordTypeChart", {
            type: "bar",
            data: { labels: ["BMI", "Blood Pressure", "Sleep", "Walking"], datasets: [{
                data: [data.totalBmiRecords || 0, data.totalBpRecords || 0, data.totalSleepRecords || 0, data.totalWalkingSessions || 0],
                backgroundColor: [PALETTE.blue, PALETTE.red, PALETTE.purple, PALETTE.green], borderRadius: 8, maxBarThickness: 54,
            }]},
            options: { ...NO_LEGEND, scales: {
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: PALETTE.grid } },
                x: { grid: { display: false } },
            }},
        });
    } catch (e) { console.error("health-stats", e); }
}

async function loadHealthRecords() {
    const tbody = document.getElementById("healthBody");
    try {
        const { data } = await api("/api/admin/health-records");
        allHealth = data || [];
        filterHealth();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">Could not load records.</td></tr>';
    }
}

function renderHealth(list) {
    const tbody = document.getElementById("healthBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">No records match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((r) => {
        const sc = statusClass(r.status);
        return `<tr>
            <td>${userCell(r.userName, r.userEmail)}</td>
            <td>${typePill(r.recordType)}</td>
            <td>${escapeHtml(r.value || "—")}</td>
            <td>${r.status ? `<span class="pill ${sc}">${escapeHtml(r.status)}</span>` : "—"}</td>
            <td>${fmtDate(r.recordedAt)}</td>
        </tr>`;
    }).join("");
}

const _hType = document.getElementById("healthTypeFilter");
const _hSearch = document.getElementById("healthSearch");
_hType.addEventListener("change", filterHealth);
_hSearch.addEventListener("input", debounce(filterHealth));
function filterHealth() {
    const type = _hType.value;
    const q = _hSearch.value.trim().toLowerCase();
    let list = allHealth;
    if (type) list = list.filter((r) => r.recordType === type);
    if (q) list = list.filter((r) =>
        (r.userName || "").toLowerCase().includes(q) ||
        (r.userEmail || "").toLowerCase().includes(q));
    renderHealth(list);
}
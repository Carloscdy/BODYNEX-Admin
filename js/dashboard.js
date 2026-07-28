/* ============================================================
   dashboard.js — Overview + Users
   ============================================================ */

App.register("dashboard", loadDashboard);

async function loadDashboard() {
    try {
        const { data } = await api("/api/admin/stats");
        if (!data) return;
        document.getElementById("statUsers").textContent   = fmtNum(data.totalUsers ?? 0);
        document.getElementById("statReports").textContent = fmtNum(data.totalReports ?? 0);
        document.getElementById("statAlerts").textContent  = fmtNum(data.alertsSent ?? 0);
        document.getElementById("statRisk").textContent    = fmtNum(data.highRiskUsers ?? 0);
        renderGrowth(data.userGrowth || []);
        renderDistribution(data.healthDistribution || { high: 0, medium: 0, low: 0 });
        renderActivity(data.recentActivity || []);
    } catch (e) { console.error("dashboard", e); }
}

function renderGrowth(points) {
    const labels = points.map((p) => monthLabel(p.month));
    const values = points.map((p) => p.count);
    mountChart("growthChart", {
        type: "line",
        data: {
            labels,
            datasets: [{
                data: values,
                borderColor: PALETTE.greenSoft,
                backgroundColor: "rgba(67,160,71,.14)",
                fill: true,
                tension: 0.5,
                cubicInterpolationMode: "monotone",
                borderWidth: 3,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: "#fff",
                pointBorderColor: PALETTE.greenSoft,
                pointBorderWidth: 2,
            }],
        },
        options: {
            ...NO_LEGEND,
            scales: {
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: PALETTE.grid } },
                x: { grid: { display: false } },
            },
        },
    });
}

function renderDistribution(d) {
    const total = (d.high || 0) + (d.medium || 0) + (d.low || 0);
    mountChart("distChart", {
        type: "doughnut",
        data: {
            labels: ["High", "Medium", "Low"],
            datasets: [{
                data: total ? [d.high, d.medium, d.low] : [1, 1, 1],
                backgroundColor: total
                    ? [PALETTE.green, PALETTE.amber, PALETTE.red]
                    : ["#E6EBEA", "#EEF2F1", "#F4F7F6"],
                borderWidth: 0,
            }],
        },
        options: {
            responsive: true, maintainAspectRatio: false, cutout: "66%",
            plugins: { legend: { display: false }, tooltip: { enabled: total > 0 } },
        },
    });
}

const ACT_ICONS = {
    USER:   { bg: "#E8F0FE", color: "#2F6FED", path: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
    REPORT: { bg: "#E7F4E9", color: "#2E7D32", path: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5"/>' },
    ALERT:  { bg: "#FCF1DF", color: "#C77700", path: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>' },
    RISK:   { bg: "#FCE9EA", color: "#E5484D", path: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z"/><path d="M12 8v4M12 16h.01"/>' },
};

function renderActivity(items) {
    const wrap = document.getElementById("activityList");
    if (!items.length) {
        wrap.innerHTML = '<div class="loading-row">No recent activity yet. It appears as users register and reports are generated.</div>';
        return;
    }
    const combined = [];
    const seen = new Map();
    items.forEach((it) => {
        if (it.type === "ALERT") {
            const minute = (it.timestamp || "").slice(0, 16);
            const key = `${it.title}|${minute}`;
            if (seen.has(key)) { seen.get(key).count += 1; return; }
            const row = { ...it, count: 1 };
            seen.set(key, row);
            combined.push(row);
        } else {
            combined.push({ ...it, count: 1 });
        }
    });
    wrap.innerHTML = combined.map((it) => {
        const ic = ACT_ICONS[it.type] || ACT_ICONS.USER;
        const title = it.count > 1 ? `${it.title} · sent to ${it.count} users` : it.title;
        return `<div class="act-item">
            <div class="act-ic" style="background:${ic.bg};color:${ic.color}">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic.path}</svg>
            </div>
            <div class="act-body">
                <div class="t">${escapeHtml(title)}</div>
                <div class="d">${escapeHtml(timeAgo(it.timestamp))}</div>
            </div>
        </div>`;
    }).join("");
}

/* ---- Users ---- */
App.register("users", loadUsers);

let allUsers = [];

async function loadUsers() {
    const tbody = document.getElementById("usersBody");
    try {
        const { data } = await api("/api/admin/users");
        allUsers = data || [];
        filterUsers();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading-row">Could not load users.</td></tr>';
    }
}

function renderUsers(list) {
    const tbody = document.getElementById("usersBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="4" class="loading-row">No users match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((u) => {
        const blocked = u.status === "BLOCKED";
        return `<tr>
            <td>${userCell(u.fullName, u.email)}</td>
            <td><span class="badge ${blocked ? "blocked" : "active"}"><span class="pip"></span>${blocked ? "Blocked" : "Active"}</span></td>
            <td>${fmtDate(u.createdAt)}</td>
            <td style="text-align:right">
                <button class="btn-mini ${blocked ? "" : "danger"}" data-id="${u.id}">${blocked ? "Activate" : "Block"}</button>
            </td>
        </tr>`;
    }).join("");
    tbody.querySelectorAll(".btn-mini").forEach((b) =>
        b.addEventListener("click", () => toggleStatus(b.dataset.id)));
}

async function toggleStatus(id) {
    try {
        const { data } = await api(`/api/admin/users/${id}/status`, { method: "PATCH" });
        if (data) allUsers = allUsers.map((u) => (u.id == data.id ? data : u));
        filterUsers();

        // refresh the Settings numbers in the background so they're already current
        if (typeof loadSettings === "function") loadSettings();
    } catch (e) { console.error(e); }
}

document.getElementById("userSearch").addEventListener("input", debounce(filterUsers));
function filterUsers() {
    const q = document.getElementById("userSearch").value.trim().toLowerCase();
    const list = !q ? allUsers : allUsers.filter((u) =>
        (u.fullName || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q));
    renderUsers(list);
}
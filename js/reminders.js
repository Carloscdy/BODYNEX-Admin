/* reminders.js — Reminders */
App.register("reminders", loadReminders);
let allReminders = [];

async function loadReminders() { loadReminderStats(); loadReminderList(); }

async function loadReminderStats() {
    try {
        const { data } = await api("/api/admin/reminder-stats");
        if (!data) return;
        document.getElementById("rTotal").textContent = fmtNum(data.totalReminders);
        document.getElementById("rActive").textContent = fmtNum(data.activeReminders);
        document.getElementById("rInactive").textContent = fmtNum(data.inactiveReminders);
        document.getElementById("rUsers").textContent = fmtNum(data.usersWithReminders);

        const byType = data.byType || {};
        const labels = Object.keys(byType);
        const values = labels.map((k) => byType[k]);
        const colors = [PALETTE.blue, PALETTE.green, PALETTE.amber, PALETTE.purple, PALETTE.red];

        mountChart("reminderTypeChart", {
            type: "bar",
            data: { labels: labels.map(prettyType), datasets: [{
                data: values, backgroundColor: labels.map((_, i) => colors[i % colors.length]),
                borderRadius: 8, maxBarThickness: 46,
            }]},
            options: { ...NO_LEGEND, scales: {
                y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: PALETTE.grid } },
                x: { grid: { display: false } },
            }},
        });

        mountChart("reminderStateChart", {
            type: "doughnut",
            data: { labels: ["Active", "Inactive"], datasets: [{
                data: [data.activeReminders || 0, data.inactiveReminders || 0],
                backgroundColor: [PALETTE.green, "#C7D0CE"], borderWidth: 0,
            }]},
            options: { ...NO_LEGEND, cutout: "64%" },
        });

        const sel = document.getElementById("reminderTypeFilter");
        sel.innerHTML = '<option value="">All types</option>' +
            labels.map((k) => `<option value="${escapeHtml(k)}">${escapeHtml(prettyType(k))}</option>`).join("");
    } catch (e) { console.error("reminder-stats", e); }
}

async function loadReminderList() {
    const tbody = document.getElementById("remindersBody");
    try {
        const { data } = await api("/api/admin/reminders");
        allReminders = data || [];
        filterReminders();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">Could not load reminders.</td></tr>';
    }
}

function prettyType(t) {
    return String(t || "").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function renderReminders(list) {
    const tbody = document.getElementById("remindersBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading-row">No reminders match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((r) => `
        <tr>
            <td>${userCell(r.userName, r.userEmail)}</td>
            <td>${escapeHtml(prettyType(r.type))}</td>
            <td>${escapeHtml(r.title || "—")}</td>
            <td>${escapeHtml(r.timing || "—")}</td>
            <td><span class="pill ${r.enabled ? "on" : "off"}">${r.enabled ? "Active" : "Inactive"}</span></td>
        </tr>`).join("");
}

const _rType = document.getElementById("reminderTypeFilter");
const _rSearch = document.getElementById("reminderSearch");
_rType.addEventListener("change", filterReminders);
_rSearch.addEventListener("input", debounce(filterReminders));
function filterReminders() {
    const type = _rType.value;
    const q = _rSearch.value.trim().toLowerCase();
    let list = allReminders;
    if (type) list = list.filter((r) => r.type === type);
    if (q) list = list.filter((r) =>
        (r.userName || "").toLowerCase().includes(q) ||
        (r.userEmail || "").toLowerCase().includes(q));
    renderReminders(list);
}
/* settings.js — System Settings */
App.register("settings", loadSettings);

const TABLE_LABELS = {
    users: "Users", healthProfiles: "Health Profiles", bmiRecords: "BMI Records",
    bloodPressureRecords: "Blood Pressure Records", sleepRecords: "Sleep Records",
    walkingSessions: "Walking Sessions", reminders: "Reminders", notifications: "Notifications",
};

async function loadSettings() {
    document.getElementById("sMe").textContent = localStorage.getItem("bodynex_name") || "Admin";
    const wrap = document.getElementById("tableCounts");
    try {
        const { data } = await api("/api/admin/system-overview");
        if (!data) return;
        document.getElementById("sAdmins").textContent = fmtNum(data.adminAccounts);
        document.getElementById("sBlocked").textContent = fmtNum(data.blockedAccounts);
        const counts = data.tableCounts || {};
        const total = Object.values(counts).reduce((a, b) => a + (Number(b) || 0), 0);
        document.getElementById("sRecords").textContent = fmtNum(total);
        const keys = Object.keys(counts);
        wrap.innerHTML = keys.length
            ? keys.map((k) => `
                <div class="kv">
                    <div class="k">${escapeHtml(TABLE_LABELS[k] || k)}</div>
                    <div class="v">${fmtNum(counts[k])}</div>
                </div>`).join("")
            : '<div class="loading-row">No table data.</div>';
    } catch (e) {
        wrap.innerHTML = '<div class="loading-row">Could not load system overview.</div>';
    }
}

// Always refresh System Settings when its nav item is clicked (not just first open),
// so blocked/active counts reflect the latest changes without a page refresh.
document.querySelector('.nav-item[data-section="settings"]')
    .addEventListener("click", () => loadSettings());
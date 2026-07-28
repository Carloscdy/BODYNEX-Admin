/* ============================================================
   core.js — auth · api · nav · modal · formatters
   profile menu · theme · change password
   ============================================================ */

const TOKEN = localStorage.getItem("bodynex_token");
const ROLE  = localStorage.getItem("bodynex_role");
if (!TOKEN || ROLE !== "ADMIN") {
    window.location.href = "index.html";
}

window.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("bodynex_theme") === "dark") document.body.classList.add("dark");
});

async function api(path, options = {}) {
    const res = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${TOKEN}`,
            ...(options.headers || {}),
        },
    });
    if (res.status === 401 || res.status === 403) {
        logout();
        throw new Error("Session expired");
    }
    try {
        return await res.json();
    } catch {
        return { success: res.ok, message: "Unexpected server response", data: null };
    }
}

function logout() {
    const theme = localStorage.getItem("bodynex_theme");
    localStorage.clear();
    if (theme) localStorage.setItem("bodynex_theme", theme);
    window.location.href = "index.html";
}
document.getElementById("logoutBtn").addEventListener("click", logout);

/* header identity + profile menu */
(() => {
    const name = localStorage.getItem("bodynex_name") || "Admin";
    const email = localStorage.getItem("bodynex_email") || "";
    document.getElementById("navName").textContent = name;
    document.getElementById("navAvatar").textContent = name.charAt(0).toUpperCase();

    const pmName = document.getElementById("pmName");
    const pmMail = document.getElementById("pmMail");
    if (pmName) pmName.textContent = name;
    if (pmMail) pmMail.textContent = email || "—";

    const who = document.getElementById("whoBtn");
    const menu = document.getElementById("profileMenu");

    who.addEventListener("click", (e) => {
        if (e.target.closest(".pm-item, .pm-toggle")) return;
        menu.classList.toggle("hidden");
        who.classList.toggle("open", !menu.classList.contains("hidden"));
    });
    document.addEventListener("click", (e) => {
        if (!who.contains(e.target)) {
            menu.classList.add("hidden");
            who.classList.remove("open");
        }
    });

    document.getElementById("pmTheme").addEventListener("click", () => {
        const dark = document.body.classList.toggle("dark");
        localStorage.setItem("bodynex_theme", dark ? "dark" : "light");
    });

    document.getElementById("pmLogout").addEventListener("click", logout);

    document.getElementById("pmChangePw").addEventListener("click", () => {
        menu.classList.add("hidden");
        who.classList.remove("open");
        openChangePassword();
    });
})();

function openChangePassword() {
    openModal(`<div class="modal" style="max-width:440px">
        <div class="modal-body" style="padding:32px 30px 28px;position:relative">
            <button class="modal-x" onclick="closeModal()" style="position:absolute;top:18px;right:18px" aria-label="Close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
            <div style="width:58px;height:58px;border-radius:16px;margin:0 auto 16px;display:grid;place-items:center;color:#fff;background:linear-gradient(140deg,var(--green-500),var(--green-700));box-shadow:0 8px 18px rgba(46,125,50,.3)">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h3 style="text-align:center;font-size:20px;margin-bottom:4px">Change Password</h3>
            <p style="text-align:center;font-size:13px;color:var(--muted);margin-bottom:24px">Update your admin account password</p>
            <div class="form-field" style="margin-bottom:14px">
                <label for="cpOld">Current password</label>
                <input type="password" id="cpOld" placeholder="Enter current password" />
            </div>
            <div class="form-field" style="margin-bottom:14px">
                <label for="cpNew">New password</label>
                <input type="password" id="cpNew" placeholder="At least 6 characters" />
            </div>
            <div class="form-field" style="margin-bottom:20px">
                <label for="cpNew2">Confirm new password</label>
                <input type="password" id="cpNew2" placeholder="Re-enter new password" />
            </div>
            <div class="compose-msg" id="cpMsg" style="text-align:center;margin-bottom:12px"></div>
            <button class="btn-send" id="cpSave" style="width:100%;justify-content:center;height:48px">Update password</button>
        </div>
    </div>`);

    document.getElementById("cpSave").addEventListener("click", async () => {
        const oldPw = document.getElementById("cpOld").value;
        const newPw = document.getElementById("cpNew").value;
        const newPw2 = document.getElementById("cpNew2").value;
        const msg = document.getElementById("cpMsg");
        msg.className = "compose-msg"; msg.style.textAlign = "center";

        if (!oldPw || !newPw) { msg.textContent = "Fill in every field."; msg.classList.add("err"); return; }
        if (newPw.length < 6) { msg.textContent = "New password must be at least 6 characters."; msg.classList.add("err"); return; }
        if (newPw !== newPw2) { msg.textContent = "New passwords don't match."; msg.classList.add("err"); return; }

        const btn = document.getElementById("cpSave");
        btn.disabled = true; msg.textContent = "Updating…";
        try {
            const res = await fetch(`${API_BASE}/api/auth/change-password`, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${TOKEN}` },
                body: JSON.stringify({ currentPassword: oldPw, newPassword: newPw }),
            });
            const body = await res.json().catch(() => ({ success: false }));
            if (res.ok && body.success) {
                msg.textContent = "Password updated. Please sign in again.";
                msg.classList.add("ok");
                setTimeout(logout, 1400);
            } else {
                msg.textContent = body.message || "Current password is incorrect.";
                msg.classList.add("err");
                btn.disabled = false;
            }
        } catch (e) {
            msg.textContent = "Can't reach the server. Is the backend running?";
            msg.classList.add("err");
            btn.disabled = false;
        }
    });
}

/* section router */
const App = (() => {
    const loaders = {};
    const loaded = new Set();
    function register(section, fn) { loaders[section] = fn; }
    function show(section) {
        document.querySelectorAll("main.content > section").forEach((s) => s.classList.add("hidden"));
        const el = document.getElementById("section-" + section);
        if (el) el.classList.remove("hidden");
        if (!loaded.has(section) && typeof loaders[section] === "function") {
            loaded.add(section);
            try { loaders[section](); } catch (e) { console.error(`[${section}] load failed`, e); }
        }
    }
    return { register, show };
})();

const navItems = document.querySelectorAll(".nav-item[data-section]");
navItems.forEach((item) => {
    item.addEventListener("click", () => {
        navItems.forEach((n) => n.classList.remove("active"));
        item.classList.add("active");
        const section = item.dataset.section;
        const title = item.dataset.title || "Admin Panel";
        const crumb = item.dataset.crumb || "";
        document.getElementById("pageTitle").innerHTML = `${title} <span class="crumb">${crumb}</span>`;
        App.show(section);
    });
});

window.addEventListener("DOMContentLoaded", () => App.show("dashboard"));

/* formatters */
function escapeHtml(str) {
    return String(str == null ? "" : str)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function initials(name) { return String(name || "?").trim().charAt(0).toUpperCase() || "?"; }
function fmtNum(n) { return (n == null || isNaN(n)) ? "—" : Number(n).toLocaleString("en-US"); }
function fmt1(n) { return (n == null || isNaN(n)) ? "—" : Number(n).toFixed(1); }
function fmtDate(s) {
    if (!s) return "—";
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
function fmtDateTime(s) {
    if (!s) return "—";
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function timeAgo(s) {
    if (!s) return "";
    const d = new Date(s);
    if (isNaN(d.getTime())) return s;
    const secs = Math.floor((Date.now() - d.getTime()) / 1000);
    if (secs < 60) return "just now";
    const mins = Math.floor(secs / 60);
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return fmtDate(s);
}
function monthLabel(m) {
    const names = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const mo = parseInt(String(m).split("-")[1], 10);
    return names[mo - 1] || m;
}
function statusClass(status) {
    const s = String(status || "").toUpperCase();
    if (!s || s === "NO_DATA" || s === "—") return "nodata";
    if (/(NORMAL|GOOD|HEALTHY|OPTIMAL)/.test(s)) return "good";
    if (/(HIGH|OBESE|ABNORMAL|POOR|CRITICAL)/.test(s)) return "high";
    return "moderate";
}
function typePill(t) {
    const cls = { BMI:"bmi", BLOOD_PRESSURE:"bp", SLEEP:"sleep", WALKING:"walk", BLOOD_SUGAR:"sugar" }[t] || "bmi";
    const label = { BMI:"BMI", BLOOD_PRESSURE:"Blood Pressure", SLEEP:"Sleep", WALKING:"Walking", BLOOD_SUGAR:"Blood Sugar" }[t] || t;
    return `<span class="pill ${cls}">${escapeHtml(label)}</span>`;
}
function userCell(name, email) {
    return `<div class="u-cell">
        <div class="u-avatar">${initials(name)}</div>
        <div>
            <div class="u-name">${escapeHtml(name || "—")}</div>
            <div class="u-mail">${escapeHtml(email || "")}</div>
        </div>
    </div>`;
}
function debounce(fn, ms = 120) {
    let t;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

/* modal */
function openModal(innerHtml) {
    const mount = document.getElementById("modalMount");
    mount.innerHTML = `<div class="modal-backdrop" id="__backdrop">${innerHtml}</div>`;
    const backdrop = document.getElementById("__backdrop");
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    document.addEventListener("keydown", escClose);
}
function closeModal() {
    document.getElementById("modalMount").innerHTML = "";
    document.removeEventListener("keydown", escClose);
}
function escClose(e) { if (e.key === "Escape") closeModal(); }
function modalShell(title, subtitle, bodyHtml) {
    return `<div class="modal">
        <div class="modal-head">
            <div>
                <h3>${escapeHtml(title)}</h3>
                ${subtitle ? `<div class="who-sub">${escapeHtml(subtitle)}</div>` : ""}
            </div>
            <button class="modal-x" onclick="closeModal()" aria-label="Close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
    </div>`;
}

/* chart theme */
const PALETTE = {
    green:"#2E7D32", greenSoft:"#43A047", amber:"#EFA537", red:"#E5484D",
    blue:"#2F6FED", purple:"#7A4FD1", track:"#EDF1F0", grid:"#EEF2F1",
};
if (window.Chart) {
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.color = "#8A97A5";
    Chart.defaults.plugins.legend.display = false;
}
const _charts = {};
function mountChart(canvasId, config) {
    if (!window.Chart) return;
    const el = document.getElementById(canvasId);
    if (!el) return;
    if (_charts[canvasId]) _charts[canvasId].destroy();
    _charts[canvasId] = new Chart(el.getContext("2d"), config);
    return _charts[canvasId];
}
const NO_LEGEND = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } };
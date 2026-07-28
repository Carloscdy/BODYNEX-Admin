/* alerts.js — Alerts & Broadcast */
App.register("alerts", loadAlerts);
let allAlerts = [];

async function loadAlerts() {
    const tbody = document.getElementById("alertsBody");
    try {
        const { data } = await api("/api/admin/alerts");
        allAlerts = data || [];
        filterAlerts();
    } catch (e) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-row">Could not load history.</td></tr>';
    }
}

function renderAlerts(list) {
    const tbody = document.getElementById("alertsBody");
    if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading-row">No notifications match.</td></tr>';
        return;
    }
    tbody.innerHTML = list.map((n) => `
        <tr>
            <td>${userCell(n.userName, n.userEmail)}</td>
            <td>${escapeHtml(n.title || "—")}</td>
            <td style="max-width:280px;color:var(--muted);font-size:13px">${escapeHtml(n.message || "—")}</td>
            <td><span class="pill ${alertTypeClass(n.type)}">${escapeHtml(n.type || "—")}</span></td>
            <td><span class="pill ${n.isRead ? "on" : "off"}">${n.isRead ? "Read" : "Unread"}</span></td>
            <td>${fmtDateTime(n.sentAt)}</td>
        </tr>`).join("");
}

function alertTypeClass(t) {
    const s = String(t || "").toUpperCase();
    if (s.includes("ALERT")) return "high";
    if (s.includes("INVITE")) return "bmi";
    return "on";
}

const bTitle = document.getElementById("bTitle");
const bMessage = document.getElementById("bMessage");
const bAudience = document.getElementById("bAudience");
const bMsg = document.getElementById("bMsg");
const bSend = document.getElementById("bSend");
bSend.addEventListener("click", sendBroadcast);

async function sendBroadcast() {
    const title = bTitle.value.trim();
    const message = bMessage.value.trim();
    const audience = bAudience.value;
    bMsg.className = "compose-msg";
    if (!title || !message) { bMsg.textContent = "Add a title and a message before sending."; bMsg.classList.add("err"); return; }
    bSend.disabled = true; bMsg.textContent = "Sending…";
    try {
        const body = await api("/api/admin/broadcast", {
            method: "POST",
            body: JSON.stringify({ title, message, audience }),
        });
        if (body.success) {
            bMsg.textContent = body.message || `Sent to ${body.data} users.`;
            bMsg.classList.add("ok");
            bTitle.value = ""; bMessage.value = "";
            loadAlerts();
        } else {
            bMsg.textContent = body.message || "Could not send. No users matched that audience.";
            bMsg.classList.add("err");
        }
    } catch (e) {
        bMsg.textContent = "Network error while sending.";
        bMsg.classList.add("err");
    } finally { bSend.disabled = false; }
}

const _aType = document.getElementById("alertTypeFilter");
const _aSearch = document.getElementById("alertSearch");
_aType.addEventListener("change", filterAlerts);
_aSearch.addEventListener("input", debounce(filterAlerts));
function filterAlerts() {
    const type = _aType.value;
    const q = _aSearch.value.trim().toLowerCase();
    let list = allAlerts;
    if (type) list = list.filter((n) => String(n.type || "").toUpperCase().includes(type));
    if (q) list = list.filter((n) =>
        (n.userName || "").toLowerCase().includes(q) ||
        (n.userEmail || "").toLowerCase().includes(q) ||
        (n.title || "").toLowerCase().includes(q) ||
        (n.message || "").toLowerCase().includes(q));
    renderAlerts(list);
}
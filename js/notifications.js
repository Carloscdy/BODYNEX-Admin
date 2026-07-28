/* ============================================================
   notifications.js — admin notification bell
   Read-state tracked by stable content IDs (survives refresh).
   ============================================================ */

(function () {
    const READ_KEY = "bodynex_bell_read_ids";

    const bell = document.getElementById("bellBtn");
    const panel = document.getElementById("notifPanel");
    const listEl = document.getElementById("notifList");
    const dot = document.getElementById("bellDot");
    const countEl = document.getElementById("bellCount");

    let items = [];

    const ICONS = {
        RISK:  { bg: "#FCE9EA", color: "#E5484D", path: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4M12 17h.01"/>' },
        USER:  { bg: "#E8F0FE", color: "#2F6FED", path: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' },
        ALERT: { bg: "#E7F4E9", color: "#2E7D32", path: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>' },
    };

    // ---- read-state stored as a set of stable notification IDs ----
    function getReadIds() {
        try {
            return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"));
        } catch {
            return new Set();
        }
    }
    function saveReadIds(set) {
        localStorage.setItem(READ_KEY, JSON.stringify([...set]));
    }

    // Stable ID from CONTENT, not timestamp — so it never changes on refresh.
    function idFor(it) {
        if (it.type === "ALERT") {
            // broadcasts: title + the minute they were sent (stable once sent)
            return `ALERT|${it.title}|${(it.ts || "").slice(0, 16)}`;
        }
        // RISK / USER: type + title (e.g. the user's name) — stable regardless of when stats runs
        return `${it.type}|${it.title}`;
    }

    async function load() {
        try {
            const { data } = await api("/api/admin/stats");
            if (!data) return;
            const out = [];

            (data.recentActivity || []).filter((a) => a.type === "RISK").forEach((a) =>
                out.push({ type: "RISK", title: a.title || "High risk user detected", sub: "Consider sending a health alert", ts: a.timestamp }));

            (data.recentActivity || []).filter((a) => a.type === "USER").forEach((a) =>
                out.push({ type: "USER", title: a.title || "New user registered", sub: "New account on BODYNEX", ts: a.timestamp }));

            const seen = new Set();
            (data.recentActivity || []).filter((a) => a.type === "ALERT").forEach((a) => {
                const key = `${a.title}|${(a.timestamp || "").slice(0, 16)}`;
                if (seen.has(key)) return;
                seen.add(key);
                out.push({ type: "ALERT", title: `Broadcast sent: ${a.title}`, sub: "Delivered to users", ts: a.timestamp });
            });

            out.sort((a, b) => (b.ts || "").localeCompare(a.ts || ""));
            items = out.slice(0, 15);
            // attach stable id to each
            items.forEach((it) => { it.id = idFor(it); });

            render();
            updateBadge();
        } catch (e) {
            listEl.innerHTML = '<div class="notif-empty">Could not load notifications.</div>';
        }
    }

    function render() {
        const readIds = getReadIds();
        if (!items.length) {
            listEl.innerHTML = '<div class="notif-empty">You\'re all caught up. Nothing needs attention right now.</div>';
            return;
        }
        listEl.innerHTML = items.map((it) => {
            const ic = ICONS[it.type] || ICONS.USER;
            const unread = !readIds.has(it.id);
            return `<div class="notif-item ${unread ? "unread" : ""}">
                <div class="notif-ic" style="background:${ic.bg};color:${ic.color}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic.path}</svg>
                </div>
                <div class="notif-body">
                    <div class="nt">${escapeHtml(it.title)}</div>
                    <div class="nd">${escapeHtml(it.sub)} · ${escapeHtml(timeAgo(it.ts))}</div>
                </div>
                ${unread ? '<div class="notif-unread-dot"></div>' : ""}
            </div>`;
        }).join("");
    }

    function updateBadge() {
        const readIds = getReadIds();
        const unreadCount = items.filter((it) => !readIds.has(it.id)).length;
        if (unreadCount > 0) {
            countEl.textContent = unreadCount > 9 ? "9+" : String(unreadCount);
            countEl.classList.remove("hidden");
        } else {
            countEl.classList.add("hidden");
        }
        dot.classList.add("hidden");
    }

    function markAllRead() {
        const readIds = getReadIds();
        items.forEach((it) => readIds.add(it.id));   // remember every current item's ID
        saveReadIds(readIds);
        countEl.classList.add("hidden");
        dot.classList.add("hidden");
        render();
    }

    bell.addEventListener("click", (e) => {
        if (e.target.closest("#notifClear")) {
            e.stopPropagation();
            markAllRead();
            return;
        }
        if (e.target.closest(".notif-panel")) return;
        const opening = panel.classList.contains("hidden");
        panel.classList.toggle("hidden");
        if (opening) markAllRead();
    });

    document.addEventListener("click", (e) => {
        if (!bell.contains(e.target)) panel.classList.add("hidden");
    });

    window.addEventListener("DOMContentLoaded", () => {
        load();
        setInterval(load, 60000);
    });
})();
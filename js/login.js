// ---- If already signed in as admin, skip straight to the dashboard ----
if (localStorage.getItem("bodynex_token") && localStorage.getItem("bodynex_role") === "ADMIN") {
    window.location.href = "dashboard.html";
}

const form = document.getElementById("loginForm");
const emailEl = document.getElementById("email");
const pwEl = document.getElementById("password");
const msg = document.getElementById("formMsg");
const btn = document.getElementById("submitBtn");

// show / hide password
document.getElementById("togglePw").addEventListener("click", () => {
    pwEl.type = pwEl.type === "password" ? "text" : "password";
});

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.textContent = "";

    const email = emailEl.value.trim();
    const password = pwEl.value;

    if (!email || !password) {
        msg.textContent = "Enter your email and password to continue.";
        return;
    }

    btn.disabled = true;
    btn.textContent = "Signing in…";

    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });

        const body = await res.json();

        if (!res.ok) {
            msg.textContent = body.message || "Login failed. Check your credentials.";
            return;
        }

        const data = body.data;

        // Gatekeeping: only ADMIN accounts may enter the web panel.
        if (data.role !== "ADMIN") {
            msg.textContent = "This account isn't an admin. Use the Android app to sign in.";
            return;
        }

        localStorage.setItem("bodynex_token", data.token);
        localStorage.setItem("bodynex_name", data.fullName);
        localStorage.setItem("bodynex_email", data.email);
        localStorage.setItem("bodynex_role", data.role);

        window.location.href = "dashboard.html";
    } catch (err) {
        msg.textContent = "Can't reach the server. Is the backend running on port 8080?";
    } finally {
        btn.disabled = false;
        btn.textContent = "Sign in";
    }
});

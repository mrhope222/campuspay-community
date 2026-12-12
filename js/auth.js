(function () {
  const client = () => window.campuspaySupabase;
  const message = (text, isError = false) => {
    const el = document.getElementById("authMessage");
    if (!el) return;
    el.textContent = text;
    el.dataset.kind = isError ? "error" : "success";
  };

  async function register({ displayName, email, password, requestedRole }) {
    if (!client()) throw new Error("Supabase is not configured.");
    if (!["student", "merchant", "farmer"].includes(requestedRole)) {
      throw new Error("Choose Student, Merchant, or Farmer.");
    }
    const { data, error } = await client().auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName, requested_role: requestedRole } }
    });
    if (error) throw error;
    return data;
  }

  async function login({ email, password }) {
    if (!client()) throw new Error("Supabase is not configured.");
    const { data, error } = await client().auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function logout() {
    if (!client()) throw new Error("Supabase is not configured.");
    const { error } = await client().auth.signOut();
    if (error) throw error;
  }

  window.CampusPayAuth = { register, login, logout, message };

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("registerForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const data = await register({
          displayName: document.getElementById("registerName").value.trim(),
          email: document.getElementById("registerEmail").value.trim(),
          password: document.getElementById("registerPassword").value,
          requestedRole: document.getElementById("registerRole").value
        });
        message(data.session ? "Account created. Signed in." : "Account created. Confirm email, then log in.");
      } catch (err) { message(err.message || "Registration failed.", true); }
    });

    document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await login({
          email: document.getElementById("loginEmail").value.trim(),
          password: document.getElementById("loginPassword").value
        });
        message("Login successful.");
        if (window.CampusPayDashboard) await window.CampusPayDashboard.load();
      } catch (err) { message(err.message || "Login failed.", true); }
    });

    document.getElementById("logoutButton")?.addEventListener("click", async () => {
      try {
        await logout();
        message("Logged out.");
        if (window.CampusPayDashboard) window.CampusPayDashboard.clear();
      } catch (err) { message(err.message || "Logout failed.", true); }
    });

    client()?.auth.onAuthStateChange((_event, session) => {
      if (session && window.CampusPayDashboard) {
        window.CampusPayDashboard.load().catch(err => message(err.message, true));
      }
    });
  });
})();

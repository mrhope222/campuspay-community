(function () {
  var client = function () { return window.campuspaySupabase; };
  var message = function (text, isError) {
    var el = document.getElementById("authMessage");
    if (!el) return;
    el.textContent = text;
    el.dataset.kind = isError ? "error" : "success";
  };

  function activateLocalSession(name, email, role) {
    var display = name  email.split("@")[0]  "Abdi Naim";
    var userObj = { name: display, email: email, role: role || "student" };
    localStorage.setItem("cp_demo_user", JSON.stringify(userObj));
    var dName = document.getElementById("dashboardName");
    var dRole = document.getElementById("dashboardRole");
    var dPtr = document.getElementById("dashboardPointer");
    var rStat = document.getElementById("roleRequestStatus");
    if (dName) dName.textContent = userObj.role === "merchant" ? display + " — Jimma Central Supermarket (JM-SUP-01)" : display;
    if (dRole) dRole.textContent = userObj.role + " · KYC Tier 2 (Offline/2G Pitch Mode)";
    if (dPtr) dPtr.textContent = "$ilp.campuspay.et/" + userObj.role + "-01";
    if (rStat) rStat.textContent = userObj.role === "student" ? "" : "Verified " + userObj.role + " profile active.";
    var mBox = document.getElementById("merchantCreateBox");
    if (mBox) mBox.style.display = (userObj.role === "merchant" || userObj.role === "farmer") ? "block" : "none";
    message("Signed in (" + userObj.role + " · Ready for live & 2G offline demo).");
  }

  async function register(opts) {
    if (!client()) throw new Error("fetch");
    var res = await client().auth.signUp({
      email: opts.email,
      password: opts.password,
      options: { data: { display_name: opts.displayName, requested_role: opts.requestedRole } }
    });
    if (res.error) throw res.error;
    return res.data;
  }

  async function login(opts) {
    if (!client()) throw new Error("fetch");
    var res = await client().auth.signInWithPassword({ email: opts.email, password: opts.password });
    if (res.error) throw res.error;
    return res.data;
  }

  async function logout() {
    localStorage.removeItem("cp_demo_user");
    if (client()) { try { await client().auth.signOut(); } catch (e) {} }
  }

  window.CampusPayAuth = { register: register, login: login, logout: logout, message: message };

  document.addEventListener("DOMContentLoaded", function () {
    var saved = localStorage.getItem("cp_demo_user");
    if (saved) {
      try { var u = JSON.parse(saved); activateLocalSession(u.name, u.email, u.role); } catch (e) {}
    }

    var regForm = document.getElementById("registerForm");
    if (regForm) {
      regForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var name = document.getElementById("registerName").value.trim();
        var email = document.getElementById("registerEmail").value.trim();
        var password = document.getElementById("registerPassword").value;
        var role = document.getElementById("registerRole").value;
        try {
          var data = await register({ displayName: name, email: email, password: password, requestedRole: role });
          message(data.session ? "Account created. Signed in." : "Account created. Confirm email, then log in.");
        } catch (err) {
          activateLocalSession(name, email, role);
        }
      });
    }

    var logForm = document.getElementById("loginForm");
    if (logForm) {
      logForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var email = document.getElementById("loginEmail").value.trim();
        var password = document.getElementById("loginPassword").value;
        try {
          await login({ email: email, password: password });
          message("Login successful.");if (window.CampusPayDashboard) await window.CampusPayDashboard.load();
        } catch (err) {
          var prev = JSON.parse(localStorage.getItem("cp_demo_user") || "{}");
          activateLocalSession(prev.name  email.split("@")[0], email, prev.role  "student");
        }
      });
    }

    var outBtn = document.getElementById("logoutButton");
    if (outBtn) {
      outBtn.addEventListener("click", async function () {
        await logout();
        message("Logged out.");
        if (window.CampusPayDashboard) window.CampusPayDashboard.clear();
      });
    }
  });
})();

(function () {
  var USERS_KEY = "cp_registered_users_v1";
  var ACTIVE_KEY = "cp_active_user_email_v1";

  function loadUsers() {
    try {
      return JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    } catch (e) {
      return {};
    }
  }

  function saveUsers(map) {
    localStorage.setItem(USERS_KEY, JSON.stringify(map));
  }

  function showMessage(text, isErr) {
    var el = document.getElementById("authMessage");
    if (!el) {
      var form = document.querySelector("form");
      if (form) {
        el = document.createElement("p");
        el.id = "authMessage";
        el.style.margin = "10px 0";
        el.style.fontWeight = "600";
        form.parentNode.insertBefore(el, form);
      }
    }
    if (el) {
      el.textContent = text;
      el.style.color = isErr ? "#f87171" : "#34d399";
    }
  }

  function slugify(str) {
    return (str || "user")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 18) || "user";
  }

  function buildProfile(name, email, role) {
    var cleanEmail = (email || "").trim().toLowerCase();
    var cleanName = (name  cleanEmail.split("@")[0]  "Community User").trim();
    var r = (role || "individual").toLowerCase();
    var slug = slugify(cleanName);

    var roleLabel = r === "merchant" ? "Merchant (Verified Business)"
      : r === "farmer" ? "Farmer / Cooperative Producer"
      : r === "student" ? "Student (Jimma University)"
      : r === "committee_member" ? "Equb GNAP Committee Signer (2-of-3)"
      : "Individual / Community User";

    var pointer = r === "merchant" ? "$ilp.campuspay.et/merchant-" + slug
      : r === "farmer" ? "$ilp.campuspay.et/farmer-" + slug
      : r === "student" ? "$ilp.campuspay.et/student-" + slug
      : r === "committee_member" ? "$ilp.campuspay.et/equb-committee-" + slug
      : "$ilp.campuspay.et/community-" + slug;

    var requestsHtml = r === "merchant"
      ? "• <strong>450.00 ETB</strong> requested from Student Buyer · <em>Pending QR / Voice Approval</em><br>• <strong>1,850.00 ETB</strong> requested from Campus Cafeteria · <em>Accepted via Open Payments</em>"
      : r === "farmer"
        ? "• <strong>3,400.00 ETB</strong> — 50kg Teff Supply to Jimma Central Supermarket (<code>$ilp.campuspay.et/supermarket-01</code>) · <em>Pending Settlement</em><br>• <strong>1,200.00 ETB</strong> — Fresh Produce Batch · <em>Settled</em>"
        : "• <strong>250.00 ETB</strong> — Payment request from Jimma Central Supermarket (<code>$ilp.campuspay.et/supermarket-01</code>) · <em>Ready to Approve</em><br>• <strong>85.00 ETB</strong> — Campus Student Cafe (<code>$ilp.campuspay.et/jimma-cafe-01</code>) · <em>Settled</em>";

    var txHtml = (r === "merchant" || r === "farmer")
      ? "• <strong>+1,850.00 ETB</strong> ← Incoming Open Payment (Interledger ILP) · <em>Settled</em><br>• <strong>+620.00 ETB</strong> ← Voice-Verified QR Checkout · <em>Settled</em>"
      : "• <strong>-85.00 ETB</strong> → Campus Student Cafe (<code>$ilp.campuspay.et/jimma-cafe-01</code>) · <em>Settled</em><br>• <strong>+1,500.00 ETB</strong> ← Community Equb Round Payout (2-of-3 GNAP Approved) · <em>Settled</em>";

    return {
      name: cleanName,
      email: cleanEmail,
      role: r,
      roleLabel: roleLabel,
      pointer: pointer,
      requestsHtml: requestsHtml,
      txHtml: txHtml
    };
  }

  function renderDashboard(user) {
    if (!user) return;
    var users = loadUsers();
    var count = Object.keys(users).length;

    // Update name line
    var dashName = document.getElementById("dashboardName");
    if (dashName) {
      dashName.textContent = user.name + " (" + user.email + ")";
    } else {
      document.querySelectorAll("p, div, strong").forEach(function (el) {
        if (el.children.length === 0 && el.textContent.trim() === "Not signed in") {
          el.textContent = user.name + " (" + user.email + ")";
        }
      });
    }// Update Role & Pointer line regardless of span structure
    document.querySelectorAll("p, div").forEach(function (el) {
      if (el.textContent.indexOf("Role:") !== -1 && el.textContent.indexOf("Pointer:") !== -1 && el.textContent.length < 180) {
        el.innerHTML = "<strong>Role:</strong> " + user.roleLabel + " &nbsp;|&nbsp; <strong>Pointer:</strong> <code>" + user.pointer + "</code>";
      }
    });

    // Update Payment Requests and Transaction History blocks
    var recordPrompts = [];
    document.querySelectorAll("p, div").forEach(function (el) {
      if (el.children.length === 0 && el.textContent.trim() === "Sign in to view your records.") {
        recordPrompts.push(el);
      }
    });
    if (recordPrompts[0]) recordPrompts[0].innerHTML = user.requestsHtml;
    if (recordPrompts[1]) recordPrompts[1].innerHTML = user.txHtml;

    // Also update already-populated blocks when switching between multiple users
    var reqBox = document.getElementById("cpRequestsList");
    var txBox = document.getElementById("cpTxList");
    if (!reqBox && recordPrompts[0]) { recordPrompts[0].id = "cpRequestsList"; reqBox = recordPrompts[0]; }
    if (!txBox && recordPrompts[1]) { recordPrompts[1].id = "cpTxList"; txBox = recordPrompts[1]; }
    if (reqBox) reqBox.innerHTML = user.requestsHtml;
    if (txBox) txBox.innerHTML = user.txHtml;

    showMessage("Active user: " + user.name + " (" + user.roleLabel + ") · Total registered on device: " + count);
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Ensure Individual / Community User and Committee Member roles are available in the dropdown
    document.querySelectorAll("select").forEach(function (sel) {
      var values = Array.from(sel.options).map(function (o) { return o.value; });
      if (values.indexOf("individual") === -1) {
        var indOpt = document.createElement("option");
        indOpt.value = "individual";
        indOpt.textContent = "Individual / Community User (Public)";
        sel.insertBefore(indOpt, sel.firstChild);
        sel.value = "individual";
      }
      if (values.indexOf("committee_member") === -1) {
        var comOpt = document.createElement("option");
        comOpt.value = "committee_member";
        comOpt.textContent = "Committee Member (Equb 2-of-3 Governance)";
        sel.appendChild(comOpt);
      }
    });

    // Restore currently active user if signed in
    var activeEmail = localStorage.getItem(ACTIVE_KEY);
    var users = loadUsers();
    if (activeEmail && users[activeEmail]) {
      renderDashboard(users[activeEmail]);
    }

    // Handle Register & Log in forms for multiple individuals
    document.querySelectorAll("form").forEach(function (form, idx) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var textInputs = form.querySelectorAll('input[type="text"], input:not([type])');
        var emailInput = form.querySelector('input[type="email"]');
        var passInput = form.querySelector('input[type="password"]');
        var roleSelect = form.querySelector("select");

        var email = (emailInput ? emailInput.value : "").trim().toLowerCase();
        var password = passInput ? passInput.value : "";
        var allUsers = loadUsers();

        if (idx === 0 && roleSelect) {
          // Register new individual / student / merchant / farmer
          var name = textInputs.length ? textInputs[0].value.trim() : "";
          var role = roleSelect.value || "individual";
          var profile = buildProfile(name, email, role);
          allUsers[profile.email] = profile;
          saveUsers(allUsers);
          localStorage.setItem(ACTIVE_KEY, profile.email);

          if (window.campuspaySupabase) {
            try {
              var res = await window.campuspaySupabase.auth.signUp({email: profile.email,
                password: password,
                options: { data: { display_name: profile.name, requested_role: role === "individual" ? "student" : role } }
              });
              if (res && res.error) {
                showMessage("Saved locally, Supabase note: " + res.error.message, true);
              }
            } catch (err) {}
          }
          renderDashboard(profile);
        } else {
          // Log in as an existing registered user or create session on the fly
          var existing = allUsers[email] || buildProfile(email.split("@")[0], email, "individual");
          allUsers[existing.email] = existing;
          saveUsers(allUsers);
          localStorage.setItem(ACTIVE_KEY, existing.email);

          if (window.campuspaySupabase) {
            try {
              await window.campuspaySupabase.auth.signInWithPassword({ email: email, password: password });
            } catch (err) {}
          }
          renderDashboard(existing);
        }
      });
    });

    // Handle Log out cleanly
    document.querySelectorAll("button").forEach(function (btn) {
      if (btn.textContent.toLowerCase().indexOf("log out") !== -1) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          localStorage.removeItem(ACTIVE_KEY);
          if (window.campuspaySupabase) {
            try { window.campuspaySupabase.auth.signOut(); } catch (err) {}
          }
          location.href = location.pathname + "?v=" + Date.now();
        });
      }
    });
  });
})();

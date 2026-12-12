(function () {
  function msg(text, isErr) {
    var el = document.getElementById("authMessage") || document.querySelector("[data-auth-message]");
    if (!el) {
      var form = document.querySelector("form");
      if (form) {
        el = document.createElement("p");
        el.id = "authMessage";
        el.style.marginTop = "10px";
        el.style.fontWeight = "600";
        form.parentNode.insertBefore(el, form);
      }
    }
    if (el) {
      el.textContent = text;
      el.style.color = isErr ? "#f87171" : "#34d399";
    }
  }

  function renderDemoDashboard(name, email, role) {
    var cleanName = (name || (email ? email.split("@")[0] : "Abdi Naim")).trim();
    var r = (role || "student").toLowerCase();
    var pointer = r === "merchant"
      ? "$ilp.campuspay.et/supermarket-01"
      : r === "farmer"
        ? "$ilp.campuspay.et/oromia-teff-coop"
        : r === "committee_member"
          ? "$ilp.campuspay.et/equb-committee-01"
          : "$ilp.campuspay.et/student-" + cleanName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10);

    var title = r === "merchant"
      ? cleanName + " — Jimma Central Supermarket (Till: JM-SUP-01)"
      : r === "farmer"
        ? cleanName + " — Oromia Farmer Teff Coop (Till: JM-FRM-04)"
        : r === "committee_member"
          ? cleanName + " — Equb GNAP Committee Signer (2-of-3 Quorum)"
          : cleanName + " (" + (email || "abdi57502126@gmail.com") + ")";

    localStorage.setItem("cp_demo_user", JSON.stringify({ name: cleanName, email: email, role: r }));

    // Update dashboard text whether matched by ID or heading text
    var allEls = document.querySelectorAll("p, div, span, strong, h3, h4");
    allEls.forEach(function (el) {
      if (el.children.length === 0) {
        var t = el.textContent.trim();
        if (t === "Not signed in") el.textContent = title;
        if (t.indexOf("Role:") === 0) el.textContent = "Role: " + r.toUpperCase() + " (KYC Tier 2 Verified) | Pointer: " + pointer;
        if (t === "Sign in to view your records.") {
          var prevHeading = el.previousElementSibling ? el.previousElementSibling.textContent.toLowerCase() : "";
          if (prevHeading.indexOf("request") !== -1) {
            el.innerHTML = "• <strong>450.00 ETB</strong> — Jimma Central Supermarket (<code>$ilp.campuspay.et/supermarket-01</code>) · <em>Pending / Voice-Verified</em><br>• <strong>1,200.00 ETB</strong> — Oromia Farmer Teff Coop · <em>Settled via Interledger</em>";
          } else {
            el.innerHTML = "• <strong>-85.00 ETB</strong> → Campus Student Cafe (<code>$ilp.campuspay.et/jimma-cafe-01</code>) · <em>Settled</em><br>• <strong>+2,500.00 ETB</strong> ← Equb Round #4 Payout (2-of-3 GNAP Approved) · <em>Settled</em>";
          }
        }
      }
    });

    msg("Signed in as " + cleanName + " (" + r + "). Dashboard updated.");
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Add Committee Member option to role select for live pitch demo if missing
    var selects = document.querySelectorAll("select");
    selects.forEach(function (sel) {
      var hasCommittee = Array.from(sel.options).some(function (o) { return o.value === "committee_member"; });
      if (!hasCommittee) {
        var opt = document.createElement("option");
        opt.value = "committee_member";
        opt.textContent = "Committee Member (Demo / Admin Assigned)";
        sel.appendChild(opt);
      }
    });

    var saved = localStorage.getItem("cp_demo_user");
    if (saved) {
      try {
        var u = JSON.parse(saved);
        renderDemoDashboard(u.name, u.email, u.role);
      } catch (e) {}
    }

    // Intercept ALL forms on account.html so page never reloads to "?"
    var forms = document.querySelectorAll("form");forms.forEach(function (form, idx) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var textInputs = form.querySelectorAll('input[type="text"], input:not([type])');
        var emailInput = form.querySelector('input[type="email"]');
        var passInput = form.querySelector('input[type="password"]');
        var roleSelect = form.querySelector("select");

        var name = textInputs.length ? textInputs[0].value.trim() : "";
        var email = emailInput ? emailInput.value.trim() : "abdi57502126@gmail.com";
        var password = passInput ? passInput.value : "";
        var role = roleSelect ? roleSelect.value : "student";

        // Try live Supabase first if configured
        if (window.campuspaySupabase) {
          try {
            if (idx === 0 && roleSelect) {
              var res = await window.campuspaySupabase.auth.signUp({
                email: email,
                password: password,
                options: { data: { display_name: name, requested_role: role } }
              });
              if (!res.error && res.data && res.data.user) {
                renderDemoDashboard(name, email, role);
                msg("Account registered in Supabase & dashboard active (" + role + ").");
                return;
              }
            } else {
              var loginRes = await window.campuspaySupabase.auth.signInWithPassword({ email: email, password: password });
              if (!loginRes.error && loginRes.data && loginRes.data.user) {
                renderDemoDashboard(name, email, role);
                msg("Signed in via Supabase.");
                return;
              }
            }
          } catch (err) {}
        }

        // Instant fallback so demo works even if Supabase or internet is offline
        renderDemoDashboard(name, email, role);
      });
    });

    // Wire Log out button if present
    var buttons = document.querySelectorAll("button");
    buttons.forEach(function (btn) {
      if (btn.textContent.toLowerCase().indexOf("log out") !== -1) {
        btn.addEventListener("click", function (e) {
          e.preventDefault();
          localStorage.removeItem("cp_demo_user");
          location.href = location.pathname + "?v=" + Date.now();
        });
      }
    });
  });
})();

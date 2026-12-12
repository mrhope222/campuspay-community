(function () {
  const client = () => window.campuspaySupabase;
  const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ? val : ""; };
  const money = (amt, cur) => new Intl.NumberFormat("en-ET", { style: "currency", currency: cur ? cur : "ETB" }).format(Number(amt));

  function speak(text) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
    }
  }

  async function createPaymentRequest({ amount, description, voiceProof }) {
    if (!client()) throw new Error("Supabase is not configured.");
    const { data: { user } } = await client().auth.getUser();
    if (!user) throw new Error("Sign in first.");
    const { data: profile } = await client().from("profiles").select("payment_pointer").eq("id", user.id).single();

    const payload = {
      requester_id: user.id,
      amount: Number(amount),
      currency: "ETB",
      description: description.trim(),
      payee_pointer: profile profile?.payment_pointer ||profile?.payment_pointer || profile.payment_pointer ? profile.payment_pointer : $ilp.campuspay.et/${user.id.slice(0, 8)},
      voice_proof_note: voiceProof ? voiceProof : null
    };

    if (!navigator.onLine) {
      const q = JSON.parse(localStorage.getItem("cp_offline_requests") ? localStorage.getItem("cp_offline_requests") : "[]");
      q.push(payload);
      localStorage.setItem("cp_offline_requests", JSON.stringify(q));
      return { queuedOffline: true };
    }

    const { error } = await client().from("payment_requests").insert(payload);
    if (error) throw error;
    await load();
    return { queuedOffline: false };
  }

  async function respondToRequest(id, decision, summary) {
    const { data: { user } } = await client().auth.getUser();
    const { error } = await client().from("payment_requests").update({ status: decision, payer_id: user.id }).eq("id", id);
    if (error) throw error;
    speak(decision === "accepted" ? Approved ${summary} : Declined ${summary});
    await load();
  }

  async function signEqubPayout(payoutId) {
    const { data: { user } } = await client().auth.getUser();
    const { error } = await client().from("equb_approvals").insert({ payout_id: payoutId, committee_member_id: user.id, decision: "approved" });
    if (error) throw error;
    await load();
  }

  async function load() {
    if (!client()) return;
    const { data: { user } } = await client().auth.getUser();
    if (!user) { clear(); return; }

    const { data: p, error } = await client()
      .from("profiles")
      .select("display_name, business_name, payment_pointer, till_id, kyc_tier, role, requested_role, role_request_status")
      .eq("id", user.id)
      .single();
    if (error) throw error;

    setText("dashboardName", p.business_name ? ${p.display_name} — ${p.business_name} (${p.till_id ? p.till_id : "Verified"}) : (p.display_name ? p.display_name : user.email));
    setText("dashboardRole", ${p.role.replace("_", " ")} · KYC Tier ${p.kyc_tier ? p.kyc_tier : 1});
    setText("dashboardPointer", p.payment_pointer ? p.payment_pointer : "No $ilp pointer assigned yet");
    setText("roleRequestStatus", p.role_request_status === "pending" ? Requested role: ${p.requested_role}. Awaiting administrator approval. : "");

    const canCreate = ["merchant", "farmer"].includes(p.role) && ["not_required", "approved"].includes(p.role_request_status);
    const mBox = document.getElementById("merchantCreateBox");
    if (mBox) mBox.style.display = canCreate ? "block" : "none";

    const eBox = document.getElementById("equbCommitteeBox");
    if (eBox) eBox.style.display = p.role === "committee_member" ? "block" : "none";

    const { data: txs } = await client().from("transactions").select("*").or(payer_id.eq.${user.id},payee_id.eq.${user.id}).order("created_at", { ascending: false }).limit(50);
    const txList = document.getElementById("transactionHistory");if (txList) {
      txList.replaceChildren();
      if (!txs?.length) txList.textContent = "No settled transactions yet.";
      txs.forEach(tx => {
        const li = document.createElement("li");
        li.textContent = ${new Date(tx.created_at).toLocaleString()} · ${tx.payer_id === user.id ? "Sent" : "Received"} · ${money(tx.amount, tx.currency)} · ${tx.status} · ${tx.description ? tx.description : "Open Payment"};
        txList.appendChild(li);
      });
    }

    const { data: reqs } = await client().from("payment_requests").select("*").or(requester_id.eq.${user.id},payer_id.eq.${user.id},payer_id.is.null).order("created_at", { ascending: false }).limit(50);
    const reqList = document.getElementById("paymentRequestHistory");
    if (reqList) {
      reqList.replaceChildren();
      if (!reqs?.length) reqList.textContent = "No payment requests yet.";
      reqs.forEach(r => {
        const li = document.createElement("li");
        const summary = ${money(r.amount, r.currency)} for ${r.description};
        li.textContent = ${new Date(r.created_at).toLocaleString()} · ${summary} · [${r.status.toUpperCase()}] ;
        const hearBtn = document.createElement("button");
        hearBtn.type = "button";
        hearBtn.textContent = "Hear";
        hearBtn.style.cssText = "width:auto;padding:4px 10px;margin-left:6px;background:#1e293b;color:#38bdf8;border:1px solid #38bdf8";
        hearBtn.onclick = () => speak(Payment request of ${r.amount} Birr for ${r.description}. Status is ${r.status}.);
        li.appendChild(hearBtn);

        if (r.status === "pending" && r.requester_id !== user.id) {
          const payBtn = document.createElement("button");
          payBtn.type = "button";
          payBtn.textContent = "Approve & Pay";
          payBtn.style.cssText = "width:auto;padding:4px 10px;margin-left:6px";
          payBtn.onclick = () => respondToRequest(r.id, "accepted", summary);
          li.appendChild(payBtn);
        }
        reqList.appendChild(li);
      });
    }

    if (p.role === "committee_member") {
      const { data: payouts } = await client().from("equb_payouts").select("*").order("created_at", { ascending: false }).limit(20);
      const eqList = document.getElementById("equbPayoutList");
      if (eqList) {
        eqList.replaceChildren();
        if (!payouts?.length) eqList.textContent = "No Equb payout proposals yet.";
        payouts.forEach(ep => {
          const li = document.createElement("li");
          li.textContent = ${ep.recipient_name} (${ep.recipient_pointer}) · ${money(ep.amount, "ETB")} · [${ep.status.toUpperCase()}] ;
          if (ep.status === "pending") {
            const sBtn = document.createElement("button");
            sBtn.type = "button";
            sBtn.textContent = "Sign GNAP Approval";
            sBtn.style.cssText = "width:auto;padding:4px 10px;margin-left:6px";
            sBtn.onclick = () => signEqubPayout(ep.id);
            li.appendChild(sBtn);
          }
          eqList.appendChild(li);
        });
      }
    }
  }

  function clear() {
    setText("dashboardName", "Not signed in");
    setText("dashboardRole", "");
    setText("dashboardPointer", "");
    setText("roleRequestStatus", "");
  }

  window.CampusPayDashboard = { load, clear, createPaymentRequest };
})();

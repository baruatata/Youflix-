import { useEffect, useState } from "react";
import { useStore } from "./store.jsx";
import { supabase } from "./supabase.js";

const PLANS = [
  { id: "Siku", days: 1, price: 500 },
  { id: "Wiki", days: 7, price: 2000 },
  { id: "Mwezi", days: 30, price: 7000 },
];

const money = (n) => "TSh " + Number(n).toLocaleString("en-US");

export default function Join({ onLogin, mode = "join" }) {
  const isChangeMode = mode === "change";
  const { me, state, notify } = useStore();
  const [plan, setPlan] = useState("Siku");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [loadingPending, setLoadingPending] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("tigopesa");
  const [sandboxPhone, setSandboxPhone] = useState("255754123456");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [creditBalance, setCreditBalance] = useState(0);
  const selected = PLANS.find((p) => p.id === plan) || PLANS[0];
  const creditToUse = Math.min(Math.max(0, creditBalance), selected.price);
  const amountDue = Math.max(0, selected.price - creditToUse);
  const displayedCredit = sent && pendingRequest ? Number(pendingRequest.credit_applied_tzs || 0) : creditToUse;
  const displayedDue = sent && pendingRequest ? Number(pendingRequest.price_tzs || 0) : amountDue;
  const current = state.subscription;
  const hasActivePlan = !!current && current.status === "active" &&
    Number.isFinite(Date.parse(current.ends_at)) && Date.parse(current.ends_at) > Date.now();

  useEffect(() => {
    let alive = true;
    const loadCredit = async () => {
      if (!me || !supabase) { setCreditBalance(0); return; }
      const { data, error } = await supabase.from("youflix_credit_ledger").select("amount_tzs");
      if (!error && alive) setCreditBalance((data || []).reduce((sum, row) => sum + Number(row.amount_tzs || 0), 0));
    };
    loadCredit();
    const loadPending = async () => {
      if (!me || !supabase) return;
      setLoadingPending(true);
      try {
        const { data, error } = await supabase.from("subscription_requests")
          .select("id,plan,price_tzs,credit_applied_tzs,admin_notes,payment_status")
          .eq("submitted_by", me.id).eq("status", "pending")
          .order("created_at", { ascending: false }).limit(20);
        if (error) throw error;
        const matching = (data || [])[0] || null;
        if (alive && matching) {
          setPendingRequest(matching);
          setPlan(matching.plan || "Siku");
          setSent(true);
          setPaymentStatus(matching.payment_status === "paid" ? "completed" : (matching.admin_notes?.includes("LYNX_PAYMENT_ID=") ? "processing" : "unpaid"));
        }
      } catch (err) {
        if (alive) notify(err?.message || "Imeshindikana kupata ombi lako linalosubiri.");
      } finally { if (alive) setLoadingPending(false); }
    };
    loadPending();
    return () => { alive = false; };
  }, [me?.id]);

  const startPayment = async (requestId) => {
    if (!supabase || !requestId || paymentBusy) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const { data, error } = await supabase.functions.invoke("lynx-payments-preview", {
        body: { action: "create_payment", request_id: requestId, payment_method: paymentMethod, sandbox_phone: sandboxPhone },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setPaymentStatus(data?.status || "processing");
      notify(data?.message || "Ombi la malipo ya Sandbox linashughulikiwa. Hakuna PIN inayotumwa kwenye simu halisi.");
    } catch (err) {
      const message = err?.message || "Imeshindikana kuanzisha malipo. Jaribu tena.";
      setPaymentError(message);
      notify(message);
    } finally { setPaymentBusy(false); }
  };

  const checkPayment = async () => {
    if (!supabase || !pendingRequest?.id || paymentBusy) return;
    setPaymentBusy(true);
    setPaymentError("");
    try {
      const { data, error } = await supabase.functions.invoke("lynx-payments-preview", {
        body: { action: "check_payment", request_id: pendingRequest.id },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setPaymentStatus(data?.status || "processing");
      if (data?.status === "completed") notify("Malipo yamepokelewa. Subiri Admin aidhinishe kifurushi.");
      else if (data?.status === "unpaid") notify(data?.message || "Hakuna muamala ulioanzishwa bado. Bonyeza Anzisha malipo sasa.");
      else if (data?.status === "failed" || data?.status === "expired") notify("Malipo hayajakamilika. Unaweza kujaribu tena.");
      else notify("Malipo ya Sandbox bado yanashughulikiwa. Hakuna PIN inayotumwa kwenye simu halisi.");
    } catch (err) {
      const message = err?.message || "Imeshindikana kuangalia malipo.";
      setPaymentError(message);
      notify(message);
    } finally { setPaymentBusy(false); }
  };

  const request = async () => {
    if (!me) return onLogin();
    if (sent || pendingRequest) return;
    if (!supabase || busy) return;
    if (isChangeMode && !hasActivePlan) return notify("Huna kifurushi kinachoendelea cha kubadilisha.");
    if (!isChangeMode && hasActivePlan) return notify("Tumia sehemu ya Badili Kifurushi.");
    setBusy(true);
    try {
      const { data: requestId, error } = await supabase.rpc("submit_subscription_request", {
        p_plan: selected.id, p_price_tzs: amountDue, p_credit_applied_tzs: creditToUse,
        p_full_name: me.name || "Mteja", p_phone: me.contact || "", p_is_change: isChangeMode,
      });
      if (error) throw error;
      if (!requestId) throw new Error("Ombi halikuhifadhiwa. Tafadhali jaribu tena.");
      const savedRequest = { id: requestId, plan: selected.id, price_tzs: amountDue,
        credit_applied_tzs: creditToUse, admin_notes: isChangeMode ? "CHANGE_PLAN_REQUEST" : null };
      setPendingRequest(savedRequest);
      setSent(true);
      if (amountDue > 0) notify("Ombi limehifadhiwa. Tunaandaa malipo ya simu...");
      await startPayment(requestId);
    } catch (err) {
      notify(err?.message || "Imeshindikana kutuma ombi. Jaribu tena.");
    } finally { setBusy(false); }
  };

  return (
    <section className="set" style={{ padding: "20px 16px", maxWidth: 560, margin: "0 auto" }}>
      <h2 className="sec">{isChangeMode ? "Badili Kifurushi" : "Jiunge na Youflix"}</h2>
      <p className="help">{isChangeMode
        ? "Chagua kifurushi kipya. Kifurushi chako cha sasa kitaendelea hadi Admin athibitishe malipo na kuidhinisha ombi."
        : "Chagua kifurushi cha kujiunga. Kifurushi kitaanza baada ya malipo kuthibitishwa na Admin."}</p>
      {!me ? (
        <div className="toggle" style={{ marginTop: 16 }}>
          <span>Ingia kwenye akaunti yako ili kuomba kifurushi.</span>
          <button className="btn" onClick={onLogin}>Ingia</button>
        </div>
      ) : loadingPending ? (
        <p className="help">Inapakia ombi lako...</p>
      ) : isChangeMode && !hasActivePlan ? (
        <div className="toggle" style={{ marginTop: 16, display: "block" }}>
          <p className="help">Huna kifurushi kinachoendelea. Jiunge kwanza ili uweze kubadilisha kifurushi baadaye.</p>
          <a className="btn" href="#join" style={{ display: "inline-block", textDecoration: "none" }}>Jiunge na Youflix</a>
        </div>
      ) : !isChangeMode && hasActivePlan ? (
        <div className="toggle" style={{ marginTop: 16, display: "block" }}>
          <strong>Kifurushi chako kinaendelea.</strong>
          <p className="help">Huna haja ya kujiunga tena. Kifurushi chako cha sasa kitaendelea hadi tarehe yake ya mwisho.</p>
          <a className="btn" href="#settings" style={{ display: "inline-block", textDecoration: "none" }}>Angalia Kifurushi Changu</a>
          <a className="btn ghost" href="#change-package" style={{ display: "inline-block", textDecoration: "none", marginLeft: 8 }}>Badili Kifurushi</a>
        </div>
      ) : sent ? (
        <div className="toggle" style={{ marginTop: 16, display: "block" }}>
          <strong>{paymentStatus === "completed" ? "Malipo yamepokelewa." : paymentStatus === "failed" || paymentStatus === "expired" ? "Malipo hayajakamilika." : paymentStatus === "unpaid" ? "Tayari kuanzisha malipo." : "Ombi la malipo limetumwa."}</strong>
          <p className="help">Kifurushi: <b>{pendingRequest?.plan || selected.id}</b> · Kiasi: <b>{money(displayedDue)}</b></p>
          {displayedCredit > 0 && <p className="help">Youflix Credit iliyotumika: {money(displayedCredit)}</p>}
          {paymentStatus === "completed" ? <p className="help">LYNX imethibitisha malipo. Kifurushi kitaanza baada ya Admin kuidhinisha ombi lako.</p>
            : paymentStatus === "failed" || paymentStatus === "expired" || paymentStatus === "unpaid" ? <p className="help">Malipo hayajakamilika au hayajaanzishwa. Hakikisha namba na mtandao ni sahihi, kisha jaribu tena.</p>
            : <p className="help">Sandbox haiunganishi na simu halisi wala kutuma PIN. Inatumia namba ya majaribio kuiga matokeo ya malipo; hakuna fedha halisi zinazokatwa.</p>}
          {paymentError && <p className="help" style={{ color: "#ff6b75" }}>{paymentError}</p>}
          {paymentStatus === "completed" ? null : paymentStatus === "failed" || paymentStatus === "expired" || paymentError
            ? <button className="btn" type="button" disabled={paymentBusy} onClick={() => startPayment(pendingRequest?.id)}>{paymentBusy ? "Inatuma..." : paymentStatus === "unpaid" ? "Anzisha malipo sasa" : "Jaribu malipo tena"}</button>
            : <button className="btn" type="button" disabled={paymentBusy} onClick={checkPayment}>{paymentBusy ? "Inaangalia..." : "Angalia hali ya malipo"}</button>}
          <p className="help">Msaada: WhatsApp +255717001506.</p>
        </div>      ) : (
        <>
          {hasActivePlan && (
            <div className="toggle" style={{ marginTop: 16 }}>
              <span>Kifurushi cha sasa: <strong>{current.plan}</strong></span>
              <small>Hadi {new Date(current.ends_at).toLocaleDateString("sw-TZ")}</small>
            </div>
          )}
          <label className="help" style={{ display: "grid", gap: 8, marginTop: 16 }}>
            Namba ya simu ya majaribio (Sandbox)
            <input type="tel" inputMode="numeric" value={sandboxPhone} onChange={(e) => setSandboxPhone(e.target.value)} placeholder="255754123456" style={{ width: "100%", padding: 12, borderRadius: 10, background: "#151515", color: "#fff", border: "1px solid #555" }} />
            <small>Kwa jaribio lililofanikiwa, tumia namba inayoishia tarakimu yoyote isipokuwa 0000–0003. Namba inayoishia 0004 huchelewa takriban sekunde 30.</small>
          </label>
          <label className="help" style={{ display: "grid", gap: 8, marginTop: 16 }}>
            Mtandao wa simu wa kulipia
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}
              style={{ width: "100%", padding: 12, borderRadius: 10, background: "#151515", color: "#fff", border: "1px solid #555" }}>
              <option value="tigopesa">Mixx by Yas</option><option value="mpesa">M-Pesa</option>
              <option value="airtel">Airtel Money</option><option value="halopesa">HaloPesa</option>
            </select>
          </label>
          <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
            {PLANS.map((p) => (
              <button key={p.id} type="button" onClick={() => setPlan(p.id)}
                aria-pressed={plan === p.id}
                className={"toggle" + (plan === p.id ? " on" : "")}
                style={{ width: "100%", textAlign: "left", padding: 16, border: plan === p.id ? "2px solid #ff3445" : "1px solid var(--line, #444)", borderRadius: 12, background: "transparent", color: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span><strong>Kifurushi cha {p.id}</strong><small style={{ display: "block" }}>{p.days} siku</small></span>
                <strong>{money(p.price)}</strong>
              </button>
            ))}
          </div>
          <div className="toggle" style={{ marginTop: 16 }}>
            <span>Ulichagua: <strong>{selected.id}</strong></span>
            <strong>{money(selected.price)}</strong>
          </div>
          {creditBalance > 0 && <div className="toggle" style={{ marginTop: 10 }}>
            <span>Youflix Credit inayopatikana</span><strong>{money(creditBalance)}</strong>
          </div>}
          <div className="toggle" style={{ marginTop: 10 }}>
            <span>Kiasi cha kulipa baada ya Credit</span><strong>{money(amountDue)}</strong>
          </div>
          <p className="help">{hasActivePlan
            ? "Ombi lako litahitaji idhini ya Admin kabla ya kifurushi kubadilika."
            : "Hii ni Sandbox: hakuna PIN itakayotumwa kwenye simu halisi. Tumia namba ya majaribio iliyo hapa chini; hakuna fedha halisi zitakazokatwa."}</p>
          <button className="btn" type="button" disabled={busy || loadingPending} onClick={request}>
            {busy ? "Inatuma ombi..." : hasActivePlan ? "Omba Kubadilishiwa Kifurushi" : "Omba Kifurushi"}
          </button>
        </>
      )}
    </section>
  );
}

// Lead capture modal + local persistence + optional webhook
(function () {
  const qs = (s) => document.querySelector(s);
  const modal = qs("#lead-modal");
  const closeBtn = qs("#lead-close");
  const submitBtn = qs("#lead-submit");
  const errEl = qs("#lead-error");

  const fields = {
    name: qs("#lead-name"),
    email: qs("#lead-email"),
    phone: qs("#lead-phone"),
    state: qs("#lead-state"),
    service: qs("#lead-service"),
    consent: qs("#lead-consent"),
  };

  const STORAGE_KEY = "liq_leads_v1";
  let pending = null; // { proceed: fn, meta: any }

  function show() {
    modal.style.display = "grid";
  }
  function hide() {
    modal.style.display = "none";
  }

  function validate() {
    const name = fields.name.value.trim();
    const email = fields.email.value.trim();
    const phone = fields.phone.value.trim();
    const state = fields.state.value;
    const service = fields.service.value;
    const consent = fields.consent.checked;

    if (!name || !email || !phone) return { ok: false, msg: "Please fill name, email and phone." };
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, msg: "Please enter a valid email." };
    if (!/^\+?\d[\d\s-]{6,}$/.test(phone)) return { ok: false, msg: "Please enter a valid phone number." };
    if (!consent) return { ok: false, msg: "Please consent to be contacted to continue." };
    return { ok: true, data: { name, email, phone, state, service, consent, ts: Date.now(), utm: readUtm() } };
  }

  function readUtm() {
    const u = new URLSearchParams(window.location.search);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "ref"];
    const out = {};
    keys.forEach((k) => { const v = u.get(k); if (v) out[k] = v; });
    return out;
  }

  function saveLocal(lead) {
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch {}
    arr.push(lead);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
  }

  async function postWebhook(lead) {
    try {
      const url = window.LEADS_WEBHOOK;
      if (!url) return;
      await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) });
    } catch {
      // ignore network errors for demo
    }
  }

  function prefill() {
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const last = arr[arr.length - 1];
    if (last) {
      fields.name.value = last.name || "";
      fields.email.value = last.email || "";
      fields.phone.value = last.phone || "";
      fields.state.value = last.state || "MH";
      fields.service.value = last.service || "pricing";
    }
  }

  function onSubmit() {
    const res = validate();
    if (!res.ok) {
      errEl.textContent = res.msg;
      errEl.style.display = "block";
      return;
    }
    errEl.style.display = "none";
    const lead = res.data;
    saveLocal(lead);
    postWebhook(lead);
    hide();
    // Proceed to the pending action
    if (pending && typeof pending.proceed === "function") {
      try { pending.proceed(lead); } finally { pending = null; }
    }
    // Optional: confirmation toast
    setTimeout(() => {
      alert(`Thanks ${lead.name}, your request is in progress.`);
    }, 50);
  }

  closeBtn.addEventListener("click", hide);
  submitBtn.addEventListener("click", onSubmit);

  window.LeadGate = {
    open(opts) {
      pending = opts || {};
      prefill();
      show();
    },
  };
})();
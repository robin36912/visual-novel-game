// Liquetax Client Portal (demo, client-side only)
(function () {
  const el = (id) => document.getElementById(id);
  const authCard = el("auth-card");
  const portal = el("portal");
  const phoneEl = el("p-phone");
  const sendOtpBtn = el("p-send-otp");
  const otpEl = el("p-otp");
  const verifyBtn = el("p-verify");
  const deadlinesEl = el("p-deadlines");
  const invoicesEl = el("p-invoices");
  const docsEl = el("p-docs");
  const fileEl = el("p-doc");
  const exportIcsBtn = el("p-export-ics");
  const waRemind = el("p-wa-remind");
  const profileEl = el("p-profile");
  const logoutBtn = el("p-logout");

  const DEMO_OTP = "123456";
  const STORAGE_KEY = "liq_portal_v1";

  function saveState(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
  }

  function ensureSeed(state) {
    if (!state.deadlines) {
      // Three demo deadlines in next weeks
      const now = new Date();
      const addDays = (d) => {
        const n = new Date(now);
        n.setDate(n.getDate() + d);
        return n.toISOString().slice(0, 10);
      };
      state.deadlines = [
        { id: "gst-3b", title: "GST 3B filing", due: addDays(7), status: "On track" },
        { id: "tds-q2", title: "TDS quarterly return", due: addDays(18), status: "On track" },
        { id: "roc-afil", title: "ROC annual filing", due: addDays(30), status: "At risk" },
      ];
    }
    if (!state.invoices) {
      state.invoices = [
        { id: "INV-1024", amount: 2999, due: "2025-10-31", status: "Unpaid", link: "#" },
        { id: "INV-1023", amount: 2999, due: "2025-09-30", status: "Paid", link: "#" },
      ];
    }
    if (!state.docs) state.docs = [];
    return state;
  }

  function render(state) {
    deadlinesEl.innerHTML = "";
    state.deadlines.forEach((d) => {
      const li = document.createElement("li");
      li.textContent = `${d.title} — due ${d.due} — ${d.status}`;
      deadlinesEl.appendChild(li);
    });

    invoicesEl.innerHTML = "";
    state.invoices.forEach((i) => {
      const li = document.createElement("li");
      li.textContent = `${i.id}: ₹${fmt(i.amount)} — ${i.status} — due ${i.due}`;
      invoicesEl.appendChild(li);
    });

    docsEl.innerHTML = "";
    state.docs.forEach((f) => {
      const li = document.createElement("li");
      li.textContent = f.name + " (uploaded)";
      docsEl.appendChild(li);
    });

    profileEl.textContent = `Logged in as ${state.user?.phone || "unknown"}`;
  }

  function fmt(n) {
    try { return new Intl.NumberFormat("en-IN").format(Math.round(n)); }
    catch { return String(Math.round(n)); }
  }

  function exportICS(state) {
    const pad = (n) => (n < 10 ? "0" + n : "" + n);
    const toDateTime = (d) => {
      // 9am local converted to naive format
      const dt = new Date(d + "T09:00:00");
      return (
        dt.getUTCFullYear().toString() +
        pad(dt.getUTCMonth() + 1) +
        pad(dt.getUTCDate()) + "T" +
        pad(dt.getUTCHours()) +
        pad(dt.getUTCMinutes()) +
        "00Z"
      );
    };
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Liquetax//Compliance Calendar//EN",
    ];
    state.deadlines.forEach((d, idx) => {
      lines.push(
        "BEGIN:VEVENT",
        "UID:" + d.id + "@liquetax",
        "DTSTAMP:" + toDateTime(d.due),
        "DTSTART:" + toDateTime(d.due),
        "DTEND:" + toDateTime(d.due),
        "SUMMARY:" + d.title,
        "DESCRIPTION:Compliance deadline via Liquetax portal",
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "liquetax_compliance.ics";
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(url);
    a.remove();
  }

  function updateWhatsApp(state) {
    const summary = state.deadlines
      .map((d) => `${d.title} — ${d.due} (${d.status})`)
      .join("\n");
    const msg = encodeURIComponent(
      `Please remind me about these upcoming deadlines:\n${summary}\n\n— Sent from Liquetax Portal`
    );
    waRemind.href = `https://wa.me/?text=${msg}`;
  }

  function loginFlow() {
    const state = ensureSeed(loadState());
    const loggedIn = !!state.user;
    authCard.style.display = loggedIn ? "none" : "block";
    portal.style.display = loggedIn ? "block" : "none";
    if (loggedIn) {
      render(state);
      updateWhatsApp(state);
    }
  }

  // Auth events
  sendOtpBtn.addEventListener("click", () => {
    // In production, send OTP via WhatsApp template or SMS
    alert("Demo OTP sent: " + DEMO_OTP);
  });
  verifyBtn.addEventListener("click", () => {
    if (otpEl.value.trim() === DEMO_OTP) {
      const state = ensureSeed(loadState());
      state.user = { phone: phoneEl.value.trim() || "Unknown" };
      saveState(state);
      loginFlow();
    } else {
      alert("Invalid OTP in demo. Use 123456.");
    }
  });
  logoutBtn.addEventListener("click", () => {
    const state = ensureSeed(loadState());
    delete state.user;
    saveState(state);
    loginFlow();
  });

  // Docs upload (names only in demo)
  fileEl.addEventListener("change", () => {
    const f = fileEl.files?.[0];
    if (!f) return;
    const state = ensureSeed(loadState());
    state.docs.push({ name: f.name, uploadedAt: Date.now() });
    saveState(state);
    render(state);
    fileEl.value = "";
  });

  exportIcsBtn.addEventListener("click", () => exportICS(ensureSeed(loadState())));

  // Init
  loginFlow();
})();
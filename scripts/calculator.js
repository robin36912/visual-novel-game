// Simple Pricing Wizard for Liquetax demo
(function () {
  const el = (id) => document.getElementById(id);
  const turnoverEl = el("pw-turnover");
  const stateEl = el("pw-state");
  const btypeEl = el("pw-btype");
  const svc = {
    gst: el("svc-gst"),
    it: el("svc-it"),
    books: el("svc-books"),
    payroll: el("svc-payroll"),
  };
  const amtEl = el("pw-amount");
  const breakdownEl = el("pw-breakdown");
  const copyBtn = el("pw-copy");
  const waBtn = el("pw-wa");
  const resetBtn = el("pw-reset");

  function parseTurnover() {
    const v = Number(turnoverEl.value || 0);
    return isFinite(v) && v >= 0 ? v : 0;
  }

  function tierBase(turnover, btype) {
    // Simple tiering logic (INR)
    let base;
    if (turnover <= 2000000) base = 1999;
    else if (turnover <= 5000000) base = 2999;
    else if (turnover <= 10000000) base = 4499;
    else base = 6999;

    // Company forms often require more compliance
    const btypeAdj = btype === "pvtltd" || btype === "llp" ? 500 : 0;
    return base + btypeAdj;
  }

  function stateAdj(state) {
    // Minimal regional adjustment placeholder
    switch (state) {
      case "DL":
      case "MH":
        return 200;
      case "KA":
      case "TN":
        return 100;
      default:
        return 0;
    }
  }

  function servicesAddons(sel) {
    let sum = 0;
    const lines = [];
    if (sel.gst) {
      sum += 600;
      lines.push("GST monthly filing: ₹600");
    }
    if (sel.it) {
      sum += 400;
      lines.push("Income Tax return: ₹400");
    }
    if (sel.books) {
      sum += 1200;
      lines.push("Bookkeeping: ₹1,200");
    }
    if (sel.payroll) {
      sum += 800;
      lines.push("Payroll (≤10 emp.): ₹800");
    }
    return { sum, lines };
  }

  function formatINR(n) {
    // Basic Indian numbering format
    try {
      return new Intl.NumberFormat("en-IN").format(Math.round(n));
    } catch {
      return String(Math.round(n));
    }
  }

  function compute() {
    const t = parseTurnover();
    const st = stateEl.value;
    const bt = btypeEl.value;
    const sel = {
      gst: svc.gst.checked,
      it: svc.it.checked,
      books: svc.books.checked,
      payroll: svc.payroll.checked,
    };

    const base = tierBase(t, bt);
    const sAdj = stateAdj(st);
    const { sum: addons, lines } = servicesAddons(sel);
    const monthly = Math.max(999, base + sAdj + addons);

    amtEl.textContent = `₹${formatINR(monthly)}/mo`;

    const assumptions = [
      `Turnover: ₹${formatINR(t)}`,
      `State: ${stateEl.options[stateEl.selectedIndex]?.text || st}`,
      `Business type: ${btypeEl.options[btypeEl.selectedIndex]?.text || bt}`,
      "",
      `Base plan: ₹${formatINR(base)}`,
      `Regional adjustment: ₹${formatINR(sAdj)}`,
      ...(lines.length ? lines : ["No add‑ons selected"]),
      "",
      "Note: Final quote may vary after a CA reviews your workload and filings.",
    ].join("\n");

    breakdownEl.textContent = assumptions;

    const msg = encodeURIComponent(
      `Hi Liquetax, I'd like to discuss this estimate:\n` +
        `Amount: ₹${formatINR(monthly)}/mo\n\n` +
        assumptions
    );
    waBtn.href = `https://wa.me/?text=${msg}`;
  }

  function reset() {
    turnoverEl.value = "";
    stateEl.value = "MH";
    btypeEl.value = "prop";
    svc.gst.checked = true;
    svc.it.checked = true;
    svc.books.checked = false;
    svc.payroll.checked = false;
    amtEl.textContent = "—";
    breakdownEl.textContent = "Fill inputs to see a detailed breakdown.";
    waBtn.href = "#";
  }

  // Events
  [turnoverEl, stateEl, btypeEl, svc.gst, svc.it, svc.books, svc.payroll].forEach((n) => {
    n && n.addEventListener("input", compute);
    n && n.addEventListener("change", compute);
  });
  copyBtn.addEventListener("click", async () => {
    const text = `Estimate from Liquetax\n${amtEl.textContent}\n\n${breakdownEl.textContent}`;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy estimate"), 1200);
    } catch {
      // fallback
      alert("Copied:\n\n" + text);
    }
  });
  resetBtn.addEventListener("click", reset);

  // Initial
  compute();
})();
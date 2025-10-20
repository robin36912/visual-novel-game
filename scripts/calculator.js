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
  const pdfBtn = el("pw-pdf");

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

  function downloadPDF() {
    const title = "Liquetax Estimate";
    const amount = amtEl.textContent || "";
    const details = breakdownEl.textContent || "";
    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
  body { font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; color:#111; }
  .wrap { max-width: 720px; margin: 24px auto; }
  h1 { font-size: 20px; margin: 0 0 8px; }
  .amount { font-size: 26px; font-weight: 700; margin-bottom: 8px; }
  pre { white-space: pre-wrap; background: #fafafa; border: 1px solid #eee; padding: 12px; border-radius: 8px; }
  .muted { color: #666; font-size: 12px; margin-top: 6px; }
  @media print {
    a { display: none; }
  }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${title}</h1>
    <div class="amount">${amount}</div>
    <pre>${details.replace(/[<>]/g, (m) => ({ "<": "&lt;", ">": "&gt;" }[m]))}</pre>
    <div class="muted">This is an indicative estimate; final pricing may vary after CA review.</div>
  </div>
  <script>window.addEventListener('load', () => window.print());</script>
</body>
</html>
    `.trim();

    const w = window.open("", "_blank", "noopener");
    if (!w) return alert("Please allow popups to download PDF.");
    w.document.write(html);
    w.document.close();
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
  // Gate WhatsApp click behind lead modal
  waBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const href = waBtn.href;
    if (window.LeadGate && typeof window.LeadGate.open === "function") {
      window.LeadGate.open({
        action: "whatsapp",
        proceed: () => window.open(href, "_blank", "noopener"),
      });
    } else {
      window.open(href, "_blank", "noopener");
    }
  });
  // Gate PDF behind lead modal
  pdfBtn && pdfBtn.addEventListener("click", (e) => {
    e.preventDefault();
    if (window.LeadGate && typeof window.LeadGate.open === "function") {
      window.LeadGate.open({
        action: "pdf",
        proceed: () => downloadPDF(),
      });
    } else {
      downloadPDF();
    }
  });

  // Initial
  compute();
})();
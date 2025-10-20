// GST Scheme Comparator (client-side, indicative only)
(function () {
  const el = (id) => document.getElementById(id);
  const tEl = el("gst-turnover");
  const intraEl = el("gst-intra");
  const resultEl = el("gst-result");
  const copyBtn = el("gst-copy");
  const waBtn = el("gst-wa");

  function fmt(n) {
    try { return new Intl.NumberFormat("en-IN").format(Math.round(n)); }
    catch { return String(Math.round(n)); }
  }

  function compute() {
    const t = Number(tEl.value || 0);
    const intra = intraEl.value === "yes";

    if (!t || t <= 0) {
      resultEl.textContent = "Enter values to compare Composition vs Regular schemes.";
      waBtn.href = "#";
      return;
    }

    // Very simplified assumptions:
    // Composition: tax rate ~1% on turnover, limited ITC, intra-state only ideal.
    // Regular: assume output tax 12% and input credit offsets 6% net effective.
    const compTax = t * 0.01;
    const regularEffective = t * 0.06;

    const compCap = intra ? 15000000 : 0; // composition recommended under 1.5 cr and intra-state
    const compAllowed = intra && t <= compCap;

    const better = compAllowed && compTax < regularEffective ? "Composition" : "Regular";
    const diff = Math.abs(regularEffective - compTax);

    const lines = [
      `Turnover: ₹${fmt(t)}`,
      `Intra-state only: ${intra ? "Yes" : "No"}`,
      "",
      `Composition (≈1% on turnover): ₹${fmt(compTax)}`,
      `Regular (≈6% net effective after ITC): ₹${fmt(regularEffective)}`,
      "",
      `Suggested: ${better} scheme`,
      `Estimated difference: ₹${fmt(diff)}/year`,
      "",
      "Note: This is a simplified estimate. Work with a CA to validate your eligibility and cash-flow impact."
    ];

    resultEl.textContent = lines.join("\n");

    const msg = encodeURIComponent(`Hi Liquetax, GST scheme check:\n${lines.join("\n")}`);
    waBtn.href = `https://wa.me/?text=${msg}`;
  }

  [tEl, intraEl].forEach((n) => {
    n && n.addEventListener("input", compute);
    n && n.addEventListener("change", compute);
  });

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(resultEl.textContent);
      copyBtn.textContent = "Copied!";
      setTimeout(() => (copyBtn.textContent = "Copy comparison"), 1200);
    } catch {
      alert("Copied:\n\n" + resultEl.textContent);
    }
  });

  compute();
})();
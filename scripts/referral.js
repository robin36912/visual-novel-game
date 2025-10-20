// Referral Program (client-side demo)
(function () {
  const el = (id) => document.getElementById(id);
  const genBtn = el("ref-generate");
  const copyBtn = el("ref-copy");
  const waLink = el("ref-wa");
  const linkEl = el("ref-link");
  const ackEl = el("ref-ack");

  function getOrCreateCode() {
    let code = localStorage.getItem("ref_code_v1");
    if (!code) {
      code = "LIQ-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      localStorage.setItem("ref_code_v1", code);
    }
    return code;
  }

  function currentBase() {
    return window.location.origin + window.location.pathname.replace(/portal\.html$/, "index.html");
  }

  function buildLink() {
    const code = getOrCreateCode();
    const url = `${currentBase()}?ref=${encodeURIComponent(code)}`;
    linkEl.textContent = url;
    const msg = encodeURIComponent(
      `I have been using Liquetax for compliance.\nUse my referral link to get credits: ${url}`
    );
    waLink.href = `https://wa.me/?text=${msg}`;
  }

  function copy() {
    const url = linkEl.textContent.trim();
    if (!url) return;
    navigator.clipboard.writeText(url).then(
      () => {
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy link"), 1000);
      },
      () => alert("Copied:\n\n" + url)
    );
  }

  function checkReferralParam() {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) {
      sessionStorage.setItem("referred_by", ref);
      ackEl.textContent = `Welcome! Referral code detected: ${ref}. Your credits will be applied on signup.`;
    }
  }

  genBtn.addEventListener("click", buildLink);
  copyBtn.addEventListener("click", copy);

  // Init
  checkReferralParam();
  // Precompute if code exists
  if (localStorage.getItem("ref_code_v1")) buildLink();
})();
// Liquetax CA Assistant (client-side demo chatbot)
(function () {
  const openBtn = document.getElementById("chat-open");
  const widget = document.getElementById("chat-widget");
  const closeBtn = document.getElementById("chat-close");
  const body = document.getElementById("chat-body");
  const input = document.getElementById("chat-input");
  const send = document.getElementById("chat-send");

  const faq = [
    { q: /gst|g.s.t/i, a: "For GST registration, typical documents include PAN, Aadhaar, business proof, and bank details. Registration usually completes in 3–7 days." },
    { q: /incorporation|company|pvt|llp/i, a: "For company incorporation, we help with name approval, DIN, DSC, MOA/AOA, and filing with MCA. Typical timeline: 5–10 working days." },
    { q: /composition|regular/i, a: "Composition suits intra-state sellers with lower turnover; Regular allows ITC. Use our GST comparator below to get a quick indication and ask for a CA review." },
    { q: /due|deadline|calendar/i, a: "See the compliance calendar in the Client Portal for your entity type and state. Enable WhatsApp reminders during onboarding." },
    { q: /price|fees|charges|plan/i, a: "Try the Pricing Wizard above for an estimate. Final quotes may vary after workload review by a CA." }
  ];

  function push(role, text) {
    const wrap = document.createElement("div");
    wrap.style.margin = "6px 0";
    const bubble = document.createElement("div");
    bubble.style.display = "inline-block";
    bubble.style.maxWidth = "88%";
    bubble.style.padding = "8px 10px";
    bubble.style.borderRadius = "10px";
    bubble.style.whiteSpace = "pre-wrap";
    bubble.style.wordBreak = "break-word";
    if (role === "user") {
      wrap.style.textAlign = "right";
      bubble.style.background = "#111";
      bubble.style.color = "#fff";
    } else {
      bubble.style.background = "#fff";
      bubble.style.border = "1px solid #eee";
      bubble.style.color = "#111";
    }
    bubble.textContent = text;
    wrap.appendChild(bubble);
    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
  }

  function answer(msg) {
    // Try FAQ
    const hit = faq.find(f => f.q.test(msg));
    if (hit) {
      push("assistant", hit.a + "\n\nWould you like a CA to review your case? Share details and we’ll get back fast.");
      injectHandoff();
      return;
    }
    // Fallback: escalate
    push("assistant", "I’ll connect you to our CA pod. Please add your name and phone so we can reach out.");
    injectHandoff();
  }

  function injectHandoff() {
    const form = document.createElement("div");
    form.style.margin = "6px 0";
    form.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr;gap:6px;background:#fff;border:1px solid #eee;padding:8px 10px;border-radius:10px;">
        <input id="co-name" placeholder="Your name" style="padding:8px;border:1px solid #ddd;border-radius:8px;"/>
        <input id="co-phone" placeholder="Phone (WhatsApp)" style="padding:8px;border:1px solid #ddd;border-radius:8px;"/>
        <button id="co-send" style="padding:8px 10px;border:none;border-radius:8px;background:#111;color:#fff;cursor:pointer;">Send to CA pod</button>
      </div>`;
    body.appendChild(form);
    body.scrollTop = body.scrollHeight;

    form.querySelector("#co-send").addEventListener("click", () => {
      const name = form.querySelector("#co-name").value.trim();
      const phone = form.querySelector("#co-phone").value.trim();
      const transcript = Array.from(body.querySelectorAll("div > div")).map(n => n.textContent).join("\n---\n");
      const msg = encodeURIComponent(`New inquiry for Liquetax CA pod:\nName: ${name}\nPhone: ${phone}\n\nTranscript:\n${transcript}`);
      window.open(`https://wa.me/?text=${msg}`, "_blank", "noopener");
      push("assistant", "Thanks! We’ve sent this to our CA pod. You’ll hear from us shortly.");
    });
  }

  function open() { widget.style.display = "block"; if (body.childElementCount === 0) push("assistant", "Hi! I’m the Liquetax CA Assistant.\nAsk about GST, incorporation, filings, or pricing."); }
  function close() { widget.style.display = "none"; }

  openBtn && openBtn.addEventListener("click", open);
  closeBtn && closeBtn.addEventListener("click", close);
  send && send.addEventListener("click", () => {
    const v = input.value.trim();
    if (!v) return;
    push("user", v);
    input.value = "";
    setTimeout(() => answer(v), 150);
  });
  input && input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      send.click();
    }
  });
})();
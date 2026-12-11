/* ZWEIERLEI Studio — Temporäres Test-Passwort-Fenster (einfach entfernbar für Go-Live) */
(() => {
  "use strict";

  // SHA-256 von kleingeschriebenem Test-Passwort
  const EXPECTED_HASH = "46150fbedc9b1ecbf5a56f5b4bebe2139215feed894ae4846eed3b68c4ab26e2";
  const STORAGE_KEY = "zweierlei_preview_gate_v1";

  let resolveReady;
  window.__zweierleiGateReady = new Promise((res) => { resolveReady = res; });

  const gate = document.querySelector("[data-preview-gate]");
  const form = document.querySelector("[data-gate-form]");
  const input = document.querySelector("[data-gate-input]");
  const errEl = document.querySelector("[data-gate-error]");
  const codeToggle = document.querySelector("[data-code-toggle]");
  const codePlus = document.querySelector("[data-code-plus]");
  const notifyForm = document.querySelector("[data-notify-form]");
  const notifyInput = document.querySelector("[data-notify-input]");
  const notifyStatus = document.querySelector("[data-notify-status]");

  function unlock() {
    try { sessionStorage.setItem(STORAGE_KEY, EXPECTED_HASH); } catch {}
    if (input) input.blur();
    document.documentElement.classList.remove("gate-locked");
    if (gate) {
      gate.setAttribute("aria-hidden", "true");
      gate.hidden = true;
    }
    window.scrollTo(0, 0);
    resolveReady();
  }

  // Bereits in dieser Browser-Sitzung entsperrt?
  let saved = "";
  try { saved = sessionStorage.getItem(STORAGE_KEY) || ""; } catch {}
  if (saved === EXPECTED_HASH) {
    unlock();
    return;
  }

  async function sha256Hex(str) {
    const data = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  if (gate) {
    gate.hidden = false;
    gate.setAttribute("aria-hidden", "false");
  }

  // Aufklappbarer Zugangscode ("ZUGANGSCODE EINGEBEN +")
  if (codeToggle && form) {
    codeToggle.addEventListener("click", () => {
      const opening = form.hidden;
      form.hidden = !opening;
      codeToggle.setAttribute("aria-expanded", String(opening));
      if (codePlus) codePlus.textContent = opening ? "−" : "+";
      if (errEl) errEl.textContent = "";
      if (opening && input && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
        setTimeout(() => input.focus(), 40);
      }
    });
  }

  // E-Mail-Benachrichtigung (bis Brevo angebunden ist, sauber über Mailto + Feedback)
  if (notifyForm) {
    notifyForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = (notifyInput?.value || "").trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (notifyStatus) notifyStatus.textContent = "Bitte gib eine gültige E-Mail-Adresse ein.";
        return;
      }
      if (window.umami && typeof window.umami.track === "function") {
        try { window.umami.track("drop-benachrichtigung"); } catch {}
      }
      if (notifyStatus) {
        notifyStatus.textContent = "Danke! Dein Mailprogramm öffnet sich kurz zur Bestätigung an hi@zweierlei.studio.";
      }
      const subject = encodeURIComponent("Bescheid geben beim nächsten ZWEIERLEI Drop");
      const body = encodeURIComponent(`Hallo Kathi & Soni,\n\nbitte gebt mir unter ${email} gern Bescheid, sobald euer Shop für den nächsten Drop öffnet!\n`);
      window.location.href = `mailto:hi@zweierlei.studio?subject=${subject}&body=${body}`;
    });
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (errEl) errEl.textContent = "";
      const val = (input?.value || "").trim().toLowerCase();
      if (!val) {
        if (errEl) errEl.textContent = "Bitte Zugangscode eingeben.";
        return;
      }
      try {
        const hash = await sha256Hex(val);
        if (hash === EXPECTED_HASH) {
          unlock();
        } else {
          if (errEl) errEl.textContent = "Zugangscode stimmt nicht. Bitte erneut versuchen.";
          if (input) { input.select(); input.focus(); }
        }
      } catch {
        if (errEl) errEl.textContent = "Bitte über HTTPS öffnen.";
      }
    });
  }
})();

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
  const notifyLead = document.querySelector("[data-notify-lead]");
  const notifyConfirmed = document.querySelector("[data-notify-confirmed]");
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

  // E-Mail-Benachrichtigung direkt an Brevo ("Drop-Warteliste" mit Double-Opt-In)
  const BREVO_FORM_ACTION = "https://43315511.sibforms.com/serve/MUIFAEfsH7gfpM4O_2g7sBLOR97pn_L4M9KfXtFqSbUZTmEXiXvsaYCcRex9V4-HXxCx6DAPfC73BnN9EJDgWsRaXRUv_EMpjRKmi7bIJBfBnuiPZmoOIaoX5jZTW_IfrXdAlPPcfiqkyS5mJIRjqDZk7eREEgVQhjXSNjhAWbTFAscnz3vcngJtJdv4PTX4NXjvHYqwBcfXsPmJzw==";

  if (new URLSearchParams(location.search).get("bestaetigt") === "1") {
    if (notifyConfirmed) notifyConfirmed.hidden = false;
    if (notifyLead) notifyLead.hidden = true;
    if (notifyForm) notifyForm.hidden = true;
    if (notifyStatus) {
      notifyStatus.textContent = "";
      notifyStatus.classList.remove("is-notice");
    }
    try {
      const cleanUrl = new URL(location.href);
      cleanUrl.searchParams.delete("bestaetigt");
      history.replaceState({}, "", cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
    } catch {}
  }

  if (notifyForm) {
    notifyForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = (notifyInput?.value || "").trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (notifyStatus) notifyStatus.textContent = "Bitte gib eine gültige E-Mail-Adresse ein.";
        return;
      }
      const submitBtn = notifyForm.querySelector("button[type='submit']");
      if (submitBtn) submitBtn.disabled = true;
      if (notifyStatus) notifyStatus.textContent = "Wird eingetragen …";

      try {
        const body = new URLSearchParams();
        body.append("EMAIL", email);
        body.append("email_address_check", "");
        body.append("locale", "de");
        body.append("html_type", "simple");

        await fetch(BREVO_FORM_ACTION, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString(),
        });

        if (window.umami && typeof window.umami.track === "function") {
          try { window.umami.track("drop-benachrichtigung"); } catch {}
        }
        if (notifyInput) notifyInput.value = "";
        if (notifyStatus) {
          notifyStatus.classList.add("is-notice");
          notifyStatus.textContent = "Fast geschafft – schau kurz in dein Postfach und bestätige deine E-Mail-Adresse.";
        }
      } catch {
        if (notifyStatus) {
          notifyStatus.textContent = "Hat gerade nicht geklappt – schreib uns gern kurz an hi@zweierlei.studio.";
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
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

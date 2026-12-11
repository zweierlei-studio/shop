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
  // Nur auf Desktop automatisch fokussieren, um iOS-Safari-Auto-Zoom zu vermeiden
  if (input && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    setTimeout(() => input.focus(), 60);
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (errEl) errEl.textContent = "";
      const val = (input?.value || "").trim().toLowerCase();
      if (!val) {
        if (errEl) errEl.textContent = "Bitte Passwort eingeben.";
        return;
      }
      try {
        const hash = await sha256Hex(val);
        if (hash === EXPECTED_HASH) {
          unlock();
        } else {
          if (errEl) errEl.textContent = "Passwort stimmt nicht. Bitte erneut versuchen.";
          if (input) { input.select(); input.focus(); }
        }
      } catch {
        if (errEl) errEl.textContent = "Bitte über HTTPS öffnen.";
      }
    });
  }
})();

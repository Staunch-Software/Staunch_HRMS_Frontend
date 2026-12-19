import React, { useEffect, useRef } from "react";

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT;
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => { loading = null; reject(Error("The verification check could not load.")); };
      document.head.appendChild(script);
    });
  }
  return loading;
}

// Cloudflare Turnstile. Renders nothing when the server has no site key.
// onToken receives the token, or "" when it expires or fails.
export default function Turnstile({ siteKey, action, onToken }) {
  const box = useRef(null);
  const latest = useRef(onToken);
  latest.current = onToken;
  useEffect(() => {
    if (!siteKey) return undefined;
    let id = null;
    let active = true;
    loadTurnstile().then(api => {
      if (!active || !box.current) return;
      id = api.render(box.current, {
        sitekey: siteKey, action,
        callback: token => latest.current(token),
        "expired-callback": () => latest.current(""),
        "error-callback": () => latest.current(""),
      });
    }).catch(() => latest.current(""));
    return () => { active = false; if (id !== null && window.turnstile) window.turnstile.remove(id); };
  }, [siteKey, action]);
  return siteKey ? <div ref={box} /> : null;
}

export const resetTurnstile = () => { try { window.turnstile?.reset(); } catch {} };

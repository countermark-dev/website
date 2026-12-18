// countermark.sh page views: one anonymous event per page load, so we know
// which pages people read. No cookies, no stored ID, and only the page path
// and the site you came from leave the browser, to this site. Nothing is sent when
// Do Not Track or Global Privacy Control is on, or in a browser where the
// owner turned on "this is me". See /privacy.
(() => {
  try {
    const h = location.hash;
    if (h === "#cm-me-on" || h === "#cm-me-off") {
      if (h === "#cm-me-on") localStorage.setItem("cm-me", "1");
      else localStorage.removeItem("cm-me");
      history.replaceState(null, "", location.pathname + location.search);
      const p = document.createElement("p");
      p.setAttribute("role", "status");
      p.textContent = h === "#cm-me-on" ? "This browser's visits are now left out of the page counts." : "This browser's visits count again.";
      p.style.cssText = "position:fixed;left:1rem;bottom:1rem;z-index:99;margin:0;padding:.7rem 1rem;border-radius:10px;background:#111114;color:#fff;font:15px/1.4 system-ui,sans-serif";
      document.addEventListener("DOMContentLoaded", () => { document.body.append(p); setTimeout(() => p.remove(), 6000); });
      return;
    }
    if (location.hostname !== "countermark.sh" || localStorage.getItem("cm-me") === "1") return;
    if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;
    let ref = "";
    try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch { ref = ""; }
    if (ref === location.hostname) ref = "";
    const body = JSON.stringify({ path: location.pathname, ref });
    // Our own /api/pv adds the key and sends the count on, so PostHog gets
    // no IP address from your browser.
    if (!(navigator.sendBeacon && navigator.sendBeacon("/api/pv", new Blob([body], { type: "application/json" })))) {
      fetch("/api/pv", { method: "POST", body, keepalive: true, credentials: "omit", headers: { "Content-Type": "application/json" } }).catch(() => {});
    }
  } catch { /* never let counting break a page */ }
})();

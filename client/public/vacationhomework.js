/* Vacation Homework pages — thin renderer.
   All content comes from the backend API: /api/vacation-homework
   (Vercel function in production, Vite middleware locally). */

(function () {
  "use strict";

  // ── Inline icons (lucide-style) ──
  var ICON = {
    calendar:
      '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>',
    book:
      '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>',
    arrowRight:
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    arrowLeft:
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>',
    download:
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>',
    file:
      '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>',
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ── Renderers (pure functions of API data) ──
  function renderIndex(data) {
    var p = data.page;
    var cards = (data.classes || [])
      .map(function (c) {
        return (
          '<a class="class-card" href="' +
          esc(c.pageUrl) +
          '" style="background:' + esc(c.gradient) + ";box-shadow:" + esc(c.boxShadow) + ';">' +
          ICON.book +
          "<div><h3>" + esc(c.title) + "</h3><p>" + esc(p.cardDesc) + "</p></div>" +
          '<span class="pill">' + esc(p.cardPill) + ICON.arrowRight + "</span>" +
          "</a>"
        );
      })
      .join("");

    return (
      '<section class="section"><div class="hero-banner">' +
      ICON.calendar +
      "<div><h1>" + esc(p.heroTitle) + "</h1><p>" + esc(p.heroDesc) + "</p></div>" +
      '<span class="pill">' + esc(p.heroPill) + ICON.arrowRight + "</span>" +
      "</div></section>" +
      '<section class="section"><h2 class="section-title">' + esc(p.sectionTitle) + "</h2>" +
      '<div class="class-grid">' + cards + "</div>" +
      '<p class="hint">' + esc(p.hint) + "</p></section>"
    );
  }

  function renderClass(data) {
    var p = data.page;
    var c = (data.classes || [])[0];
    if (!c) return renderError(p.error, "/vacationhomework.html", p.backLink);

    var action = c.available
      ? '<a class="btn-download" href="' + esc(c.downloadUrl) + '" download>' +
        esc(p.downloadLabel) + ICON.download + "</a>"
      : '<span class="btn-download is-pending">' + esc(p.pendingLabel) + "</span>";

    return (
      '<section class="section">' +
      '<a class="back-link" href="/vacationhomework.html">' + ICON.arrowLeft + esc(p.backLink) + "</a>" +
      '<div class="hero-banner">' + ICON.calendar +
      "<div><h1>" + esc(p.heroTitle) + "</h1><p>" + esc(p.heroDesc) + "</p></div>" +
      '<span class="pill">' + esc(p.heroPill) + ICON.download + "</span>" +
      "</div></section>" +
      '<section class="section"><div class="pdf-card"><div class="info">' +
      '<div class="icon">' + ICON.file + "</div><div><h3>" + esc(p.cardTitle) + "</h3><p>" +
      esc(p.cardDesc) + "</p></div></div>" + action + "</div>" +
      '<p class="hint">' + esc(p.hint) + "</p></section>"
    );
  }

  function renderError(message, href, linkLabel) {
    return (
      '<div class="error-state">⚠️ ' + esc(message) +
      '<br /><br /><a href="' + esc(href) + '">← ' + esc(linkLabel) + "</a></div>"
    );
  }

  // ── Theme toggle (same key as the main app) ──
  function bindTheme() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", cur);
      document.documentElement.style.colorScheme = cur;
      try { localStorage.setItem("sanskritlab-theme", cur); } catch (e) { /* ignore */ }
    });
  }

  // ── Boot ──
  function boot() {
    bindTheme();
    var app = document.getElementById("app");
    if (!app) return;

    var body = document.body;
    var page = body.getAttribute("data-page");
    var api = "/api/vacation-homework";
    if (page === "class") {
      api += "?class=" + encodeURIComponent(body.getAttribute("data-class") || "");
    }

    fetch(api, { headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (data) {
        if (data.page && data.page.docTitle) document.title = data.page.docTitle;
        app.innerHTML = page === "class" ? renderClass(data) : renderIndex(data);
      })
      .catch(function () {
        var fallback =
          page === "class"
            ? { error: "कक्षा लोड नहीं हो सकी — कृपया दोबारा प्रयास करें।", backLink: "सभी कक्षाएँ" }
            : { error: "कक्षाएँ लोड नहीं हो सकीं — कृपया दोबारा प्रयास करें।", backLink: "मुख्य पृष्ठ" };
        var href = page === "class" ? "/vacationhomework.html" : "/";
        app.innerHTML = renderError(fallback.error, href, fallback.backLink);
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

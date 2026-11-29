/* Remplaçant minimal de app.js pour l'aperçu uniquement (le vrai app.js n'a pas été transmis) :
   compteur, onglets du programme, menu mobile, retour en haut. */
(function () {
  "use strict";
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  var target = Date.UTC(2027, 3, 15, 0, 0, 0);
  function tick() {
    var s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    var set = function (id, v) { var el = document.getElementById(id); if (el && el.textContent !== String(v)) el.textContent = v; };
    set("days", Math.floor(s / 86400)); set("hours", pad(Math.floor(s % 86400 / 3600)));
    set("minutes", pad(Math.floor(s % 3600 / 60))); set("seconds", pad(s % 60));
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (document.getElementById("days")) { tick(); setInterval(tick, 1000); }
    var tabs = [].slice.call(document.querySelectorAll(".program-tabs [role=tab]"));
    var panels = [].slice.call(document.querySelectorAll(".interactive-program > article"));
    function show(i) {
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      panels.forEach(function (p, k) { p.hidden = k !== i; });
    }
    if (tabs.length && panels.length) { tabs.forEach(function (t, i) { t.addEventListener("click", function () { show(i); }); }); show(0); }
    var top = document.querySelector(".back-top");
    if (top) {
      window.addEventListener("scroll", function () { top.hidden = window.scrollY < 600; }, { passive: true });
      top.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });
    }
    document.querySelectorAll(".mobile-menu nav a").forEach(function (a) {
      a.addEventListener("click", function () { var d = a.closest("details"); if (d) d.open = false; });
    });
  });
})();

/* Version publique sans photos : on retire les images absentes et les commandes du diaporama. */
(function () {
  function drop(img) { var fig = img.closest(".profile-card"); img.remove(); if (fig) fig.classList.add("no-photo"); }
  document.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG" && !e.target.classList.contains("official-logo")) drop(e.target); }, true);
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("img:not(.official-logo)").forEach(function (img) { if (img.complete && img.naturalWidth === 0) drop(img); });
    document.querySelectorAll(".slideshow-controls").forEach(function (c) { c.remove(); });
  });
})();

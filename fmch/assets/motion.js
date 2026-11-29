/* FMCH — animations : fond topographique, arc doré, titres mot à mot, apparitions au défilement. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Fond topographique (courbes de niveau qui dérivent lentement) ----------
  function topo(host, o) {
    var c = document.createElement("canvas");
    c.className = "fx-topo";
    c.setAttribute("aria-hidden", "true");
    host.insertBefore(c, host.firstChild);
    var ctx = c.getContext("2d"), w = 0, h = 0, raf = 0, visible = true, t0 = performance.now();
    function size() {
      var r = host.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function draw(now) {
      var t = (now - t0) / 1000 * (o.speed || 1);
      ctx.clearRect(0, 0, w, h);
      var cx = w * o.cx + Math.sin(t * 0.07) * 30, cy = h * o.cy + Math.cos(t * 0.05) * 20;
      var step = o.step || 34, rings = Math.ceil(Math.hypot(w, h) / step) + 2;
      for (var k = 1; k <= rings; k++) {
        var base = k * step;
        ctx.beginPath();
        for (var a = 0; a <= 6.3; a += 0.045) {
          var wob = 1 + 0.085 * Math.sin(3 * a + k * 0.35 + t * 0.25) + 0.05 * Math.cos(5 * a - k * 0.22 - t * 0.18) + 0.03 * Math.sin(7 * a + t * 0.1);
          var x = cx + Math.cos(a) * base * wob * 1.35, y = cy + Math.sin(a) * base * wob * 0.82;
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        var gold = k % 6 === 0;
        ctx.strokeStyle = gold ? "rgba(255,194,41," + (o.gold || 0.26) + ")" : "rgba(160,190,230," + (o.blue || 0.09) + ")";
        ctx.lineWidth = gold ? 1.3 : 1;
        ctx.stroke();
      }
    }
    function loop(now) { draw(now); if (visible && !reduce) raf = requestAnimationFrame(loop); }
    size(); draw(performance.now());
    if (!reduce) {
      raf = requestAnimationFrame(loop);
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) {
          visible = es[0].isIntersecting;
          cancelAnimationFrame(raf);
          if (visible) raf = requestAnimationFrame(loop);
        }).observe(host);
      }
    }
    window.addEventListener("resize", function () { size(); draw(performance.now()); });
  }

  // ---------- Titres : un mot après l'autre ----------
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var o = document.createElement("span"), inner = document.createElement("span");
            o.className = "w"; inner.textContent = p; inner.style.setProperty("--i", i++);
            o.appendChild(inner); frag.appendChild(o);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    })(el);
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  }

  // ---------- Pictogramme + arc doré ----------
  function emblem(hero) {
    var d = document.createElement("div");
    d.className = "hero-emblem";
    d.setAttribute("aria-hidden", "true");
    d.innerHTML = '<svg viewBox="0 0 200 200"><defs><linearGradient id="fmch-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#a66d16"/></linearGradient></defs>' +
      '<circle class="halo" cx="100" cy="100" r="96"/>' +
      '<path class="arc" pathLength="1" d="M 18 128 A 84 84 0 1 1 182 128"/>' +
      '<path class="arc arc-2" pathLength="1" d="M 8 112 A 93 93 0 0 1 192 112"/></svg>' +
      '<img src="' + (window.FMCH_ASSETS||'') + 'emblem-fmch.webp" alt="">';
    hero.appendChild(d);
    var s = document.createElement("div");
    s.className = "gold-sweep"; s.setAttribute("aria-hidden", "true");
    hero.appendChild(s);
  }

  // ---------- Apparitions au défilement ----------
  var SEL = [".section-kicker", ".section h2", ".section-head > p", ".intro-copy", ".pillars article", ".profile-card", ".format-grid article",
    ".program-tabs", ".interactive-program", ".detail-grid > *", ".join-cards a", ".logo-marquee", ".contact-cta > div", ".portal-actions",
    ".job-filters", ".empty-jobs", ".portal-notice", ".news-article > *", ".hero + .theme-band", ".ecosystem-note", ".program-note"].join(",");

  function reveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll(SEL)).filter(function (el) {
      return !el.closest(".hero") && !el.closest(".app-shell") && !el.closest("dialog");
    });
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("rv-in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("rv-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) { el.classList.add("rv-in"); if (el.matches(".hero + .theme-band")) el.classList.add("rv"); return; }
      // petit décalage entre éléments voisins d'une même grille
      var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
      el.style.setProperty("--d", Math.min(sib, 4) * 90 + "ms");
      el.classList.add("rv");
      io.observe(el);
    });
  }

  // ---------- Compteur : chaque chiffre qui change « tombe » ----------
  function ticks() {
    if (reduce || !("MutationObserver" in window)) return;
    document.querySelectorAll(".countdown strong").forEach(function (s) {
      var last = s.textContent;
      new MutationObserver(function () {
        if (s.textContent === last) return;          // valeur inchangée : pas d'animation
        var first = last === "—" || last === "";
        last = s.textContent;
        if (first) return;                            // premier affichage : pas de « tic »
        s.classList.remove("tick"); void s.offsetWidth; s.classList.add("tick");
      })
        .observe(s, { childList: true, characterData: true, subtree: true });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var hero = document.querySelector(".hero");
    if (hero) {
      topo(hero, { cx: 0.78, cy: 0.42, step: 36, gold: 0.28, blue: 0.1 });
      emblem(hero);
      var h1 = hero.querySelector("h1");
      if (h1 && !reduce) splitWords(h1);
    }
    var ph = document.querySelector(".page-heading");
    if (ph) {
      topo(ph, { cx: 0.92, cy: 0.1, step: 30, gold: 0.22, blue: 0.08, speed: 0.7 });
      var h = ph.querySelector("h1");
      if (h && !reduce && !h.id) splitWords(h);
    }
    reveal();
    ticks();
  });
})();

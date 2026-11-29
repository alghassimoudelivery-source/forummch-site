/* FMCH — illustrations au trait originales (bleu marine, blanc, or), dessinées en SVG pour la 1re édition.
   Elles remplacent les photos dans les cartes « Pour qui ? » et « Expériences » et se tracent à l'apparition. */
(function () {
  "use strict";
  var W = "#F5F1EA", G = "#ffc229";
  function L(d, c, w) { return '<path class="ln" pathLength="1" d="' + d + '" stroke="' + (c || W) + '" stroke-width="' + (w || 2.4) + '"/>'; }
  function C(x, y, r, c, w) { return '<circle class="ln" pathLength="1" cx="' + x + '" cy="' + y + '" r="' + r + '" stroke="' + (c || W) + '" stroke-width="' + (w || 2.4) + '"/>'; }
  function D(x, y, r) { return '<circle class="dot" cx="' + x + '" cy="' + y + '" r="' + (r || 3.5) + '" fill="' + G + '"/>'; }
  // personnage : tête + épaules ; casque optionnel
  function person(x, y, s, helmet, c) {
    s = s || 1; var h = 13 * s, out = C(x, y, h, c);
    out += L("M" + (x - 26 * s) + " " + (y + 52 * s) + " Q" + (x - 26 * s) + " " + (y + 20 * s) + " " + x + " " + (y + 20 * s) + " Q" + (x + 26 * s) + " " + (y + 20 * s) + " " + (x + 26 * s) + " " + (y + 52 * s), c);
    if (helmet) out += L("M" + (x - 16 * s) + " " + (y - 3 * s) + " Q" + x + " " + (y - 24 * s) + " " + (x + 16 * s) + " " + (y - 3 * s) + " Z M" + (x - 19 * s) + " " + (y - 2 * s) + " H" + (x + 19 * s), G);
    return out;
  }
  function topo() {
    var s = "";
    for (var k = 1; k <= 6; k++) s += '<ellipse cx="300" cy="10" rx="' + (k * 38) + '" ry="' + (k * 24) + '" stroke="rgba(160,190,230,.10)" stroke-width="1"/>';
    return s;
  }
  function svg(inner, label) {
    return '<svg viewBox="0 0 320 180" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="' + label + '">' + topo() + inner + "</svg>";
  }

  var ART = {
    panels: svg(
      L("M70 40 H250 V92 H70 Z", "rgba(245,241,234,.55)", 1.6) + '<text x="160" y="74" text-anchor="middle" fill="' + G + '" font-family="Arial" font-weight="800" font-size="24" letter-spacing="1">2040</text>' +
      person(105, 112, .8) + person(160, 108, .85) + person(215, 112, .8) +
      L("M60 152 H260", W, 2.8) + L("M80 152 V170 M240 152 V170") + L("M160 132 V146 M154 146 H166", G) + C(160, 128, 4, G),
      "Panel stratégique"),
    jobdating: svg(
      person(85, 84, 1, true) + person(235, 84, 1) +
      L("M40 150 H280", W, 2.8) +
      L("M140 60 H180 V112 H140 Z", W, 2) + L("M148 72 H172 M148 82 H172 M148 92 H164", "rgba(245,241,234,.7)", 1.6) +
      L("M150 128 L158 136 L174 118", G, 3),
      "Job Dating"),
    b2b: svg(
      L("M34 150 V96 L60 82 V96 L86 82 V150 Z", W) + L("M98 150 V70 H120 V150", W) + L("M30 150 H128") +
      L("M206 150 V88 H246 V150 Z M216 100 H236 M216 114 H236 M216 128 H236", W) + L("M254 150 V108 H284 V150 M196 150 H292") +
      L("M128 96 C160 52, 176 52, 206 96", G, 2.2) + D(128, 96) + D(167, 63) + D(206, 96),
      "Rencontres B2B"),
    hackamine: svg(
      L("M92 62 H228 V136 H92 Z M76 150 H244 L232 136 H88 Z", W) +
      L("M140 86 L126 99 L140 112 M180 86 L194 99 L180 112 M166 82 L154 116", G, 2.6) +
      C(52, 56, 5, G, 2) + C(272, 70, 5, G, 2) + C(268, 132, 5, G, 2) + L("M57 58 L92 70 M267 72 L228 80 M263 130 L228 120", "rgba(255,194,41,.6)", 1.4),
      "Hackamine"),
    ateliers: svg(
      L("M40 132 H280 M60 132 V164 M260 132 V164", W, 2.8) +
      C(206, 96, 20, G) + C(206, 96, 7, G) + L("M206 70 V76 M206 116 V122 M180 96 H186 M226 96 H232 M188 78 L192 82 M220 110 L224 114 M188 114 L192 110 M220 82 L224 78", G, 2.4) +
      L("M84 120 L124 80 M118 74 A12 12 0 1 0 130 86 L124 80", W, 2.6) + person(270, 70, .6, true),
      "Ateliers et bootcamps"),
    village: svg(
      L("M30 150 V104 L62 84 L94 104 V150 M30 104 H94", W) + L("M112 150 V98 L148 74 L184 98 V150 M112 98 H184", W) + L("M202 150 V104 L234 84 L266 104 V150 M202 104 H266", W) +
      L("M148 74 V52 L166 58 L148 64", G, 2.2) + L("M20 150 H300") +
      person(62, 124, .45) + person(148, 120, .5, true) + person(234, 124, .45),
      "Village des métiers"),
    talents: svg(
      C(160, 60, 15) + L("M128 30 Q160 4 192 30", G, 2.6) +
      L("M118 46 L142 82 M202 46 L178 82", W, 2.6) + L("M142 82 L160 140 L178 82", G, 2.8) +
      L("M96 128 L124 100 M224 128 L196 100", "rgba(245,241,234,.7)", 2) + L("M70 150 H250"),
      "Talents"),
    entreprises: svg(
      L("M46 136 V100 H150 L176 120 V136 Z", W) + C(76, 140, 12) + C(146, 140, 12) + L("M96 100 V78 H140 L150 100", W) +
      L("M190 150 V70 L214 82 V70 L238 82 V70 L262 82 V150 Z", "rgba(245,241,234,.75)", 2) + L("M200 66 V40 M200 40 Q206 30 214 34", G, 2.2) + L("M30 152 H290"),
      "Entreprises minières"),
    ecoles: svg(
      L("M160 40 L240 72 L160 104 L80 72 Z", W) + L("M110 84 V118 Q160 142 210 118 V84", W) + L("M240 72 V112", G, 2.4) + D(240, 116, 5) +
      L("M96 150 H224", G, 2.6),
      "Écoles et institutions"),
    partenaires: svg(
      L("M110 140 Q110 98 160 98 Q210 98 210 140 Z M100 140 H220", W) + L("M160 98 V58", G, 2.6) +
      L("M160 76 Q132 70 128 46 Q154 46 160 70 M160 66 Q184 56 194 34 Q166 34 160 60", G, 2.4) + L("M60 150 H260"),
      "Partenaires et entrepreneurs")
  };

  // Images générées pour le FMCH (illustrations, pas des photos d'une édition passée)
  var PHOTOS = {
    panels: [(window.FMCH_ASSETS||"")+"img/panel.jpg", "Panel de discussion avec des intervenants guinéens"],
    jobdating: [(window.FMCH_ASSETS||"")+"img/jobdating.jpg", "Une jeune diplômée remet son CV à un recruteur"],
    ateliers: [(window.FMCH_ASSETS||"")+"img/ateliers.jpg", "Formateur et apprentis casqués autour d'une pièce d'engin"],
    village: [(window.FMCH_ASSETS||"")+"img/village.jpg", "Stands des métiers et simulateur de conduite d'engin minier"]
  };
  var PROFILE_PHOTO = { talents: "jobdating", entreprises: "village", ecoles: "ateliers", partenaires: "panels" };

  function put(card, key, before) {
    if (!card || card.querySelector(".illu, .photo")) return;
    var ph = PHOTOS[key] || PHOTOS[PROFILE_PHOTO[key]];
    var d = document.createElement("div");
    if (ph) {
      d.className = "photo";
      d.innerHTML = '<img src="' + ph[0] + '" alt="' + ph[1] + ' (image d’illustration)" loading="lazy"><small>Image d’illustration</small>';
    } else {
      d.className = "illu";
      d.innerHTML = ART[key];
    }
    card.insertBefore(d, before || card.firstChild);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var hero = document.querySelector(".hero");
    if (hero && !hero.querySelector(".hero-photo")) {
      hero.classList.add("has-photo");
      var hp = document.createElement("div");
      hp.className = "hero-photo"; hp.setAttribute("role", "img");
      hp.setAttribute("aria-label", "Technicienne casquée face à une mine de bauxite au coucher du soleil (image d’illustration)");
      hp.innerHTML = "<small>Image d’illustration</small>";
      hero.insertBefore(hp, hero.firstChild);
    }
    var fmt = ["panels", "jobdating", "b2b", "hackamine", "ateliers", "village"];
    document.querySelectorAll("#formats .format-grid article").forEach(function (a, i) { if (fmt[i]) put(a, fmt[i]); });
    var prof = ["talents", "entreprises", "ecoles", "partenaires"];
    document.querySelectorAll(".profile-card").forEach(function (a, i) { if (prof[i]) { a.classList.add("no-photo"); put(a, prof[i]); } });
    // Actualités sans image : illustration selon la catégorie
    var news = { "Édition 2027": "panels", "Au programme": "ateliers", "Entreprises": "b2b" };
    document.querySelectorAll(".news-dynamic article, #actualites .format-grid article, .section .format-grid article").forEach(function (a) {
      if (a.closest("#formats") || a.querySelector(".illu") || a.querySelector("img")) return;
      var cat = a.querySelector(".news-category");
      var key = (cat && news[cat.textContent.trim()]) || (/rendez-vous|Boké/i.test(a.textContent) ? "panels" : /expériences|programme/i.test(a.textContent) ? "ateliers" : "b2b");
      put(a, key);
    });
    document.querySelectorAll(".news-article .news-cover").forEach(function (img) { img.remove(); });
    var art = document.querySelector(".news-article");
    if (art && !art.querySelector(".illu, .photo, .wp-cover")) {
      var cat2 = art.querySelector(".news-category"), key2 = (cat2 && news[cat2.textContent.trim()]) || "panels";
      var lead = art.querySelector(".news-lead");
      var d = document.createElement("div");
      if (PHOTOS[key2]) { d.className = "photo photo-wide"; d.innerHTML = '<img src="' + PHOTOS[key2][0] + '" alt="' + PHOTOS[key2][1] + ' (image d’illustration)"><small>Image d’illustration</small>'; }
      else { d.className = "illu illu-wide"; d.innerHTML = ART[key2]; }
      if (lead) lead.insertAdjacentElement("afterend", d);
    }
  });
})();

/* FMCH — page Opportunités : recherche dans les offres publiées et validées */
(function () {
  "use strict";
  var F = window.FMCH, form = document.getElementById("job-filters"), results = document.getElementById("job-results");
  if (!form || !results) return;
  var esc = F.esc, L = F.labels;
  var initial = results.innerHTML;

  if (!F.enabled) {
    // Plateforme non branchée : la recherche affiche honnêtement l'état vide d'origine.
    form.addEventListener("submit", function (e) { e.preventDefault(); results.innerHTML = initial; });
    return;
  }

  document.querySelectorAll('a[href="/candidat/"]').forEach(function (a) { a.href = "/connexion/?role=candidat"; });
  document.querySelectorAll('a[href="/recruteur/"]').forEach(function (a) { a.href = "/connexion/?role=recruteur"; });
  var notice = document.querySelector(".portal-notice");
  if (notice) notice.innerHTML = "<h3>Des rencontres préparées pour le Job Dating</h3><p>Avec un compte candidat, vous voyez les offres les plus proches de votre profil et le détail du calcul. Ce rapprochement est indicatif : aucune candidature n’est acceptée ni refusée automatiquement, les décisions restent humaines. Les entreprises sont vérifiées par l’équipe FMCH avant de publier.</p>";

  function card(o) {
    return '<article class="item-card"><h3><a href="/offre/?id=' + esc(o.id) + '">' + esc(o.title) + "</a></h3>" +
      '<div class="item-meta"><span>' + esc(o.companies ? o.companies.name : "") + "</span><span>" + esc(o.location) + "</span><span>" + esc(L.contract[o.contract]) +
      "</span><span>Jusqu’au " + esc(F.fmtDate(o.deadline)) + "</span>" + (o.jobdating ? '<span class="status-pill tone-ok">Job Dating</span>' : "") + "</div>" +
      (o.required_skills && o.required_skills.length ? '<div class="chips">' + o.required_skills.slice(0, 6).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</div>" : "") +
      '<div class="item-actions"><a class="button button-primary" href="/offre/?id=' + esc(o.id) + '">Voir l’offre</a></div></article>';
  }

  async function search() {
    var d = Object.fromEntries(new FormData(form).entries());
    results.innerHTML = '<p class="app-loading">Recherche…</p>';
    results.className = "";
    var clean = function (v) { return String(v || "").replace(/[%_,().*"\\]/g, " ").trim(); };
    var q = "offers?select=id,title,location,contract,deadline,required_skills,jobdating,companies(name)&status=eq.publiee&order=published_at.desc&limit=100";
    var contract = { Emploi: "emploi", Stage: "stage", Alternance: "alternance" }[d.contract];
    if (contract) q += "&contract=eq." + contract;
    if (clean(d.location)) q += "&location=ilike." + encodeURIComponent("*" + clean(d.location) + "*");
    var kw = clean(d.keyword);
    if (kw) {
      var pat = encodeURIComponent("*" + kw + "*");
      q += "&or=(title.ilike." + pat + ",description.ilike." + pat + ",missions.ilike." + pat + ")";
    }
    var rows;
    try { rows = await F.rest(q); }
    catch (e) { results.className = "empty-jobs"; results.innerHTML = "<h3>La recherche n’a pas abouti.</h3><p>" + esc(F.errText(e)) + "</p>"; return; }
    results.className = rows.length ? "" : "empty-jobs";
    results.innerHTML = rows.length
      ? '<p class="form-help" style="margin:0 0 14px">' + rows.length + " offre" + (rows.length > 1 ? "s publiées" : " publiée") + '</p><div class="item-list">' + rows.map(card).join("") + "</div>"
      : "<h3>Aucune offre ne correspond à votre recherche.</h3><p>Essayez sans filtre, ou revenez bientôt : de nouvelles offres sont publiées après vérification par le FMCH.</p>";
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); search(); });
  search();
})();

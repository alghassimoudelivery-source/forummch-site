/* FMCH — « Mon espace » : candidats et recruteurs */
(function () {
  "use strict";
  var F = window.FMCH, app = document.getElementById("app");
  if (!F.enabled) { app.innerHTML = F.notReadyHTML(); return; }
  var esc = F.esc, db = F.db(), L = F.labels;
  var me = null, user = null, settings = {}, company = null, companies = [];

  var PLACES = ["Boké", "Kamsar", "Sangarédi", "Kolaboui", "Boffa", "Fria", "Conakry", "Kindia", "Simandou", "Beyla", "Kérouané"];
  var EDUCATION = ["Sans diplôme", "CAP / BEP", "Baccalauréat", "BTS / DUT / Licence professionnelle", "Licence", "Master", "Ingénieur", "Doctorat"];

  function placesDatalist() {
    return '<datalist id="dl-places">' + PLACES.map(function (p) { return '<option value="' + esc(p) + '">'; }).join("") + "</datalist>";
  }
  function opt(v, label, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(label) + "</option>"; }
  function chips(arr, cls) {
    if (!arr || !arr.length) return "";
    return '<div class="chips">' + arr.map(function (x) { return '<span class="' + (cls || "") + '">' + esc(x) + "</span>"; }).join("") + "</div>";
  }
  function scoreBlock(d) {
    if (!d) return "";
    var s = Math.max(0, Math.min(100, d.score | 0));
    return '<div class="score"><b>' + s + '<small style="font-size:13px;color:#546674">/100</small></b>' +
      '<div class="score-bar" aria-hidden="true"><i style="width:' + s + '%"></i></div>' +
      "<small>Compatibilité indicative selon les critères professionnels. Ce n’est pas une décision.</small></div>" +
      '<details class="why"><summary>Pourquoi ce score</summary><ul class="reasons">' +
      (d.reasons || []).map(function (r) { return "<li>" + esc(r) + "</li>"; }).join("") + "</ul>" +
      ((d.missing_skills && d.missing_skills.length) ? '<p style="margin:10px 0 6px">Compétences à renforcer :</p>' + chips(d.missing_skills, "is-missing") : "") +
      "</details>";
  }
  function empty(msg) { return '<div class="app-empty">' + msg + "</div>"; }
  async function run(btn, fn) {
    if (btn) btn.disabled = true;
    try { await fn(); } catch (e) { F.toast(F.errText(e), true); } finally { if (btn) btn.disabled = false; }
  }
  function must(r) { if (r.error) throw r.error; return r.data; }

  // ------------------------------------------------------------------ dialogues
  function dialog(title, inner, onSubmit, submitLabel) {
    var d = document.createElement("dialog");
    d.className = "fmch-dialog";
    d.innerHTML = '<form class="app-form" style="grid-template-columns:1fr" method="dialog"><h3>' + esc(title) + "</h3>" + inner +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + esc(submitLabel || "Valider") + "</button>" +
      '<button class="button portal-outline" type="button" data-close>Annuler</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector("form");
    d.querySelector("[data-close]").addEventListener("click", function () { d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var btn = f.querySelector("button[type=submit]");
      run(btn, async function () { await onSubmit(Object.fromEntries(new FormData(f).entries()), f); d.close(); });
    });
    d.showModal();
    return d;
  }

  // ------------------------------------------------------------------ onglets
  var TABS = {
    candidat: [["profil", "Mon profil"], ["offres", "Offres pour moi"], ["candidatures", "Mes candidatures"], ["jobdating", "Job Dating"], ["notifications", "Notifications"], ["compte", "Compte"]],
    recruteur: [["entreprise", "Entreprise"], ["offres", "Mes offres"], ["candidatures", "Candidatures"], ["jobdating", "Job Dating"], ["notifications", "Notifications"], ["compte", "Compte"]]
  };

  function shell() {
    var tabs = TABS[me.role] || TABS.candidat;
    var roleLabel = me.role === "recruteur" ? "Espace recruteur" : "Espace candidat";
    app.innerHTML =
      '<div class="app-hello"><div><div class="section-kicker">' + roleLabel + "</div><h2 style=\"margin:0\">Bonjour " + esc(me.full_name || "") + '.</h2><p>' + esc(user.email || "") + "</p></div>" +
      '<button class="button portal-outline button-small" type="button" id="logout">Se déconnecter</button></div>' +
      '<nav class="app-tabs" aria-label="Rubriques de mon espace">' +
      tabs.map(function (t) { return '<a href="#' + t[0] + '" data-tab="' + t[0] + '">' + t[1] + '<span class="count" hidden></span></a>'; }).join("") +
      "</nav>" + tabs.map(function (t) { return '<section class="app-panel" id="p-' + t[0] + '" hidden></section>'; }).join("");
    document.getElementById("logout").addEventListener("click", async function () { await db.auth.signOut(); location.href = "/"; });
    window.addEventListener("hashchange", route);
    route();
    refreshCounts();
  }

  function route() {
    var tabs = TABS[me.role] || TABS.candidat;
    var key = (location.hash || "").slice(1);
    if (!tabs.some(function (t) { return t[0] === key; })) key = tabs[0][0];
    tabs.forEach(function (t) {
      var on = t[0] === key;
      document.getElementById("p-" + t[0]).hidden = !on;
      app.querySelector('[data-tab="' + t[0] + '"]').setAttribute("aria-current", on ? "true" : "false");
    });
    var panel = document.getElementById("p-" + key);
    panel.innerHTML = '<p class="app-loading">Chargement…</p>';
    var fn = (me.role === "recruteur" ? R : C)[key] || common[key];
    Promise.resolve(fn(panel)).catch(function (e) { panel.innerHTML = empty(esc(F.errText(e))); });
  }

  async function refreshCounts() {
    try {
      var n = await db.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
      setCount("notifications", n.count || 0);
      var q = db.from("appointments").select("id", { count: "exact", head: true }).eq("status", "demandee")
        .eq("requested_by", me.role === "recruteur" ? "candidat" : "recruteur");
      var a = await q;
      setCount("jobdating", a.count || 0);
    } catch (e) { /* compteur facultatif */ }
  }
  function setCount(tab, n) {
    var el = app.querySelector('[data-tab="' + tab + '"] .count');
    if (!el) return;
    el.hidden = !n; el.textContent = n;
  }

  // ================================================================== CANDIDAT
  var C = {};

  C.profil = async function (p) {
    var c = must(await db.from("candidates").select("*").eq("user_id", me.id).single());
    var ct = c.contract_types || [];
    p.innerHTML = '<h2>Mon profil</h2><p class="lead">Ces informations servent à vous proposer des offres proches de votre profil. N’indiquez ni âge, ni sexe, ni origine, ni religion : ils ne sont pas utilisés et ne doivent pas l’être.</p>' +
      '<form class="app-form" id="f-profile" novalidate>' + placesDatalist() +
      '<label>Nom complet<input name="full_name" required value="' + esc(me.full_name) + '"></label>' +
      '<label>Téléphone<input name="phone" type="tel" autocomplete="tel" placeholder="+224 …" value="' + esc(me.phone || "") + '"></label>' +
      '<label class="full">Votre métier en une ligne<input name="headline" required placeholder="Ex. Technicien de maintenance industrielle" value="' + esc(c.headline) + '"></label>' +
      '<label>Ville de résidence<input name="location" list="dl-places" value="' + esc(c.location || "") + '"></label>' +
      '<label>Autres lieux acceptés<input name="mobility" list="dl-places" placeholder="Kamsar, Sangarédi" value="' + esc((c.mobility || []).join(", ")) + '"><small>Séparez par des virgules.</small></label>' +
      '<label class="full check"><input type="checkbox" name="willing_to_relocate"' + (c.willing_to_relocate ? " checked" : "") + '><span>Je peux m’installer ailleurs pour un emploi.</span></label>' +
      '<label class="full">Métiers recherchés<input name="target_jobs" placeholder="Mécanicien d’engins, soudeur" value="' + esc((c.target_jobs || []).join(", ")) + '"></label>' +
      '<label class="full">Compétences professionnelles<textarea name="skills" required placeholder="Maintenance mécanique, soudure, HSE, conduite d’engins, Excel">' + esc((c.skills || []).join(", ")) + '</textarea><small>Une compétence par élément, séparées par des virgules. Ce sont elles qui comptent le plus dans le rapprochement.</small></label>' +
      '<label>Années d’expérience<input name="experience_years" type="number" min="0" max="60" value="' + esc(c.experience_years || 0) + '"></label>' +
      '<label>Niveau de formation<select name="education_level"><option value="">Choisir</option>' + EDUCATION.map(function (e) { return opt(e, e, c.education_level); }).join("") + "</select></label>" +
      '<label class="full">Expérience<textarea name="experience_summary" placeholder="Postes occupés, stages, entreprises, réalisations">' + esc(c.experience_summary) + "</textarea></label>" +
      '<label class="full">Formation<textarea name="education_summary" placeholder="Établissement, filière, diplôme, année">' + esc(c.education_summary) + "</textarea></label>" +
      '<fieldset><legend>Je recherche</legend><div class="inline-checks">' +
      ["emploi", "stage", "alternance"].map(function (k) { return '<label><input type="checkbox" name="ct_' + k + '"' + (ct.indexOf(k) > -1 ? " checked" : "") + "> " + L.contract[k] + "</label>"; }).join("") +
      "</div></fieldset>" +
      '<label>Disponible à partir du<input name="available_from" type="date" value="' + esc(c.available_from || "") + '"></label>' +
      '<label>Langues<input name="languages" placeholder="Français, anglais, poular, soussou" value="' + esc((c.languages || []).join(", ")) + '"></label>' +
      '<fieldset><legend>Visibilité et Job Dating</legend>' +
      '<label class="check"><input type="checkbox" name="visible_to_recruiters"' + (c.visible_to_recruiters ? " checked" : "") + '><span>Rendre mon profil visible des entreprises vérifiées, <strong>sans mon nom ni mes coordonnées</strong>. Elles pourront m’inviter au Job Dating ; je reste libre d’accepter.</span></label>' +
      '<label class="check"><input type="checkbox" name="jobdating_interest"' + (c.jobdating_interest ? " checked" : "") + "><span>Je souhaite participer au Job Dating du Forum (15–17 avril 2027).</span></label></fieldset>" +
      '<div class="form-actions"><button class="button button-primary" type="submit">Enregistrer mon profil</button></div></form>' +
      '<h2 style="margin-top:50px">Mon CV</h2><div id="cv-box"></div>';
    p.querySelector("#f-profile").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.currentTarget;
      if (!f.reportValidity()) return;
      var d = Object.fromEntries(new FormData(f).entries());
      run(f.querySelector("button[type=submit]"), async function () {
        must(await db.from("profiles").update({ full_name: d.full_name.trim(), phone: d.phone.trim() || null }).eq("id", me.id));
        must(await db.from("candidates").update({
          headline: d.headline.trim(), location: d.location.trim() || null, mobility: F.splitList(d.mobility),
          willing_to_relocate: !!d.willing_to_relocate, target_jobs: F.splitList(d.target_jobs), skills: F.splitList(d.skills),
          experience_years: parseInt(d.experience_years, 10) || 0, education_level: d.education_level || null,
          experience_summary: d.experience_summary.trim(), education_summary: d.education_summary.trim(),
          contract_types: ["emploi", "stage", "alternance"].filter(function (k) { return d["ct_" + k]; }),
          available_from: d.available_from || null, languages: F.splitList(d.languages),
          visible_to_recruiters: !!d.visible_to_recruiters, jobdating_interest: !!d.jobdating_interest
        }).eq("user_id", me.id));
        me.full_name = d.full_name.trim();
        F.toast("Profil enregistré.");
      });
    });
    renderCv(c);
  };

  function renderCv(c) {
    var box = document.getElementById("cv-box");
    box.innerHTML = '<p class="form-help" style="margin-bottom:16px">PDF uniquement, 5 Mo maximum. Votre CV est stocké dans un espace privé : seules les entreprises auxquelles vous postulez ou avec qui vous avez un rendez-vous peuvent l’ouvrir. Retirez toute information sensible (pièce d’identité, photo, situation familiale).</p>' +
      (c.cv_path ? '<div class="item-card"><strong>CV déposé</strong><div class="item-actions"><button class="button portal-outline button-small" type="button" id="cv-see">Voir mon CV</button><button class="button button-danger button-small" type="button" id="cv-del">Supprimer</button></div></div>' : "") +
      '<form class="app-form" id="f-cv" style="margin-top:16px"><label class="full">' + (c.cv_path ? "Remplacer mon CV" : "Déposer mon CV") +
      '<input type="file" name="cv" accept="application/pdf" required></label><div class="form-actions"><button class="button button-primary" type="submit">Envoyer le fichier</button></div></form>';
    var see = document.getElementById("cv-see"), del = document.getElementById("cv-del");
    if (see) see.addEventListener("click", function () {
      run(see, async function () {
        var r = must(await db.storage.from("cv").createSignedUrl(c.cv_path, 120));
        window.open(r.signedUrl, "_blank", "noopener");
      });
    });
    if (del) del.addEventListener("click", function () {
      if (!window.confirm("Supprimer votre CV ?")) return;
      run(del, async function () {
        must(await db.storage.from("cv").remove([c.cv_path]));
        must(await db.from("candidates").update({ cv_path: null }).eq("user_id", me.id));
        c.cv_path = null; renderCv(c); F.toast("CV supprimé.");
      });
    });
    document.getElementById("f-cv").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.currentTarget, file = f.cv.files[0];
      if (!file) return;
      if (file.type !== "application/pdf") { F.toast("Le CV doit être un fichier PDF.", true); return; }
      if (file.size > 5 * 1024 * 1024) { F.toast("Le fichier dépasse 5 Mo.", true); return; }
      run(f.querySelector("button"), async function () {
        var path = me.id + "/cv.pdf";
        must(await db.storage.from("cv").upload(path, file, { upsert: true, contentType: "application/pdf" }));
        must(await db.from("candidates").update({ cv_path: path }).eq("user_id", me.id));
        c.cv_path = path; renderCv(c); F.toast("CV enregistré.");
      });
    });
  }

  C.offres = async function (p) {
    var c = must(await db.from("candidates").select("skills").eq("user_id", me.id).single());
    if (!c.skills || !c.skills.length) {
      p.innerHTML = "<h2>Offres pour moi</h2>" + empty('Complétez vos compétences dans <a class="text-link" href="#profil">Mon profil</a> pour recevoir des propositions.');
      return;
    }
    var m = must(await db.rpc("match_offers_for_me", { p_limit: 30 }));
    if (!m.length) { p.innerHTML = "<h2>Offres pour moi</h2>" + empty('Aucune offre publiée pour le moment. Consultez la page <a class="text-link" href="/opportunites/">Opportunités</a> régulièrement.'); return; }
    var ids = m.map(function (x) { return x.offer_id; });
    var offers = must(await db.from("offers").select("id,title,location,contract,deadline,companies(name)").in("id", ids));
    var byId = {}; offers.forEach(function (o) { byId[o.id] = o; });
    p.innerHTML = '<h2>Offres pour moi</h2><p class="lead">Les offres publiées, classées selon leur proximité avec votre profil. Le classement est indicatif : vous pouvez postuler à toute offre qui vous intéresse.</p><div class="item-list">' +
      m.map(function (x) {
        var o = byId[x.offer_id]; if (!o) return "";
        return '<article class="item-card"><h3><a href="/offre/?id=' + esc(o.id) + '">' + esc(o.title) + "</a></h3>" +
          '<div class="item-meta"><span>' + esc(o.companies ? o.companies.name : "") + "</span><span>" + esc(o.location) + "</span><span>" + esc(L.contract[o.contract]) + "</span><span>Jusqu’au " + esc(F.fmtDate(o.deadline)) + "</span></div>" +
          scoreBlock(x.details) + '<div class="item-actions"><a class="button button-primary" href="/offre/?id=' + esc(o.id) + '">Voir l’offre</a></div></article>';
      }).join("") + "</div>";
  };

  C.candidatures = async function (p) {
    var rows = must(await db.from("applications").select("id,status,created_at,offers(id,title,location,contract,companies(name))").order("created_at", { ascending: false }));
    p.innerHTML = "<h2>Mes candidatures</h2>" + (rows.length ? '<div class="item-list">' + rows.map(function (a) {
      var o = a.offers || {};
      return '<article class="item-card"><h3><a href="/offre/?id=' + esc(o.id) + '">' + esc(o.title || "Offre retirée") + "</a></h3>" +
        '<div class="item-meta">' + F.pill("application", a.status) + "<span>" + esc(o.companies ? o.companies.name : "") + "</span><span>" + esc(o.location || "") + "</span><span>Envoyée le " + esc(F.fmtDate(a.created_at)) + "</span></div>" +
        (["envoyee", "vue", "preselectionnee", "entretien"].indexOf(a.status) > -1 ? '<div class="item-actions"><button class="button button-danger button-small" data-withdraw="' + esc(a.id) + '">Retirer ma candidature</button></div>' : "") +
        "</article>";
    }).join("") + "</div>" : empty('Vous n’avez pas encore postulé. Parcourez les <a class="text-link" href="#offres">offres pour vous</a>.'));
    p.querySelectorAll("[data-withdraw]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!window.confirm("Retirer cette candidature ? L’entreprise en sera informée.")) return;
        run(b, async function () { must(await db.from("applications").update({ status: "retiree" }).eq("id", b.dataset.withdraw)); route(); });
      });
    });
  };

  // ================================================================== COMMUN : Job Dating (vue candidat)
  C.jobdating = async function (p) {
    var rows = must(await db.from("appointments").select("*,companies(name),jobdating_slots(starts_at,ends_at,place),offers(title)").order("created_at", { ascending: false }));
    var intro = settings.jobdating_open
      ? "Demandez un rendez-vous depuis la page d’une offre, ou acceptez les invitations des entreprises. Chaque rendez-vous est confirmé par les deux parties avec un créneau et un lieu."
      : "Les demandes de rendez-vous ouvriront avant le Forum. Vous serez prévenu dans vos notifications.";
    p.innerHTML = '<h2>Job Dating</h2><p class="lead">' + intro + "</p>" + (rows.length ? '<div class="item-list">' + rows.map(function (a) {
      var s = a.jobdating_slots, mine = a.requested_by === "candidat";
      var actions = "";
      if (a.status === "demandee" && !mine) actions = '<button class="button button-primary button-small" data-accept="' + esc(a.id) + '">Accepter</button><button class="button portal-outline button-small" data-decline="' + esc(a.id) + '">Décliner</button>';
      if (a.status === "demandee" && mine) actions = '<button class="button button-danger button-small" data-cancel="' + esc(a.id) + '">Annuler ma demande</button>';
      if (a.status === "confirmee") actions = '<button class="button button-danger button-small" data-cancel="' + esc(a.id) + '">Annuler le rendez-vous</button>';
      return '<article class="item-card' + (a.status === "demandee" && !mine ? " is-accent" : "") + '"><h3>' + esc(a.companies ? a.companies.name : "") + "</h3>" +
        '<div class="item-meta">' + F.pill("appointment", a.status) + (a.offers ? "<span>Offre : " + esc(a.offers.title) + "</span>" : "") +
        "<span>" + (mine ? "Votre demande" : "Invitation de l’entreprise") + "</span></div>" +
        (s ? '<p style="margin:0;font-size:16px"><strong>' + esc(F.fmtDate(s.starts_at, true)) + "</strong> · " + esc(s.place) + "</p>" : "") +
        (a.message ? '<p class="form-help">« ' + esc(a.message) + " »</p>" : "") +
        (actions ? '<div class="item-actions">' + actions + "</div>" : "") + "</article>";
    }).join("") + "</div>" : empty("Aucun rendez-vous pour le moment."));
    bindAppointmentActions(p);
  };

  function bindAppointmentActions(p) {
    p.querySelectorAll("[data-accept]").forEach(function (b) {
      b.addEventListener("click", function () { run(b, async function () { must(await db.rpc("respond_appointment", { p_id: b.dataset.accept, p_accept: true })); F.toast("Rendez-vous confirmé."); route(); refreshCounts(); }); });
    });
    p.querySelectorAll("[data-decline]").forEach(function (b) {
      b.addEventListener("click", function () { run(b, async function () { must(await db.rpc("respond_appointment", { p_id: b.dataset.decline, p_accept: false })); route(); refreshCounts(); }); });
    });
    p.querySelectorAll("[data-cancel]").forEach(function (b) {
      b.addEventListener("click", function () {
        dialog("Annuler le rendez-vous", '<label>Motif (facultatif)<textarea name="reason" maxlength="500"></textarea></label>', async function (d) {
          must(await db.rpc("cancel_appointment", { p_id: b.dataset.cancel, p_reason: d.reason || "" }));
          F.toast("Rendez-vous annulé."); route();
        }, "Confirmer l’annulation");
      });
    });
  }

  // ================================================================== RECRUTEUR
  var R = {};

  async function loadCompanies() {
    var rows = must(await db.from("company_members").select("member_role,companies(*)").eq("user_id", me.id));
    companies = rows.map(function (r) { return r.companies; }).filter(Boolean);
    var saved = null;
    try { saved = localStorage.getItem("fmch-company"); } catch (e) { /* stockage indisponible */ }
    company = companies.find(function (c) { return c.id === saved; }) || companies[0] || null;
  }
  function needCompany(p) {
    if (company) return false;
    p.innerHTML = empty('Enregistrez d’abord votre entreprise dans l’onglet <a class="text-link" href="#entreprise">Entreprise</a>.');
    return true;
  }
  function companyBanner() {
    if (!company) return "";
    var note = company.status === "verifiee" ? "" :
      company.status === "en_attente" ? "L’équipe FMCH vérifie votre entreprise. Vous pouvez préparer vos offres : elles seront publiées après vérification." :
      "Votre entreprise n’est pas vérifiée. " + esc(company.status_note || "Contactez le secrétariat FMCH.");
    return note ? '<div class="portal-notice" style="margin-bottom:24px"><p style="margin:0">' + note + "</p></div>" : "";
  }

  R.entreprise = async function (p) {
    await loadCompanies();
    var c = company || {};
    var switcher = companies.length > 1 ? '<label style="max-width:420px;display:flex;flex-direction:column;gap:8px;margin-bottom:24px">Entreprise affichée<select id="company-switch">' +
      companies.map(function (x) { return opt(x.id, x.name, c.id); }).join("") + "</select></label>" : "";
    p.innerHTML = "<h2>" + (company ? esc(c.name) + " " + F.pill("company", c.status) : "Mon entreprise") + "</h2>" +
      '<p class="lead">' + (company ? "Modifier le nom ou l’identifiant légal d’une entreprise vérifiée relance sa vérification." :
        "Toute entreprise peut proposer des offres : partenaires du FMCH, sociétés minières, sous-traitants et autres. L’équipe FMCH vérifie chaque structure avant la publication de ses offres.") + "</p>" +
      switcher + (c.status_note && c.status !== "verifiee" ? '<div class="portal-notice" style="margin-bottom:24px"><p style="margin:0">Note de l’équipe FMCH : ' + esc(c.status_note) + "</p></div>" : "") +
      '<form class="app-form" id="f-company" novalidate>' + placesDatalist() +
      '<label>Raison sociale<input name="name" required value="' + esc(c.name || "") + '"></label>' +
      '<label>Type de structure<select name="kind">' + Object.keys(L.kind).map(function (k) { return opt(k, L.kind[k], c.kind || "autre"); }).join("") + "</select></label>" +
      '<label>Numéro RCCM ou identifiant légal<input name="registration_number" required value="' + esc(c.registration_number || "") + '"><small>Utilisé uniquement pour la vérification.</small></label>' +
      '<label>Site web<input name="website" type="url" placeholder="https://" value="' + esc(c.website || "") + '"></label>' +
      '<label>Ville<input name="city" list="dl-places" value="' + esc(c.city || "") + '"></label>' +
      '<label>E-mail de contact professionnel<input name="contact_email" type="email" required value="' + esc(c.contact_email || user.email || "") + '"></label>' +
      '<label>Téléphone professionnel<input name="contact_phone" type="tel" value="' + esc(c.contact_phone || "") + '"></label>' +
      '<label class="full">Présentation<textarea name="description" placeholder="Activités, sites, métiers">' + esc(c.description || "") + "</textarea></label>" +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + (company ? "Enregistrer" : "Envoyer pour vérification") + "</button></div></form>";
    var sw = document.getElementById("company-switch");
    if (sw) sw.addEventListener("change", function () { try { localStorage.setItem("fmch-company", sw.value); } catch (e) { /* ignoré */ } route(); });
    p.querySelector("#f-company").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.currentTarget;
      if (!f.reportValidity()) return;
      var d = Object.fromEntries(new FormData(f).entries());
      var row = { name: d.name.trim(), kind: d.kind, registration_number: d.registration_number.trim(), website: d.website.trim() || null,
        city: d.city.trim() || null, contact_email: d.contact_email.trim(), contact_phone: d.contact_phone.trim() || null, description: d.description.trim() };
      run(f.querySelector("button"), async function () {
        if (company) must(await db.from("companies").update(row).eq("id", company.id));
        else must(await db.from("companies").insert(row));
        F.toast(company ? "Entreprise mise à jour." : "Entreprise enregistrée. L’équipe FMCH va la vérifier.");
        route();
      });
    });
  };

  function offerForm(o) {
    o = o || { contract: "emploi", positions: 1, min_experience_years: 0, jobdating: true };
    var min = new Date().toISOString().slice(0, 10);
    return placesDatalist() +
      '<label class="full">Intitulé du poste<input name="title" required value="' + esc(o.title || "") + '"></label>' +
      '<label>Type de contrat<select name="contract">' + ["emploi", "stage", "alternance"].map(function (k) { return opt(k, L.contract[k], o.contract); }).join("") + "</select></label>" +
      '<label>Lieu de travail<input name="location" list="dl-places" required value="' + esc(o.location || "") + '"></label>' +
      '<label>Date limite de candidature<input name="deadline" type="date" min="' + min + '" required value="' + esc(o.deadline || "") + '"></label>' +
      '<label>Nombre de postes<input name="positions" type="number" min="1" max="500" value="' + esc(o.positions) + '"></label>' +
      '<label>Expérience minimale (années)<input name="min_experience_years" type="number" min="0" max="40" value="' + esc(o.min_experience_years) + '"></label>' +
      '<label>Niveau de formation attendu<select name="education_level"><option value="">Non précisé</option>' + EDUCATION.map(function (e) { return opt(e, e, o.education_level); }).join("") + "</select></label>" +
      '<label class="full">Compétences obligatoires<input name="required_skills" required placeholder="Maintenance mécanique, HSE, conduite d’engins" value="' + esc((o.required_skills || []).join(", ")) + '"><small>Séparées par des virgules. Elles servent au rapprochement avec les profils : restez sur des compétences professionnelles.</small></label>' +
      '<label class="full">Compétences appréciées<input name="nice_skills" placeholder="Anglais technique" value="' + esc((o.nice_skills || []).join(", ")) + '"></label>' +
      '<label class="full">Présentation du poste<textarea name="description" required>' + esc(o.description || "") + "</textarea></label>" +
      '<label class="full">Missions principales<textarea name="missions">' + esc(o.missions || "") + "</textarea></label>" +
      '<label class="full check"><input type="checkbox" name="jobdating"' + (o.jobdating ? " checked" : "") + "><span>Nous souhaitons rencontrer des candidats pour ce poste au Job Dating.</span></label>";
  }
  function offerRow(d) {
    return { title: d.title.trim(), contract: d.contract, location: d.location.trim(), deadline: d.deadline,
      positions: parseInt(d.positions, 10) || 1, min_experience_years: parseInt(d.min_experience_years, 10) || 0,
      education_level: d.education_level || null, required_skills: F.splitList(d.required_skills), nice_skills: F.splitList(d.nice_skills),
      description: d.description.trim(), missions: d.missions.trim(), jobdating: !!d.jobdating };
  }

  R.offres = async function (p) {
    if (!company) await loadCompanies();
    if (needCompany(p)) return;
    var rows = must(await db.from("offers").select("*").eq("company_id", company.id).order("created_at", { ascending: false }));
    p.innerHTML = '<h2>Mes offres</h2><p class="lead">Chaque offre est vérifiée par l’équipe FMCH avant publication. Une offre publiée que vous modifiez repasse en vérification.</p>' +
      companyBanner() + '<div class="item-actions" style="margin-bottom:24px"><button class="button button-primary" id="new-offer">Nouvelle offre</button></div>' +
      (rows.length ? '<div class="item-list">' + rows.map(function (o) {
        var acts = '<button class="button portal-outline button-small" data-edit="' + esc(o.id) + '">Modifier</button>';
        if (o.status === "brouillon" || o.status === "refusee") acts += '<button class="button button-primary button-small" data-status="en_revue" data-id="' + esc(o.id) + '">Envoyer pour vérification</button>';
        if (o.status === "en_revue") acts += '<button class="button portal-outline button-small" data-status="brouillon" data-id="' + esc(o.id) + '">Repasser en brouillon</button>';
        if (o.status === "publiee") acts += '<a class="button portal-outline button-small" href="/offre/?id=' + esc(o.id) + '">Voir en ligne</a><button class="button button-primary button-small" data-match="' + esc(o.id) + '">Profils proches</button><button class="button button-danger button-small" data-status="cloturee" data-id="' + esc(o.id) + '">Clôturer</button>';
        if (o.status === "cloturee") acts += '<button class="button portal-outline button-small" data-status="en_revue" data-id="' + esc(o.id) + '">Republier (vérification)</button>';
        if (o.status === "brouillon" || o.status === "refusee") acts += '<button class="button button-danger button-small" data-delete="' + esc(o.id) + '">Supprimer</button>';
        return '<article class="item-card"><h3>' + esc(o.title) + "</h3>" +
          '<div class="item-meta">' + F.pill("offer", o.status) + "<span>" + esc(o.location) + "</span><span>" + esc(L.contract[o.contract]) + "</span><span>Jusqu’au " + esc(F.fmtDate(o.deadline)) + "</span></div>" +
          (o.review_note && o.status === "refusee" ? '<p class="form-help">Note de l’équipe FMCH : ' + esc(o.review_note) + "</p>" : "") +
          '<div class="item-actions">' + acts + '</div><div class="match-box" id="match-' + esc(o.id) + '"></div></article>';
      }).join("") + "</div>" : empty("Aucune offre pour le moment."));
    var byId = {}; rows.forEach(function (o) { byId[o.id] = o; });
    document.getElementById("new-offer").addEventListener("click", function () { editOffer(null); });
    p.querySelectorAll("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { editOffer(byId[b.dataset.edit]); }); });
    p.querySelectorAll("[data-status]").forEach(function (b) {
      b.addEventListener("click", function () { run(b, async function () { must(await db.from("offers").update({ status: b.dataset.status }).eq("id", b.dataset.id)); F.toast("Offre mise à jour."); route(); }); });
    });
    p.querySelectorAll("[data-delete]").forEach(function (b) {
      b.addEventListener("click", function () { if (!window.confirm("Supprimer définitivement ce brouillon ?")) return; run(b, async function () { must(await db.from("offers").delete().eq("id", b.dataset.delete)); route(); }); });
    });
    p.querySelectorAll("[data-match]").forEach(function (b) { b.addEventListener("click", function () { showMatches(byId[b.dataset.match], b); }); });
  };

  function editOffer(o) {
    dialog(o ? "Modifier l’offre" : "Nouvelle offre", offerForm(o), async function (d, f) {
      var row = offerRow(d);
      var submitNow = f.querySelector("[name=submit_review]") && f.querySelector("[name=submit_review]").checked;
      if (o) {
        if (submitNow && (o.status === "brouillon" || o.status === "refusee")) row.status = "en_revue";
        must(await db.from("offers").update(row).eq("id", o.id));
      } else {
        row.company_id = company.id; row.status = submitNow ? "en_revue" : "brouillon";
        must(await db.from("offers").insert(row));
      }
      F.toast(submitNow ? "Offre envoyée pour vérification." : "Offre enregistrée.");
      route();
    }, "Enregistrer");
    var form = document.querySelector("dialog.fmch-dialog form");
    if (!o || o.status === "brouillon" || o.status === "refusee") {
      var lab = document.createElement("label");
      lab.className = "check";
      lab.innerHTML = '<input type="checkbox" name="submit_review" checked><span>Envoyer directement à l’équipe FMCH pour vérification</span>';
      form.insertBefore(lab, form.querySelector(".form-actions"));
    }
  }

  async function showMatches(o, btn) {
    var box = document.getElementById("match-" + o.id);
    if (box.innerHTML) { box.innerHTML = ""; return; }
    await run(btn, async function () {
      var rows = must(await db.rpc("match_candidates_for_offer", { p_offer: o.id, p_limit: 20 }));
      if (!rows.length) { box.innerHTML = empty("Aucun profil visible ne correspond encore à cette offre."); return; }
      box.innerHTML = '<p class="form-help" style="margin:10px 0">Profils sans nom ni coordonnées, qui ont accepté d’être visibles. Le score est indicatif : c’est à vous d’apprécier chaque profil.</p><div class="item-list">' +
        rows.map(function (r) {
          return '<div class="item-card" style="background:#f7fafb"><h3 style="font-size:18px">' + esc(r.headline || "Profil") + "</h3>" +
            '<div class="item-meta"><span>' + esc(r.location || "Lieu non précisé") + "</span><span>" + esc(r.experience_years) + " an(s) d’expérience</span><span>" +
            esc((r.contract_types || []).map(function (k) { return L.contract[k]; }).join(", ")) + "</span>" + (r.available_from ? "<span>Disponible le " + esc(F.fmtDate(r.available_from)) + "</span>" : "") + "</div>" +
            chips(r.skills) + scoreBlock(r.details) +
            (settings.jobdating_open && company.status === "verifiee" ? '<div class="item-actions"><button class="button button-primary button-small" data-invite="' + esc(r.candidate_ref) + '">Inviter au Job Dating</button></div>' : "") + "</div>";
        }).join("") + "</div>";
      box.querySelectorAll("[data-invite]").forEach(function (b) { b.addEventListener("click", function () { invite(b.dataset.invite, o); }); });
    });
  }

  async function slotOptions() {
    var slots = must(await db.rpc("open_slots", { p_company: company.id }));
    return slots.filter(function (s) { return s.remaining > 0 && new Date(s.starts_at) > new Date(); });
  }

  async function invite(candidateRef, o) {
    var slots = await slotOptions().catch(function (e) { F.toast(F.errText(e), true); return null; });
    if (!slots) return;
    if (!slots.length) { F.toast("Créez d’abord des créneaux disponibles dans l’onglet Job Dating.", true); return; }
    dialog("Inviter au Job Dating", '<label>Créneau proposé<select name="slot" required>' + slots.map(function (s) {
      return opt(s.slot_id, F.fmtDate(s.starts_at, true) + " · " + s.place + " (" + s.remaining + " place" + (s.remaining > 1 ? "s" : "") + ")", "");
    }).join("") + '</select></label><label>Message au candidat<textarea name="message" maxlength="1000">Nous aimerions vous rencontrer au Job Dating du FMCH au sujet du poste « ' + esc(o.title) + ' ».</textarea></label>' +
      '<p class="form-help">Le candidat voit le nom de votre entreprise et le créneau. Ses coordonnées vous seront visibles s’il accepte.</p>',
      async function (d) {
        must(await db.rpc("request_appointment", { p_company: company.id, p_candidate: candidateRef, p_offer: o.id, p_slot: d.slot, p_message: d.message }));
        F.toast("Invitation envoyée.");
      }, "Envoyer l’invitation");
  }

  R.candidatures = async function (p) {
    if (!company) await loadCompanies();
    if (needCompany(p)) return;
    var rows = must(await db.from("applications")
      .select("id,status,cover_note,created_at,match_snapshot,offers!inner(id,title,company_id),candidates(user_id,headline,location,skills,experience_years,experience_summary,education_level,education_summary,available_from,languages,cv_path,profiles(full_name,email,phone))")
      .eq("offers.company_id", company.id).order("created_at", { ascending: false }));
    var statuses = ["envoyee", "vue", "preselectionnee", "entretien", "retenue", "non_retenue"];
    p.innerHTML = '<h2>Candidatures reçues</h2><p class="lead">Le score affiché est celui calculé au moment de la candidature, à titre indicatif. Le candidat est prévenu quand vous le présélectionnez, l’invitez en entretien, le retenez ou non.</p>' +
      (rows.length ? '<div class="item-list">' + rows.map(function (a) {
        var c = a.candidates || {}, pr = c.profiles || {};
        return '<article class="item-card"><h3>' + esc(pr.full_name || "Candidat") + ' <span style="font-weight:400;color:#546674">· ' + esc(c.headline || "") + "</span></h3>" +
          '<div class="item-meta">' + F.pill("application", a.status) + "<span>Offre : " + esc(a.offers.title) + "</span><span>Reçue le " + esc(F.fmtDate(a.created_at)) + "</span></div>" +
          '<div class="item-meta"><span>' + esc(pr.email || "") + "</span><span>" + esc(pr.phone || "") + "</span><span>" + esc(c.location || "") + "</span><span>" + esc(c.experience_years || 0) + " an(s) d’expérience</span>" + (c.education_level ? "<span>" + esc(c.education_level) + "</span>" : "") + "</div>" +
          chips(c.skills) +
          (a.cover_note ? '<p class="form-help">« ' + esc(a.cover_note) + " »</p>" : "") +
          (c.experience_summary ? '<details class="why"><summary>Expérience et formation</summary><p style="white-space:pre-line">' + esc(c.experience_summary) + "</p><p style=\"white-space:pre-line\">" + esc(c.education_summary || "") + "</p></details>" : "") +
          scoreBlock(a.match_snapshot) +
          '<div class="item-actions">' + (c.cv_path ? '<button class="button portal-outline button-small" data-cv="' + esc(c.cv_path) + '">Ouvrir le CV</button>' : '<span class="form-help">Pas de CV déposé</span>') +
          (a.status === "retiree" ? "" : '<label style="display:flex;gap:8px;align-items:center;font-size:14px">Statut <select data-app="' + esc(a.id) + '">' + statuses.map(function (s) { return opt(s, L.application[s], a.status); }).join("") + "</select></label>") +
          "</div></article>";
      }).join("") + "</div>" : empty("Aucune candidature reçue pour le moment."));
    p.querySelectorAll("[data-cv]").forEach(function (b) {
      b.addEventListener("click", function () { run(b, async function () { var r = must(await db.storage.from("cv").createSignedUrl(b.dataset.cv, 120)); window.open(r.signedUrl, "_blank", "noopener"); }); });
    });
    p.querySelectorAll("[data-app]").forEach(function (s) {
      s.addEventListener("change", function () { run(s, async function () { must(await db.from("applications").update({ status: s.value }).eq("id", s.dataset.app)); F.toast("Statut mis à jour."); }); });
    });
  };

  R.jobdating = async function (p) {
    if (!company) await loadCompanies();
    if (needCompany(p)) return;
    var verified = company.status === "verifiee";
    var slots = verified ? must(await db.rpc("open_slots", { p_company: company.id })) : [];
    var appts = must(await db.from("appointments")
      .select("*,jobdating_slots(starts_at,place),offers(title),candidates(headline,profiles(full_name,phone,email))")
      .eq("company_id", company.id).order("created_at", { ascending: false }));
    var days = [];
    for (var d = new Date(F.cfg.forumStart + "T12:00:00Z"); d <= new Date(F.cfg.forumEnd + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
    p.innerHTML = '<h2>Job Dating</h2><p class="lead">Ouvrez vos créneaux pendant le Forum, puis répondez aux demandes des candidats. ' +
      (settings.jobdating_open ? "Les demandes sont ouvertes." : "Les demandes des candidats ne sont pas encore ouvertes : vous pouvez préparer vos créneaux.") + "</p>" +
      companyBanner() +
      (verified ? '<h3 style="font:600 22px Arial,sans-serif;margin:10px 0 14px">Mes créneaux</h3>' +
        '<form class="app-form" id="f-slot" style="grid-template-columns:repeat(5,1fr);max-width:none;align-items:end">' +
        '<label>Jour<select name="day">' + days.map(function (x) { return opt(x, F.fmtDate(x), ""); }).join("") + "</select></label>" +
        '<label>Heure<input name="time" type="time" min="07:00" max="19:00" step="300" value="09:00" required></label>' +
        '<label>Durée<select name="dur">' + [15, 20, 30, 45, 60].map(function (m) { return opt(String(m), m + " min", "20"); }).join("") + "</select></label>" +
        '<label>Lieu<input name="place" value="Espace Job Dating" required></label>' +
        '<label>Places<input name="capacity" type="number" min="1" max="20" value="1"></label>' +
        '<div class="form-actions"><button class="button button-primary button-small" type="submit">Ajouter le créneau</button></div></form>' +
        (slots.length ? '<div class="item-list" style="margin:20px 0 40px">' + slots.map(function (s) {
          return '<div class="item-card" style="grid-template-columns:1fr auto;align-items:center"><div><strong>' + esc(F.fmtDate(s.starts_at, true)) + "</strong> · " + esc(s.place) +
            ' <span class="form-help">· ' + s.remaining + " place(s) libre(s)</span></div>" +
            '<button class="button button-danger button-small" data-delslot="' + esc(s.slot_id) + '">Supprimer</button></div>';
        }).join("") + "</div>" : '<p class="form-help" style="margin:16px 0 40px">Aucun créneau pour le moment.</p>') : "") +
      '<h3 style="font:600 22px Arial,sans-serif;margin:10px 0 14px">Rendez-vous</h3>' +
      (appts.length ? '<div class="item-list">' + appts.map(function (a) {
        var c = a.candidates || {}, pr = c.profiles || {}, s = a.jobdating_slots, theirs = a.requested_by === "candidat";
        var acts = "";
        if (a.status === "demandee" && theirs) acts = '<button class="button button-primary button-small" data-accept-slot="' + esc(a.id) + '">Accepter et choisir un créneau</button><button class="button portal-outline button-small" data-decline="' + esc(a.id) + '">Décliner</button>';
        if (a.status === "demandee" && !theirs) acts = '<button class="button button-danger button-small" data-cancel="' + esc(a.id) + '">Retirer l’invitation</button>';
        if (a.status === "confirmee") acts = '<button class="button portal-outline button-small" data-present="' + esc(a.id) + '">Présent</button><button class="button portal-outline button-small" data-absent="' + esc(a.id) + '">Absent</button><button class="button button-danger button-small" data-cancel="' + esc(a.id) + '">Annuler</button>';
        return '<article class="item-card' + (a.status === "demandee" && theirs ? " is-accent" : "") + '"><h3>' + esc(pr.full_name || (theirs ? "Candidat" : "Profil invité")) + ' <span style="font-weight:400;color:#546674">· ' + esc(c.headline || "") + "</span></h3>" +
          '<div class="item-meta">' + F.pill("appointment", a.status) + "<span>" + (theirs ? "Demande du candidat" : "Votre invitation") + "</span>" + (a.offers ? "<span>Offre : " + esc(a.offers.title) + "</span>" : "") + "</div>" +
          (pr.email ? '<div class="item-meta"><span>' + esc(pr.email) + "</span><span>" + esc(pr.phone || "") + "</span></div>" : "") +
          (s ? '<p style="margin:0;font-size:16px"><strong>' + esc(F.fmtDate(s.starts_at, true)) + "</strong> · " + esc(s.place) + "</p>" : "") +
          (a.message ? '<p class="form-help">« ' + esc(a.message) + " »</p>" : "") +
          (acts ? '<div class="item-actions">' + acts + "</div>" : "") + "</article>";
      }).join("") + "</div>" : empty("Aucun rendez-vous pour le moment."));

    var fs = document.getElementById("f-slot");
    if (fs) fs.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!fs.reportValidity()) return;
      var d = Object.fromEntries(new FormData(fs).entries());
      var start = new Date(d.day + "T" + d.time + ":00Z");          // Conakry = UTC+0
      var end = new Date(start.getTime() + parseInt(d.dur, 10) * 60000);
      run(fs.querySelector("button"), async function () {
        must(await db.from("jobdating_slots").insert({ company_id: company.id, starts_at: start.toISOString(), ends_at: end.toISOString(), place: d.place.trim(), capacity: parseInt(d.capacity, 10) || 1 }));
        F.toast("Créneau ajouté."); route();
      });
    });
    p.querySelectorAll("[data-delslot]").forEach(function (b) {
      b.addEventListener("click", function () { run(b, async function () { must(await db.from("jobdating_slots").delete().eq("id", b.dataset.delslot)); route(); }); });
    });
    p.querySelectorAll("[data-accept-slot]").forEach(function (b) {
      b.addEventListener("click", async function () {
        var free = await slotOptions().catch(function (e) { F.toast(F.errText(e), true); return null; });
        if (!free) return;
        if (!free.length) { F.toast("Aucun créneau libre : ajoutez-en un ci-dessus.", true); return; }
        dialog("Confirmer le rendez-vous", '<label>Créneau<select name="slot" required>' + free.map(function (s) {
          return opt(s.slot_id, F.fmtDate(s.starts_at, true) + " · " + s.place, "");
        }).join("") + "</select></label>", async function (d) {
          must(await db.rpc("respond_appointment", { p_id: b.dataset.acceptSlot, p_accept: true, p_slot: d.slot }));
          F.toast("Rendez-vous confirmé. Le candidat est prévenu."); route(); refreshCounts();
        }, "Confirmer");
      });
    });
    p.querySelectorAll("[data-present],[data-absent]").forEach(function (b) {
      b.addEventListener("click", function () {
        run(b, async function () { must(await db.rpc("mark_attendance", { p_id: b.dataset.present || b.dataset.absent, p_present: !!b.dataset.present })); route(); });
      });
    });
    bindAppointmentActions(p);
  };

  // ================================================================== COMMUN
  var common = {};

  common.notifications = async function (p) {
    var list = must(await db.from("notifications").select("*").order("created_at", { ascending: false }).limit(60));
    var prefs = must(await db.from("notification_prefs").select("*").eq("user_id", me.id).single());
    var isCand = me.role !== "recruteur";
    p.innerHTML = "<h2>Notifications</h2>" +
      (list.length ? '<div style="margin-bottom:50px">' + list.map(function (n) {
        return '<div class="notif' + (n.read_at ? "" : " is-new") + '"><i aria-hidden="true"></i><div><strong>' +
          (n.link ? '<a href="' + esc(n.link) + '">' + esc(n.title) + "</a>" : esc(n.title)) + "</strong>" + (n.body ? "<p>" + esc(n.body) + "</p>" : "") +
          "</div><time>" + esc(F.fmtDate(n.created_at, true)) + "</time></div>";
      }).join("") + "</div>" : '<div style="margin-bottom:40px">' + empty("Aucune notification pour le moment.") + "</div>") +
      '<h2>Alertes par e-mail</h2><p class="lead">Les alertes sont envoyées à ' + esc(user.email) + ", uniquement si vous les activez. Vous pouvez les arrêter à tout moment, ici ou par le lien présent dans chaque e-mail.</p>" +
      '<form class="app-form" id="f-prefs">' +
      '<label class="full check"><input type="checkbox" name="email_opt_in"' + (prefs.email_opt_in ? " checked" : "") + "><span>J’accepte de recevoir des alertes du FMCH par e-mail.</span></label>" +
      '<label>Fréquence<select name="frequency">' + opt("immediate", "Dès qu’il y a du nouveau", prefs.frequency) + opt("quotidienne", "Un résumé par jour", prefs.frequency) + opt("hebdomadaire", "Un résumé par semaine", prefs.frequency) + "</select>" +
      "<small>Les confirmations et annulations de rendez-vous sont toujours envoyées sans attendre.</small></label>" +
      '<fieldset><legend>Sujets</legend>' +
      (isCand ? '<label class="check"><input type="checkbox" name="new_offers"' + (prefs.new_offers ? " checked" : "") + "><span>Nouvelles offres proches de mon profil</span></label>" : "") +
      '<label class="check"><input type="checkbox" name="application_updates"' + (prefs.application_updates ? " checked" : "") + "><span>" + (isCand ? "Suivi de mes candidatures" : "Nouvelles candidatures et suivi de mes offres") + "</span></label>" +
      '<label class="check"><input type="checkbox" name="jobdating"' + (prefs.jobdating ? " checked" : "") + "><span>Rendez-vous Job Dating</span></label></fieldset>" +
      '<div class="form-actions"><button class="button button-primary" type="submit">Enregistrer mes préférences</button></div></form>';
    p.querySelector("#f-prefs").addEventListener("submit", function (e) {
      e.preventDefault();
      var d = Object.fromEntries(new FormData(e.currentTarget).entries());
      run(e.currentTarget.querySelector("button"), async function () {
        must(await db.from("notification_prefs").update({ email_opt_in: !!d.email_opt_in, frequency: d.frequency,
          new_offers: isCand ? !!d.new_offers : prefs.new_offers, application_updates: !!d.application_updates, jobdating: !!d.jobdating }).eq("user_id", me.id));
        F.toast("Préférences enregistrées.");
      });
    });
    if (list.some(function (n) { return !n.read_at; })) {
      await db.rpc("mark_notifications_read");
      setCount("notifications", 0);
    }
  };

  common.compte = async function (p) {
    p.innerHTML = '<h2>Mon compte</h2><div class="item-card" style="max-width:760px"><div class="item-meta"><span>Adresse : ' + esc(user.email) + "</span><span>Compte créé le " + esc(F.fmtDate(me.created_at)) + "</span></div>" +
      '<p class="form-help">Pour changer de mot de passe, déconnectez-vous puis utilisez « Mot de passe oublié ». La page <a class="text-link" style="margin:0;padding:0;border:0;font-size:inherit;letter-spacing:0;text-transform:none" href="/confidentialite/">Données personnelles</a> explique l’usage de vos informations.</p></div>' +
      '<h2 style="margin-top:46px">Supprimer mon compte</h2><p class="lead">La suppression efface votre profil, votre CV, vos candidatures, vos rendez-vous et vos notifications. Elle est définitive.' +
      (me.role === "recruteur" ? " Les offres de votre entreprise restent rattachées à l’entreprise ; contactez le secrétariat pour la supprimer." : "") + "</p>" +
      '<button class="button button-danger" id="del-account">Supprimer mon compte</button>';
    document.getElementById("del-account").addEventListener("click", function () {
      dialog("Supprimer mon compte", '<p class="form-help">Tapez SUPPRIMER pour confirmer. Cette action ne peut pas être annulée.</p><label>Confirmation<input name="confirm" required pattern="SUPPRIMER" autocomplete="off"></label>',
        async function () {
          if (me.role === "candidat") {
            var c = must(await db.from("candidates").select("cv_path").eq("user_id", me.id).single());
            if (c.cv_path) must(await db.storage.from("cv").remove([c.cv_path]));
          }
          must(await db.rpc("delete_my_account"));
          await db.auth.signOut();
          location.href = "/";
        }, "Supprimer définitivement");
    });
  };

  // ================================================================== démarrage
  async function start() {
    var s = await F.session();
    if (!s) { location.replace("/connexion/?suite=/mon-espace/" + encodeURIComponent(location.hash)); return; }
    user = s.user;
    me = await F.profile();
    settings = must(await db.from("event_settings").select("*").single());
    if (me.role === "admin") {
      app.innerHTML = '<div class="portal-notice"><h3>Compte administrateur</h3><p>Les vérifications et publications se font dans l’espace d’administration.</p><p><a class="button button-primary" href="/admin/">Ouvrir l’administration</a></p></div>';
      return;
    }
    // consentement donné à l'inscription : journalisé à la première connexion
    var meta = user.user_metadata || {};
    if (meta.consent_version) {
      var k = await db.from("consents").select("id", { count: "exact", head: true }).eq("kind", "conditions");
      if (!k.error && !k.count) {
        await db.from("consents").insert([
          { user_id: me.id, kind: "conditions", granted: true, text_version: meta.consent_version },
          { user_id: me.id, kind: "traitement_profil", granted: true, text_version: meta.consent_version }]);
      }
    }
    if (me.role === "recruteur") await loadCompanies();
    shell();
  }
  start().catch(function (e) { app.innerHTML = empty(esc(F.errText(e))); });
})();

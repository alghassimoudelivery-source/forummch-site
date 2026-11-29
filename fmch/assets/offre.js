/* FMCH — page d'une offre : détail, compatibilité, candidature, demande de rendez-vous */
(function () {
  "use strict";
  var F = window.FMCH, box = document.getElementById("offer");
  var title = document.getElementById("offer-title"), sub = document.getElementById("offer-sub");
  if (!F.enabled) { box.innerHTML = F.notReadyHTML(); return; }
  var esc = F.esc, db = F.db(), L = F.labels;
  var id = new URLSearchParams(location.search).get("id") || "";
  function must(r) { if (r.error) throw r.error; return r.data; }
  function chips(a, cls) { return a && a.length ? '<div class="chips">' + a.map(function (x) { return '<span class="' + (cls || "") + '">' + esc(x) + "</span>"; }).join("") + "</div>" : ""; }

  function notFound() {
    title.textContent = "Offre introuvable";
    box.innerHTML = '<div class="app-empty">Cette offre n’existe pas, n’est plus publiée ou sa date limite est passée. <a class="text-link" href="/opportunites/">Voir les opportunités</a></div>';
  }

  async function load() {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound();
    var r = await db.from("offers").select("*,companies(id,name,kind,city,website,description)").eq("id", id).maybeSingle();
    if (r.error) throw r.error;
    var o = r.data;
    if (!o) return notFound();
    var co = o.companies || {};
    document.title = o.title + " | FMCH 2027";
    title.textContent = o.title;
    sub.textContent = co.name + " · " + o.location + " · " + L.contract[o.contract];

    var s = await F.session(), me = s ? await F.profile() : null;
    var settings = must(await db.from("event_settings").select("jobdating_open").single());
    var action = "";
    if (!me) {
      var back = encodeURIComponent("/offre/?id=" + o.id);
      action = '<a class="button button-primary" href="/connexion/?role=candidat&suite=' + back + '">Créer mon compte pour postuler</a>' +
        '<a class="text-link" href="/connexion/?suite=' + back + '">J’ai déjà un compte</a>';
    } else if (me.role === "candidat") {
      var match = must(await db.rpc("match_offer_for_me", { p_offer: o.id }));
      var app = must(await db.from("applications").select("id,status").eq("offer_id", o.id).maybeSingle());
      var appt = must(await db.from("appointments").select("id,status").eq("company_id", co.id).in("status", ["demandee", "confirmee"]).maybeSingle());
      if (match) {
        var sc = match.score | 0;
        action += '<div class="score"><b>' + sc + '<small style="font-size:13px;color:#546674">/100</small></b><div class="score-bar" aria-hidden="true"><i style="width:' + sc + '%"></i></div>' +
          "<small>Compatibilité indicative avec votre profil. Ce n’est pas une décision.</small></div>" +
          '<details class="why" open><summary>Pourquoi ce score</summary><ul class="reasons">' + (match.reasons || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" +
          (match.missing_skills && match.missing_skills.length ? '<p style="margin:10px 0 6px">Compétences à renforcer :</p>' + chips(match.missing_skills, "is-missing") : "") + "</details>";
      }
      action += app ? '<p style="margin:0">Candidature envoyée ' + F.pill("application", app.status) + '</p><a class="text-link" href="/mon-espace/#candidatures">Suivre mes candidatures</a>'
                    : '<button class="button button-primary" id="apply">Postuler à cette offre</button>';
      if (o.jobdating && settings.jobdating_open) {
        action += appt ? '<p class="form-help">Rendez-vous Job Dating avec cette entreprise : ' + F.pill("appointment", appt.status) + "</p>"
                       : '<button class="button portal-outline" id="meet">Demander un rendez-vous au Job Dating</button>';
      } else if (o.jobdating) {
        action += '<p class="form-help">Cette entreprise participe au Job Dating. Les demandes de rendez-vous ouvriront avant le Forum.</p>';
      }
    } else {
      action = '<p class="form-help">Vous êtes connecté avec un compte ' + (me.role === "admin" ? "administrateur" : "recruteur") + ". Seuls les comptes candidats peuvent postuler.</p>";
    }

    box.innerHTML = '<div class="offer-detail"><div class="body">' +
      '<div class="item-meta" style="margin-bottom:10px"><span>' + esc(co.name) + "</span><span>" + esc(L.kind[co.kind] || "") + "</span><span>" + esc(o.positions) + " poste(s)</span><span>Publiée le " + esc(F.fmtDate(o.published_at)) + "</span></div>" +
      "<h2>Le poste</h2><p>" + esc(o.description) + "</p>" +
      (o.missions ? "<h2>Missions</h2><p>" + esc(o.missions) + "</p>" : "") +
      "<h2>Profil recherché</h2>" + '<p style="margin-bottom:10px">Compétences obligatoires :</p>' + chips(o.required_skills) +
      (o.nice_skills && o.nice_skills.length ? '<p style="margin:16px 0 10px">Compétences appréciées :</p>' + chips(o.nice_skills) : "") +
      "<p>Expérience minimale : " + esc(o.min_experience_years) + " an(s)" + (o.education_level ? " · Formation : " + esc(o.education_level) : "") + "</p>" +
      (co.description ? "<h2>L’entreprise</h2><p>" + esc(co.description) + "</p>" : "") +
      "</div><aside>" +
      '<div><strong style="font-size:20px">' + esc(o.location) + "</strong><br>" + esc(L.contract[o.contract]) + "</div>" +
      '<div>Candidatures jusqu’au<br><strong style="font-size:18px">' + esc(F.fmtDate(o.deadline)) + "</strong></div>" +
      '<div style="display:grid;gap:14px">' + action + "</div>" +
      '<p class="form-help">Entreprise vérifiée par l’équipe FMCH. Ne versez jamais d’argent pour obtenir un emploi ou un rendez-vous : signalez toute demande de ce type au secrétariat.</p>' +
      "</aside></div>";

    var ap = document.getElementById("apply");
    if (ap) ap.addEventListener("click", function () { apply(o); });
    var mt = document.getElementById("meet");
    if (mt) mt.addEventListener("click", function () { meet(o, co); });
  }

  function dialog(t, inner, onSubmit, label) {
    var d = document.createElement("dialog");
    d.className = "fmch-dialog";
    d.innerHTML = '<form class="app-form" style="grid-template-columns:1fr"><h3>' + esc(t) + "</h3>" + inner +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + esc(label) + '</button><button class="button portal-outline" type="button" data-close>Annuler</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector("form");
    d.querySelector("[data-close]").addEventListener("click", function () { d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    f.addEventListener("submit", async function (e) {
      e.preventDefault();
      var b = f.querySelector("button[type=submit]"); b.disabled = true;
      try { await onSubmit(Object.fromEntries(new FormData(f).entries())); d.close(); load(); }
      catch (err) { F.toast(F.errText(err), true); b.disabled = false; }
    });
    d.showModal();
  }

  async function apply(o) {
    var me = await F.profile();
    var c = must(await db.from("candidates").select("skills,cv_path,headline").eq("user_id", me.id).single());
    var warn = (!c.skills || !c.skills.length || !c.headline) ? '<div class="portal-notice"><p style="margin:0">Votre profil est incomplet. L’entreprise verra votre profil tel qu’il est : <a class="text-link" href="/mon-espace/#profil">complétez-le d’abord</a> si possible.</p></div>' : "";
    var cv = c.cv_path ? '<p class="form-help">Votre CV déposé sera accessible à l’entreprise.</p>' : '<p class="form-help">Vous n’avez pas déposé de CV. Vous pouvez postuler sans, ou en ajouter un dans « Mon profil ».</p>';
    dialog("Postuler : " + o.title, warn + '<label>Message à l’entreprise (facultatif)<textarea name="note" maxlength="3000" placeholder="Votre motivation, votre disponibilité"></textarea></label>' + cv +
      '<p class="form-help">En postulant, vous acceptez que cette entreprise voie votre nom, vos coordonnées, votre profil et votre CV.</p>',
      async function (d) {
        must(await db.from("applications").insert({ offer_id: o.id, candidate_id: me.id, cover_note: (d.note || "").trim() }));
        F.toast("Candidature envoyée. L’entreprise est prévenue.");
      }, "Envoyer ma candidature");
  }

  function meet(o, co) {
    dialog("Rendez-vous Job Dating avec " + co.name,
      '<p class="form-help">L’entreprise choisira un créneau pendant le Forum (15–17 avril 2027) si elle accepte. Votre demande lui donne accès à votre profil.</p>' +
      '<label>Votre message<textarea name="message" maxlength="1000" required>Je souhaite vous rencontrer au sujet du poste « ' + esc(o.title) + ' ».</textarea></label>',
      async function (d) {
        must(await db.rpc("request_appointment", { p_company: co.id, p_candidate: null, p_offer: o.id, p_slot: null, p_message: d.message }));
        F.toast("Demande envoyée. Vous serez prévenu de la réponse.");
      }, "Envoyer la demande");
  }

  load().catch(function (e) { box.innerHTML = '<div class="app-empty">' + esc(F.errText(e)) + "</div>"; });
})();

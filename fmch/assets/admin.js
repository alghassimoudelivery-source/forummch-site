/* FMCH — administration : vérification des entreprises, modération des offres, actualités, réglages */
(function () {
  "use strict";
  var F = window.FMCH, root = document.getElementById("admin");
  if (!F.enabled) { root.innerHTML = F.notReadyHTML(); return; }
  var esc = F.esc, db = F.db(), L = F.labels;

  function must(r) { if (r.error) throw r.error; return r.data; }
  function empty(m) { return '<div class="app-empty">' + m + "</div>"; }
  function opt(v, l, cur) { return '<option value="' + esc(v) + '"' + (v === cur ? " selected" : "") + ">" + esc(l) + "</option>"; }
  async function run(btn, fn) { if (btn) btn.disabled = true; try { await fn(); } catch (e) { F.toast(F.errText(e), true); } finally { if (btn) btn.disabled = false; } }
  function chips(a) { return a && a.length ? '<div class="chips">' + a.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + "</div>" : ""; }

  function dialog(title, inner, onSubmit, label) {
    var d = document.createElement("dialog");
    d.className = "fmch-dialog";
    d.innerHTML = '<form class="app-form" style="grid-template-columns:1fr"><h3>' + esc(title) + "</h3>" + inner +
      '<div class="form-actions"><button class="button button-primary" type="submit">' + esc(label || "Valider") + '</button><button class="button portal-outline" type="button" data-close>Annuler</button></div></form>';
    document.body.appendChild(d);
    var f = d.querySelector("form");
    d.querySelector("[data-close]").addEventListener("click", function () { d.close(); });
    d.addEventListener("close", function () { d.remove(); });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      run(f.querySelector("button[type=submit]"), async function () { await onSubmit(Object.fromEntries(new FormData(f).entries()), f); d.close(); });
    });
    d.showModal();
  }

  var TABS = [["tableau", "Tableau de bord"], ["entreprises", "Entreprises"], ["offres", "Offres"], ["actualites", "Actualités"], ["comptes", "Comptes"], ["reglages", "Réglages"], ["journal", "Journal"]];
  var P = {};

  function shell() {
    root.innerHTML = '<div class="app-hello"><div><div class="section-kicker">Administration</div><h2 style="margin:0">Pilotage de la plateforme</h2></div>' +
      '<button class="button portal-outline button-small" id="logout">Se déconnecter</button></div>' +
      '<nav class="app-tabs">' + TABS.map(function (t) { return '<a href="#' + t[0] + '" data-tab="' + t[0] + '">' + t[1] + '<span class="count" hidden></span></a>'; }).join("") + "</nav>" +
      TABS.map(function (t) { return '<section class="app-panel" id="p-' + t[0] + '" hidden></section>'; }).join("");
    document.getElementById("logout").addEventListener("click", async function () { await db.auth.signOut(); location.href = "/"; });
    window.addEventListener("hashchange", route);
    route();
  }
  function route() {
    var key = (location.hash || "#tableau").slice(1);
    if (!P[key]) key = "tableau";
    TABS.forEach(function (t) {
      document.getElementById("p-" + t[0]).hidden = t[0] !== key;
      root.querySelector('[data-tab="' + t[0] + '"]').setAttribute("aria-current", t[0] === key ? "true" : "false");
    });
    var p = document.getElementById("p-" + key);
    p.innerHTML = '<p class="app-loading">Chargement…</p>';
    Promise.resolve(P[key](p)).catch(function (e) { p.innerHTML = empty(esc(F.errText(e))); });
  }
  function setCount(tab, n) { var el = root.querySelector('[data-tab="' + tab + '"] .count'); if (el) { el.hidden = !n; el.textContent = n; } }

  P.tableau = async function (p) {
    var s = must(await db.rpc("admin_stats"));
    setCount("entreprises", s.entreprises_en_attente); setCount("offres", s.offres_en_revue);
    var tiles = [["candidats", "comptes candidats"], ["cv_deposes", "CV déposés"], ["candidats_visibles", "profils visibles des entreprises"],
      ["entreprises_verifiees", "entreprises vérifiées"], ["entreprises_en_attente", "entreprises à vérifier"], ["offres_publiees", "offres publiées"],
      ["stages_publies", "offres de stage publiées"], ["offres_en_revue", "offres à valider"], ["candidatures", "candidatures"],
      ["rdv_confirmes", "rendez-vous Job Dating confirmés"], ["rdv_honores", "rendez-vous honorés"], ["abonnes_alertes", "abonnés aux alertes e-mail"]];
    p.innerHTML = '<h2>Tableau de bord</h2><p class="lead">Chiffres réels issus de la plateforme, sans donnée individuelle. Ils peuvent alimenter le suivi des objectifs du FMCH (stages, emplois, mises en relation).</p>' +
      '<div class="stats-grid">' + tiles.map(function (t) { return "<div><strong>" + esc(s[t[0]]) + "</strong><span>" + esc(t[1]) + "</span></div>"; }).join("") + "</div>";
  };

  P.entreprises = async function (p) {
    var filter = sessionStorage.getItem("adm-co") || "en_attente";
    var q = db.from("companies").select("*").order("created_at", { ascending: true });
    if (filter !== "toutes") q = q.eq("status", filter);
    var rows = must(await q);
    p.innerHTML = '<h2>Entreprises</h2><p class="lead">Vérifiez l’existence de la structure (RCCM, site, contact) avant de valider. Une entreprise suspendue voit ses offres clôturées.</p>' +
      '<label style="display:flex;gap:10px;align-items:center;margin-bottom:20px">Afficher <select id="co-filter">' +
      ["en_attente", "verifiee", "refusee", "suspendue", "toutes"].map(function (k) { return opt(k, k === "toutes" ? "Toutes" : L.company[k], filter); }).join("") + "</select></label>" +
      (rows.length ? '<div class="item-list">' + rows.map(function (c) {
        return '<article class="item-card"><h3>' + esc(c.name) + " " + F.pill("company", c.status) + "</h3>" +
          '<div class="item-meta"><span>' + esc(L.kind[c.kind]) + "</span><span>RCCM : " + esc(c.registration_number || "non renseigné") + "</span><span>" + esc(c.city || "") + "</span><span>Créée le " + esc(F.fmtDate(c.created_at)) + "</span></div>" +
          '<div class="item-meta"><span>' + esc(c.contact_email || "") + "</span><span>" + esc(c.contact_phone || "") + "</span>" +
          (c.website && /^https?:\/\//i.test(c.website) ? '<a class="text-link" style="margin:0" href="' + esc(c.website) + '" target="_blank" rel="noopener">Site web</a>' : "") + "</div>" +
          (c.description ? '<p class="form-help">' + esc(c.description) + "</p>" : "") +
          (c.status_note ? '<p class="form-help">Note : ' + esc(c.status_note) + "</p>" : "") +
          '<div class="item-actions">' +
          (c.status !== "verifiee" ? '<button class="button button-primary button-small" data-co="' + esc(c.id) + '" data-st="verifiee">Vérifier</button>' : "") +
          (c.status === "en_attente" ? '<button class="button button-danger button-small" data-co="' + esc(c.id) + '" data-st="refusee" data-note="1">Refuser</button>' : "") +
          (c.status === "verifiee" ? '<button class="button button-danger button-small" data-co="' + esc(c.id) + '" data-st="suspendue" data-note="1">Suspendre</button>' : "") +
          "</div></article>";
      }).join("") + "</div>" : empty("Aucune entreprise dans cette catégorie."));
    document.getElementById("co-filter").addEventListener("change", function (e) { sessionStorage.setItem("adm-co", e.target.value); route(); });
    p.querySelectorAll("[data-co]").forEach(function (b) {
      b.addEventListener("click", function () {
        var go = async function (note) {
          must(await db.from("companies").update({ status: b.dataset.st, status_note: note || null }).eq("id", b.dataset.co));
          F.toast("Entreprise mise à jour. Les membres sont prévenus."); route();
        };
        if (b.dataset.note) dialog("Motif communiqué à l’entreprise", '<label>Motif<textarea name="note" required maxlength="500"></textarea></label>', function (d) { return go(d.note); }, "Confirmer");
        else run(b, function () { return go(""); });
      });
    });
  };

  P.offres = async function (p) {
    var filter = sessionStorage.getItem("adm-of") || "en_revue";
    var q = db.from("offers").select("*,companies(name,status)").order("submitted_at", { ascending: true, nullsFirst: false });
    if (filter !== "toutes") q = q.eq("status", filter);
    var rows = must(await q);
    p.innerHTML = '<h2>Offres</h2><p class="lead">Contrôlez que l’offre est réelle, claire et non discriminatoire (aucune exigence liée au sexe, à l’âge, à l’origine ou à la religion) avant de la publier.</p>' +
      '<label style="display:flex;gap:10px;align-items:center;margin-bottom:20px">Afficher <select id="of-filter">' +
      ["en_revue", "publiee", "refusee", "cloturee", "brouillon", "toutes"].map(function (k) { return opt(k, k === "toutes" ? "Toutes" : L.offer[k], filter); }).join("") + "</select></label>" +
      (rows.length ? '<div class="item-list">' + rows.map(function (o) {
        var co = o.companies || {};
        return '<article class="item-card"><h3>' + esc(o.title) + " " + F.pill("offer", o.status) + "</h3>" +
          '<div class="item-meta"><span>' + esc(co.name) + " " + F.pill("company", co.status) + "</span><span>" + esc(o.location) + "</span><span>" + esc(L.contract[o.contract]) + "</span><span>Jusqu’au " + esc(F.fmtDate(o.deadline)) + "</span><span>" + esc(o.positions) + " poste(s)</span></div>" +
          chips(o.required_skills) +
          '<details class="why"><summary>Lire l’offre</summary><p style="white-space:pre-line">' + esc(o.description) + '</p><p style="white-space:pre-line">' + esc(o.missions) + "</p>" +
          "<p>Expérience minimale : " + esc(o.min_experience_years) + " an(s) · Formation : " + esc(o.education_level || "non précisée") + "</p></details>" +
          '<div class="item-actions">' +
          (o.status === "en_revue" ? (co.status === "verifiee" ? '<button class="button button-primary button-small" data-of="' + esc(o.id) + '" data-st="publiee">Publier</button>' : '<span class="form-help">Vérifiez d’abord l’entreprise.</span>') +
            '<button class="button button-danger button-small" data-of="' + esc(o.id) + '" data-st="refusee" data-note="1">Refuser</button>' : "") +
          (o.status === "publiee" ? '<button class="button button-danger button-small" data-of="' + esc(o.id) + '" data-st="cloturee" data-note="1">Clôturer</button>' : "") +
          "</div></article>";
      }).join("") + "</div>" : empty("Aucune offre dans cette catégorie."));
    document.getElementById("of-filter").addEventListener("change", function (e) { sessionStorage.setItem("adm-of", e.target.value); route(); });
    p.querySelectorAll("[data-of]").forEach(function (b) {
      b.addEventListener("click", function () {
        var go = async function (note) {
          must(await db.from("offers").update({ status: b.dataset.st, review_note: note || null }).eq("id", b.dataset.of));
          F.toast(b.dataset.st === "publiee" ? "Offre publiée. Les candidats proches sont alertés." : "Offre mise à jour."); route();
        };
        if (b.dataset.note) dialog("Motif communiqué au recruteur", '<label>Motif<textarea name="note" required maxlength="500"></textarea></label>', function (d) { return go(d.note); }, "Confirmer");
        else run(b, function () { return go(""); });
      });
    });
  };

  function slugify(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "actualite";
  }
  function localInput(iso) {
    if (!iso) return "";
    return new Date(iso).toISOString().slice(0, 16); // Conakry = UTC+0
  }

  P.actualites = async function (p) {
    var rows = must(await db.from("news").select("*").order("created_at", { ascending: false }));
    p.innerHTML = '<h2>Actualités</h2><p class="lead">Les articles publiés apparaissent sur la page « Nos actualités », avant les articles déjà présents sur le site. Une date de publication future programme l’article.</p>' +
      '<div class="item-actions" style="margin-bottom:24px"><button class="button button-primary" id="news-new">Nouvel article</button></div>' +
      (rows.length ? '<div class="item-list">' + rows.map(function (n) {
        var scheduled = n.status === "publie" && n.published_at && new Date(n.published_at) > new Date();
        return '<article class="item-card"><h3>' + esc(n.title) + "</h3>" +
          '<div class="item-meta">' + F.pill("news", n.status) + (scheduled ? '<span class="status-pill tone-wait">Programmé</span>' : "") + "<span>" + esc(n.category) + "</span><span>" + esc(n.published_at ? F.fmtDate(n.published_at, true) : "Non publié") + "</span></div>" +
          '<div class="item-actions"><button class="button portal-outline button-small" data-edit="' + esc(n.id) + '">Modifier</button>' +
          (n.status === "publie" ? '<a class="button portal-outline button-small" href="/article/?a=' + esc(n.slug) + '">Voir</a>' : "") +
          '<button class="button button-danger button-small" data-del="' + esc(n.id) + '">Supprimer</button></div></article>';
      }).join("") + "</div>" : empty("Aucun article créé depuis l’administration."));
    var byId = {}; rows.forEach(function (n) { byId[n.id] = n; });
    document.getElementById("news-new").addEventListener("click", function () { editNews(null); });
    p.querySelectorAll("[data-edit]").forEach(function (b) { b.addEventListener("click", function () { editNews(byId[b.dataset.edit]); }); });
    p.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!window.confirm("Supprimer cet article ?")) return;
        run(b, async function () {
          var n = byId[b.dataset.del];
          if (n.cover_path) await db.storage.from("actualites").remove([n.cover_path]);
          must(await db.from("news").delete().eq("id", n.id)); route();
        });
      });
    });
  };

  function editNews(n) {
    n = n || { category: "Actualité", status: "brouillon" };
    var cats = ["Édition 2027", "Au programme", "Entreprises", "Talents", "Partenaires", "Communiqué", "Actualité"];
    if (cats.indexOf(n.category) < 0) cats.push(n.category);
    dialog(n.id ? "Modifier l’article" : "Nouvel article",
      '<label>Titre<input name="title" required maxlength="160" value="' + esc(n.title || "") + '"></label>' +
      '<label>Adresse de la page<input name="slug" pattern="[a-z0-9]+(-[a-z0-9]+)*" value="' + esc(n.slug || "") + '"><small>Laissée vide, elle est créée à partir du titre.</small></label>' +
      '<label>Catégorie<select name="category">' + cats.map(function (c) { return opt(c, c, n.category); }).join("") + "</select></label>" +
      '<label>Chapô<textarea name="lead" maxlength="400" style="min-height:70px">' + esc(n.lead || "") + "</textarea></label>" +
      '<label>Texte<textarea name="body" style="min-height:220px">' + esc(n.body || "") + "</textarea><small>Séparez les paragraphes par une ligne vide.</small></label>" +
      '<label>Image de couverture<input type="file" name="cover" accept="image/jpeg,image/png,image/webp"><small>' + (n.cover_path ? "Une image est déjà en place. " : "") + "JPEG, PNG ou WebP, 3 Mo maximum. Utilisez uniquement des images dont le FMCH détient les droits.</small></label>" +
      '<label>Description de l’image<input name="cover_alt" value="' + esc(n.cover_alt || "") + '"></label>' +
      '<label>Statut<select name="status">' + opt("brouillon", "Brouillon", n.status) + opt("publie", "Publié", n.status) + "</select></label>" +
      '<label>Date de publication<input type="datetime-local" name="published_at" value="' + esc(localInput(n.published_at)) + '"><small>Vide : maintenant, à la publication.</small></label>',
      async function (d, f) {
        var row = { title: d.title.trim(), slug: (d.slug || slugify(d.title)).trim(), category: d.category, lead: d.lead.trim(), body: d.body.trim(),
          cover_alt: d.cover_alt.trim(), status: d.status,
          published_at: d.published_at ? new Date(d.published_at + ":00Z").toISOString() : (d.status === "publie" ? (n.published_at || new Date().toISOString()) : null) };
        var file = f.cover.files[0];
        if (file) {
          if (file.size > 3 * 1024 * 1024) throw new Error("L’image dépasse 3 Mo.");
          var ext = (file.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
          var path = row.slug + "-" + Date.now() + "." + ext;
          must(await db.storage.from("actualites").upload(path, file, { contentType: file.type }));
          if (n.cover_path) await db.storage.from("actualites").remove([n.cover_path]);
          row.cover_path = path;
        }
        if (n.id) must(await db.from("news").update(row).eq("id", n.id));
        else must(await db.from("news").insert(row));
        F.toast("Article enregistré."); route();
      }, "Enregistrer");
  }

  P.comptes = async function (p) {
    p.innerHTML = '<h2>Comptes</h2><p class="lead">Recherchez un compte par adresse e-mail pour changer son rôle ou le rattacher à une entreprise. Le rôle administrateur donne accès à toutes les données : attribuez-le avec prudence.</p>' +
      '<form class="app-form" id="f-search" style="grid-template-columns:1fr auto;align-items:end;max-width:640px"><label>Adresse e-mail<input name="q" required></label><div class="form-actions"><button class="button button-primary" type="submit">Rechercher</button></div></form><div id="acc-res" style="margin-top:24px"></div>';
    document.getElementById("f-search").addEventListener("submit", function (e) {
      e.preventDefault();
      var q = e.currentTarget.q.value.trim();
      run(e.currentTarget.querySelector("button"), async function () {
        var rows = must(await db.from("profiles").select("id,full_name,email,role,created_at").ilike("email", "%" + q.replace(/[%_]/g, "") + "%").limit(20));
        var cos = must(await db.from("companies").select("id,name").order("name"));
        var box = document.getElementById("acc-res");
        box.innerHTML = rows.length ? '<div class="item-list">' + rows.map(function (r) {
          return '<div class="item-card"><h3>' + esc(r.full_name || "(sans nom)") + '</h3><div class="item-meta"><span>' + esc(r.email) + "</span><span>Inscrit le " + esc(F.fmtDate(r.created_at)) + "</span></div>" +
            '<div class="item-actions"><label style="display:flex;gap:8px;align-items:center">Rôle <select data-role="' + esc(r.id) + '">' + opt("candidat", "Candidat", r.role) + opt("recruteur", "Recruteur", r.role) + opt("admin", "Administrateur", r.role) + "</select></label>" +
            (cos.length ? '<label style="display:flex;gap:8px;align-items:center">Rattacher à <select data-co-for="' + esc(r.id) + '"><option value="">Choisir une entreprise</option>' + cos.map(function (c) { return opt(c.id, c.name, ""); }).join("") + "</select></label>" : "") +
            "</div></div>";
        }).join("") + "</div>" : empty("Aucun compte trouvé.");
        box.querySelectorAll("[data-role]").forEach(function (s) {
          s.addEventListener("change", function () {
            if (s.value === "admin" && !window.confirm("Donner le rôle administrateur à ce compte ?")) { route(); return; }
            run(s, async function () { must(await db.from("profiles").update({ role: s.value }).eq("id", s.dataset.role)); F.toast("Rôle mis à jour."); });
          });
        });
        box.querySelectorAll("[data-co-for]").forEach(function (s) {
          s.addEventListener("change", function () {
            if (!s.value) return;
            run(s, async function () { must(await db.from("company_members").upsert({ company_id: s.value, user_id: s.dataset.coFor, member_role: "membre" })); F.toast("Compte rattaché à l’entreprise."); });
          });
        });
      });
    });
  };

  P.reglages = async function (p) {
    var s = must(await db.from("event_settings").select("*").single());
    p.innerHTML = '<h2>Réglages</h2><form class="app-form" id="f-set">' +
      '<label class="full check"><input type="checkbox" name="jobdating_open"' + (s.jobdating_open ? " checked" : "") + '><span><strong>Ouvrir les demandes de rendez-vous Job Dating.</strong> Les candidats peuvent alors demander un rendez-vous et les entreprises vérifiées envoyer des invitations.</span></label>' +
      '<label>Score minimal pour l’alerte « nouvelle offre »<input type="number" name="match_alert_threshold" min="30" max="100" value="' + esc(s.match_alert_threshold) + '"><small>Sur 100. Plus il est haut, moins les candidats reçoivent d’alertes.</small></label>' +
      '<label>Dates du Forum<input disabled value="' + esc(F.fmtDate(s.forum_start)) + " – " + esc(F.fmtDate(s.forum_end)) + '"><small>Les créneaux Job Dating doivent se situer dans ces dates.</small></label>' +
      '<label class="full">Adresse du site (liens des e-mails)<input name="site_url" type="url" required value="' + esc(s.site_url) + '"></label>' +
      '<div class="form-actions"><button class="button button-primary" type="submit">Enregistrer</button></div></form>';
    p.querySelector("#f-set").addEventListener("submit", function (e) {
      e.preventDefault();
      var d = Object.fromEntries(new FormData(e.currentTarget).entries());
      run(e.currentTarget.querySelector("button"), async function () {
        must(await db.from("event_settings").update({ jobdating_open: !!d.jobdating_open, match_alert_threshold: parseInt(d.match_alert_threshold, 10) || 60, site_url: d.site_url.trim() }).eq("id", true));
        F.toast("Réglages enregistrés.");
      });
    });
  };

  P.journal = async function (p) {
    var rows = must(await db.from("audit_log").select("*").order("at", { ascending: false }).limit(150));
    p.innerHTML = '<h2>Journal</h2><p class="lead">Les 150 dernières actions sensibles : créations, changements de statut, rendez-vous, suppressions de compte.</p>' +
      (rows.length ? '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:14px"><thead><tr style="text-align:left;border-bottom:2px solid #dfe6eb"><th style="padding:8px">Date</th><th>Action</th><th>Objet</th><th>Détails</th></tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr style="border-bottom:1px solid #edf1f4"><td style="padding:8px;white-space:nowrap">' + esc(F.fmtDate(r.at, true)) + "</td><td>" + esc(r.action) + "</td><td>" + esc(r.entity) + "</td><td><code style=\"font-size:12px\">" + esc(JSON.stringify(r.details)) + "</code></td></tr>";
        }).join("") + "</tbody></table></div>" : empty("Journal vide."));
  };

  (async function () {
    var s = await F.session();
    if (!s) { location.replace("/connexion/?suite=/admin/"); return; }
    var me = await F.profile();
    if (me.role !== "admin") { root.innerHTML = empty("Cet espace est réservé à l’équipe FMCH."); return; }
    shell();
    db.rpc("admin_stats").then(function (r) { if (r.data) { setCount("entreprises", r.data.entreprises_en_attente); setCount("offres", r.data.offres_en_revue); } });
  })().catch(function (e) { root.innerHTML = empty(esc(F.errText(e))); });
})();

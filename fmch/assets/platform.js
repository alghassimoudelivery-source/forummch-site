/* FMCH — socle commun des espaces en ligne (chargé sur toutes les pages). */
(function () {
  "use strict";
  var cfg = window.FMCH_CONFIG || {};
  var enabled = !!(cfg.supabaseUrl && cfg.supabaseAnonKey);
  var client = null;

  if (enabled) document.documentElement.classList.add("platform-on");

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function db() {
    if (!enabled) return null;
    if (!client) {
      if (!window.supabase || !window.supabase.createClient) throw new Error("Bibliothèque Supabase non chargée");
      client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    }
    return client;
  }

  var LABELS = {
    contract: { emploi: "Emploi", stage: "Stage", alternance: "Alternance" },
    offer: { brouillon: "Brouillon", en_revue: "En vérification", publiee: "Publiée", refusee: "Non validée", cloturee: "Clôturée" },
    company: { en_attente: "En vérification", verifiee: "Vérifiée", refusee: "Refusée", suspendue: "Suspendue" },
    application: { envoyee: "Envoyée", vue: "Consultée", preselectionnee: "Présélectionnée", entretien: "Entretien",
                   retenue: "Retenue", non_retenue: "Non retenue", retiree: "Retirée" },
    appointment: { demandee: "En attente de réponse", confirmee: "Confirmé", refusee: "Décliné", annulee: "Annulé",
                   honoree: "Présent", absente: "Absent" },
    kind: { partenaire_fmch: "Entreprise partenaire du FMCH", societe_miniere: "Société minière",
            sous_traitant: "Sous-traitant / fournisseur", autre: "Autre entreprise" },
    news: { brouillon: "Brouillon", publie: "Publiée" }
  };

  function pill(group, value) {
    var tone = {
      publiee: "ok", verifiee: "ok", confirmee: "ok", retenue: "ok", honoree: "ok", publie: "ok",
      en_revue: "wait", en_attente: "wait", demandee: "wait", envoyee: "wait", vue: "wait", preselectionnee: "wait", entretien: "wait",
      refusee: "no", suspendue: "no", non_retenue: "no", annulee: "no", absente: "no", retiree: "no"
    }[value] || "neutral";
    var label = (LABELS[group] && LABELS[group][value]) || value;
    return '<span class="status-pill tone-' + tone + '">' + esc(label) + "</span>";
  }

  function fmtDate(d, withTime) {
    if (!d) return "";
    var opts = { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Conakry" };
    if (withTime) { opts.hour = "2-digit"; opts.minute = "2-digit"; }
    return new Date(d.length === 10 ? d + "T12:00:00Z" : d).toLocaleString("fr-FR", opts);
  }

  function toast(msg, isError) {
    var t = document.createElement("div");
    t.className = "fmch-toast" + (isError ? " is-error" : "");
    t.setAttribute("role", isError ? "alert" : "status");
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add("is-out"); }, 4200);
    setTimeout(function () { t.remove(); }, 4800);
  }

  // Messages d'erreur lisibles (les messages métier viennent de la base, en français)
  function errText(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    if (/Invalid login credentials/i.test(m)) return "Adresse ou mot de passe incorrect.";
    if (/Email not confirmed/i.test(m)) return "Confirmez d'abord votre adresse à l'aide du lien reçu par e-mail.";
    if (/User already registered/i.test(m)) return "Un compte existe déjà avec cette adresse.";
    if (/Password should be/i.test(m)) return "Le mot de passe doit contenir au moins 8 caractères.";
    if (/rate limit/i.test(m)) return "Trop de tentatives. Réessayez dans quelques minutes.";
    if (/Failed to fetch|NetworkError/i.test(m)) return "Connexion impossible. Vérifiez votre réseau puis réessayez.";
    if (/row-level security|permission denied/i.test(m)) return "Action non autorisée pour votre compte.";
    return m;
  }

  function splitList(v) {
    return String(v || "").split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  async function session() {
    if (!enabled) return null;
    var r = await db().auth.getSession();
    return r.data.session;
  }

  async function profile() {
    var s = await session();
    if (!s) return null;
    var r = await db().from("profiles").select("*").eq("id", s.user.id).single();
    if (r.error) throw r.error;
    return r.data;
  }

  // Lecture publique légère (sans charger la bibliothèque) : offres publiées, actualités
  async function rest(path) {
    var r = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/" + path, {
      headers: { apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + cfg.supabaseAnonKey, Accept: "application/json" }
    });
    if (!r.ok) throw new Error("Service momentanément indisponible (" + r.status + ")");
    return r.json();
  }
  function publicFile(bucket, path) {
    return cfg.supabaseUrl.replace(/\/$/, "") + "/storage/v1/object/public/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/");
  }

  // Bloc affiché quand la plateforme n'est pas encore branchée
  function notReadyHTML() {
    return '<div class="portal-notice"><h3>Les espaces en ligne ouvriront prochainement.</h3>' +
      "<p>Les comptes candidats et recruteurs ne sont pas encore activés. En attendant, vous pouvez écrire au secrétariat : " +
      '<a href="mailto:' + esc(cfg.contactEmail) + '">' + esc(cfg.contactEmail) + "</a> · " + esc(cfg.contactPhone) + ".</p></div>";
  }

  // Affiche les éléments réservés à la plateforme active
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-requires-platform]").forEach(function (el) { el.hidden = !enabled; });
    document.querySelectorAll("[data-without-platform]").forEach(function (el) { el.hidden = enabled; });
  });

  window.FMCH = {
    enabled: enabled, cfg: cfg, db: db, esc: esc, pill: pill, labels: LABELS, fmtDate: fmtDate,
    toast: toast, errText: errText, rest: rest, publicFile: publicFile, splitList: splitList, session: session, profile: profile, notReadyHTML: notReadyHTML
  };
})();

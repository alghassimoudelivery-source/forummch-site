/* FMCH — connexion, création de compte, mot de passe oublié */
(function () {
  "use strict";
  var F = window.FMCH, root = document.getElementById("auth-root");
  if (!F.enabled) { root.innerHTML = F.notReadyHTML(); return; }
  var esc = F.esc, db = F.db();
  var params = new URLSearchParams(location.search);
  var next = params.get("suite");
  if (!next || !/^[a-z0-9-]+\.html([?#][\w=&%.-]*)?$/i.test(next)) next = "/mon-espace/";

  function goNext() { location.href = next; }

  function view(mode) {
    var tabs = '<div class="auth-switch" role="tablist">' +
      '<button type="button" role="tab" data-mode="login" aria-selected="' + (mode === "login") + '">Se connecter</button>' +
      '<button type="button" role="tab" data-mode="signup" aria-selected="' + (mode === "signup") + '">Créer un compte</button></div>';
    var html = "";
    if (mode === "login") {
      html = tabs + '<form class="app-form" id="f-login" novalidate>' +
        '<label>Adresse e-mail<input type="email" name="email" autocomplete="email" required></label>' +
        '<label>Mot de passe<input type="password" name="password" autocomplete="current-password" required></label>' +
        '<div class="form-actions"><button class="button button-primary" type="submit">Se connecter</button>' +
        '<a class="text-link" href="#oubli" data-mode="forgot">Mot de passe oublié</a></div></form>';
    } else if (mode === "signup") {
      var role = params.get("role") === "recruteur" ? "recruteur" : "candidat";
      html = tabs + '<form class="app-form" id="f-signup" novalidate>' +
        '<fieldset><legend>Je suis</legend><div class="role-choice">' +
        '<label><input type="radio" name="role" value="candidat"' + (role === "candidat" ? " checked" : "") + '><span>Candidat<small>Je cherche un emploi, un stage ou une alternance.</small></span></label>' +
        '<label><input type="radio" name="role" value="recruteur"' + (role === "recruteur" ? " checked" : "") + '><span>Recruteur<small>Je représente une entreprise et propose des offres.</small></span></label>' +
        "</div></fieldset>" +
        '<label>Nom complet<input name="full_name" autocomplete="name" required></label>' +
        '<label>Adresse e-mail<input type="email" name="email" autocomplete="email" required><small>Vous recevrez un lien pour confirmer cette adresse.</small></label>' +
        '<label>Mot de passe<input type="password" name="password" autocomplete="new-password" minlength="8" required><small>8 caractères au moins.</small></label>' +
        '<label class="check"><input type="checkbox" name="consent" required><span>J’accepte que le FMCH traite les informations de mon compte pour la mise en relation et l’organisation du Forum, comme décrit dans la page <a class="text-link" style="margin:0;padding:0;border:0;text-transform:none;letter-spacing:0;font-size:inherit" href="/confidentialite/" target="_blank">Données personnelles</a>.</span></label>' +
        '<div class="form-actions"><button class="button button-primary" type="submit">Créer mon compte</button></div></form>';
    } else if (mode === "forgot") {
      html = '<h2>Mot de passe oublié</h2><p class="form-help" style="margin:10px 0 22px">Indiquez votre adresse : vous recevrez un lien pour choisir un nouveau mot de passe.</p>' +
        '<form class="app-form" id="f-forgot" novalidate><label>Adresse e-mail<input type="email" name="email" autocomplete="email" required></label>' +
        '<div class="form-actions"><button class="button button-primary" type="submit">Recevoir le lien</button><a class="text-link" href="#" data-mode="login">Retour</a></div></form>';
    } else if (mode === "reset") {
      html = '<h2>Nouveau mot de passe</h2><form class="app-form" id="f-reset" novalidate style="margin-top:22px">' +
        '<label>Nouveau mot de passe<input type="password" name="password" autocomplete="new-password" minlength="8" required></label>' +
        '<div class="form-actions"><button class="button button-primary" type="submit">Enregistrer</button></div></form>';
    } else if (mode === "sent") {
      html = '<div class="portal-notice"><h3>Vérifiez votre messagerie.</h3><p>Un e-mail vient de vous être envoyé. Ouvrez le lien qu’il contient pour continuer. Pensez à regarder dans les courriers indésirables.</p></div>' +
        '<p style="margin-top:20px"><a class="text-link" href="#" data-mode="login">Retour à la connexion</a></p>';
    }
    root.innerHTML = html;
    root.querySelectorAll("[data-mode]").forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); view(b.getAttribute("data-mode")); });
    });
    var f = root.querySelector("form");
    if (f) {
      f.addEventListener("submit", submit);
      var first = f.querySelector("input:not([type=radio])");
      if (first) first.focus();
    }
  }

  async function submit(e) {
    e.preventDefault();
    var f = e.currentTarget, btn = f.querySelector("button[type=submit]");
    if (!f.reportValidity()) return;
    var d = Object.fromEntries(new FormData(f).entries());
    btn.disabled = true;
    try {
      var r;
      if (f.id === "f-login") {
        r = await db.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
        if (r.error) throw r.error;
        goNext();
      } else if (f.id === "f-signup") {
        r = await db.auth.signUp({
          email: d.email.trim(), password: d.password,
          options: {
            emailRedirectTo: new URL("/mon-espace/", location.href).href,
            data: { full_name: d.full_name.trim(), role: d.role, consent_version: "2026-11" }
          }
        });
        if (r.error) throw r.error;
        if (r.data.session) goNext(); else view("sent");
      } else if (f.id === "f-forgot") {
        r = await db.auth.resetPasswordForEmail(d.email.trim(), { redirectTo: new URL("/connexion/", location.href).href });
        if (r.error) throw r.error;
        view("sent");
      } else if (f.id === "f-reset") {
        r = await db.auth.updateUser({ password: d.password });
        if (r.error) throw r.error;
        F.toast("Mot de passe enregistré.");
        goNext();
      }
    } catch (err) {
      F.toast(F.errText(err), true);
      btn.disabled = false;
    }
  }

  db.auth.onAuthStateChange(function (event) {
    if (event === "PASSWORD_RECOVERY") view("reset");
  });

  F.session().then(function (s) {
    if (location.hash.indexOf("type=recovery") > -1) return; // géré par l'événement ci-dessus
    if (s && !params.get("role")) { goNext(); return; }
    view(params.get("role") ? "signup" : "login");
  });
})();

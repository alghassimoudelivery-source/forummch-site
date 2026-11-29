/* Formulaires candidat / recruteur : préparent un courriel au secrétariat FMCH (rien n'est envoyé automatiquement). */
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("form.portal-form").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var lines = [];
      new FormData(f).forEach(function (v, k) { if (typeof v === "string" && v.trim()) lines.push(k + " : " + v.trim()); });
      var subject = f.dataset.kind === "recruteur" ? "FMCH 2027 - Proposition d'offre" : "FMCH 2027 - Candidature";
      var st = f.querySelector(".form-status");
      if (st) st.textContent = "Votre messagerie va s’ouvrir avec le message prêt. Envoyez-le à ceo@sansihub.org pour qu’il nous parvienne.";
      location.href = "mailto:ceo@sansihub.org?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent("Bonjour,\n\n" + lines.join("\n") + "\n");
    });
  });
});

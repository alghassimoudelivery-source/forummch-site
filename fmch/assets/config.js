/*
 * Configuration publique de la plateforme FMCH.
 *
 * Renseignez ces deux valeurs après la création du projet Supabase
 * (Project Settings > API). La clé « anon » est PUBLIQUE par conception :
 * la sécurité repose sur les règles d'accès (RLS) de la base.
 * Ne mettez JAMAIS ici la clé « service_role », la clé Brevo ou toute autre clé secrète.
 *
 * Tant que ces valeurs sont vides, le site fonctionne exactement comme avant
 * (formulaires par courriel) et les espaces en ligne restent masqués.
 */
window.FMCH_CONFIG = {
  supabaseUrl: "",
  supabaseAnonKey: "",
  contactEmail: "ceo@sansihub.org",
  contactPhone: "+224 621 506 161",
  forumStart: "2027-04-15",
  forumEnd: "2027-04-17"
};

# forummch.org — Forum Mines & Capital Humain (FMCH)

Site WordPress du FMCH (Boké, 15–17 avril 2027), réalisé par [ConforDev](https://confordev.com).

## Contenu du dépôt

- `fmch/` : thème WordPress sur mesure (design repris de la maquette d’origine).
- `fmch-setup/` : contenu initial (pages, articles, réglages SEO) installé par `setup.php` sans jamais écraser une page existante.
- `setup.sh` : installation / mise à jour lancée par Docker (sauvegarde du thème précédent dans `wp-content/fmch-backups/`).
- `docker-compose.yml` : WordPress + MariaDB sur le VPS srv2117905 (port local 8115, HTTPS par CloudPanel).

## Mettre à jour le site

Pousser sur `main`, puis relancer le projet Docker « forummch » (Hostinger > VPS > Docker Manager) : le dépôt est récupéré, le thème recopié et le contenu manquant complété.

## Où compléter les codes et liens

WordPress > Apparence > Personnaliser > **FMCH — Réglages du site** :

- **Réseaux sociaux** : liens Facebook, X, TikTok, Instagram, YouTube, LinkedIn (en-tête, menu mobile, pied de page).
- **Codes de suivi** : `<head>` (Google Analytics, AdSense automatique, Search Console), après `<body>`, avant `</body>`.
- **Emplacements publicitaires** : sous l’en-tête, début et fin d’article, au-dessus du pied de page.

`ads.txt` est à la racine du site (`/var/www/html/ads.txt` dans le conteneur), avec une ligne d’exemple en commentaire.

SEO : Yoast SEO (titre et méta-description de chaque page/article, plan du site `/sitemap_index.xml`, balises Open Graph), données structurées « Event » sur l’accueil, `robots.txt` généré par WordPress.

#!/bin/sh
# Installation / mise à jour du site FMCH (lancé par le service « setup » de docker-compose).
set -e
cd /var/www/html
echo "Attente de WordPress..."
until [ -f wp-config.php ]; do sleep 2; done
until wp db check >/dev/null 2>&1; do sleep 3; done

# Thème : copie depuis le dépôt, avec sauvegarde de la version précédente (5 dernières gardées)
T=/var/www/html/wp-content/themes
B=/var/www/html/wp-content/fmch-backups
mkdir -p "$T" "$B"
if [ -d "$T/fmch" ]; then
  tar czf "$B/theme-$(date +%Y%m%d-%H%M%S).tgz" -C "$T" fmch
  ls -1t "$B"/theme-*.tgz | tail -n +6 | xargs -r rm -f
fi
[ -d "$T/fmch.new" ] && rm -r "$T/fmch.new"
cp -r /src/repo/fmch "$T/fmch.new"
[ -d "$T/fmch" ] && rm -r "$T/fmch"
mv "$T/fmch.new" "$T/fmch"

if ! wp core is-installed; then
  wp core install --url="$SITE_URL" --title="FMCH — Forum Mines & Capital Humain" --admin_user="$ADMIN_USER" --admin_password="$ADMIN_PASS" --admin_email="$ADMIN_EMAIL" --skip-email
fi
wp option update home "$SITE_URL"
wp option update siteurl "$SITE_URL"
wp language core install fr_FR --activate || echo "Langue FR non installee"
wp plugin is-installed wordpress-seo || wp plugin install wordpress-seo || echo "Yoast non installe"
wp plugin activate wordpress-seo || true
wp language plugin install wordpress-seo fr_FR || true
wp plugin delete hello akismet >/dev/null 2>&1 || true
wp eval-file /src/repo/fmch-setup/setup.php
wp option update blog_public "${INDEXABLE:-1}"
wp rewrite structure '/%postname%/'
if [ ! -f .htaccess ] || ! grep -q "BEGIN WordPress" .htaccess; then
  printf '%s\n' "# BEGIN WordPress" "<IfModule mod_rewrite.c>" "RewriteEngine On" "RewriteBase /" "RewriteRule ^index\.php$ - [L]" "RewriteCond %{REQUEST_FILENAME} !-f" "RewriteCond %{REQUEST_FILENAME} !-d" "RewriteRule . /index.php [L]" "</IfModule>" "# END WordPress" >> .htaccess
fi
wp rewrite flush --hard || true
# ads.txt : emplacement prêt, à compléter avec la ligne fournie par Google AdSense
[ -f ads.txt ] || printf '%s\n' "# ads.txt de forummch.org" "# Ajoutez ici la ligne fournie par Google AdSense, par exemple :" "# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0" > ads.txt
cp -f "$T/fmch/assets/icons/favicon.ico" favicon.ico || true
wp cache flush || true
echo "FMCH-SETUP-DONE $(wp core version) lang=$(wp language core list --status=active --field=language) theme=$(wp theme list --status=active --field=name) public=$(wp option get blog_public)"

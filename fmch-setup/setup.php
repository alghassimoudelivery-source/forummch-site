<?php
/**
 * Installation du contenu FMCH (idempotent). Lancé par « wp eval-file setup.php » (ou php en local).
 * Ne remplace jamais une page ou un article déjà présent : il complète seulement ce qui manque.
 */
if ( ! defined( 'ABSPATH' ) ) { exit( "WordPress requis\n" ); }
require_once ABSPATH . 'wp-admin/includes/image.php';
require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/media.php';

$dir = __DIR__;
$m   = json_decode( file_get_contents( $dir . '/manifest.json' ), true );
$log = function ( $s ) { echo $s . "\n"; };

switch_theme( 'fmch' );
update_option( 'blogname', 'FMCH — Forum Mines & Capital Humain' );
update_option( 'blogdescription', 'Former, connecter, transformer. Le Forum Mines et Capital Humain à Boké, du 15 au 17 avril 2027.' );
update_option( 'timezone_string', 'Africa/Conakry' );
update_option( 'date_format', 'j F Y' );
update_option( 'default_comment_status', 'closed' );
update_option( 'default_ping_status', 'closed' );
update_option( 'posts_per_page', 9 );
update_option( 'permalink_structure', '/%postname%/' );

function fmch_find( $slug, $type = 'page' ) {
	$p = get_page_by_path( $slug, OBJECT, $type );
	return $p ? (int) $p->ID : 0;
}
function fmch_upsert_page( $slug, $title, $content, $extra = array() ) {
	$id = fmch_find( $slug );
	if ( $id ) { return $id; }
	return wp_insert_post( array_merge( array(
		'post_type' => 'page', 'post_status' => 'publish', 'post_name' => $slug, 'post_title' => $title,
		'post_content' => $content, 'comment_status' => 'closed',
	), $extra ) );
}
function fmch_html_block( $html ) { return "<!-- wp:html -->\n" . $html . "\n<!-- /wp:html -->"; }
function fmch_seo( $id, $title, $desc ) {
	if ( ! get_post_meta( $id, 'fmch_description', true ) ) { update_post_meta( $id, 'fmch_description', $desc ); }
	update_post_meta( $id, '_yoast_wpseo_metadesc', $desc );
	if ( $title ) {
		update_post_meta( $id, '_yoast_wpseo_title', $title );
		if ( ! get_post_meta( $id, 'fmch_seo_title', true ) ) { update_post_meta( $id, 'fmch_seo_title', str_replace( '%%sep%%', '|', $title ) ); }
	}
}

/* Pages d'accueil et d'actualités */
$home = fmch_upsert_page( 'accueil', 'Accueil', '' );
$news = fmch_upsert_page( 'actualites', 'Nos actualités', '' );
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $home );
update_option( 'page_for_posts', $news );
fmch_seo( $home, 'FMCH — Boké 2027 | Forum Mines & Capital Humain, 1re édition', 'Former, connecter, transformer. Le Forum Mines et Capital Humain (FMCH) à Boké, Guinée, du 15 au 17 avril 2027 : panels, Job Dating, rencontres B2B, Hackamine et village des métiers.' );
fmch_seo( $news, 'Nos actualités %%sep%% FMCH 2027', 'Les annonces du FMCH, ses expériences et les informations pour préparer votre participation au Forum Mines & Capital Humain à Boké.' );

/* Pages du site */
$descs = array(
	'forum'        => 'Pourquoi le FMCH ? Le Forum Mines & Capital Humain rapproche entreprises, formation et talents pour l’industrie minière guinéenne.',
	'programme'    => 'Le programme indicatif des trois jours du FMCH à Boké : dialoguer, connecter, transformer (15–17 avril 2027).',
	'experiences'  => 'Panels stratégiques, Job Dating, rencontres B2B, Hackamine, ateliers et village des métiers : les expériences du FMCH 2027.',
	'opportunites' => 'Offres d’emploi, de stage et d’alternance du secteur minier proposées dans le cadre du FMCH 2027.',
	'partenaires'  => 'Devenez partenaire ou sponsor du Forum Mines & Capital Humain et investissez dans les compétences de l’industrie minière.',
	'contact'      => 'Contactez l’équipe du FMCH (Sânsi Hub) : +224 621 506 161 · ceo@sansihub.org.',
	'participer'   => 'Inscrivez-vous au Forum Mines & Capital Humain 2027 : talents, entreprises, écoles et partenaires.',
	'recruteur'    => 'Entreprises : proposez une offre d’emploi, de stage ou d’alternance pour le FMCH 2027.',
	'candidat'     => 'Candidats : préparez votre participation et vos candidatures pour le FMCH 2027.',
);
foreach ( $m['pages'] as $i => $p ) {
	$html = file_get_contents( $dir . '/content/' . $p['slug'] . '.html' );
	$id   = fmch_upsert_page( $p['slug'], $p['title'], fmch_html_block( $html ), array( 'menu_order' => $i + 1 ) );
	if ( $p['subtitle'] ) { update_post_meta( $id, 'fmch_subtitle', $p['subtitle'] ); }
	fmch_seo( $id, $p['title'] . ' %%sep%% FMCH 2027', isset( $descs[ $p['slug'] ] ) ? $descs[ $p['slug'] ] : $p['desc'] );
	$log( 'page ' . $p['slug'] . ' #' . $id );
}
$priv = fmch_upsert_page( 'confidentialite', 'Confidentialité', file_get_contents( $dir . '/content/confidentialite.html' ) );
update_option( 'wp_page_for_privacy_policy', $priv );
fmch_seo( $priv, 'Confidentialité %%sep%% FMCH 2027', 'Comment le FMCH traite les informations transmises via ce site.' );

/* Médias : images d'illustration du thème */
function fmch_media( $file, $alt ) {
	$found = get_posts( array( 'post_type' => 'attachment', 'meta_key' => 'fmch_src', 'meta_value' => $file, 'numberposts' => 1, 'fields' => 'ids' ) );
	if ( $found ) { return (int) $found[0]; }
	$src = get_theme_file_path( 'assets/img/' . $file );
	$tmp = wp_tempnam( $file );
	copy( $src, $tmp );
	$id = media_handle_sideload( array( 'name' => 'fmch-' . $file, 'tmp_name' => $tmp ), 0, $alt );
	if ( is_wp_error( $id ) ) { echo 'media error ' . $id->get_error_message() . "\n"; return 0; }
	update_post_meta( $id, '_wp_attachment_image_alt', $alt );
	update_post_meta( $id, 'fmch_src', $file );
	return $id;
}
$alts = array(
	'hero.jpg'      => 'Technicienne casquée face à une mine de bauxite au coucher du soleil (image d’illustration)',
	'ateliers.jpg'  => 'Formateur et apprentis casqués autour d’une pièce d’engin (image d’illustration)',
	'jobdating.jpg' => 'Une jeune diplômée remet son CV à un recruteur (image d’illustration)',
	'panel.jpg'     => 'Panel de discussion avec des intervenants guinéens (image d’illustration)',
	'village.jpg'   => 'Stands des métiers et simulateur de conduite d’engin minier (image d’illustration)',
);

/* Articles */
$descs_posts = array(
	'actualite-edition-2027' => 'Le Forum Mines & Capital Humain se tiendra à Boké du 15 au 17 avril 2027 autour du thème « Simandou 2040 : Capital humain ».',
	'actualite-experiences'  => 'Panels, ateliers, Job Dating, rencontres B2B, Hackamine et village des métiers : découvrez les expériences du FMCH 2027.',
	'actualite-entreprises'  => 'Entreprises minières, sous-traitants et acteurs de la formation : le FMCH invite le secteur à construire les connexions utiles.',
);
$date = strtotime( '2026-11-20 09:00:00' );
foreach ( $m['posts'] as $k => $p ) {
	if ( fmch_find( $p['slug'], 'post' ) ) { continue; }
	$cat = term_exists( $p['category'], 'category' );
	if ( ! $cat ) { $cat = wp_insert_term( $p['category'], 'category' ); }
	$links = '<p>À lire aussi : <a href="/programme/">le programme du Forum</a>, <a href="/experiences/">les expériences du FMCH</a> et <a href="/participer/">comment participer</a>.</p>';
	$id = wp_insert_post( array(
		'post_type' => 'post', 'post_status' => 'publish', 'post_name' => $p['slug'], 'post_title' => $p['title'],
		'post_excerpt' => $p['lead'], 'post_content' => fmch_html_block( file_get_contents( $dir . '/content/post-' . $p['slug'] . '.html' ) . $links ),
		'post_category' => array( (int) $cat['term_id'] ), 'comment_status' => 'closed',
		'post_date' => gmdate( 'Y-m-d H:i:s', $date - $k * 86400 ),
	) );
	$img = fmch_media( $p['image'], $alts[ $p['image'] ] );
	if ( $img ) { set_post_thumbnail( $id, $img ); }
	fmch_seo( $id, $p['title'] . ' %%sep%% FMCH 2027', $descs_posts[ $p['slug'] ] );
	$log( 'post ' . $p['slug'] . ' #' . $id );
}
foreach ( array( 'panel.jpg', 'village.jpg' ) as $f ) { fmch_media( $f, $alts[ $f ] ); }

/* Nettoyage du contenu par défaut */
foreach ( array( 'hello-world' => 'post', 'sample-page' => 'page', 'bonjour-tout-le-monde' => 'post', 'page-d-exemple' => 'page' ) as $s => $t ) {
	$id = fmch_find( $s, $t );
	if ( $id ) { wp_delete_post( $id, true ); }
}
$u = get_term_by( 'slug', 'uncategorized', 'category' ) ?: get_term_by( 'slug', 'non-classe', 'category' );
if ( $u ) { wp_update_term( $u->term_id, 'category', array( 'name' => 'Actualités', 'slug' => 'actualites-fmch' ) ); }

/* Yoast SEO : réglages de base si l'extension est active */
if ( defined( 'WPSEO_VERSION' ) ) {
	$t = get_option( 'wpseo_titles', array() );
	$t['separator']            = 'sc-pipe';
	$t['company_or_person']    = 'company';
	$t['company_name']         = 'Forum Mines & Capital Humain (FMCH)';
	$t['website_name']         = 'FMCH — Forum Mines & Capital Humain';
	$t['company_logo']         = get_theme_file_uri( 'assets/logo-fmch.png' );
	$t['open_graph_frontpage_title'] = 'FMCH — Boké 2027 | Forum Mines & Capital Humain';
	$t['open_graph_frontpage_desc']  = 'Former, connecter, transformer. Du 15 au 17 avril 2027 à Boké.';
	$t['open_graph_frontpage_image'] = get_theme_file_uri( 'assets/og-image.jpg' );
	$t['noindex-author-wpseo'] = true;
	$t['disable-author']       = true;
	$t['disable-date']         = true;
	$t['disable-post_format']  = true;
	$t['disable-attachment']   = true;
	update_option( 'wpseo_titles', $t );
	$s = get_option( 'wpseo_social', array() );
	$s['opengraph']     = true;
	$s['twitter']       = true;
	$s['og_default_image'] = get_theme_file_uri( 'assets/og-image.jpg' );
	update_option( 'wpseo_social', $s );
	$o = get_option( 'wpseo', array() );
	$o['enable_xml_sitemap'] = true;
	$o['should_redirect_after_install_free'] = false;
	$o['show_onboarding_notice'] = false;
	update_option( 'wpseo', $o );
	$log( 'yoast configuré' );
}

flush_rewrite_rules( true );
$log( 'FMCH-SETUP-OK' );

<?php
/**
 * Thème FMCH — Forum Mines & Capital Humain. Réalisé par ConforDev (https://confordev.com).
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'FMCH_VER', '1.0.0' );

function fmch_asset( $path ) { return get_template_directory_uri() . '/assets/' . ltrim( $path, '/' ); }

/* ------------------------------------------------------------------ Réglages de base */
add_action( 'after_setup_theme', function () {
	load_theme_textdomain( 'fmch' );
	add_theme_support( 'title-tag' );
	add_theme_support( 'post-thumbnails' );
	add_theme_support( 'automatic-feed-links' );
	add_theme_support( 'html5', array( 'search-form', 'comment-form', 'comment-list', 'gallery', 'caption', 'style', 'script' ) );
	add_theme_support( 'responsive-embeds' );
	register_nav_menus( array( 'primary' => 'Menu principal (facultatif)' ) );
} );

/* Séparateur de titre « | » comme sur la maquette */
add_filter( 'document_title_separator', function () { return '|'; } );

/* ------------------------------------------------------------------ Navigation */
function fmch_nav_items() {
	return array(
		array( '', 'Accueil', 'nav-home' ),
		array( 'forum', 'Le Forum' ),
		array( 'programme', 'Programme' ),
		array( 'experiences', 'Expériences' ),
		array( 'actualites', 'Nos actualités' ),
		array( 'opportunites', 'Opportunités' ),
		array( 'partenaires', 'Partenaires' ),
	);
}
function fmch_current_slug() {
	if ( is_front_page() ) { return ''; }
	if ( is_home() || is_singular( 'post' ) || is_category() || is_tag() || is_archive() ) { return 'actualites'; }
	if ( is_page() ) {
		$p = get_queried_object();
		return $p ? $p->post_name : '-';
	}
	return '-';
}
function fmch_nav_link( $item, $mobile = false ) {
	$cur    = fmch_current_slug();
	$active = ( $cur === $item[0] );
	$cls    = array();
	if ( ! $mobile && ! empty( $item[2] ) ) { $cls[] = $item[2]; }
	if ( $active ) { $cls[] = 'active'; }
	printf(
		'<a%s%s href="%s">%s</a>',
		$cls ? ' class="' . esc_attr( implode( ' ', $cls ) ) . '"' : '',
		$active ? ' aria-current="page"' : '',
		esc_url( home_url( $item[0] ? '/' . $item[0] . '/' : '/' ) ),
		esc_html( $item[1] )
	);
}

/* ------------------------------------------------------------------ Feuilles de style et scripts */
add_action( 'wp_enqueue_scripts', function () {
	wp_enqueue_style( 'fmch-style', get_stylesheet_uri(), array(), FMCH_VER );
	foreach ( array( 'experience', 'espace', 'motion' ) as $c ) {
		wp_enqueue_style( 'fmch-' . $c, fmch_asset( $c . '.css' ), array( 'fmch-style' ), FMCH_VER );
	}
	$base = array( 'app', 'config', 'platform', 'illustrations', 'motion' );
	foreach ( $base as $js ) {
		wp_enqueue_script( 'fmch-' . $js, fmch_asset( $js . '.js' ), array(), FMCH_VER, array( 'strategy' => 'defer', 'in_footer' => false ) );
	}
	wp_add_inline_script( 'fmch-app', 'window.FMCH_ASSETS=' . wp_json_encode( fmch_asset( '' ) ) . ';', 'before' );

	$slug  = fmch_current_slug();
	$extra = array(
		'opportunites' => array( 'offres' ),
		'candidat'     => array( 'portal' ),
		'recruteur'    => array( 'portal' ),
		'mon-espace'   => array( 'supabase', 'espace' ),
		'connexion'    => array( 'supabase', 'connexion' ),
		'offre'        => array( 'supabase', 'offre' ),
		'admin'        => array( 'supabase', 'admin' ),
	);
	if ( isset( $extra[ $slug ] ) ) {
		foreach ( $extra[ $slug ] as $js ) {
			$src = 'supabase' === $js ? fmch_asset( 'vendor/supabase-js-2.45.4.js' ) : fmch_asset( $js . '.js' );
			wp_enqueue_script( 'fmch-' . $js, $src, array( 'fmch-platform' ), FMCH_VER, array( 'strategy' => 'defer', 'in_footer' => false ) );
		}
	}
	if ( is_singular( 'post' ) ) {
		wp_enqueue_script( 'fmch-portal', fmch_asset( 'portal.js' ), array(), FMCH_VER, array( 'strategy' => 'defer' ) );
	}
} );

/* Classes du <body> : la maquette utilise « inner-page » pour toutes les pages sauf l'accueil */
add_filter( 'body_class', function ( $c ) {
	if ( ! is_front_page() ) { $c[] = 'inner-page'; }
	return $c;
} );

/* Favicon / icône d'application (si aucune icône de site n'est définie dans l'administration) */
add_action( 'wp_head', function () {
	if ( has_site_icon() ) { return; }
	$u = get_template_directory_uri() . '/assets/icons/';
	echo '<link rel="icon" href="' . esc_url( $u . 'favicon-32.png' ) . '" sizes="32x32">' . "\n";
	echo '<link rel="icon" href="' . esc_url( $u . 'icon-192.png' ) . '" sizes="192x192">' . "\n";
	echo '<link rel="apple-touch-icon" href="' . esc_url( $u . 'icon-180.png' ) . '">' . "\n";
	echo '<meta name="theme-color" content="#061624">' . "\n";
}, 2 );

/* ------------------------------------------------------------------ Personnalisation : réseaux sociaux, codes de suivi, publicités */
function fmch_socials() {
	return array(
		'facebook'  => 'Facebook',
		'x'         => 'X (Twitter)',
		'tiktok'    => 'TikTok',
		'instagram' => 'Instagram',
		'youtube'   => 'YouTube',
		'linkedin'  => 'LinkedIn',
	);
}
function fmch_ad_slots() {
	return array(
		'ad_header'      => 'Publicité — sous l’en-tête (toutes les pages intérieures)',
		'ad_article_top' => 'Publicité — début des articles',
		'ad_article_end' => 'Publicité — fin des articles',
		'ad_footer'      => 'Publicité — au-dessus du pied de page',
	);
}
add_action( 'customize_register', function ( $wp ) {
	$wp->add_panel( 'fmch', array( 'title' => 'FMCH — Réglages du site', 'priority' => 30 ) );

	$wp->add_section( 'fmch_social', array( 'title' => 'Réseaux sociaux', 'panel' => 'fmch',
		'description' => 'Collez l’adresse complète de chaque page (https://…). Un bouton sans adresse reste affiché mais inactif.' ) );
	foreach ( fmch_socials() as $k => $label ) {
		$wp->add_setting( 'fmch_social_' . $k, array( 'default' => '', 'sanitize_callback' => 'esc_url_raw' ) );
		$wp->add_control( 'fmch_social_' . $k, array( 'label' => $label, 'section' => 'fmch_social', 'type' => 'url' ) );
	}

	$wp->add_section( 'fmch_codes', array( 'title' => 'Codes de suivi (Analytics, AdSense…)', 'panel' => 'fmch',
		'description' => 'Emplacements prêts à recevoir vos codes. Ils sont vides : rien n’est chargé tant que vous ne les remplissez pas.' ) );
	$wp->add_setting( 'fmch_code_head', array( 'default' => '', 'sanitize_callback' => 'fmch_raw_code' ) );
	$wp->add_control( 'fmch_code_head', array( 'label' => 'Code dans <head> (Google Analytics, AdSense auto, Search Console…)', 'section' => 'fmch_codes', 'type' => 'textarea' ) );
	$wp->add_setting( 'fmch_code_body', array( 'default' => '', 'sanitize_callback' => 'fmch_raw_code' ) );
	$wp->add_control( 'fmch_code_body', array( 'label' => 'Code juste après <body> (Google Tag Manager noscript…)', 'section' => 'fmch_codes', 'type' => 'textarea' ) );
	$wp->add_setting( 'fmch_code_footer', array( 'default' => '', 'sanitize_callback' => 'fmch_raw_code' ) );
	$wp->add_control( 'fmch_code_footer', array( 'label' => 'Code avant </body>', 'section' => 'fmch_codes', 'type' => 'textarea' ) );

	$wp->add_section( 'fmch_ads', array( 'title' => 'Emplacements publicitaires', 'panel' => 'fmch',
		'description' => 'Collez ici le code d’un bloc d’annonces (AdSense ou autre). Un emplacement vide ne s’affiche pas.' ) );
	foreach ( fmch_ad_slots() as $k => $label ) {
		$wp->add_setting( 'fmch_' . $k, array( 'default' => '', 'sanitize_callback' => 'fmch_raw_code' ) );
		$wp->add_control( 'fmch_' . $k, array( 'label' => $label, 'section' => 'fmch_ads', 'type' => 'textarea' ) );
	}
} );
function fmch_raw_code( $v ) { return current_user_can( 'unfiltered_html' ) ? $v : wp_kses_post( $v ); }

add_action( 'wp_head', function () { echo get_theme_mod( 'fmch_code_head', '' ); }, 99 );
add_action( 'wp_body_open', function () { echo get_theme_mod( 'fmch_code_body', '' ); } );
add_action( 'wp_footer', function () { echo get_theme_mod( 'fmch_code_footer', '' ); }, 99 );

function fmch_ad( $slot ) {
	$code = trim( (string) get_theme_mod( 'fmch_' . $slot, '' ) );
	if ( '' === $code ) { return; }
	echo '<div class="fmch-ad fmch-ad-' . esc_attr( $slot ) . '" aria-label="Publicité">' . $code . '</div>';
}

/* ------------------------------------------------------------------ Icônes */
function fmch_icon( $k ) {
	$p = array(
		'facebook'  => 'M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.3H7.3v3.2h2.8V22h3.4z',
		'x'         => 'M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.5l11.2 14.5z',
		'tiktok'    => 'M16.6 3c.3 2.2 1.6 3.6 3.9 3.8v2.6c-1.4.1-2.7-.3-3.9-1v5.9c0 4.2-3.3 6.2-6.3 5.6-3.7-.7-5.2-5.4-2.3-8.3 1.2-1.2 2.9-1.6 4.4-1.3v2.8c-.5-.2-1.1-.2-1.7 0-1.5.5-1.9 2.4-.8 3.5 1.2 1.1 3.6.6 3.6-1.9V3h3.1z',
		'instagram' => 'M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 4.6c2.4 0 2.7 0 3.6.1 2.4.1 3.6 1.3 3.7 3.7.1.9.1 1.2.1 3.6s0 2.7-.1 3.6c-.1 2.4-1.3 3.6-3.7 3.7-.9.1-1.2.1-3.6.1s-2.7 0-3.6-.1c-2.4-.1-3.6-1.3-3.7-3.7-.1-.9-.1-1.2-.1-3.6s0-2.7.1-3.6C4.8 6 6 4.8 8.4 4.7c.9-.1 1.2-.1 3.6-.1zM12 3c-2.4 0-2.7 0-3.7.1C5 3.2 3.2 5 3.1 8.3 3 9.3 3 9.6 3 12s0 2.7.1 3.7c.1 3.3 1.9 5.1 5.2 5.2 1 .1 1.3.1 3.7.1s2.7 0 3.7-.1c3.3-.1 5.1-1.9 5.2-5.2.1-1 .1-1.3.1-3.7s0-2.7-.1-3.7C20.8 5 19 3.2 15.7 3.1 14.7 3 14.4 3 12 3z',
		'youtube'   => 'M21.6 7.2c-.2-.9-.9-1.6-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3-5.2 3z',
		'linkedin'  => 'M6.9 8.8H3.6V20h3.3V8.8zM5.2 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.6c0-3-.6-5.1-4.1-5.1-1.7 0-2.8.9-3.2 1.8h-.1V8.8H9.9V20h3.3v-5.5c0-1.5.3-2.9 2.1-2.9s1.8 1.7 1.8 3V20h3.3v-6.4z',
		'whatsapp'  => 'M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.2 21.8l5.1-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-3-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.2-.3z',
		'link'      => 'M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a1 1 0 1 1 1.4 1.4L12 13.4a1 1 0 0 1-1.4 0zM8.5 19.5a4.2 4.2 0 0 1-3-7.2l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1a2.2 2.2 0 1 0 3.1 3.1l2.1-2.1a1 1 0 0 1 1.4 1.4l-2.1 2.1c-.8.8-1.8 1.3-2.9 1.3zm7.9-5.6a1 1 0 0 1-.7-1.7l2.1-2.1a2.2 2.2 0 1 0-3.1-3.1l-2.1 2.1a1 1 0 0 1-1.4-1.4l2.1-2.1a4.2 4.2 0 1 1 5.9 5.9l-2.1 2.1a1 1 0 0 1-.7.3z',
	);
	return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="' . $p[ $k ] . '"/></svg>';
}

function fmch_social_buttons( $class = '' ) {
	echo '<div class="fmch-social ' . esc_attr( $class ) . '">';
	foreach ( fmch_socials() as $k => $label ) {
		$url = get_theme_mod( 'fmch_social_' . $k, '' );
		if ( $url ) {
			printf( '<a href="%s" target="_blank" rel="noopener" aria-label="FMCH sur %s" title="%s">%s</a>', esc_url( $url ), esc_attr( $label ), esc_attr( $label ), fmch_icon( $k ) );
		} else {
			printf( '<a class="is-empty" href="#" aria-disabled="true" data-social="%s" aria-label="%s (lien à venir)" title="%s — lien à venir">%s</a>', esc_attr( $k ), esc_attr( $label ), esc_attr( $label ), fmch_icon( $k ) );
		}
	}
	echo '</div>';
}

function fmch_share_buttons() {
	$u = rawurlencode( get_permalink() );
	$t = rawurlencode( html_entity_decode( get_the_title(), ENT_QUOTES, 'UTF-8' ) );
	$l = array(
		'facebook' => array( 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' . $u ),
		'x'        => array( 'X', 'https://twitter.com/intent/tweet?url=' . $u . '&text=' . $t ),
		'whatsapp' => array( 'WhatsApp', 'https://wa.me/?text=' . $t . '%20' . $u ),
		'linkedin' => array( 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' . $u ),
	);
	echo '<div class="fmch-share"><span>Partager</span>';
	foreach ( $l as $k => $v ) {
		printf( '<a href="%s" target="_blank" rel="noopener" aria-label="Partager sur %s">%s<b>%s</b></a>', esc_url( $v[1] ), esc_attr( $v[0] ), fmch_icon( $k ), esc_html( $v[0] ) );
	}
	printf( '<button type="button" class="fmch-copy" data-url="%s" aria-label="Copier le lien">%s<b>Copier le lien</b></button>', esc_url( get_permalink() ), fmch_icon( 'link' ) );
	echo '</div>';
}

/* Petit script : boutons sociaux vides inactifs + copie du lien */
add_action( 'wp_footer', function () {
	?>
<script>
document.addEventListener('click',function(e){var a=e.target.closest('.fmch-social a.is-empty');if(a){e.preventDefault();}
var b=e.target.closest('.fmch-copy');if(b){e.preventDefault();var u=b.getAttribute('data-url');(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){b.classList.add('done');b.querySelector('b').textContent='Lien copié';},function(){window.prompt('Copiez ce lien :',u);});}});
</script>
	<?php
}, 20 );

/* ------------------------------------------------------------------ Actualités (articles WordPress) */
function fmch_news_card() {
	$cat = get_the_category();
	echo '<article>';
	if ( has_post_thumbnail() ) {
		the_post_thumbnail( 'large', array( 'loading' => 'lazy', 'alt' => esc_attr( get_the_title() ) ) );
	}
	if ( $cat ) { echo '<p class="news-category">' . esc_html( $cat[0]->name ) . '</p>'; }
	printf( '<h3><a href="%s">%s</a></h3>', esc_url( get_permalink() ), esc_html( get_the_title() ) );
	echo '<p>' . esc_html( wp_strip_all_tags( get_the_excerpt() ) ) . '</p>';
	printf( '<a class="format-discover" href="%s">Lire la suite</a>', esc_url( get_permalink() ) );
	echo '</article>';
}
function fmch_home_news() {
	$q = new WP_Query( array( 'posts_per_page' => 3, 'ignore_sticky_posts' => true, 'no_found_rows' => true ) );
	echo '<section class="section" id="actualites"><div class="section-head"><div><div class="section-kicker">Nos actualités</div><h2>Suivez le Forum.</h2></div>';
	printf( '<a class="button button-primary" href="%s">Toutes les actualités</a></div><div class="format-grid">', esc_url( home_url( '/actualites/' ) ) );
	while ( $q->have_posts() ) { $q->the_post(); fmch_news_card(); }
	wp_reset_postdata();
	echo '</div></section>';
}
add_filter( 'excerpt_length', function () { return 24; } );
add_filter( 'excerpt_more', function () { return '…'; } );

/* ------------------------------------------------------------------ SEO (complète Yoast SEO ; prend le relais s'il est désactivé) */
function fmch_has_seo_plugin() { return defined( 'WPSEO_VERSION' ) || class_exists( 'RankMath' ) || defined( 'AIOSEO_VERSION' ); }

function fmch_seo_title_for( $id ) {
	$t = get_post_meta( $id, 'fmch_seo_title', true );
	if ( ! $t ) { $t = get_post_meta( $id, '_yoast_wpseo_title', true ); }
	return $t ? trim( str_replace( array( '%%sep%%', '%%title%%', '%%sitename%%' ), array( '|', get_the_title( $id ), get_bloginfo( 'name' ) ), $t ) ) : '';
}
add_filter( 'pre_get_document_title', function ( $title ) {
	if ( fmch_has_seo_plugin() ) { return $title; }
	$id = is_front_page() ? (int) get_option( 'page_on_front' ) : ( is_home() ? (int) get_option( 'page_for_posts' ) : ( is_singular() ? get_queried_object_id() : 0 ) );
	if ( $id ) { $t = fmch_seo_title_for( $id ); if ( $t ) { return $t; } }
	return $title;
}, 20 );

/* Champs SEO (titre + méta-description) dans l'éditeur des pages et articles */
add_action( 'add_meta_boxes', function () {
	foreach ( array( 'post', 'page' ) as $t ) {
		add_meta_box( 'fmch_seo', 'Référencement (SEO)', function ( $post ) {
			wp_nonce_field( 'fmch_seo', 'fmch_seo_nonce' );
			$t = get_post_meta( $post->ID, 'fmch_seo_title', true );
			$d = get_post_meta( $post->ID, 'fmch_description', true );
			echo '<p><label><strong>Titre SEO</strong> (60 caractères environ, vide = titre de la page)<br><input type="text" name="fmch_seo_title" value="' . esc_attr( $t ) . '" style="width:100%"></label></p>';
			echo '<p><label><strong>Méta-description</strong> (150 à 160 caractères)<br><textarea name="fmch_description" rows="3" style="width:100%">' . esc_textarea( $d ) . '</textarea></label></p>';
			echo '<p style="color:#666">L’adresse (slug) se règle dans le panneau « Lien » de l’éditeur, le texte alternatif des images dans la médiathèque.</p>';
		}, $t, 'normal', 'high' );
	}
} );
add_action( 'save_post', function ( $id ) {
	if ( ! isset( $_POST['fmch_seo_nonce'] ) || ! wp_verify_nonce( $_POST['fmch_seo_nonce'], 'fmch_seo' ) || ! current_user_can( 'edit_post', $id ) ) { return; }
	update_post_meta( $id, 'fmch_seo_title', sanitize_text_field( wp_unslash( $_POST['fmch_seo_title'] ?? '' ) ) );
	update_post_meta( $id, 'fmch_description', sanitize_textarea_field( wp_unslash( $_POST['fmch_description'] ?? '' ) ) );
} );

add_action( 'wp_head', function () {
	if ( fmch_has_seo_plugin() ) { return; }
	$desc = get_bloginfo( 'description' );
	$sid  = is_front_page() ? (int) get_option( 'page_on_front' ) : ( is_home() ? (int) get_option( 'page_for_posts' ) : ( is_singular() ? get_queried_object_id() : 0 ) );
	if ( $sid ) {
		$m = get_post_meta( $sid, 'fmch_description', true );
		$desc = $m ? $m : ( has_excerpt( $sid ) ? get_the_excerpt( $sid ) : $desc );
	}
	$url   = is_front_page() ? home_url( '/' ) : ( is_singular() ? get_permalink() : home_url( add_query_arg( array() ) ) );
	$title = wp_get_document_title();
	$img   = ( is_singular() && has_post_thumbnail() ) ? get_the_post_thumbnail_url( null, 'large' ) : get_template_directory_uri() . '/assets/og-image.jpg';
	echo '<meta name="description" content="' . esc_attr( wp_strip_all_tags( $desc ) ) . '">' . "\n";
	echo '<link rel="canonical" href="' . esc_url( $url ) . '">' . "\n";
	foreach ( array(
		'og:type' => is_singular( 'post' ) ? 'article' : 'website', 'og:site_name' => get_bloginfo( 'name' ), 'og:locale' => 'fr_FR',
		'og:title' => $title, 'og:description' => wp_strip_all_tags( $desc ), 'og:url' => $url, 'og:image' => $img,
	) as $k => $v ) { echo '<meta property="' . $k . '" content="' . esc_attr( $v ) . '">' . "\n"; }
	echo '<meta name="twitter:card" content="summary_large_image">' . "\n";
}, 1 );

/* Image de partage par défaut quand l'article n'a pas d'image à la une (Yoast) */
add_filter( 'wpseo_opengraph_image', function ( $img ) { return $img ? $img : get_template_directory_uri() . '/assets/og-image.jpg'; } );
add_filter( 'wpseo_twitter_image', function ( $img ) { return $img ? $img : get_template_directory_uri() . '/assets/og-image.jpg'; } );
add_action( 'wpseo_add_opengraph_additional_images', function ( $images ) {
	if ( ! is_singular() || ! has_post_thumbnail() ) { $images->add_image( get_template_directory_uri() . '/assets/og-image.jpg' ); }
} );

/* Données structurées de l'événement (page d'accueil) */
add_action( 'wp_head', function () {
	if ( ! is_front_page() ) { return; }
	$data = array(
		'@context' => 'https://schema.org',
		'@type' => 'Event',
		'name' => 'Forum Mines & Capital Humain (FMCH) — 1re édition',
		'description' => 'Former, connecter, transformer. Le Forum Mines et Capital Humain à Boké, du 15 au 17 avril 2027. Thème : « Simandou 2040 : Capital humain, levier de performance et d’innovation dans l’industrie minière ».',
		'startDate' => '2027-04-15', 'endDate' => '2027-04-17',
		'eventStatus' => 'https://schema.org/EventScheduled',
		'eventAttendanceMode' => 'https://schema.org/OfflineEventAttendanceMode',
		'location' => array( '@type' => 'Place', 'name' => 'Boké', 'address' => array( '@type' => 'PostalAddress', 'addressLocality' => 'Boké', 'addressCountry' => 'GN' ) ),
		'image' => array( get_template_directory_uri() . '/assets/og-image.jpg' ),
		'url' => home_url( '/' ),
		'organizer' => array( '@type' => 'Organization', 'name' => 'Sânsi Hub', 'email' => 'ceo@sansihub.org', 'telephone' => '+224621506161' ),
	);
	echo '<script type="application/ld+json">' . wp_json_encode( $data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES ) . '</script>' . "\n";
}, 20 );

/* Espaces privés : pas d'indexation */
add_filter( 'wp_robots', function ( $r ) {
	if ( is_page( array( 'mon-espace', 'connexion', 'offre', 'admin' ) ) ) { $r['noindex'] = true; $r['follow'] = true; }
	return $r;
} );
add_filter( 'wpseo_robots', function ( $v ) { return is_page( array( 'mon-espace', 'connexion', 'offre', 'admin' ) ) ? 'noindex, follow' : $v; } );

/* robots.txt : on exclut l'administration et on annonce le plan du site */
add_filter( 'robots_txt', function ( $out, $public ) {
	if ( ! $public ) { return $out; }
	$sitemap = defined( 'WPSEO_VERSION' ) ? home_url( '/sitemap_index.xml' ) : home_url( '/wp-sitemap.xml' );
	return "User-agent: *\nDisallow: /wp-admin/\nAllow: /wp-admin/admin-ajax.php\nDisallow: /mon-espace/\nDisallow: /connexion/\nDisallow: /admin/\n\nSitemap: " . $sitemap . "\n";
}, 20, 2 );

/* Pas de commentaires sur ce site vitrine */
add_filter( 'comments_open', '__return_false', 20 );
add_filter( 'pings_open', '__return_false', 20 );

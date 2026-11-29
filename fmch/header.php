<!doctype html>
<html <?php language_attributes(); ?>>
<head>
<meta charset="<?php bloginfo( 'charset' ); ?>">
<meta name="viewport" content="width=device-width,initial-scale=1">
<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<div class="reading-progress" aria-hidden="true"></div><main>
      <header class="site-header">
        <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>" aria-label="FMCH — Accueil">
          <img class="official-logo" src="<?php echo esc_url( fmch_asset( 'logo-fmch.png' ) ); ?>" alt="Logo du Forum Mines et Capital Humain" width="90" height="100">
          <span class="brand-name">FMCH</span>
          <span class="brand-divider"></span>
          <span class="brand-long">Forum Mines &amp;<br>Capital Humain</span>
        </a>

        <nav class="desktop-nav" aria-label="Navigation principale">
          <?php foreach ( fmch_nav_items() as $it ) { fmch_nav_link( $it ); } ?>
        </nav>

        <?php fmch_social_buttons( 'fmch-social-header' ); ?>
        <a class="header-account" href="<?php echo esc_url( home_url( '/mon-espace/' ) ); ?>" data-account-link>Mon espace</a>
        <a class="button button-primary header-cta" href="<?php echo esc_url( home_url( '/participer/' ) ); ?>">Participer au Forum</a>

        <details class="mobile-menu">
          <summary aria-label="Ouvrir le menu"><span></span><span></span><span></span></summary>
          <nav aria-label="Navigation mobile">
            <?php
            foreach ( fmch_nav_items() as $it ) { fmch_nav_link( $it, true ); }
            fmch_nav_link( array( 'contact', 'Contact' ), true );
            ?>
            <a class="nav-account" href="<?php echo esc_url( home_url( '/mon-espace/' ) ); ?>">Mon espace</a>
            <a href="<?php echo esc_url( home_url( '/participer/' ) ); ?>">Participer au Forum</a>
            <?php fmch_social_buttons( 'fmch-social-menu' ); ?>
          </nav>
        </details>
      </header>
<?php if ( ! is_front_page() ) { fmch_ad( 'ad_header' ); } ?>

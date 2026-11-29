<?php get_header(); ?>
<div class="page-heading"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Accueil</a><span> / <?php echo esc_html( wp_strip_all_tags( get_the_archive_title() ?: "Nos actualités" ) ); ?></span><h1><?php echo esc_html( is_search() ? "Recherche : " . get_search_query() : ( is_archive() ? wp_strip_all_tags( get_the_archive_title() ) : "Nos actualités" ) ); ?></h1></div>
<section class="section"><div class="section-head"><div><div class="section-kicker">La vie du Forum</div><h2>Nos actualités.</h2></div><p>Les annonces du FMCH, ses expériences et les informations pour préparer votre participation.</p></div>
<div class="format-grid">
<?php while ( have_posts() ) { the_post(); fmch_news_card(); } ?>
</div>
<div class="fmch-pagination"><?php the_posts_pagination( array( 'prev_text' => 'Précédent', 'next_text' => 'Suivant' ) ); ?></div>
</section>
<?php get_footer();

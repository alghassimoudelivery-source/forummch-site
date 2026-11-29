<?php get_header(); ?>
<div class="page-heading"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Accueil</a><span> / Nos actualités</span><h1>Nos actualités</h1></div>
<section class="section"><div class="section-head"><div><div class="section-kicker">La vie du Forum</div><h2>Nos actualités.</h2></div><p>Les annonces du FMCH, ses expériences et les informations pour préparer votre participation.</p></div>
<div class="format-grid">
<?php while ( have_posts() ) { the_post(); fmch_news_card(); } ?>
</div>
<div class="fmch-pagination"><?php the_posts_pagination( array( 'prev_text' => 'Précédent', 'next_text' => 'Suivant' ) ); ?></div>
</section>
<?php get_footer();

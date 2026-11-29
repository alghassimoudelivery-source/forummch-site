<?php get_header(); while ( have_posts() ) : the_post(); $cat = get_the_category(); ?>
<div class="page-heading"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Accueil</a><span> / <a href="<?php echo esc_url( home_url( '/actualites/' ) ); ?>">Nos actualités</a></span><h1><?php the_title(); ?></h1><p><?php echo esc_html( get_the_date() ); ?></p></div>
<article class="section news-article">
  <?php if ( $cat ) : ?><p class="news-category"><?php echo esc_html( $cat[0]->name ); ?></p><?php endif; ?>
  <?php if ( has_excerpt() ) : ?><p class="news-lead"><?php echo esc_html( get_the_excerpt() ); ?></p><?php endif; ?>
  <?php if ( has_post_thumbnail() ) : ?><figure class="wp-cover"><?php the_post_thumbnail( 'large' ); ?></figure><?php endif; ?>
  <?php fmch_ad( 'ad_article_top' ); ?>
  <div class="fmch-article-body"><?php the_content(); ?></div>
  <?php fmch_share_buttons(); ?>
  <?php fmch_ad( 'ad_article_end' ); ?>
  <p class="fmch-article-actions"><a class="button button-primary" href="<?php echo esc_url( home_url( '/programme/' ) ); ?>">Découvrir le programme</a> <a class="text-link" href="<?php echo esc_url( home_url( '/actualites/' ) ); ?>">Toutes les actualités</a></p>
  <?php
  $rel = new WP_Query( array( 'posts_per_page' => 3, 'post__not_in' => array( get_the_ID() ), 'no_found_rows' => true ) );
  if ( $rel->have_posts() ) :
  ?>
  <div class="fmch-related"><div class="section-kicker">À lire aussi</div><div class="format-grid">
  <?php while ( $rel->have_posts() ) { $rel->the_post(); fmch_news_card(); } wp_reset_postdata(); ?>
  </div></div>
  <?php endif; ?>
</article>
<?php endwhile; get_footer();

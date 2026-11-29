<?php get_header(); while ( have_posts() ) : the_post(); $sub = get_post_meta( get_the_ID(), 'fmch_subtitle', true ); ?>
<div class="page-heading"><a href="<?php echo esc_url( home_url( '/' ) ); ?>">Accueil</a><span> / <?php the_title(); ?></span><h1><?php the_title(); ?></h1><?php if ( $sub ) { echo '<p>' . wp_kses_post( $sub ) . '</p>'; } ?></div>
<?php
$c = get_the_content();
if ( false === strpos( $c, '<section' ) ) { echo '<section class="section detail-section fmch-prose">'; the_content(); echo '</section>'; }
else { the_content(); }
endwhile; get_footer();

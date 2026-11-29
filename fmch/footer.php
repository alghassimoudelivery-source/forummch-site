<?php fmch_ad( 'ad_footer' ); ?>
      <footer>
        <div class="footer-brand">
          <a class="brand" href="<?php echo esc_url( home_url( '/' ) ); ?>"><img class="official-logo" src="<?php echo esc_url( fmch_asset( 'logo-fmch.png' ) ); ?>" alt="Logo du Forum Mines et Capital Humain" width="90" height="100" loading="lazy"><span class="brand-name">FMCH</span></a>
          <p>Former • Connecter • Transformer</p>
          <?php fmch_social_buttons( 'fmch-social-footer' ); ?>
        </div>
        <div><span>Navigation</span><a href="<?php echo esc_url( home_url( '/forum/' ) ); ?>">Le Forum</a><a href="<?php echo esc_url( home_url( '/programme/' ) ); ?>">Programme</a><a href="<?php echo esc_url( home_url( '/experiences/' ) ); ?>">Expériences</a><a href="<?php echo esc_url( home_url( '/actualites/' ) ); ?>">Nos actualités</a><a href="<?php echo esc_url( home_url( '/opportunites/' ) ); ?>">Opportunités</a></div>
        <div><span>Participer</span><a href="<?php echo esc_url( home_url( '/participer/' ) ); ?>">S’inscrire</a><a href="<?php echo esc_url( home_url( '/partenaires/#devenir-partenaire' ) ); ?>">Devenir partenaire</a><a href="<?php echo esc_url( home_url( '/contact/' ) ); ?>">Contact</a><a href="<?php echo esc_url( home_url( '/confidentialite/' ) ); ?>">Confidentialité</a></div>
        <div><span>Organisateur</span><p>Sânsi Hub</p><p>Boké • République de Guinée</p><a href="tel:+224621506161">+224 621 506 161</a><a href="mailto:ceo@sansihub.org">ceo@sansihub.org</a></div>
        <div class="copyright">
          <p>© 2027 Forum Mines &amp; Capital Humain. Une initiative de Sânsi Hub.</p>
          <p class="fmch-credit">Site réalisé par <a href="https://confordev.com" target="_blank" rel="noopener">ConforDev</a></p>
        </div>
      </footer>
    </main><button class="back-top" aria-label="Revenir en haut de page" hidden>↑</button>
<?php wp_footer(); ?>
</body>
</html>

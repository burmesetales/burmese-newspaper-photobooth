/*
 * Anonymous daily visitor counting with Google Analytics 4 (G-KX6HNQJ69B).
 *
 * - GA4 needs one first-party cookie holding a random ID to tell visitors
 *   apart; it cannot count unique visitors with no cookie at all (its
 *   cookieless pings are only used for modelling on very busy sites).
 *   Cookies are asked to last one day and never be extended. GA4 applies that
 *   to its session cookie; the _ga ID cookie's lifetime is set in the GA admin
 *   (Data stream > Configure tag settings > Override cookie settings).
 * - No advertising cookies, ad personalisation or Google signals
 *   (cross-site / cross-device tracking).
 * - Nothing the reader types and no photos are ever sent.
 * - Not run on a local development server, so testing is never counted
 *   (add ?ga-test to the address to try it locally).
 */
(function () {
  var host = location.hostname;
  var local = host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || /\.localhost$/.test(host);
  if (local && !/[?&]ga-test\b/.test(location.search)) return;

  var ID = 'G-KX6HNQJ69B';
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('set', { cookie_expires: 24 * 60 * 60, cookie_update: false });
  gtag('config', ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
})();

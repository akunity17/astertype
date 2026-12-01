/* Astertype - site.js (shared by every page). Needs Lenis loaded before it. */

  // Mobile menu (burger ↔ X, full-screen overlay)
  (function () {
    var nav = document.getElementById('nav');
    var burger = nav.querySelector('.nav__burger');
    var menu = document.getElementById('menu');
    var behind = [document.querySelector('main'), document.querySelector('.footer')];
    var desktop = window.matchMedia('(min-width: 48em)');

    function set(open) {
      nav.setAttribute('data-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
      document.documentElement.classList.toggle('menu-open', open);
      behind.forEach(function (el) {
        if (!el) return;
        if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert');
      });
      if (window.__lenis) { if (open) window.__lenis.stop(); else window.__lenis.start(); }
    }
    function isOpen() { return nav.getAttribute('data-open') === 'true'; }

    burger.addEventListener('click', function () { set(!isOpen()); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { set(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) { set(false); burger.focus(); }
    });
    function onResize() { if (desktop.matches && isOpen()) set(false); }
    if (desktop.addEventListener) desktop.addEventListener('change', onResize);
    else desktop.addListener(onResize);
  })();

  // Smooth scroll (Lenis) + "Scroll to top"
  // Figma prototype: ON_CLICK → scroll to top, Ease out, 1.4s.
  // Figma "Ease out" = cubic-bezier(0, 0, 0.58, 1).
  (function () {
    var SCROLL_TOP = { duration: 1.4, bezier: [0.63, 0, 0.36, 1] };
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function cubicBezier(x1, y1, x2, y2) {
      var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
      var cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
      function X(t) { return ((ax * t + bx) * t + cx) * t; }
      function Y(t) { return ((ay * t + by) * t + cy) * t; }
      return function (x) {
        if (x <= 0) return 0;
        if (x >= 1) return 1;
        var lo = 0, hi = 1, t = x;
        for (var i = 0; i < 24; i++) {
          var v = X(t);
          if (Math.abs(v - x) < 1e-6) break;
          if (v < x) lo = t; else hi = t;
          t = (lo + hi) / 2;
        }
        return Y(t);
      };
    }
    var ease = cubicBezier.apply(null, SCROLL_TOP.bezier);

    // Lenis (loaded from the CDN above). Skipped for reduced motion.
    var lenis = null;
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
      window.__lenis = lenis;
      if (document.documentElement.classList.contains('is-loading')) lenis.stop();   // paused until the preloader leaves
      (function raf(time) { lenis.raf(time); requestAnimationFrame(raf); })(performance.now());
    }

    // Fallback tween if Lenis is not available
    function tweenToTop() {
      var start = window.scrollY;
      if (!start) return;
      var t0 = performance.now();
      (function step(now) {
        var p = Math.min((now - t0) / (SCROLL_TOP.duration * 1000), 1);
        window.scrollTo(0, start * (1 - ease(p)));
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    }

    document.getElementById('to-top').addEventListener('click', function () {
      if (reduce) { window.scrollTo(0, 0); return; }
      if (lenis) lenis.scrollTo(0, { duration: SCROLL_TOP.duration, easing: ease });
      else tweenToTop();
    });
  })();

  // Live Porto clock — HH:MM in real time, colon blinks every second
  // Figma "Timer": Default (colon visible) → Variant2 (colon transparent), After delay 1s, instant.
  (function () {
    var hh = document.getElementById('porto-hh');
    var mm = document.getElementById('porto-mm');
    var colon = document.getElementById('porto-colon');
    if (!hh || !mm || !colon || !window.Intl) return;

    var fmt = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Lisbon'
    });

    function tick() {
      var now = new Date();
      var parts = fmt.formatToParts(now);
      var h = '', m = '';
      for (var i = 0; i < parts.length; i++) {
        if (parts[i].type === 'hour') h = parts[i].value;
        if (parts[i].type === 'minute') m = parts[i].value;
      }
      if (hh.textContent !== h) hh.textContent = h;
      if (mm.textContent !== m) mm.textContent = m;

      // visible on even seconds, hidden on odd seconds
      colon.classList.toggle('is-off', now.getSeconds() % 2 === 1);

      // re-sync to the next real second boundary (no drift)
      setTimeout(tick, 1000 - now.getMilliseconds() + 4);
    }
    tick();
  })();

  // Arrow buttons ("Back to the studio", LinkedIn, Instagram):
  // play the 3-step Figma animation once per hover/focus, always to the end
  document.querySelectorAll('.back__box, .footer__ext').forEach(function (link) {
    var arrow = link.querySelector('.back__arrow, .ext__arrow');
    if (!arrow) return;
    function play() { arrow.classList.add('is-playing'); }
    link.addEventListener('mouseenter', play);
    link.addEventListener('focus', play);
    arrow.addEventListener('animationend', function () { arrow.classList.remove('is-playing'); });
  });

  // Page enter: the nav is visible from the start but locked until the fade-in has finished
  (function () {
    var root = document.documentElement;
    if (!root.classList.contains('is-entering')) return;
    var nav = document.getElementById('nav');
    var main = document.querySelector('main');
    if (window.scrollY) window.scrollTo(0, 0);
    if (nav) nav.setAttribute('inert', '');
    var done = false;
    function unlock() {
      if (done) return;
      done = true;
      root.classList.remove('is-entering');
      if (nav) nav.removeAttribute('inert');
    }
    if (main) main.addEventListener('animationend', function (e) { if (e.target === main) unlock(); });
    var dur = parseFloat(getComputedStyle(root).getPropertyValue('--enter-dur')) || 0.7;   // safety: never leave the nav locked
    function arm() { setTimeout(unlock, dur * 1000 + 500); }
    // with the preloader on screen the fade-in is paused (CSS), so start the safety timer when it leaves
    if (root.classList.contains('is-loading')) document.addEventListener('astertype:loaded', arm, { once: true });
    else arm();
  })();

  // Preloader: only on the first page of each visit (the flag is set by the inline script in <head>).
  // Leaves once the page AND the fonts have loaded, after a minimum time; then the page fade-in plays.
  (function () {
    var MIN_VISIBLE = 1200;   // ms - the loader stays at least this long
    var MAX_VISIBLE = 8000;   // ms - safety: never keep the site covered longer than this
    var FADE = 600;           // ms - keep in sync with the transition on #preloader (site.css)
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var LOGO_OUT = reduce ? 0 : 300;   // ms - logo fades out first; the black screen starts fading after this

    var root = document.documentElement;
    var loader = document.getElementById('preloader');
    if (!loader) return;
    if (!root.classList.contains('is-loading')) {      // not the first page of the visit: no loader
      loader.parentNode.removeChild(loader);
      return;
    }

    // keep keyboard focus out of the page while it is covered
    var behind = [document.querySelector('.nav'), document.querySelector('main'), document.querySelector('.footer')];
    behind.forEach(function (el) { if (el) el.setAttribute('inert', ''); });

    var start = window.__loaderStart || 0;
    var finished = false;

    // 1) the logo fades out; 2) after LOGO_OUT the black screen fades out and the page is released.
    //    Scroll is unlocked only in step 2: the scrollbar appearing shifts the centred logo,
    //    so it must already be gone (no visible jump).
    function finish() {
      if (finished) return;
      finished = true;
      loader.classList.add('is-leaving');
      setTimeout(reveal, LOGO_OUT);
    }

    function reveal() {
      loader.classList.add('is-done');
      root.classList.remove('is-loading');            // also un-pauses the page fade-in
      behind.forEach(function (el) { if (el) el.removeAttribute('inert'); });
      if (window.__lenis) window.__lenis.start();
      document.dispatchEvent(new Event('astertype:loaded'));
      setTimeout(function () {                        // stop the infinite animation for good
        if (loader.parentNode) loader.parentNode.removeChild(loader);
        root.classList.remove('has-loader');
      }, FADE + 100);
    }

    var loaded = new Promise(function (resolve) {
      if (document.readyState === 'complete') resolve();
      else window.addEventListener('load', resolve, { once: true });
    });
    var fonts = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();

    Promise.all([loaded, fonts]).then(function () {
      var elapsed = performance.now() - start;
      setTimeout(finish, Math.max(0, MIN_VISIBLE - elapsed));
    });
    setTimeout(finish, MAX_VISIBLE);
  })();

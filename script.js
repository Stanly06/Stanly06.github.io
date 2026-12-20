/* Stanly Fernández · cinematic portfolio — BUILD-PLAN.md §18–21 */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var hasG = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* language */
  function setLang(l) {
    root.setAttribute('data-lang', l); root.lang = l;
    try { localStorage.setItem('sf2-lang', l); } catch (e) {}
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.set === l ? 'true' : 'false'); });
    $$('[data-cv]').forEach(function (a) { a.href = 'cv/Stanly_Fernandez_CV_' + (l === 'es' ? 'ES' : 'EN') + '.pdf?v=20261218'; });
    if (hasG) ScrollTrigger.refresh();
  }
  $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.set); }); });
  setLang(root.getAttribute('data-lang') || 'en');

  /* copy email */
  $$('.copy[data-email]').forEach(function (b) {
    b.addEventListener('click', function () {
      var e = b.dataset.email, s = b.querySelector('span'), old = s.innerHTML;
      var done = function () { s.textContent = root.dataset.lang === 'es' ? '¡Copiado!' : 'Copied!'; setTimeout(function () { s.innerHTML = old; }, 1600); };
      if (typeof window.gtag === 'function') window.gtag('event', 'email_copy');
      if (navigator.clipboard) navigator.clipboard.writeText(e).then(done, function () { location.href = 'mailto:' + e; });
      else location.href = 'mailto:' + e;
    });
  });

  /* analytics: key link clicks (Google Analytics) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || typeof window.gtag !== 'function') return;
    var h = a.href, raw = a.getAttribute('href') || '', ev = null, p = { link_url: h };
    if (/\/cv\/[^?]*\.pdf/i.test(h)) { ev = 'cv_download'; p.cv_language = /_ES\.pdf/i.test(h) ? 'es' : 'en'; }
    else if (/\/guides\/[^?]*\.pdf/i.test(h)) { ev = 'guide_download'; p.file_name = h.split('/').pop().split('?')[0]; }
    else if (/youtu\.?be/i.test(h)) { ev = 'video_click'; }
    else if (/wa\.me\//i.test(h)) { ev = 'whatsapp_click'; p.placement = a.classList.contains('wa-fab') ? 'floating' : (a.closest('.hero') ? 'hero' : (a.closest('.foot') ? 'footer' : 'contact')); }
    else if (/calendly\.com/i.test(h)) { ev = 'call_booking_click'; }
    else if (/linkedin\.com/i.test(h)) { ev = 'linkedin_click'; }
    else if (/github\.com/i.test(h)) { ev = 'github_click'; }
    else if (/stanly06\.github\.io\/(rd-intelligence|mlb-intelligence|digesett|netflix)/i.test(h) || /^(rd-intelligence|mlb-intelligence|digesett|netflix)/.test(raw)) { ev = 'platform_open'; }
    if (ev) window.gtag('event', ev, p);
  }, true);
  $$('.yr').forEach(function (y) { y.textContent = new Date().getFullYear(); });

  /* booking link: set CALENDAR_URL to the Calendly (or Google Calendar) page to show the button */
  var CALENDAR_URL = 'https://calendly.com/sffernandez06/30min';
  if (CALENDAR_URL) $$('[data-cal]').forEach(function (a) { a.href = CALENDAR_URL; a.hidden = false; });

  /* pipeline status: last data refresh, read from the repository's own "data:" commits */
  (function () {
    var pills = $$('.pipe-status'); if (!pills.length || !window.fetch) return;
    var API = 'https://api.github.com/repos/Stanly06/Stanly06.github.io/commits?per_page=15&path=';
    function lang() { return root.getAttribute('data-lang') === 'es' ? 'es' : 'en'; }
    function ago(d, l) {
      var days = Math.floor((Date.now() - d) / 864e5);
      if (l === 'es') return days < 1 ? 'hoy' : days === 1 ? 'ayer' : 'hace ' + days + ' días';
      return days < 1 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
    }
    function fmt(d, l) { return d.toLocaleDateString(l === 'es' ? 'es-DO' : 'en-US', { month: 'short', day: 'numeric' }); }
    function paint(el, d) {
      var l = lang(), cad = el.dataset.cadence, days = (Date.now() - d) / 864e5, m = new Date().getMonth();
      var fresh = cad === 'weekly' ? days <= 9 : days <= 2;
      var offseason = cad === 'daily' && (m >= 10 || m <= 1); /* MLB: November–February */
      var t, s;
      if (fresh) { s = 'live'; t = l === 'es' ? 'Pipeline activo · actualizado ' + ago(d, l) : 'Live pipeline · updated ' + ago(d, l); }
      else if (offseason) { s = 'pause'; t = l === 'es' ? 'Temporada baja de MLB · última actualización ' + fmt(d, l) : 'MLB off-season · last update ' + fmt(d, l); }
      else { s = 'idle'; t = l === 'es' ? 'Última actualización de datos · ' + fmt(d, l) : 'Last data update · ' + fmt(d, l); }
      el.dataset.state = s; el.querySelector('.ps-txt').textContent = t; el.title = d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; el.hidden = false;
    }
    pills.forEach(function (el) {
      var key = 'sf-ps-' + el.dataset.path, cached = null;
      try { cached = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
      var done = function (iso) { var d = new Date(iso); if (isNaN(d)) return; el._d = d; paint(el, d); };
      if (cached && Date.now() - cached.t < 18e5) return done(cached.iso);
      fetch(API + encodeURIComponent(el.dataset.path)).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
        var c = (list || []).filter(function (x) { return /^data:/i.test(x.commit && x.commit.message || ''); })[0];
        if (!c) return; var iso = c.commit.committer.date;
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), iso: iso })); } catch (e) {}
        done(iso);
      }).catch(function () {});
    });
    $$('.lang button').forEach(function (b) { b.addEventListener('click', function () { pills.forEach(function (el) { if (el._d) paint(el, el._d); }); }); });
  })();
  /* job duration (same as current site) */
  $$('[data-since]').forEach(function (d) {
    var p = d.dataset.since.split('-'), a = new Date(+p[0], +p[1] - 1, 1), b = new Date();
    var m = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1, y = Math.floor(m / 12), r = m % 12;
    d.innerHTML = '<span data-l="en">' + (y ? y + ' yr' + (y > 1 ? 's ' : ' ') : '') + (r ? r + ' mo' + (r > 1 ? 's' : '') : '') + '</span><span data-l="es">' + (y ? y + (y > 1 ? ' años ' : ' año ') : '') + (r ? r + (r > 1 ? ' meses' : ' mes') : '') + '</span>';
  });

  /* duplicate marquee content for seamless loop */

  /* orbit (rAF, works without GSAP) */
  var orbs = $$('.orb'), por = $('.hero-portrait');
  if (orbs.length && por) {
    var t0 = performance.now();
    (function spin(now) {
      var w = por.offsetWidth, h = por.offsetHeight, rx = w * 0.78, ry = w * 0.25, cx = w / 2, cy = h * 0.52;
      var a0 = reduce ? 0 : (now - t0) / 1000 * 0.22, tilt = -14 * Math.PI / 180;
      orbs.forEach(function (o, i) {
        var a = a0 + i * (Math.PI * 2 / orbs.length), x = Math.cos(a) * rx, y = Math.sin(a) * ry;
        var X = x * Math.cos(tilt) - y * Math.sin(tilt), Y = x * Math.sin(tilt) + y * Math.cos(tilt);
        var front = Math.sin(a) > 0, s = 0.78 + 0.22 * (Math.sin(a) + 1) / 2;
        o.style.transform = 'translate(' + (cx + X - o.offsetWidth / 2) + 'px,' + (cy + Y - o.offsetHeight / 2) + 'px) scale(' + s.toFixed(3) + ')';
        o.style.zIndex = front ? 4 : 0; o.style.opacity = front ? 1 : 0.55;
      });
      if (!reduce) requestAnimationFrame(spin);
    })(t0);
  }


  /* screenshot opens the live platform; the "screenshots" chip opens the gallery */
  $$('.scene-media[data-open]').forEach(function (f) {
    var go = function () { var u = f.dataset.open; if (/lang=$/.test(u)) u += (root.getAttribute('data-lang') === 'es' ? 'es' : 'en');
      if (typeof window.gtag === 'function') window.gtag('event', 'platform_open', { link_url: u, source: 'screenshot' });
      window.open(u, '_blank', 'noopener'); };
    f.addEventListener('click', function (e) { if (e.target.closest('.shots')) return; go(); });
    f.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('.shots')) { e.preventDefault(); go(); } });
  });
  /* screenshot gallery (same images and captions as the current site) */
  var G = window.SF_G || {}, lb = $('#lb'), lbImg = $('#lbImg'), gal = [], gi = 0;
  var L = function () { return root.getAttribute('data-lang') === 'es' ? 'es' : 'en'; };
  function lbShow() { var it = gal[gi]; lbImg.src = typeof it.src === 'string' ? it.src : it.src[L()]; lbImg.alt = it[L()];
    $('#lbCap').textContent = it[L()]; $('#lbCount').textContent = (gi + 1) + ' / ' + gal.length; $('#lbPrev').hidden = $('#lbNext').hidden = gal.length < 2; }
  function lbClose() { lb.hidden = true; root.style.overflow = ''; }
  $$('[data-gallery]').forEach(function (b) {
    var open = function () { gal = G[b.dataset.gallery] || []; if (!gal.length) return; gi = 0; lbShow(); lb.hidden = false; $('#lbClose').focus(); };
    b.addEventListener('click', function (e) { e.stopPropagation(); open(); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  if (lb) {
    $('#lbClose').addEventListener('click', lbClose);
    $('#lbPrev').addEventListener('click', function () { gi = (gi - 1 + gal.length) % gal.length; lbShow(); });
    $('#lbNext').addEventListener('click', function () { gi = (gi + 1) % gal.length; lbShow(); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lbClose(); });
    document.addEventListener('keydown', function (e) { if (lb.hidden) return;
      if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowLeft') $('#lbPrev').click(); if (e.key === 'ArrowRight') $('#lbNext').click(); });
  }

  /* video plays inside the project box (on the real site); chapters jump to their time */
  var framed = false; try { framed = window.self !== window.top; } catch (e) { framed = true; }
  function play(box, yt, start) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + yt + '?autoplay=1&rel=0&start=' + (start || 0);
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = 'YouTube video';
    var t = box.querySelector('.vid-thumb, iframe'); t.replaceWith(f);
  }
  if (!framed) $$('.vid [data-yt]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); play(a.closest('.vid'), a.dataset.yt, a.dataset.start); });
  });

  /* nav gets a solid background once the page scrolls */
  var nav = $('.nav'), onS = function () { nav.classList.toggle('scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onS, { passive: true }); onS();

  var loader = $('.loader');
  if (!hasG || reduce) {
    if (loader) loader.remove();
    $$('.w').forEach(function (w) { w.style.opacity = 1; });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  root.classList.add('motion');

  /* Lenis smooth scroll synced with ScrollTrigger */
  var lenis = null;
  if (typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href'); if (id.length < 2) return;
        var el = $(id); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: 0, duration: 1.4 });
      });
    });
  }

  /* progress bar */
  gsap.to('.bar', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

  /* preloader -> hero intro */
  var n = $('.loader-n'), c = { v: 0 }, intro = gsap.timeline({ paused: true });
  intro.from('.hero-name .ch > span', { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.035 })
    .from('.hero-portrait img', { y: 80, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.25)
    .from('.ring', { scale: 0.6, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0.35)
    .from('.orb', { opacity: 0, duration: 0.8, stagger: 0.06 }, 0.6)
    .from('.hero-k, .hero-line, .hero-sub, .hero-cta > *, .nav', { y: 24, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.05 }, 0.5);
  gsap.timeline()
    .to(c, { v: 100, duration: 0.45, ease: 'power2.inOut', onUpdate: function () { if (n) n.textContent = Math.round(c.v); } })
    .to(loader, { yPercent: -100, duration: 0.6, ease: 'expo.inOut' }, '+=0.05')
    .add(function () { intro.play(); }, '-=0.5')
    .add(function () { if (loader) loader.remove(); });

  /* hero parallax out */
  gsap.to('.hero-name', { yPercent: -30, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero-portrait', { y: -60, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* stats counters */
  $$('.st b').forEach(function (b) {
    var m = b.textContent.match(/^([^\d]*)([\d.,]+)(.*)$/); if (!m) return;
    var end = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, o = { v: 0 };
    ScrollTrigger.create({ trigger: '.strip', start: 'top 90%', once: true, onEnter: function () {
      gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: function () {
        var s = o.v.toFixed(dec); if (end >= 1000) s = Math.round(o.v).toLocaleString('en-US'); b.textContent = m[1] + s + m[3];
      } });
    } });
  });

  /* reveals */
  $$('.kicker, .h2, .pillar, .share, .row, .cta-sub, .cta-row, .sum-row, .arch li, .scene-nums, .vid, .job, .cred, .about-text p, .xp .head p').forEach(function (el) {
    el.classList.add('rv');
    gsap.to(el, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  });
  $$('.huge .line > span, .scene-title .line > span, .cta-title').forEach(function (el) {
    gsap.from(el, { yPercent: 105, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  /* scenes: clip-path expand + image drift + sheen */
  $$('.scene').forEach(function (s) {
    var media = $('.proj-box', s);
    gsap.fromTo(media, { clipPath: 'inset(6% 5% 6% 5% round 40px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
      scrollTrigger: { trigger: s, start: 'top 90%', end: 'top 35%', scrub: true } });
    gsap.fromTo($$('.scene-media img', s), { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.fromTo($('.scene-n', s), { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'expo.out', duration: 1.2, scrollTrigger: { trigger: s, start: 'top 75%', once: true } });
    gsap.to($('.sheen', s), { xPercent: 240, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: media, start: 'top 55%', once: true } });
  });

  /* row hover preview */
  var pv = $('.row-preview');
  if (pv && fine) {
    var px = gsap.quickTo(pv, 'x', { duration: 0.5, ease: 'power3' }), py = gsap.quickTo(pv, 'y', { duration: 0.5, ease: 'power3' });
    $$('.row[data-img]').forEach(function (r) {
      r.addEventListener('mouseenter', function () { pv.src = r.dataset.img; pv.classList.add('show'); });
      r.addEventListener('mouseleave', function () { pv.classList.remove('show'); });
    });
    window.addEventListener('mousemove', function (e) { px(e.clientX + 200); py(e.clientY); });
  }

  /* cursor + magnetic buttons */
  if (fine) {
    var cur = $('.cursor'), cx2 = gsap.quickTo(cur, 'x', { duration: 0.25 }), cy2 = gsap.quickTo(cur, 'y', { duration: 0.25 });
    window.addEventListener('mousemove', function (e) { cur.classList.add('on'); cx2(e.clientX); cy2(e.clientY); });
    $$('a, button').forEach(function (a) {
      a.addEventListener('mouseenter', function () { cur.classList.add('big'); });
      a.addEventListener('mouseleave', function () { cur.classList.remove('big'); });
    });
    $$('.magnetic').forEach(function (m) {
      m.addEventListener('mousemove', function (e) { var r = m.getBoundingClientRect();
        gsap.to(m, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.4, duration: 0.4, ease: 'power3.out' }); });
      m.addEventListener('mouseleave', function () { gsap.to(m, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1,.4)' }); });
    });
  }

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();

/* Cerrar el menú Labs al hacer clic fuera y medir qué laboratorio se abre */
document.addEventListener('click',function(e){var d=document.querySelector('details.labs-dd[open]');if(d&&!d.contains(e.target))d.removeAttribute('open');var a=e.target.closest&&e.target.closest('.labs-dd-menu a');if(a&&typeof gtag==='function')gtag('event','lab_open',{lab:a.getAttribute('href')});});

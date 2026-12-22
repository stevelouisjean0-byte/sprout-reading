/* Sprout Reading website. Plain JavaScript, no dependencies, no requests to other sites. */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');
  var cfg = window.SPROUT_SITE || {};
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }

  /* ---------- Header ---------- */
  var header = $('.site-header');
  if (header) {
    if (!header.classList.contains('site-header--solid')) {
      var onScroll = function () { header.classList.toggle('is-stuck', window.scrollY > 24); };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    var toggle = $('.nav-toggle', header);
    var closeMenu = function () {
      header.classList.remove('is-open');
      if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); }
    };
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = header.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      });
      $$('.nav a', header).forEach(function (a) { a.addEventListener('click', closeMenu); });
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    }
  }

  /* ---------- Settings from assets/js/config.js ---------- */
  var live = typeof cfg.appStoreUrl === 'string' && /^https:\/\//.test(cfg.appStoreUrl);
  $$('[data-store-link]').forEach(function (a) {
    if (!live) return;
    a.href = cfg.appStoreUrl;
    a.removeAttribute('aria-disabled');
    var label = a.getAttribute('data-live-label');
    var target = $('[data-label]', a) || a;
    if (label) target.textContent = label;
  });
  var isUrl = function (v) { return typeof v === 'string' && /^https:\/\//.test(v); };
  var web = isUrl(cfg.webAppUrl);
  $$('[data-web-link]').forEach(function (a) { if (web) a.href = cfg.webAppUrl; });
  $$('[data-plans-link]').forEach(function (a) { a.hidden = !isUrl(cfg.plansUrl); if (!a.hidden) a.href = cfg.plansUrl; });
  // data-when follows the App Store, data-web follows the web version, data-any is live when either is.
  // An element with more than one of these shows only when all of them match.
  $$('[data-when], [data-web], [data-any]').forEach(function (el) {
    var ok = function (name, on) { var v = el.getAttribute(name); return !v || v === (on ? 'live' : 'soon'); };
    el.hidden = !(ok('data-when', live) && ok('data-web', web) && ok('data-any', live || web));
  });
  $$('[data-hide-if-web-only]').forEach(function (el) { el.hidden = web && !live; });
  var email = typeof cfg.supportEmail === 'string' && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.supportEmail) ? cfg.supportEmail : '';
  $$('[data-support-email]').forEach(function (el) {
    if (!email) return;
    el.textContent = '';
    var a = doc.createElement('a');
    a.href = 'mailto:' + email;
    a.textContent = email;
    el.appendChild(doc.createTextNode(el.getAttribute('data-prefix') || ''));
    el.appendChild(a);
    el.hidden = false;
  });
  $$('[data-no-email]').forEach(function (el) { el.hidden = !!email; });
  $$('[data-year]').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Story cover marquee ---------- */
  var marquee = $('.marquee');
  if (marquee && !reduceMotion) {
    $$('.marquee__track', marquee).forEach(function (track) {
      $$('.cover', track).forEach(function (card) {
        var clone = card.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
      });
    });
    var pauseBtn = $('[data-marquee-toggle]');
    if (pauseBtn) {
      pauseBtn.hidden = false;
      pauseBtn.addEventListener('click', function () {
        var paused = marquee.classList.toggle('is-paused');
        pauseBtn.setAttribute('aria-pressed', String(paused));
        $('[data-label]', pauseBtn).textContent = paused ? 'Play the story shelf' : 'Pause the story shelf';
      });
    }
  }

  /* ---------- Sound and video files ----------
     Some web hosts, Cloudflare among them, answer a request for one part of a file by sending
     the whole file. Safari will not play sound or video from such a host, and other browsers
     cannot jump to a new spot in it. The narration and the welcome film are small, so the site
     loads each one completely and plays it from memory, which works on every host. If that
     download fails, or the page is opened straight from a folder, the plain file is used. */
  var canHold = typeof window.fetch === 'function' && typeof window.Blob === 'function' && !!window.URL &&
    typeof window.URL.createObjectURL === 'function' && /^https?:$/.test(window.location.protocol);
  var holdWhole = function (url, type) {
    if (!canHold || !url) return Promise.resolve(url);
    return window.fetch(url).then(function (res) {
      if (!res.ok) throw new Error('missing');
      return res.blob();
    }).then(function (blob) {
      if (!blob.size || /^text\//.test(blob.type)) throw new Error('not a media file');
      return window.URL.createObjectURL(blob.type === type ? blob : blob.slice(0, blob.size, type));
    }).catch(function () { return url; });
  };
  /* Runs fn once, when el is close to the screen or is first touched, focused or pointed at. */
  var whenNear = function (el, fn) {
    var done = false;
    var go = function () { if (done) return; done = true; fn(); };
    ['pointerenter', 'touchstart', 'focusin'].forEach(function (name) { el.addEventListener(name, go, { passive: true }); });
    if ('IntersectionObserver' in window) {
      var watch = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) { watch.disconnect(); go(); }
      }, { rootMargin: '700px 0px' });
      watch.observe(el);
    }
  };

  /* ---------- Welcome film ---------- */
  var film = $('.film');
  if (film) {
    var video = $('video', film);
    var filmBtn = $('.film__toggle', film);
    var setFilm = function (playing) {
      film.classList.toggle('is-playing', playing);
      if (filmBtn) filmBtn.setAttribute('aria-label', playing ? 'Pause the welcome film' : 'Play the welcome film');
    };
    if (video) {
      var filmSource = $('source', video);
      var filmUrl = filmSource ? filmSource.getAttribute('src') : video.getAttribute('src');
      var filmJob = null, filmWanted = false, userPaused = false;
      var getFilm = function () {
        if (!filmJob) filmJob = holdWhole(filmUrl, 'video/mp4').then(function (src) {
          if (src === filmUrl) return;
          // If the copy held in memory will not play, go back to the plain file.
          var back = function () { video.removeEventListener('error', back); video.removeAttribute('src'); video.load(); };
          video.addEventListener('error', back);
          video.src = src;
        });
        return filmJob;
      };
      var playFilm = function () {
        filmWanted = true;
        getFilm().then(function () {
          if (!filmWanted) return;
          var p = video.play(); if (p && p.catch) p.catch(function () {});
        });
      };
      var stopFilm = function () { filmWanted = false; video.pause(); };
      video.addEventListener('play', function () { setFilm(true); });
      video.addEventListener('pause', function () { setFilm(false); });
      if (filmBtn) filmBtn.addEventListener('click', function () {
        if (video.paused && !filmWanted) { userPaused = false; playFilm(); } else { userPaused = true; stopFilm(); }
      });
      whenNear(film, getFilm);
      if (!reduceMotion && 'IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !userPaused) playFilm();
            else if (!entry.isIntersecting) stopFilm();
          });
        }, { threshold: 0.35 }).observe(film);
      }
    }
  }

  /* ---------- Read-along demo ---------- */
  var reader = $('[data-reader]');
  var demo = window.SPROUT_DEMO;
  if (reader && demo && demo.pages && demo.pages.length) {
    var textEl = $('.reader__text', reader);
    var playBtn = $('.reader__play', reader);
    var playLabel = $('[data-label]', playBtn);
    var prevBtn = $('[data-prev]', reader);
    var nextBtn = $('[data-next]', reader);
    var pageLabel = $('[data-page]', reader);
    var bar = $('.reader__progress i', reader);
    var clock = $('time', reader);
    var status = $('[data-status]', reader);
    var audio = new Audio();
    audio.preload = 'auto';
    var audioUrl = reader.getAttribute('data-audio');
    var audioJob = null, audioSet = false, wantPlay = false;
    var page = 0, spans = [], current = -1, raf = 0, stopAt = null, rate = 1, pendingSeek = null;

    var renderPage = function (focus) {
      var words = demo.pages[page].words;
      textEl.textContent = '';
      spans = words.map(function (w, i) {
        var s = doc.createElement('span');
        s.className = 'w';
        s.textContent = w[0];
        s.setAttribute('data-i', String(i));
        textEl.appendChild(s);
        if (i < words.length - 1) textEl.appendChild(doc.createTextNode(' '));
        return s;
      });
      current = -1;
      pageLabel.textContent = 'Page ' + (page + 1) + ' of ' + demo.pages.length;
      bar.style.width = ((page + 1) / demo.pages.length * 100) + '%';
      prevBtn.disabled = page === 0;
      nextBtn.disabled = page === demo.pages.length - 1;
      if (focus) textEl.focus({ preventScroll: true });
    };
    var mark = function (index) {
      if (index === current) return;
      if (current >= 0 && spans[current]) spans[current].classList.remove('is-spoken');
      if (index >= 0 && spans[index]) spans[index].classList.add('is-spoken');
      current = index;
    };
    var fmt = function (t) { t = Math.max(0, Math.floor(t)); return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); };
    var tick = function () {
      var t = pendingSeek !== null ? pendingSeek : audio.currentTime;
      var p = demo.pages[page];
      if (pendingSeek === null && t >= p.end + 0.25 && page < demo.pages.length - 1 && stopAt === null) { page += 1; renderPage(false); p = demo.pages[page]; }
      var words = p.words, found = -1;
      for (var i = 0; i < words.length; i++) { if (t >= words[i][1] - 0.03 && t < words[i][2] + 0.06) { found = i; break; } }
      if (found >= 0) mark(found);
      clock.textContent = fmt(t);
      if (stopAt !== null && t >= stopAt) { audio.pause(); stopAt = null; return; }
      if (!audio.paused && !audio.ended) raf = window.requestAnimationFrame(tick);
    };
    var setPlaying = function (playing) {
      reader.classList.toggle('is-playing', playing);
      playLabel.textContent = playing ? 'Pause' : (audio.currentTime > 0.2 && !audio.ended ? 'Keep reading' : 'Read to me');
      playBtn.setAttribute('aria-label', playing ? 'Pause the narration' : 'Read this story to me');
      if (status) status.textContent = playing ? 'Tap a word to hear the story from there.' : (audio.currentTime > 0.2 && !audio.ended ? 'Paused. Press Keep reading to go on.' : 'Press Read to me. No microphone needed.');
    };
    var seek = function (to) {
      // Before the sound file has loaded, remember the position and apply it once the browser is ready.
      if (audio.readyState >= 1) { try { audio.currentTime = to; } catch (e) {} } else pendingSeek = to;
    };
    audio.addEventListener('loadedmetadata', function () {
      if (pendingSeek !== null) { try { audio.currentTime = pendingSeek; } catch (e) {} pendingSeek = null; }
      audio.playbackRate = rate;
    });
    /* The narration is fetched once, when the demo comes near the screen (see holdWhole above). */
    var getAudio = function () {
      if (!audioJob) audioJob = holdWhole(audioUrl, 'audio/mpeg').then(function (src) {
        if (src !== audioUrl) {
          // If the copy held in memory will not play, go back to the plain file.
          var back = function () {
            audio.removeEventListener('error', back);
            audio.src = audioUrl;
            setPlaying(false);
            if (status) status.textContent = 'Press Read to me again.';
          };
          audio.addEventListener('error', back);
        }
        audio.src = src;
        audioSet = true;
      });
      return audioJob;
    };
    var playNow = function (waited) {
      audio.playbackRate = rate;
      var p = audio.play();
      if (p && p.catch) p.catch(function () {
        setPlaying(false);
        if (status) status.textContent = waited ? 'The story is ready. Press Read to me.' : 'Sound could not start here. Try again, or open the site in your browser.';
      });
    };
    var start = function (from) {
      if (typeof from === 'number') seek(from);
      if (audioSet) { playNow(false); return; }
      // Rare: the button was pressed before the narration finished loading.
      wantPlay = true;
      if (status) status.textContent = 'Getting the story ready.';
      getAudio().then(function () { if (wantPlay) { wantPlay = false; playNow(true); } });
    };
    audio.addEventListener('play', function () { setPlaying(true); window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(tick); });
    audio.addEventListener('pause', function () { setPlaying(false); });
    audio.addEventListener('ended', function () { mark(-1); setPlaying(false); playLabel.textContent = 'Read it again'; if (status) status.textContent = 'The end. Every story in the app reads along like this.'; });
    playBtn.addEventListener('click', function () {
      if (wantPlay) { wantPlay = false; setPlaying(false); return; }
      if (!audio.paused) { audio.pause(); return; }
      stopAt = null;
      if (audio.ended || audio.currentTime >= demo.duration - 0.2) { page = 0; renderPage(false); start(0); return; }
      var p = demo.pages[page];
      var at = pendingSeek !== null ? pendingSeek : audio.currentTime;
      var inPage = at >= p.start - 0.1 && at < p.end && (at > 0.05 || page === 0);
      start(inPage ? undefined : p.start);
    });
    textEl.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.classList || !target.classList.contains('w')) return;
      var w = demo.pages[page].words[Number(target.getAttribute('data-i'))];
      stopAt = null;
      mark(Number(target.getAttribute('data-i')));
      start(Math.max(0, w[1] - 0.02));
    });
    var turn = function (delta) {
      var next = Math.min(demo.pages.length - 1, Math.max(0, page + delta));
      if (next === page) return;
      var wasPlaying = !audio.paused;
      page = next; renderPage(false);
      if (wasPlaying) start(demo.pages[page].start);
      else { seek(demo.pages[page].start); clock.textContent = fmt(demo.pages[page].start); }
    };
    prevBtn.addEventListener('click', function () { turn(-1); });
    nextBtn.addEventListener('click', function () { turn(1); });
    $$('[data-set]', reader).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-set'), value = btn.getAttribute('data-value');
        $$('[data-set="' + key + '"]', reader).forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        if (key === 'theme') reader.setAttribute('data-theme', value);
        if (key === 'letters') reader.setAttribute('data-letters', value);
        if (key === 'size') reader.style.setProperty('--reader-size', value);
        if (key === 'speed') { rate = Number(value); audio.playbackRate = rate; }
      });
    });
    renderPage(false);
    setPlaying(false);
    reader.classList.add('is-ready');
    whenNear(reader, getAudio);
    $$('a[href="#read-along"]').forEach(function (a) { a.addEventListener('click', getAudio); });
  }

  /* ---------- Garden ---------- */
  var plot = $('[data-garden]');
  if (plot) {
    var flowers = $$('.flower', plot);
    var pips = $$('.pips i', plot);
    var count = $('[data-count]', plot);
    var title = $('[data-title]', plot);
    var stepBtn = $('[data-step]', plot);
    var resetBtn = $('[data-reset]', plot);
    var steps = Number(plot.getAttribute('data-start') || 0);
    var kinds = ['a finished story', 'a practice round', 'a word they now know'];
    var paint = function (announce) {
      var grown = Math.min(flowers.length, Math.floor(steps / 3));
      var into = steps % 3;
      flowers.forEach(function (f, i) { f.classList.toggle('is-grown', i < grown); });
      pips.forEach(function (p, i) { p.classList.toggle('is-on', i < into); });
      var full = grown >= flowers.length;
      count.textContent = grown + (grown === 1 ? ' flower' : ' flowers') + ' · ' + steps + (steps === 1 ? ' step' : ' steps');
      title.textContent = full ? 'What a garden!' : into === 2 ? 'One more step to a flower!' : into === 1 ? 'Two more steps to a flower.' : grown === 0 ? 'Plant your first seed.' : 'A new flower just bloomed!';
      stepBtn.disabled = full;
      $('[data-label]', stepBtn).textContent = full ? 'The garden is full' : 'Take a step: ' + kinds[steps % kinds.length];
      resetBtn.hidden = steps === 0;
      if (announce) count.setAttribute('aria-live', 'polite');
    };
    stepBtn.addEventListener('click', function () { steps += 1; paint(true); });
    resetBtn.addEventListener('click', function () { steps = 0; paint(true); stepBtn.focus(); });
    paint(false);
  }
})();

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

  // Settle the first fragment after local fonts change line wraps.
  var firstHash = location.hash;
  var moved = false;
  ['pointerdown','touchstart','wheel','keydown'].forEach(function(kind){
    window.addEventListener(kind,function(){ moved=true; },{once:true,passive:true});
  });
  function ready() {
    if (!moved && firstHash && location.hash===firstHash) {
      var target=doc.getElementById(firstHash.slice(1));
      if (target) target.scrollIntoView({block:'start',behavior:'instant'});
    }
    root.classList.add('ready');
  }
  window.addEventListener('load',function(){
    if(doc.fonts) doc.fonts.ready.then(ready); else ready();
  },{once:true});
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
      doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && header.classList.contains('is-open')) { closeMenu(); toggle.focus(); } });
    }
  }

  /* ---------- Settings from assets/js/config.js ---------- */
  function httpsUrl(value,host) {
    if (!value) return '';
    try {
      var url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password && (!host || url.hostname===host) ? url.href : '';
    } catch(e) { return ''; }
  }
  var store = httpsUrl(cfg.appStoreUrl,'apps.apple.com');
  var live = !!store;
  var webUrl = httpsUrl(cfg.webAppUrl), web = !!webUrl;
  if (web && !live && !$('.hero')) {
    var navAction = $('.nav [data-store-link]');
    navAction.href = webUrl;
    $('[data-label]',navAction).textContent = 'Read online';
  }
  $$('[data-store-link]').forEach(function(a) {
    if (live) { a.href = store; ($('[data-label]',a)||a).textContent = a.dataset.liveLabel; }
  });
  $$('[data-web-link]').forEach(function(a) { if(web) a.href = webUrl; });
  // data-when follows the App Store, data-web follows the web version, data-any is live when either is.
  // An element with more than one of these shows only when all of them match.
  $$('[data-when], [data-web], [data-any]').forEach(function (el) {
    var ok = function (name, on) { var v = el.getAttribute(name); return !v || v === (on ? 'live' : 'soon'); };
    el.hidden = !(ok('data-when', live) && ok('data-web', web) && ok('data-any', live || web));
  });
  $$('[data-hide-if-web-only]').forEach(function (el) { el.hidden = web && !live; });
  var email = typeof cfg.supportEmail === 'string' && /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(cfg.supportEmail) ? cfg.supportEmail : '';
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
    }, { rootMargin: '80px 0px', threshold: 0.01 });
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
          var p = video.play(); if (p && p.catch) p.catch(function () { filmWanted = false; setFilm(false); });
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

  /* The site plays the app's recorded story, with no microphone or generated voice. */
  var reader = $('[data-reader]');
  var demo = window.SPROUT_DEMO;
  if (reader && demo && demo.pages.length) {
    var audio = new Audio(), src = reader.dataset.audio, loaded, pendingTime, request = 0;
    var rate = 1, page = 0, words = [], current = -1, frame = 0, playing = false;
    var excerpt = null, remembered = null, intent = false;
    var textEl = $('.reader__text', reader), prev = $('[data-prev]'), next = $('[data-next]');
    var play = $('.reader__play'), playLabel = $('[data-label]', play);
    var status = $('[data-status]'), clock = $('.reader time'), jump = $('.quiz-jump');
    var hear = $('[data-hear]'), note = $('[data-hear-note]');
    var message = 'Press Read to me. No microphone needed.';
    var format = function(t) { return Math.floor(t/60) + ':' + String(Math.floor(t%60)).padStart(2,'0'); };
    var stamp = function() { return pendingTime == null ? audio.currentTime : pendingTime; };
    function seek(t) {
      pendingTime = t;
      if (audio.readyState >= 1) {
        try { audio.currentTime = t; pendingTime = null; } catch (e) { /* wait for metadata */ }
      }
    }
    function marked(i) {
      if (current === i) return;
      if (words[current]) words[current].classList.remove('is-spoken');
      current = i;
      if (words[i]) words[i].classList.add('is-spoken');
    }
    function showPage(index) {
      var refocus = textEl.contains(doc.activeElement);
      page = index;
      current = -1;
      textEl.textContent = '';
      words = demo.pages[page].words.map(function(word,i) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'w';
        b.textContent = word[0];
        b.dataset.i = i;
        b.tabIndex = i ? -1 : 0;
        if (i) textEl.appendChild(doc.createTextNode(' '));
        textEl.appendChild(b);
        return b;
      });
      if (refocus) words[0].focus({preventScroll:true});
      $('[data-page]').textContent = 'Page ' + (page + 1) + ' of ' + demo.pages.length;
      $('.reader__progress i').style.width = ((page + 1)/demo.pages.length*100) + '%';
      prev.disabled = !page;
      next.disabled = page === demo.pages.length-1;
    }
    function label() {
      var full = !excerpt && intent;
      var end = stamp() >= demo.duration - .04;
      var name = full ? (playing ? 'Pause' : 'Cancel') : end ? 'Read it again' : stamp() > demo.pages[page].start+.1 ? 'Keep reading' : 'Read to me';
      reader.classList.toggle('is-playing',full);
      playLabel.textContent = name;
      play.setAttribute('aria-label',name);
      status.textContent = message;
      clock.textContent = format(stamp());
      $('[data-hear] span').textContent = excerpt && intent ? 'Stop word audio' : 'Hear this word';
    }
    function halt() {
      request++;
      intent = playing = false;
      audio.pause();
      window.cancelAnimationFrame(frame);
      if (remembered !== null) seek(remembered);
      remembered = excerpt = null;
      note.textContent = '';
      marked(-1);
    }
    function tick() {
      if (!intent) return;
      var t = stamp();
      if (excerpt) {
        if (t >= excerpt.end) { halt(); label(); return; }
      } else {
        var index = 0;
        while (index+1 < demo.pages.length && t >= demo.pages[index+1].start-.04) index++;
        if (page !== index) showPage(index);
        var p = demo.pages[page];
        marked(p.words.findIndex(function(w) { return t >= w[1]-.03 && t < w[2]-.03; }));
        clock.textContent = format(t);
      }
      frame = window.requestAnimationFrame(tick);
    }
    function failure() {
      var isWord = !!excerpt;
      halt();
      message = 'Sound could not start. Try again or open the recording below.';
      if (isWord) note.textContent = 'Try again or open the full recording in the story player.';
      $('[data-fallback]').hidden = false;
      label();
    }
    function loadAudio() {
      if (!loaded) {
        loaded = holdWhole(src,'audio/mpeg').then(function(url) {
          audio.src = url;
          audio.preload = 'auto';
          audio.load();
          return url;
        });
      }
      return loaded;
    }
    audio.addEventListener('loadedmetadata',function() {
      if (pendingTime != null) seek(pendingTime);
      audio.playbackRate = rate;
    });
    audio.addEventListener('error',function() {
      var bad = audio.src;
      if (bad.indexOf('blob:') === 0) {
        audio.src = src;
        loaded = Promise.resolve(src);
        URL.revokeObjectURL(bad);
      } else {
        loaded = null;
        audio.removeAttribute('src');
      }
      if (intent) failure();
    });
    function start(t,clip) {
      var resume = remembered !== null ? remembered : stamp();
      halt();
      var seq = request;
      intent = true;
      if (clip) { remembered = resume; excerpt = clip; note.textContent = 'Playing the English recording…'; }
      else message = 'Getting the story ready…';
      seek(t);
      label();
      function go() {
        if (request !== seq || !intent) return;
        audio.playbackRate = rate;
        try {
          var promise = audio.play();
          if (promise) promise.catch(function() { if (request === seq && intent) failure(); });
        } catch (e) { failure(); }
      }
      if (audio.getAttribute('src')) go();
      else loadAudio().then(go, function() { if (seq === request) failure(); });
    }
    audio.addEventListener('playing',function() {
      if (!intent) { audio.pause(); return; }
      playing = true;
      $('[data-fallback]').hidden = true;
      if (!excerpt) message = 'Tap a word to hear the story from there.';
      label();
      window.cancelAnimationFrame(frame);
      tick();
    });
    audio.addEventListener('pause',function() {
      if (!intent || !audio.paused || !playing || audio.ended) return;
      halt(); message = 'Paused. Tap play to continue.'; label();
    });
    audio.addEventListener('ended',function() {
      if (!audio.ended || !intent) return;
      var finished = !excerpt;
      halt();
      if (finished) { message = 'The end! Try the story questions below.'; jump.classList.add('ready'); }
      label();
    });
    play.addEventListener('click',function() {
      if (intent && !excerpt) { halt(); message = 'Paused. Tap play to continue.'; label(); return; }
      if (excerpt) halt();
      var t = stamp();
      if (t >= demo.duration-.04) { showPage(0); t = 0; }
      start(t);
    });
    function turn(delta) {
      var target = page + delta;
      if (!demo.pages[target]) return;
      var resume = intent && !excerpt;
      halt();
      showPage(target);
      var t = demo.pages[page].start;
      if (resume) start(t);
      else { seek(t); message = 'Press Read to me to start this page.'; label(); }
    }
    prev.addEventListener('click',function() { turn(-1); });
    next.addEventListener('click',function() { turn(1); });
    textEl.setAttribute('aria-label','Story text. Use arrow keys to select a word, then Enter to play from there.');
    textEl.setAttribute('role','group');
    function focusWord(i) {
      words.forEach(function(w,j) { w.tabIndex = i === j ? 0 : -1; });
      words[i].focus({preventScroll:true});
    }
    textEl.addEventListener('keydown',function(e) {
      if (!e.target.matches('.w')) return;
      var i = Number(e.target.dataset.i);
      var map = { ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:words.length-1 };
      if (typeof map[e.key] === 'number') { e.preventDefault(); focusWord(Math.max(0,Math.min(words.length-1,map[e.key]))); }
    });
    textEl.addEventListener('click',function(e) {
      if (!e.target.matches('.w')) return;
      var i = Number(e.target.dataset.i);
      focusWord(i);
      start(demo.pages[page].words[i][1]);
      marked(i);
    });
    $$('[data-set]',reader).forEach(function(btn) {
      btn.addEventListener('click',function() {
        var key = btn.dataset.set, val = btn.dataset.value;
        $$('[data-set="'+key+'"]',reader).forEach(function(b) { b.setAttribute('aria-pressed',String(b===btn)); });
        if (key === 'theme' || key === 'letters') reader.dataset[key] = val;
        if (key === 'size') reader.style.setProperty('--reader-size',val);
        if (key === 'speed') { rate = Number(val); audio.playbackRate = rate; }
      });
    });
    if (window.matchMedia('(max-width: 979px)').matches) $('.reading-prefs').open = false;
    showPage(0);
    label();
    reader.classList.add('is-ready');
    whenNear(reader,loadAudio);
    $$('a[href="#read-along"], a[href="#player"]').forEach(function(a) { a.addEventListener('click',loadAudio); });
    function pauseStory() {
      if (intent) { halt(); message = 'Paused. Tap play to continue.'; label(); }
    }
    doc.addEventListener('visibilitychange',function() { if (doc.hidden) pauseStory(); });
    window.addEventListener('pagehide',pauseStory);

    /* Word help and questions use the story's own data. Nothing is saved. */
    var companion = $('[data-companion]');
    var dictionary = demo.vocabulary.map(function(v) {
      return {word:v.word, definition:v.definition};
    });
    var vocabIndex = 0;
    function showTerm(i) {
      if (excerpt) { halt(); label(); }
      vocabIndex = i;
      var term = dictionary[i];
      $$('.word-choices button').forEach(function(b,k){ b.setAttribute('aria-pressed',String(i===k)); });
      $('[data-original]').textContent = term.word;
      $('[data-definition]').textContent = term.definition;
    }
    dictionary.forEach(function(entry,i) {
      var b = doc.createElement('button');
      b.textContent = entry.word;
      b.addEventListener('click',function(){ showTerm(i); });
      $('.word-choices').appendChild(b);
    });
    hear.addEventListener('click',function() {
      if (excerpt) { halt(); label(); return; }
      var term = dictionary[vocabIndex].word.toLowerCase().split(' ');
      var all = demo.pages.reduce(function(acc,p){return acc.concat(p.words);},[]);
      var i = all.findIndex(function(w,j) {
        return term.every(function(t,k) { return all[j+k] && all[j+k][0].toLowerCase().replace(/[^a-z]/g,'')===t; });
      });
      if (i < 0) { note.textContent = 'Read this word together.'; return; }
      start(Math.max(0,all[i][1]-.055),{end:all[i+term.length-1][2]+.045});
    });
    showTerm(0);
    var q = 0, retry = false;
    var qTitle = $('.question'), answers = $('.answers'), feedback = $('.feedback'), advance = $('[data-advance]');
    function question(focus) {
      var item = demo.questions[q];
      retry = false;
      advance.hidden = true;
      feedback.textContent = '';
      answers.textContent = '';
      $('.quiz-step').textContent = 'Question ' + (q+1) + ' of ' + demo.questions.length;
      qTitle.textContent = item.question;
      item.options.forEach(function(opt,i) {
        var b = doc.createElement('button');
        b.textContent = opt;
        b.addEventListener('click',function() {
          if (!advance.hidden) return;
          if (i!==item.correctIndex && !retry) {
            retry = true;
            feedback.textContent = 'Try again with this clue. “' + item.evidence + '”';
            return;
          }
          Array.from(answers.children).forEach(function(el,j) {
            el.disabled = true;
            if (j===item.correctIndex) { el.classList.add('correct'); el.textContent = '✓ ' + item.options[j]; }
          });
          feedback.textContent = (i===item.correctIndex ? 'You got it! ' : 'The answer is “'+item.options[item.correctIndex]+'”. ') + item.explanation;
          advance.hidden = false;
          advance.textContent = q===demo.questions.length-1 ? 'Try again' : 'Next question';
          advance.focus({preventScroll:true});
        });
        answers.appendChild(b);
      });
      if (focus) qTitle.focus({preventScroll:true});
    }
    advance.addEventListener('click',function() { q = (q+1)%demo.questions.length; question(true); });
    function tool(id) {
      pauseStory();
      $$('[data-tool]').forEach(function(el) { el.setAttribute('aria-pressed',String(el.dataset.tool===id)); });
      $('#words').hidden = id!=='words';
      $('#questions').hidden = id!=='questions';
    }
    $$('[data-tool]').forEach(function(el){ el.addEventListener('click',function(){tool(el.dataset.tool);}); });
    jump.addEventListener('click',function(){
      tool('questions');
      qTitle.focus({preventScroll:true});
      companion.scrollIntoView({block:'start'});
    });
    question(false);
    jump.hidden = false;
    companion.hidden = false;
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
      $('[data-label]', stepBtn).textContent = full ? 'The garden is full' : 'Take a step · ' + kinds[steps % kinds.length];
      resetBtn.hidden = steps === 0;
      if (announce) count.setAttribute('aria-live', 'polite');
    };
    stepBtn.addEventListener('click', function () { steps += 1; paint(true); });
    resetBtn.addEventListener('click', function () { steps = 0; paint(true); stepBtn.focus(); });
    paint(false);
  }
})();

/* Undangan Ratna & Nuryadi — tema Jawa (peach/sepia) */
(function () {
  'use strict';
  var CONFIG = {
    tanggalAcara: '2027-01-29T07:00:00+07:00',
    tampilanTanggal: 'Jumat, 29 Januari 2027',
    jamAkad: '07.00 WIB – selesai',
    jamResepsi: '12.00 WIB – 15.00 WIB',
    tempat: 'AULA KELUARGA',
    alamat: 'Kp. Gendong RT.005/RW.003, Mangunharjo, Kec. Tembalang, Semarang',
    mapsLink: 'https://maps.app.goo.gl/A2vyj3X3H3D7tvFV7',
    mapsEmbedQuery: 'Kp. Gendong RT 005 RW 003 Mangunharjo Tembalang Semarang',
    musik: 'music/musik.mp3',
    sheetEndpoint: 'https://script.google.com/macros/s/AKfycbzfJqBJ0_iB294Fs-MdiyVXAR5yDd88PI6k1sv8UjY5DZM5zaXFa_d4w_k8eqz3twvi7Q/exec',
    featured: ['images/galeri-formal.jpg', 'images/galeri-romantika.jpg', 'images/galeri-berdampingan.jpg', 'images/galeri-mesra.jpg', 'images/galeri-kursi.jpg'],
    galeri: [
      'images/galeri-formal.jpg', 'images/galeri-romantika.jpg',
      { src: 'images/galeri-cincin-telapak.jpg', wide: true },
      'images/galeri-berdampingan.jpg', 'images/galeri-buket.jpg',
      { src: 'images/galeri-cincin-kotak.jpg', wide: true },
      'images/galeri-kursi.jpg', 'images/galeri-mesra.jpg'
    ]
  };
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var raf = window.requestAnimationFrame.bind(window);
  function pad(n) { return String(n).padStart(2, '0'); }

  /* ---------- tamu (?to=) ---------- */
  var raw = '';
  try { raw = new URLSearchParams(location.search).get('to') || ''; } catch (e) {}
  var namaTamu = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').replace(/\+/g, ' ').trim().slice(0, 80) || 'Tamu Undangan';
  $('namaTamu').textContent = namaTamu;
  $('tiketNama').textContent = namaTamu;
  if (namaTamu !== 'Tamu Undangan') { $('inpNama').value = namaTamu; $('rsvpNama').value = namaTamu; document.title = 'Untuk ' + namaTamu + ' · Undangan Ratna & Nuryadi'; }

  document.querySelectorAll('[data-field]').forEach(function (el) {
    var k = el.getAttribute('data-field');
    var v = { tanggal: CONFIG.tampilanTanggal, jamAkad: CONFIG.jamAkad, jamResepsi: CONFIG.jamResepsi, tempat: CONFIG.tempat, alamat: CONFIG.alamat }[k];
    if (v) el.textContent = v;
  });

  /* ---------- pembuka: tirai batik tersibak, lalu adegan muncul berurutan ---------- */
  var cover = $('cover'), coverIn = cover.querySelector('.cover-in');
  function decodeAll(sel) {
    var imgs = Array.prototype.slice.call(document.querySelectorAll(sel + ' img'));
    return Promise.all(imgs.map(function (i) { return (i.decode ? i.decode() : Promise.resolve()).catch(function () {}); }));
  }
  var started = false;
  function startIntro() {
    if (started) return; started = true;
    raf(function () { raf(function () {
      $('curtain').classList.add('open');
      setTimeout(function () { $('coverScene').classList.add('in'); }, reduce ? 0 : 450);
      setTimeout(function () { coverIn.classList.add('txt-in'); }, reduce ? 0 : 1500);
    }); });
  }
  Promise.race([decodeAll('#coverScene'), new Promise(function (r) { setTimeout(r, 2200); })]).then(function () { setTimeout(startIntro, reduce ? 0 : 500); });

  /* ---------- musik ---------- */
  var audio = $('audio'), btnMusik = $('btnMusik');
  function fade(to, ms) {
    var from = audio.volume, t0 = performance.now();
    (function step(now) { var t = Math.min(1, (now - t0) / ms); try { audio.volume = from + (to - from) * t; } catch (e) {} if (t < 1) raf(step); })(t0);
  }
  function play() {
    if (!audio.src) audio.src = CONFIG.musik;
    try { audio.volume = 0; } catch (e) {}
    var p = audio.play();
    var ok = function () { btnMusik.classList.add('playing'); fade(0.8, 1400); };
    if (p && p.then) p.then(ok).catch(function () { btnMusik.classList.remove('playing'); }); else ok();
  }
  btnMusik.addEventListener('click', function () {
    if (audio.paused) play(); else { audio.pause(); btnMusik.classList.remove('playing'); }
  });


  /* ---------- layar penuh (Fullscreen API + webkit) ---------- */
  var root = document.documentElement, btnFs = $('btnFs');
  var canFs = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(root.requestFullscreen || root.webkitRequestFullscreen);
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function enterFs() {
    try {
      var r = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen();
      if (r && r.catch) r.catch(function () {});
    } catch (e) {}
  }
  function exitFs() {
    try {
      var r = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen && document.webkitExitFullscreen();
      if (r && r.catch) r.catch(function () {});
    } catch (e) {}
  }
  function syncFs() {
    var on = isFs();
    btnFs.classList.toggle('is-fs', on);
    var t = on ? 'Keluar layar penuh' : 'Layar penuh';
    btnFs.setAttribute('aria-label', t); btnFs.title = t; btnFs.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnFs.querySelector('.fs-lbl').textContent = on ? 'Keluar' : 'Layar Penuh';
  }
  if (canFs) {
    btnFs.hidden = false;
    btnFs.addEventListener('click', function () { isFs() ? exitFs() : enterFs(); });
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    syncFs();
  }

  /* ---------- buka undangan ---------- */
  $('btnBuka').addEventListener('click', function () {
    if (canFs && !isFs()) enterFs();
    play();
    cover.classList.add('leave');
    document.body.classList.remove('locked');
    document.body.classList.add('opened');
    $('main').removeAttribute('aria-hidden');
    window.scrollTo(0, 0);
    setTimeout(function () { $('heroScene').classList.add('in'); }, reduce ? 0 : 250);
    setTimeout(function () { $('hero').classList.add('txt-in'); }, reduce ? 0 : 1100);
    setTimeout(function () { cover.classList.add('gone'); startPetals(); initReveal(); initParallax(); }, reduce ? 50 : 1500);
  }, { once: true });

  /* ---------- kelopak bunga ---------- */
  function startPetals() {
    if (reduce) return;
    var box = $('petals'), n = window.innerWidth < 500 ? 12 : 16;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i');
      p.className = 'petal';
      p.style.left = (Math.random() * 100) + '%';
      p.style.animationDuration = (11 + Math.random() * 9) + 's';
      p.style.animationDelay = (-Math.random() * 18) + 's';
      var s = 0.6 + Math.random() * 0.7;
      p.style.width = (14 * s) + 'px'; p.style.height = (11 * s) + 'px';
      box.appendChild(p);
    }
    raf(function () { box.classList.add('on'); });
  }

  /* ---------- reveal saat gulir ---------- */
  function initReveal() {
    var els = document.querySelectorAll('main [data-r]');
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) {
      var sib = Array.prototype.indexOf.call(e.parentNode.querySelectorAll(':scope > [data-r]'), e);
      if (!e.style.getPropertyValue('--d')) e.style.setProperty('--d', Math.min(sib, 4) * 0.08 + 's');
      io.observe(e);
    });
  }

  /* ---------- parallax hero (hanya transform, rAF) ---------- */
  function initParallax() {
    if (reduce) return;
    var layers = Array.prototype.slice.call(document.querySelectorAll('#heroScene [data-px]'));
    var hero = $('hero'), ticking = false;
    setTimeout(function () {
      layers.forEach(function (l) { l.style.transition = 'opacity 1.6s var(--ease)'; });
      update();
    }, 3800);
    function update() {
      ticking = false;
      var y = window.scrollY, h = hero.offsetHeight;
      if (y > h * 1.2) return;
      layers.forEach(function (l) { l.style.transform = 'translate3d(0,' + (y * parseFloat(l.dataset.px)).toFixed(1) + 'px,0)'; });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; raf(update); } }, { passive: true });
  }

  /* ---------- navigasi aktif ---------- */
  (function () {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a'));
    var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var groups = { pembuka: 'hero', hitung: 'mempelai', rsvp: 'galeri', tiket: 'ucapan', penutup: 'ucapan' };
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        var id = groups[x.target.id] || x.target.id;
        links.forEach(function (a) { a.classList.toggle('active', a === map[id]); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { io.observe(s); });
  })();

  /* ---------- kalender ---------- */
  (function () {
    var loc = CONFIG.tempat + ', ' + CONFIG.alamat;
    function g(text, s, e) {
      return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: text, dates: s + '/' + e, ctz: 'Asia/Jakarta', details: 'Pernikahan Ratna Prastyani, S.Ak & Nuryadi, S.Ds. #MenujuRidhaRN', location: loc }).toString();
    }
    $('btnGcalAkad').href = g('Akad Nikah Ratna & Nuryadi', '20270129T070000', '20270129T100000');
    $('btnGcalResepsi').href = g('Resepsi Pernikahan Ratna & Nuryadi', '20270129T120000', '20270129T150000');
  })();

  /* ---------- peta (dimuat saat mendekat) ---------- */
  (function () {
    var peta = $('peta'); $('btnLokasi').href = CONFIG.mapsLink;
    function load() {
      if (peta.firstChild) return;
      var f = document.createElement('iframe');
      f.src = 'https://maps.google.com/maps?q=' + encodeURIComponent(CONFIG.mapsEmbedQuery) + '&hl=id&z=16&output=embed';
      f.loading = 'lazy'; f.title = 'Peta lokasi AULA KELUARGA'; f.referrerPolicy = 'no-referrer-when-downgrade';
      peta.appendChild(f);
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '400px 0px' });
      io.observe(peta);
    } else load();
  })();

  /* ---------- hitung mundur ---------- */
  var target = new Date(CONFIG.tanggalAcara).getTime(), last = {};
  function setNum(id, v) { if (last[id] === v) return; last[id] = v; $(id).textContent = v; }
  function tick() {
    var d = target - Date.now();
    if (!(d > 0)) { $('countdown').style.display = 'none'; $('countDone').style.display = 'block'; return false; }
    setNum('cHari', pad(Math.floor(d / 864e5))); d %= 864e5;
    setNum('cJam', pad(Math.floor(d / 36e5))); d %= 36e5;
    setNum('cMenit', pad(Math.floor(d / 6e4)));
    setNum('cDetik', pad(Math.floor((d % 6e4) / 1e3)));
    return true;
  }
  if (tick()) var tmr = setInterval(function () { if (!tick()) clearInterval(tmr); }, 1000);

  /* ---------- galeri ---------- */
  var list = CONFIG.galeri.map(function (x) { return typeof x === 'string' ? x : x.src; });
  (function () {
    var feat = $('feat'), imgs = [], idx = 0, timer = null;
    CONFIG.featured.forEach(function (src, i) {
      var im = document.createElement('img');
      im.src = src; im.alt = 'Ratna dan Nuryadi'; im.decoding = 'async'; if (i) im.loading = 'lazy';
      if (i === 0) im.className = 'on';
      im.addEventListener('click', function () { openLb(list.indexOf(src)); });
      feat.appendChild(im); imgs.push(im);
    });
    function go(n) { imgs[idx].classList.remove('on'); idx = (n + imgs.length) % imgs.length; imgs[idx].classList.add('on'); }
    function start() { if (!reduce && !timer) timer = setInterval(function () { go(idx + 1); }, 4500); }
    function stop() { clearInterval(timer); timer = null; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { en[0].isIntersecting ? start() : stop(); }, { threshold: 0.3 }).observe(feat);
    var tx = null;
    feat.addEventListener('touchstart', function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    feat.addEventListener('touchend', function (e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 36) { stop(); go(idx + (dx > 0 ? -1 : 1)); start(); } tx = null; }, { passive: true });

    var grid = $('galeriGrid');
    CONFIG.galeri.forEach(function (it, i) {
      var src = list[i], a = document.createElement('a');
      a.href = src; if (it.wide) a.className = 'wide';
      a.setAttribute('data-r', i % 2 ? 'r' : 'l'); a.style.setProperty('--d', (i % 2) * 0.12 + 's');
      var im = document.createElement('img'); im.src = src; im.alt = 'Foto Ratna dan Nuryadi ' + (i + 1); im.loading = 'lazy'; im.decoding = 'async';
      a.appendChild(im);
      a.addEventListener('click', function (e) { e.preventDefault(); openLb(i); });
      grid.appendChild(a);
    });
  })();

  /* ---------- lightbox ---------- */
  var lb = $('lb'), lbImg = $('lbImg'), cur = 0;
  function show(i) {
    cur = (i + list.length) % list.length;
    lbImg.classList.add('swap');
    setTimeout(function () { lbImg.src = list[cur]; (lbImg.decode ? lbImg.decode() : Promise.resolve()).catch(function () {}).then(function () { lbImg.classList.remove('swap'); }); }, 180);
  }
  function openLb(i) { lb.classList.add('on'); show(i < 0 ? 0 : i); }
  function closeLb() { lb.classList.remove('on'); }
  $('lbX').addEventListener('click', closeLb);
  $('lbP').addEventListener('click', function () { show(cur - 1); });
  $('lbN').addEventListener('click', function () { show(cur + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') closeLb(); if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1);
  });
  var lx = null;
  lb.addEventListener('touchstart', function (e) { lx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) { if (lx == null) return; var dx = e.changedTouches[0].clientX - lx; if (Math.abs(dx) > 40) show(cur + (dx > 0 ? -1 : 1)); lx = null; }, { passive: true });

  /* ---------- ucapan & RSVP ---------- */
  var KEY = 'ucapan-rn-jawa';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 120))); } catch (e) {} }
  function fmt(ts) { try { return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(ts)) + ' WIB'; } catch (e) { return ''; } }
  function render() {
    var box = $('ucapanList'), items = load();
    box.replaceChildren();
    if (!items.length) { var p = document.createElement('p'); p.className = 'uempty'; p.textContent = 'Belum ada ucapan. Jadilah yang pertama.'; box.appendChild(p); return; }
    items.forEach(function (it) {
      var art = document.createElement('article'); art.className = 'uitem';
      var h = document.createElement('header'), w = document.createElement('span');
      w.className = 'who'; w.textContent = it.nama || 'Tamu'; h.appendChild(w); art.appendChild(h);
      var p = document.createElement('p'); p.textContent = it.pesan || ''; art.appendChild(p);
      if (it.ts) { var t = document.createElement('time'); t.textContent = fmt(it.ts); art.appendChild(t); }
      box.appendChild(art);
    });
  }
  render();
  if (CONFIG.sheetEndpoint) {
    fetch(CONFIG.sheetEndpoint + '?action=ucapan').then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !Array.isArray(d.items)) return;
      var loc = load(), seen = {};
      loc.forEach(function (x) { seen[(x.nama || '') + '|' + (x.pesan || '')] = 1; });
      d.items.forEach(function (x) { if (!seen[(x.nama || '') + '|' + (x.pesan || '')]) loc.push({ nama: x.nama, pesan: x.pesan, ts: x.ts }); });
      loc.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }); save(loc); render();
    }).catch(function () {});
  }
  function post(payload) {
    if (!CONFIG.sheetEndpoint) return Promise.resolve(false);
    return fetch(CONFIG.sheetEndpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
      .then(function () { return true; }).catch(function () { return true; });
  }
  $('formUcapan').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, entry = { action: 'ucapan', nama: f.nama.value.trim().slice(0, 80), pesan: f.pesan.value.trim().slice(0, 500), ts: Date.now() };
    if (!entry.nama || !entry.pesan) return;
    var a = load(); a.unshift(entry); save(a); render(); post(entry);
    f.pesan.value = ''; $('formMsg').textContent = 'Matur nuwun, ucapan Anda sudah tercatat.';
    setTimeout(function () { $('formMsg').textContent = ''; }, 4500);
  });
  $('formRsvp').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, hadir = (f.querySelector('input[name=hadir]:checked') || {}).value;
    var entry = { action: 'rsvp', nama: f.nama.value.trim().slice(0, 80), hadir: hadir || '', jumlah: Math.max(1, Math.min(20, Number(f.jumlah.value) || 1)), sumber: namaTamu, ts: Date.now() };
    if (!entry.nama || !entry.hadir) return;
    post(entry);
    $('rsvpMsg').textContent = 'Matur nuwun, konfirmasi kehadiran Anda sudah kami terima.';
  });

  /* ---------- QR tiket ---------- */
  function qr() {
    if (typeof QRCode === 'undefined') return;
    QRCode.toCanvas($('tiketQr'), namaTamu, { width: 196, margin: 1, color: { dark: '#5E3B2C', light: '#FBEFE8' } }, function () {});
  }
  if (document.readyState === 'complete') qr(); else window.addEventListener('load', qr);
})();

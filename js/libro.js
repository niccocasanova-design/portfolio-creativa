// libro.js: FOMO Magazine. Chiusa si gira in 3D trascinandola; il pulsante la apre a tutto schermo
// e si sfoglia con frecce, tasti, clic sulle pagine, trascinando il foglio
// o scorrendo di lato con le dita (due sul touchpad, una sul telefono).
(function () {
  const PAGINE = 42;                    // per cambiare rivista: numero di pagine (pari) e cartella
  const CARTELLA = 'img/fomo-rivista/';
  const RAPPORTO = 1200 / 1697;
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  const limita = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- chiusa: si gira trascinando ---------- */
  const libro = document.querySelector('.libro'), corpo = libro.firstElementChild;
  const POSA = { x: 8, y: -32 };        // la posizione di partenza, dove torna da sola
  let giro = { x: POSA.x, y: POSA.y }, ritorno = 0, spinta = { x: 0, y: 0 }, mano = null, giri = 0;

  function misuraLibro() {
    const l = corpo.offsetWidth / 2, a = corpo.offsetHeight / 2;
    corpo.querySelector('.libro-dorso').style.transform = 'rotateY(-90deg) translateZ(' + l + 'px)';
    corpo.querySelector('.libro-destra').style.transform = 'rotateY(90deg) translateZ(' + l + 'px)';
    corpo.querySelector('.libro-sopra').style.transform = 'rotateX(90deg) translateZ(' + a + 'px)';
    corpo.querySelector('.libro-sotto').style.transform = 'rotateX(-90deg) translateZ(' + a + 'px)';
  }
  function gira(dx, dy) {
    giro.y += dx; giro.x = limita(giro.x + dy, -40, 40);
    libro.style.setProperty('--rx', giro.x + 'deg');
    libro.style.setProperty('--ry', giro.y + 'deg');
  }
  // quando non la si tocca più torna alla posizione di partenza, per la strada più corta
  function torna() {
    const da = { x: giro.x, y: giro.y }, t0 = performance.now();
    const x = POSA.x - da.x, y = ((POSA.y - da.y) % 360 + 540) % 360 - 180;
    const durata = calma.matches ? 0 : 700 + 4 * Math.abs(y);
    (function passo(t) {
      const k = durata ? limita((t - t0) / durata, 0, 1) : 1, q = k * k * (3 - 2 * k);
      gira(da.y + y * q - giro.y, da.x + x * q - giro.x);
      if (k < 1) giri = requestAnimationFrame(passo); else { giri = 0; giro.y = POSA.y; }
    })(t0);
  }
  function aspetta(ms) { clearTimeout(ritorno); ritorno = setTimeout(torna, ms); }
  function blocca() { clearTimeout(ritorno); cancelAnimationFrame(giri); giri = 0; }
  // lasciata andare, continua per inerzia e rallenta
  function inerzia() {
    if (Math.abs(spinta.x) + Math.abs(spinta.y) < .3) { giri = 0; aspetta(400); return; }
    spinta.x *= .95; spinta.y *= .9;
    gira(spinta.x, spinta.y);
    giri = requestAnimationFrame(inerzia);
  }
  libro.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || mano) return;
    blocca();
    mano = { id: e.pointerId, x: e.clientX, y: e.clientY };
    spinta = { x: 0, y: 0 };
    libro.setPointerCapture(e.pointerId);
    libro.classList.add('presa');
  });
  libro.addEventListener('pointermove', function (e) {
    if (!mano || e.pointerId !== mano.id) return;
    spinta = { x: (e.clientX - mano.x) * .5, y: (mano.y - e.clientY) * .3 };
    gira(spinta.x, spinta.y);
    mano.x = e.clientX; mano.y = e.clientY;
  });
  libro.addEventListener('lostpointercapture', function () {
    mano = null;
    libro.classList.remove('presa');
    if (calma.matches) aspetta(400); else giri = requestAnimationFrame(inerzia);
  });
  libro.addEventListener('keydown', function (e) {
    const passo = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
    if (!passo) return;
    e.preventDefault();
    blocca();
    gira(passo[0], passo[1]);
    aspetta(1500);
  });
  misuraLibro();
  new ResizeObserver(misuraLibro).observe(libro);

  /* ---------- aperta: il lettore ---------- */
  const lettore = document.getElementById('lettore');
  const scena = lettore.querySelector('.lettore-scena'), aperto = lettore.querySelector('.lettore-libro');
  const sinistra = aperto.querySelector('.sinistra'), destra = aperto.querySelector('.destra');
  const avanti = lettore.querySelector('.zoom-avanti'), indietro = lettore.querySelector('.zoom-indietro');
  const lente = lettore.querySelector('.lettore-lente'), conto = lettore.querySelector('.zoom-conto');
  const apriTasto = document.querySelector('.apri-libro');
  const STRISCE = 8, ULTIMA = PAGINE / 2;

  // coppia: 0 = copertina, 1 = pagine 2 e 3, ... ULTIMA = retro
  let coppia = 0, lato = 'dx', stretto = false, pl = 0, pa = 0, ingrandito = false;
  let vista = { x: 0, y: 0 }, foglio = null, ruota = null, moto = 0, attesa = 0;

  const file = function (n) { return CARTELLA + String(n).padStart(2, '0') + '.webp'; };
  const pronte = {};
  function prepara(da, a) {
    for (let n = Math.max(1, da); n <= Math.min(PAGINE, a); n++) if (!pronte[n]) { pronte[n] = new Image(); pronte[n].src = file(n); }
  }

  function misura() {
    const L = lettore.clientWidth, A = lettore.clientHeight;
    stretto = L < 768 || L < A;   // sullo schermo stretto si guarda una pagina alla volta
    pl = stretto ? Math.min(L - 32, (A - 170) * RAPPORTO) : Math.min((L - 208) / 2, (A - 120) * RAPPORTO);
    if (ingrandito) pl *= stretto ? 2.4 : 2;
    pa = pl / RAPPORTO;
    aperto.style.setProperty('--pl', pl + 'px');
    aperto.style.setProperty('--pa', pa + 'px');
    aperto.style.setProperty('--passo', pl / STRISCE + 'px');
  }

  // dove deve stare il libro perché si veda la pagina giusta al centro
  function centro(c, l) {
    if (c === 0) return -pl / 2;
    if (c === ULTIMA) return pl / 2;
    return stretto ? (l === 'dx' ? -pl / 2 : pl / 2) : 0;
  }
  function limiti(c) {
    const larga = (stretto || c === 0 || c === ULTIMA ? pl : pl * 2) + 32;
    return { x: Math.max(0, (larga - lettore.clientWidth) / 2), y: Math.max(0, (pa + 160 - lettore.clientHeight) / 2) };
  }
  function posa(x) {
    aperto.style.transform = 'translate3d(' + (x + (ingrandito ? vista.x : 0)) + 'px,' + ((ingrandito ? vista.y : -6)) + 'px,0)';
  }

  function pagina(parte, n) {
    parte.hidden = n < 1 || n > PAGINE;
    parte.classList.toggle('retro', n === PAGINE);   // il retro è nero su nero: un filo chiaro lo stacca
    if (parte.hidden) return;
    const img = parte.firstElementChild;
    if (img.getAttribute('src') !== file(n)) img.src = file(n);
    img.alt = 'Pagina ' + n + ' di FOMO Magazine';
  }
  function spessori(c) {
    aperto.style.setProperty('--fogli-sx', (c ? 1 + c / ULTIMA * 6 : 0) + 'px');
    aperto.style.setProperty('--fogli-dx', (c < ULTIMA ? 1 + (1 - c / ULTIMA) * 6 : 0) + 'px');
  }
  function ferma() {
    pagina(sinistra, coppia * 2);
    pagina(destra, coppia * 2 + 1);
    spessori(coppia);
    posa(centro(coppia, lato));
    prepara(coppia * 2 - 2, coppia * 2 + 5);
    indietro.disabled = coppia === 0;
    avanti.disabled = coppia === ULTIMA;
    const s = coppia * 2;
    conto.textContent = coppia === 0 ? 'Copertina' : coppia === ULTIMA ? 'Retro'
      : stretto ? 'Pagina ' + (lato === 'dx' ? s + 1 : s) + ' di ' + PAGINE : 'Pagine ' + s + ' e ' + (s + 1) + ' di ' + PAGINE;
  }

  /* il foglio che si volta */
  function creaFoglio(verso) {
    const c = verso > 0 ? coppia : coppia - 1;       // la coppia a sinistra del foglio
    const strisce = [];
    let dove = aperto;
    for (let i = 0; i < STRISCE; i++) {
      const s = document.createElement('div'), davanti = document.createElement('b'), dietro = document.createElement('b');
      s.className = i ? 'striscia' : 'striscia prima';
      davanti.style.backgroundImage = 'url(' + file(c * 2 + 1) + ')';
      davanti.style.backgroundPositionX = -i * pl / STRISCE + 'px';
      dietro.style.backgroundImage = 'url(' + file(c * 2 + 2) + ')';
      dietro.style.backgroundPositionX = -(STRISCE - 1 - i) * pl / STRISCE + 'px';
      s.append(davanti, dietro);
      dove.append(s);
      strisce.push(s);
      dove = s;
    }
    // sotto il foglio si vedono già le pagine che scoprirà
    pagina(sinistra, c * 2);
    pagina(destra, c * 2 + 3);
    const arrivoLato = verso > 0 ? 'sx' : 'dx';
    return { strisce: strisce, verso: verso, c: c, p: verso > 0 ? 0 : 1, da: centro(coppia, lato), a: centro(coppia + verso, arrivoLato), lato: arrivoLato };
  }
  // p: 0 = foglio a destra, 1 = foglio a sinistra
  function piega(p) {
    const arco = Math.sin(Math.PI * p), curva = 34 * arco;
    foglio.p = p;
    foglio.strisce.forEach(function (s, i) {
      const g = i ? -2 * curva / (STRISCE - 1) : -180 * p + curva;
      s.style.transform = (i ? '' : 'translateZ(.6px) ') + 'rotateY(' + g + 'deg)';
    });
    foglio.strisce[0].style.setProperty('--buio', .26 * arco);
    aperto.style.setProperty('--ombra-dx', p < .5 ? .3 * arco : .12 * arco);
    aperto.style.setProperty('--ombra-sx', p > .5 ? .3 * arco : .12 * arco);
    const q = foglio.verso > 0 ? p : 1 - p;
    posa(foglio.da + (foglio.a - foglio.da) * q);
  }
  function posaFoglio(voltato) {
    ruota = null;
    cancelAnimationFrame(moto); moto = 0;
    if (voltato) { coppia += foglio.verso; lato = foglio.lato; }
    const via = foglio.strisce[0];
    foglio = null;
    aperto.style.setProperty('--ombra-dx', 0);
    aperto.style.setProperty('--ombra-sx', 0);
    ferma();
    // si toglie il foglio solo quando la pagina sotto è disegnata, così non lampeggia
    const img = [sinistra, destra].filter(function (x) { return !x.hidden; }).map(function (x) { return x.firstElementChild.decode().catch(function () {}); });
    Promise.race([Promise.all(img), new Promise(function (r) { setTimeout(r, 400); })]).then(function () { via.remove(); });
  }
  function completa(voltato) {
    ruota = null;
    const f = foglio, fine = voltato === (f.verso > 0) ? 1 : 0, inizio = f.p;
    f.voltato = voltato;
    const durata = calma.matches ? 0 : 250 + 650 * Math.abs(fine - inizio);
    const t0 = performance.now();
    cancelAnimationFrame(moto);
    (function passo(t) {
      const k = durata ? limita((t - t0) / durata, 0, 1) : 1;
      piega(inizio + (fine - inizio) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)));
      if (k < 1) moto = requestAnimationFrame(passo); else posaFoglio(voltato);
    })(t0);
  }

  // sullo schermo stretto prima si passa all'altra pagina, poi si volta il foglio
  function soloSposta(verso) {
    return stretto && coppia > 0 && coppia < ULTIMA && (verso > 0 ? lato === 'sx' : lato === 'dx');
  }
  function possibile(verso) { return verso > 0 ? coppia < ULTIMA : coppia > 0; }
  function sposta(da) {
    const a = centro(coppia, lato), t0 = performance.now();
    cancelAnimationFrame(moto);
    (function passo(t) {
      const k = calma.matches ? 1 : limita((t - t0) / 350, 0, 1);
      posa(da + (a - da) * (1 - Math.pow(1 - k, 3)));
      moto = k < 1 ? requestAnimationFrame(passo) : 0;
    })(t0);
  }
  function vai(verso) {
    clearTimeout(attesa);
    if (foglio) posaFoglio(foglio.voltato !== false);   // clic veloci: si chiude il foglio in corso e si riparte
    if (!possibile(verso)) return;
    if (ingrandito) vista = { x: 0, y: limiti(coppia).y };
    if (soloSposta(verso)) {
      const da = centro(coppia, lato);
      lato = verso > 0 ? 'dx' : 'sx';
      ferma(); sposta(da);
      return;
    }
    foglio = creaFoglio(verso);
    completa(true);
  }

  /* trascinare, toccare */
  let dito = null;
  scena.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || dito) return;
    clearTimeout(attesa);
    if (foglio) posaFoglio(foglio.voltato !== false);
    dito = { id: e.pointerId, x: e.clientX, y: e.clientY, vx: vista.x, vy: vista.y, t: performance.now(), verso: 0, mosso: false };
    scena.setPointerCapture(e.pointerId);
  });
  scena.addEventListener('pointermove', function (e) {
    if (!dito || e.pointerId !== dito.id) return;
    const dx = e.clientX - dito.x, dy = e.clientY - dito.y;
    if (Math.hypot(dx, dy) > 8) dito.mosso = true;
    if (ingrandito) {
      const m = limiti(coppia);
      vista = { x: limita(dito.vx + dx, -m.x, m.x), y: limita(dito.vy + dy, -m.y, m.y) };
      posa(centro(coppia, lato));
      return;
    }
    if (!dito.mosso) return;
    if (!dito.verso) dito.verso = dx < 0 ? 1 : -1;
    if (!possibile(dito.verso)) return;
    if (soloSposta(dito.verso)) { posa(centro(coppia, lato) + dx); return; }
    if (!foglio) foglio = creaFoglio(dito.verso);
    const q = limita(-dx * dito.verso / (pl * (stretto ? 1 : 1.7)), 0, 1);
    piega(dito.verso > 0 ? q : 1 - q);
  });
  function lascia(e) {
    if (!dito || e.pointerId !== dito.id) return;
    const d = dito, dx = e.clientX - d.x, veloce = performance.now() - d.t < 300 && Math.abs(dx) > 30;
    dito = null;
    if (ingrandito) {
      // con la lente si volta pagina solo se si era già al bordo e si continua a tirare
      const m = limiti(coppia).x, verso = dx < 0 ? 1 : -1;
      if (e.type === 'pointerup' && Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(e.clientY - d.y) && -d.vx * verso >= m - 2) vai(verso);
      return;
    }
    if (foglio) {
      const q = foglio.verso > 0 ? foglio.p : 1 - foglio.p;
      completa(e.type !== 'pointercancel' && (q > .2 || veloce));
    } else if (d.mosso) {
      if (!d.verso || !possibile(d.verso) || !soloSposta(d.verso)) return;
      const da = centro(coppia, lato) + dx;
      if (Math.abs(dx) > 50 || veloce) lato = d.verso > 0 ? 'dx' : 'sx';
      ferma(); sposta(da);
    } else if (e.type === 'pointerup') {
      // un clic: sulla pagina si sfoglia, fuori si chiude
      const r = aperto.getBoundingClientRect(), da = coppia ? r.left - pl : r.left, a = coppia < ULTIMA ? r.left + pl : r.left;
      if (Math.abs(e.clientY - r.top) > pa / 2 || (!stretto && (e.clientX < da || e.clientX > a))) { chiudi(); return; }
      vai(e.clientX > (stretto || !coppia || coppia === ULTIMA ? lettore.clientWidth / 2 : r.left) || !coppia ? 1 : -1);
    }
  }
  scena.addEventListener('pointerup', lascia);
  scena.addEventListener('pointercancel', lascia);

  /* touchpad: due dita verso sinistra vanno avanti, verso destra tornano indietro.
     Il foglio segue le dita; oltre SCATTO si volta. Un gesto volta una pagina sola: l'inerzia che resta si ignora */
  const SCATTO = 100;
  let fermo = false, daQuando = 0, forza = 0, quiete = 0;
  function scatta(verso) {
    fermo = true; daQuando = performance.now();
    if (foglio && ruota) completa(true); else { ruota = null; vai(verso); }
  }
  lettore.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;                 // pizzico: resta lo zoom del browser
    e.preventDefault();                    // niente "pagina indietro" del browser
    const u = e.deltaMode ? 16 : 1, dx = e.deltaX * u, dy = e.deltaY * u;
    if (dito) return;
    if (ingrandito) {
      const m = limiti(coppia);
      vista = { x: limita(vista.x - dx, -m.x, m.x), y: limita(vista.y - dy, -m.y, m.y) };
      posa(centro(coppia, lato));
      return;
    }
    clearTimeout(quiete);
    quiete = setTimeout(function () {
      fermo = false; forza = 0;
      if (foglio && ruota) completa(false);   // gesto troppo corto: il foglio torna giù
      ruota = null;
    }, 160);
    // mentre l'inerzia cala, una spinta che cresce di colpo è un gesto nuovo
    if (fermo && performance.now() - daQuando > 350 && Math.abs(dx) > forza * 1.6 + 6) fermo = false;
    forza = Math.abs(dx);
    if (fermo || (!ruota && Math.abs(dx) <= Math.abs(dy))) return;
    if (!ruota) {
      clearTimeout(attesa);
      if (foglio) posaFoglio(foglio.voltato !== false);
      ruota = { somma: 0, verso: dx > 0 ? 1 : -1 };
    }
    ruota.somma += dx * ruota.verso;
    const verso = ruota.verso;
    if (!possibile(verso)) return;
    if (!soloSposta(verso)) {
      if (!foglio) foglio = creaFoglio(verso);
      const q = limita(ruota.somma / 600, 0, 1);
      piega(verso > 0 ? q : 1 - q);
    }
    if (ruota.somma >= SCATTO) scatta(verso);
  }, { passive: false });

  function ingrandisci(si) {
    if (foglio) posaFoglio(foglio.voltato !== false);
    ingrandito = si;
    lente.setAttribute('aria-pressed', si);
    lente.setAttribute('aria-label', si ? 'Rimpicciolisci la pagina' : 'Ingrandisci la pagina');
    scena.classList.toggle('lente', si);
    misura();
    vista = { x: 0, y: si ? limiti(coppia).y : 0 };   // si parte dall'alto della pagina
    ferma();
  }

  /* apri e chiudi */
  function apri() {
    if (lettore.open) return;
    lettore.showModal();
    coppia = 0; lato = 'dx';
    ingrandisci(false);
    prepara(1, 7);
    if (calma.matches) return;
    // parte da dove sta la rivista nella pagina, poi si apre da sola
    const r = corpo.getBoundingClientRect(), L = lettore.clientWidth, A = lettore.clientHeight;
    lettore.animate({ backgroundColor: ['rgba(0,0,0,0)', 'rgb(0,0,0)'] }, { duration: 400 });
    scena.animate({ transform: ['translate(' + (r.left + r.width / 2 - L / 2) + 'px,' + (r.top + r.height / 2 - A / 2) + 'px) scale(' + corpo.offsetHeight / pa + ')', 'none'] }, { duration: 650, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    attesa = setTimeout(function () { vai(1); }, 750);
  }
  function chiudi() {
    clearTimeout(attesa);
    if (!lettore.open) return;
    if (calma.matches) { lettore.close(); return; }
    lettore.animate({ opacity: [1, 0] }, { duration: 220, easing: 'ease-in' }).onfinish = function () { lettore.close(); };
  }
  lettore.addEventListener('close', function () {
    clearTimeout(attesa);
    if (foglio) posaFoglio(false);
    apriTasto.focus({ preventScroll: true });
  });
  lettore.addEventListener('cancel', function (e) { e.preventDefault(); chiudi(); });
  lettore.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') vai(1);
    if (e.key === 'ArrowLeft') vai(-1);
  });
  apriTasto.addEventListener('click', apri);
  avanti.addEventListener('click', function () { vai(1); });
  indietro.addEventListener('click', function () { vai(-1); });
  lente.addEventListener('click', function () { ingrandisci(!ingrandito); });
  lettore.querySelector('.zoom-chiudi').addEventListener('click', chiudi);
  window.addEventListener('resize', function () { if (lettore.open) ingrandisci(ingrandito); });
})();

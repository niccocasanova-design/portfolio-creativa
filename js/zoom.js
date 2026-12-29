// zoom.js: clic su un'immagine dei progetti per ingrandirla, come nella versione classica.
// Si trascina per inclinarla in 3D; frecce (o tasti ← →) per sfogliare lo stesso progetto; X, Esc o clic fuori per chiudere.
(function () {
  const zoom = document.getElementById('zoom');
  const scena = zoom.querySelector('.zoom-scena');
  const grande = scena.querySelector('img');
  const conto = zoom.querySelector('.zoom-conto');
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  const INCLINAZIONE_MASSIMA = 60;   // gradi

  let gruppo = [], indice = 0, titolo = '';   // le immagini dello stesso progetto
  let miniatura = null, chiusura = false, richiesta = 0;
  let presa = null, fotogramma = 0;
  let arrivo = { x: 0, y: 0 }, attuale = { x: 0, y: 0 };   // inclinazione da raggiungere e di adesso

  /* ---------- apri, sfoglia, chiudi ---------- */

  function mostra(immagine) {
    miniatura = immagine;
    indice = gruppo.indexOf(immagine);
    grande.src = immagine.currentSrc || immagine.src;
    grande.alt = immagine.alt;
    // data-grande: la versione più definita, caricata solo quando si ingrandisce
    if (immagine.dataset.grande) {
      const definita = new Image();
      definita.src = immagine.dataset.grande;
      definita.decode().then(function () { if (miniatura === immagine) grande.src = definita.src; }).catch(function () {});
    }
    grande.style.setProperty('--l', immagine.naturalWidth);
    grande.style.setProperty('--a', immagine.naturalHeight);
    grande.style.setProperty('--max', immagine.naturalWidth * 1.6 + 'px');   // oltre si sgrana
    grande.classList.toggle('su-chiaro', Boolean(immagine.closest('.riquadro')));
    conto.textContent = titolo + ', ' + (indice + 1) + ' di ' + gruppo.length;
    raddrizza();
  }

  // la posizione della miniatura vista dall'immagine grande: da qui parte e qui torna lo zoom
  function dallaMiniatura() {
    const da = miniatura.getBoundingClientRect(), a = scena.getBoundingClientRect();
    const x = da.left + da.width / 2 - (a.left + a.width / 2);
    const y = da.top + da.height / 2 - (a.top + a.height / 2);
    return 'translate(' + x + 'px, ' + y + 'px) scale(' + da.width / a.width + ')';
  }

  function apri(immagine) {
    if (zoom.open || !immagine.naturalWidth) return;
    const progetto = immagine.closest('.prodotto');
    gruppo = [...progetto.querySelectorAll('.griglia img')];
    titolo = progetto.querySelector('.titolo').textContent;
    gruppo.forEach(function (altra) { altra.loading = 'eager'; });   // così le frecce non aspettano
    chiusura = false;
    mostra(immagine);
    zoom.showModal();
    if (calma.matches) return;
    zoom.animate({ opacity: [0, 1] }, { duration: 250, easing: 'ease-out' });
    scena.animate({ transform: [dallaMiniatura(), 'none'] }, { duration: 500, easing: 'cubic-bezier(.2, .7, .2, 1)' });
  }

  // verso: 1 avanti, -1 indietro. Dopo l'ultima si ricomincia
  function sfoglia(verso) {
    if (chiusura || gruppo.length < 2) return;
    indice = (indice + verso + gruppo.length) % gruppo.length;
    const prossima = gruppo[indice], questa = ++richiesta;
    prossima.decode().catch(function () {}).then(function () {
      if (questa !== richiesta || chiusura || !zoom.open || !prossima.naturalWidth) return;
      mostra(prossima);
      if (calma.matches) return;
      scena.animate({ opacity: [0, 1], transform: ['translateX(' + verso * 80 + 'px)', 'none'] }, { duration: 350, easing: 'cubic-bezier(.2, .7, .2, 1)' });
    });
  }

  function chiudi() {
    if (chiusura || !zoom.open) return;
    // se si è sfogliato fino a un'immagine fuori schermo, la pagina la raggiunge
    const r = miniatura.getBoundingClientRect();
    const fuori = r.bottom < 72 || r.top > window.innerHeight;
    if (fuori || r.left < 0 || r.right > window.innerWidth) miniatura.scrollIntoView({ block: fuori ? 'center' : 'nearest', inline: 'center', behavior: 'instant' });
    if (calma.matches) { zoom.close(); return; }
    chiusura = true;
    presa = null;
    arrivo = { x: 0, y: 0 };
    muovi();
    scena.animate({ transform: ['none', dallaMiniatura()] }, { duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    zoom.animate({ opacity: [1, 0] }, { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = function () { zoom.close(); };
  }

  // a zoom chiuso si toglie quello che le animazioni hanno lasciato
  zoom.addEventListener('close', function () {
    zoom.getAnimations().concat(scena.getAnimations()).forEach(function (a) { a.cancel(); });
    chiusura = false;
    raddrizza();
    miniatura.focus({ preventScroll: true });
  });
  zoom.addEventListener('cancel', function (e) { e.preventDefault(); chiudi(); });   // tasto Esc
  zoom.addEventListener('click', function (e) { if (e.target === zoom) chiudi(); });
  zoom.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') sfoglia(1);
    if (e.key === 'ArrowLeft') sfoglia(-1);
  });
  zoom.querySelector('.zoom-chiudi').addEventListener('click', chiudi);
  zoom.querySelector('.zoom-avanti').addEventListener('click', function () { sfoglia(1); });
  zoom.querySelector('.zoom-indietro').addEventListener('click', function () { sfoglia(-1); });

  /* ---------- inclinazione 3D ---------- */

  function raddrizza() {
    cancelAnimationFrame(fotogramma);
    fotogramma = 0;
    presa = null;
    grande.classList.remove('presa');
    arrivo = { x: 0, y: 0 };
    attuale = { x: 0, y: 0 };
    grande.style.transform = '';
    grande.style.filter = '';
  }

  // a ogni fotogramma ci si avvicina un po' all'arrivo: è questo che dà peso al movimento
  function muovi() {
    if (fotogramma) return;
    fotogramma = requestAnimationFrame(function () {
      fotogramma = 0;
      const passo = calma.matches ? 1 : .14;
      attuale.x += (arrivo.x - attuale.x) * passo;
      attuale.y += (arrivo.y - attuale.y) * passo;
      const fermo = Math.abs(arrivo.x - attuale.x) + Math.abs(arrivo.y - attuale.y) < .05;
      if (fermo) attuale = { x: arrivo.x, y: arrivo.y };
      // più è inclinata, meno luce prende
      grande.style.transform = 'rotateX(' + attuale.x + 'deg) rotateY(' + attuale.y + 'deg)';
      grande.style.filter = 'brightness(' + (1 - Math.hypot(attuale.x, attuale.y) / 250) + ')';
      if (!fermo) muovi();
    });
  }

  // vicino al limite l'immagine fa sempre più resistenza
  function gradi(distanza) { return INCLINAZIONE_MASSIMA * Math.tanh(distanza / 320); }

  grande.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || presa || chiusura) return;
    e.preventDefault();
    presa = { id: e.pointerId, x: e.clientX, y: e.clientY };
    grande.setPointerCapture(e.pointerId);
    grande.classList.add('presa');
  });
  grande.addEventListener('pointermove', function (e) {
    if (!presa || e.pointerId !== presa.id) return;
    arrivo = { x: gradi(presa.y - e.clientY), y: gradi(e.clientX - presa.x) };
    muovi();
  });
  // quando si lascia, l'immagine torna dritta
  grande.addEventListener('lostpointercapture', function () {
    presa = null;
    grande.classList.remove('presa');
    arrivo = { x: 0, y: 0 };
    muovi();
  });

  /* ---------- tutte le immagini dentro un .prodotto, anche quelle aggiunte in futuro ---------- */
  document.querySelectorAll('.prodotto .griglia img').forEach(function (immagine) {
    immagine.tabIndex = 0;
    immagine.setAttribute('role', 'button');
    immagine.setAttribute('aria-label', 'Ingrandisci: ' + immagine.alt);
    immagine.addEventListener('click', function () { apri(immagine); });
    immagine.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      apri(immagine);
    });
  });
})();

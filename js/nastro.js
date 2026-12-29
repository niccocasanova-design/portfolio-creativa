// nastro.js: le file di immagini che scorrono di lato (.nastro).
// Con le dita e il touchpad scorrono da sole; qui ci sono le frecce e il trascinamento con il mouse.
(function () {
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.nastro').forEach(function (nastro) {
    const fila = nastro.querySelector('.nastro-fila');
    const [indietro, avanti] = nastro.querySelectorAll('.nastro-tasto');
    let mano = null, mosso = false, attesa = 0;

    const passo = function () { return fila.children[1].offsetLeft - fila.children[0].offsetLeft; };
    const massimo = function () { return fila.scrollWidth - fila.clientWidth; };
    function aggiorna() {
      indietro.disabled = fila.scrollLeft < 4;
      avanti.disabled = fila.scrollLeft > massimo() - 4;
    }
    // va all'immagine più vicina al punto chiesto
    function vai(x) {
      const meta = Math.min(massimo(), Math.max(0, Math.round(x / passo()) * passo()));
      fila.scrollTo({ left: meta, behavior: calma.matches ? 'instant' : 'smooth' });
    }
    // le frecce spostano di quante immagini intere si vedono, meno una
    function scorri(verso) {
      const quante = Math.max(1, Math.floor(fila.clientWidth / passo()) - 1);
      vai(fila.scrollLeft + verso * quante * passo());
    }
    indietro.addEventListener('click', function () { scorri(-1); });
    avanti.addEventListener('click', function () { scorri(1); });
    fila.addEventListener('scroll', aggiorna, { passive: true });
    // l'aggancio tiene conto del margine laterale, così la prima immagine resta allineata ai testi
    function margine() { fila.style.scrollPaddingInline = getComputedStyle(fila).paddingLeft; aggiorna(); }
    new ResizeObserver(margine).observe(fila);

    /* trascinare con il mouse */
    fila.addEventListener('dragstart', function (e) { e.preventDefault(); });
    fila.addEventListener('pointerdown', function (e) {
      mosso = false;
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      clearTimeout(attesa);
      mano = { x: e.clientX, da: fila.scrollLeft, ultimo: e.clientX, quando: e.timeStamp, spinta: 0 };
    });
    window.addEventListener('pointermove', function (e) {
      if (!mano) return;
      if (!mosso && Math.abs(e.clientX - mano.x) < 6) return;
      mosso = true;
      fila.classList.add('presa');
      const tempo = Math.max(1, e.timeStamp - mano.quando);
      mano.spinta = mano.spinta * .6 + (mano.ultimo - e.clientX) / tempo * .4;
      mano.ultimo = e.clientX; mano.quando = e.timeStamp;
      fila.scrollLeft = mano.da + mano.x - e.clientX;
    });
    function lascia(e) {
      if (!mano) return;
      const spinta = e.timeStamp - mano.quando < 80 ? mano.spinta : 0;
      mano = null;
      if (!mosso) return;
      vai(fila.scrollLeft + spinta * 260);
      attesa = setTimeout(function () { fila.classList.remove('presa'); }, 700);   // poi riprende l'aggancio
    }
    window.addEventListener('pointerup', lascia);
    window.addEventListener('pointercancel', lascia);
    // dopo un trascinamento il clic non deve aprire l'immagine
    fila.addEventListener('click', function (e) {
      if (mosso && e.detail) { e.stopPropagation(); e.preventDefault(); }
      mosso = false;
    }, true);
    margine();
    fila.scrollLeft = 0;
  });
})();

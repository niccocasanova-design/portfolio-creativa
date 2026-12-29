// leporello.js: il libretto a fisarmonica in 3D. Scorrendo di lato fa sempre lo stesso giro:
// chiuso sulla copertina, si apre, passa tutti i pannelli, si richiude sul retro, ruota e torna alla copertina.
(function () {
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palco = document.querySelector('.leporello');
  const pannelli = [...palco.querySelectorAll('.pannello')];
  const [indietro, avanti] = document.querySelectorAll('.leporello-testa .nastro-tasto');
  const N = pannelli.length;
  const RAD = Math.PI / 180;
  const PIEGA = 36;        // gradi di ogni pannello quando è aperto
  const CHIUSO = 89.5;     // quasi 90: quel mezzo grado dà lo spessore al libretto chiuso
  const MARGINE = 1.3;     // da aperto si parte e si finisce un po' dentro la striscia

  // le fasi del giro, misurate in pannelli
  const APRE = 1.6, PASSA = N - 1 - 2 * MARGINE, CHIUDE = 1.6, RUOTA = 1.6;
  const A = APRE, B = A + PASSA, C = B + CHIUDE, GIRO = C + RUOTA;
  // dove si fermano le frecce
  const FERMATE = [0, 1, 2, 3, 4].map(function (k) { return A + PASSA * k / 4; }).concat(C, GIRO);

  let largo = 0, meta = 0, ora = 0, moto = 0, quiete = 0, mano = null;

  const limita = function (v) { return Math.min(1, Math.max(0, v)); };
  const morbido = function (t) { return t * t * (3 - 2 * t); };
  const resto = function (p) { return ((p % GIRO) + GIRO) % GIRO; };

  function disegna() {
    const p = resto(ora);
    const apre = morbido(limita(p / APRE)), chiude = morbido(limita((p - B) / CHIUDE)), ruota = morbido(limita((p - C) / RUOTA));
    // quanto è chiuso, quanto è girato tutto il libretto, quale pannello sta al centro
    const piega = PIEGA + (CHIUSO - PIEGA) * (1 - apre + chiude);
    const giro = 90 * (1 - apre) - 90 * chiude - 180 * ruota;
    const fuoco = MARGINE * apre + Math.min(PASSA, Math.max(0, p - A)) + MARGINE * chiude;

    const nodi = [{ x: 0, z: 0 }], angoli = [];
    for (let i = 0; i < N; i++) {
      const a = giro + (i % 2 ? piega : -piega), n = nodi[i];
      angoli.push(a);
      nodi.push({ x: n.x + largo * Math.cos(a * RAD), z: n.z - largo * Math.sin(a * RAD) });
    }
    const centri = angoli.map(function (_, i) { return { x: (nodi[i].x + nodi[i + 1].x) / 2, z: (nodi[i].z + nodi[i + 1].z) / 2 }; });
    // la camera segue il pannello al centro; mentre il libretto ruota passa dall'ultimo al primo
    const k = Math.min(N - 2, Math.floor(fuoco)), f = fuoco - k;
    const da = ruota ? centri[N - 1] : centri[k], a = ruota ? centri[0] : centri[k + 1], q = ruota || f;
    const cx = da.x + (a.x - da.x) * q, cz = da.z + (a.z - da.z) * q;

    pannelli.forEach(function (pannello, i) {
      const a = angoli[i] * RAD;
      pannello.style.transform = 'translate3d(' + (nodi[i].x - cx).toFixed(2) + 'px,0,' + (nodi[i].z - cz).toFixed(2) + 'px) rotateY(' + angoli[i].toFixed(3) + 'deg)';
      // la luce arriva da sinistra: i pannelli girati dall'altra parte sono più scuri
      const luce = Math.sin(a) * -.5 + Math.cos(a) * .866;
      pannello.style.setProperty('--buio', (.5 * limita(.95 - luce)).toFixed(3));
    });
  }

  function passo() {
    const d = meta - ora;
    ora = calma.matches || Math.abs(d) < .0008 ? meta : ora + d * .14;
    disegna();
    if (ora !== meta) { moto = requestAnimationFrame(passo); return; }
    moto = 0;
    if (!mano) { ora = meta = resto(meta); }   // i giri interi non servono più
  }
  function vai(p) { meta = p; if (!moto) moto = requestAnimationFrame(passo); }

  // se ci si ferma a metà di un'apertura, di una chiusura o di una rotazione, la si completa
  function assesta() {
    const p = resto(meta), base = meta - p;
    if (p > 0 && p < A) vai(base + (p < A * .4 ? 0 : A));
    else if (p > B && p < C) vai(base + (p < B + CHIUDE * .4 ? B : C));
    else if (p > C) vai(base + (p < C + RUOTA * .4 ? C : GIRO));
  }
  function aspetta(ms) { clearTimeout(quiete); quiete = setTimeout(assesta, ms); }

  // una freccia: alla fermata successiva o precedente
  function salta(verso) {
    clearTimeout(quiete);
    const p = resto(meta), base = meta - p;
    if (verso > 0) vai(base + FERMATE.find(function (f) { return f > p + .05; }));
    else vai(base + (p < .05 ? C - GIRO : [0].concat(FERMATE).filter(function (f) { return f < p - .05; }).pop()));
  }
  avanti.addEventListener('click', function () { salta(1); });
  indietro.addEventListener('click', function () { salta(-1); });
  palco.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    salta(e.key === 'ArrowRight' ? 1 : -1);
  });

  const unita = function () { return largo * Math.cos(PIEGA * RAD); };   // pixel che valgono un pannello

  // touchpad: solo lo scorrimento di lato, quello verticale resta alla pagina
  palco.addEventListener('wheel', function (e) {
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (e.ctrlKey || Math.abs(dx) <= Math.abs(e.shiftKey ? 0 : e.deltaY)) return;
    e.preventDefault();
    vai(meta + dx * (e.deltaMode ? 16 : 1) / unita());
    aspetta(180);
  }, { passive: false });

  // dito e mouse
  palco.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || mano) return;
    clearTimeout(quiete);
    mano = { id: e.pointerId, x: e.clientX, quando: e.timeStamp, spinta: 0 };
    palco.setPointerCapture(e.pointerId);
    palco.classList.add('presa');
  });
  palco.addEventListener('pointermove', function (e) {
    if (!mano || e.pointerId !== mano.id) return;
    const d = (mano.x - e.clientX) / unita(), tempo = Math.max(1, e.timeStamp - mano.quando);
    mano.spinta = mano.spinta * .6 + d / tempo * .4;
    mano.x = e.clientX; mano.quando = e.timeStamp;
    vai(meta + d);
  });
  palco.addEventListener('lostpointercapture', function (e) {
    if (!mano) return;
    const spinta = e.timeStamp - mano.quando < 80 ? mano.spinta : 0;
    mano = null;
    palco.classList.remove('presa');
    vai(meta + Math.max(-2.5, Math.min(2.5, spinta * 320)));
    aspetta(120);
  });

  function misura() { largo = pannelli[0].offsetWidth; disegna(); }
  new ResizeObserver(misura).observe(palco);
  misura();
})();

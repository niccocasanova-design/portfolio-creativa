// sagoma.js: la silhouette in controluce. Scorrendo gira su se stessa e la camera si allontana.
// Ogni riga della figura è trattata come un'ellisse: a 0° si vede la foto del busto,
// a 270° la figura intera; in mezzo le ellissi ruotano davvero, non c'è dissolvenza.
(function () {
  const scena = document.querySelector('.scena');
  const tela = document.querySelector('.figura');
  const arrivo = document.querySelector('#chi-sono');
  const ctx = tela.getContext('2d');
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  const GIRO = -Math.PI * 1.5;
  const MEZZA = .5; // gli aloni si calcolano a metà risoluzione: sono sfocati, non si nota
  const nuova = function () { return document.createElement('canvas'); };
  const forma = nuova(), intorno = nuova(), dentro = nuova(), fuori = nuova();
  const vignetta = document.querySelector('.vignetta');
  let largo, alto, fine, attuale = null, inMoto = false;

  function misura() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    largo = tela.clientWidth; alto = tela.clientHeight;
    tela.width = Math.round(largo * dpr); tela.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    [forma, intorno, dentro, fuori, vignetta].forEach(function (c) { c.width = Math.round(largo * MEZZA); c.height = Math.round(alto * MEZZA); });
    // la posa finale arriva quando il titolo della sezione entra nello schermo
    fine = arrivo.getBoundingClientRect().top - scena.getBoundingClientRect().top - alto * .8;
  }

  function meta() {
    const p = -scena.getBoundingClientRect().top / fine;
    const q = Math.min(1, Math.max(0, p));
    return calma.matches ? Math.round(q) : q;
  }

  const misto = function (a, b, t) { return a + (b - a) * t; };

  function disegna(p) {
    const t = p * p * (3 - 2 * p);
    const angolo = GIRO * t, cos = Math.cos(angolo), sin = Math.sin(angolo);
    const desktop = largo >= 992;

    // camera: dal primo piano alla figura intera
    const vicino = desktop ? alto * .82 / SAGOMA.busto_a : Math.min(alto * .8 / SAGOMA.busto_a, largo * 1.4 / 780);
    const lontano = alto * (desktop ? .84 : .78) / SAGOMA.altezza;
    const scala = vicino * Math.pow(lontano / vicino, t);
    // sugli schermi larghi la figura resta fra i testi, senza coprire l'elenco
    const x = desktop ? misto(largo * .475, largo * .5 + Math.min(largo, 1440) * .125, t) : largo * .5;
    const y = alto * misto(desktop ? .15 : .19, desktop ? .125 : .15, t);
    // da vicino il grandangolo allarga le spalle: allontanandosi si stringono
    const lente = misto(1, .8, Math.min(1, t * 2));

    ctx.clearRect(0, 0, largo, alto);
    ctx.fillStyle = '#000';
    SAGOMA.parti.forEach(function (parte) {
      const v = parte.v, n = v.length / 4, destra = [];
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const k = i * 4;
        const centro = v[k] * lente * cos + v[k + 2] * sin;
        const mezza = Math.hypot(v[k + 1] * lente * cos, v[k + 3] * sin);
        const riga = y + (parte.y + i * parte.passo) * scala;
        ctx.lineTo(x + (centro - mezza) * scala / 10, riga);
        destra.push(x + (centro + mezza) * scala / 10, riga);
      }
      for (let i = destra.length - 2; i >= 0; i -= 2) ctx.lineTo(destra[i], destra[i + 1]);
      ctx.fill();
    });
    avvolgi(x, Math.min(y + 560 * scala, alto * .5));
  }

  // aggiunge a una tela la versione bianca e sfocata di un'altra (ne tiene solo l'ombra)
  function sfoca(su, da, raggio, forza) {
    const c = su.getContext('2d');
    c.save();
    c.globalAlpha = forza;
    c.shadowColor = '#fff';
    c.shadowBlur = raggio * 2 * MEZZA;
    c.shadowOffsetX = su.width * 2;
    c.drawImage(da, -su.width * 2, 0);
    c.restore();
  }

  // controluce: la luce mangia i bordi della sagoma, le fa un alone attorno
  // e cala verso i bordi dello schermo. (lx, ly) è il centro della luce, dietro il busto
  function avvolgi(lx, ly) {
    const l = forma.width, h = forma.height, u = Math.min(alto, 1000) / 900;
    const f = forma.getContext('2d'), n = intorno.getContext('2d'), v = vignetta.getContext('2d');
    [forma, dentro, fuori, vignetta].forEach(function (c) { c.getContext('2d').clearRect(0, 0, l, h); });
    f.drawImage(tela, 0, 0, l, h);
    n.globalCompositeOperation = 'source-over';
    n.fillStyle = '#fff'; n.fillRect(0, 0, l, h);
    n.globalCompositeOperation = 'destination-out';
    n.drawImage(forma, 0, 0);

    sfoca(dentro, intorno, 20 * u, .5);   // luce che gira dentro il bordo
    sfoca(dentro, intorno, 3 * u, .75);   // filo di luce sul contorno
    sfoca(fuori, forma, 60 * u, .8);      // alone largo
    sfoca(fuori, forma, 14 * u, .8);      // alone stretto
    ctx.globalCompositeOperation = 'source-atop';
    ctx.drawImage(dentro, 0, 0, largo, alto);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(fuori, 0, 0, largo, alto);
    ctx.globalCompositeOperation = 'source-over';

    // vignettatura: buio che cresce allontanandosi dalla luce, bucato dall'alone
    const lontano = Math.hypot(Math.max(lx, largo - lx), Math.max(ly, alto - ly)) * MEZZA;
    const g = v.createRadialGradient(lx * MEZZA, ly * MEZZA, 0, lx * MEZZA, ly * MEZZA, lontano);
    [[.16, 0], [.34, .05], [.58, .17], [.82, .32], [1, .46]].forEach(function (k) { g.addColorStop(k[0], 'rgba(0,0,0,' + k[1] + ')'); });
    v.globalCompositeOperation = 'source-over';
    v.fillStyle = g; v.fillRect(0, 0, l, h);
    v.globalCompositeOperation = 'destination-out';
    v.drawImage(fuori, 0, 0);

    scena.style.setProperty('--luce-x', lx + 'px');
    scena.style.setProperty('--luce-y', ly + 'px');
  }

  // su telefono i testi passano sopra la figura: quando arrivano, lei schiarisce e restano leggibili
  function schiarisci() {
    const q = (alto * .6 - arrivo.getBoundingClientRect().top) / (alto * .35);
    tela.style.opacity = largo >= 992 ? '' : 1 - .86 * Math.min(1, Math.max(0, q));
  }

  // insegue lo scorrimento con un po' di inerzia, poi si ferma
  function passo() {
    const m = meta();
    attuale = calma.matches || Math.abs(m - attuale) < .0004 ? m : misto(attuale, m, .14);
    disegna(attuale);
    inMoto = attuale !== m;
    if (inMoto) requestAnimationFrame(passo);
  }
  function parti() { if (!inMoto) { inMoto = true; requestAnimationFrame(passo); } }
  function rifai() { misura(); attuale = meta(); disegna(attuale); schiarisci(); }

  window.addEventListener('scroll', function () { schiarisci(); parti(); }, { passive: true });
  new ResizeObserver(rifai).observe(scena);
  window.addEventListener('resize', rifai);
  rifai();
})();

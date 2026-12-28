// riviste.js: le riviste di RAW in 3D. Con il mouse si inclinano verso il puntatore,
// senza mouse (telefono, tablet) ruotano mentre si scorre la pagina.
(function () {
  const fila = document.querySelector('.riviste');
  const calma = window.matchMedia('(prefers-reduced-motion: reduce)');
  const riviste = [...fila.querySelectorAll('.rivista')];
  const RIPOSO = { x: 6, y: -28 };   // gradi: la posa quando nessuno le tocca
  let arrivo = { x: RIPOSO.x, y: RIPOSO.y }, attuale = { x: RIPOSO.x, y: RIPOSO.y };
  let fotogramma = 0;

  // le facce di taglio stanno a metà larghezza (o altezza): la distanza dipende dalla misura vera
  function misura() {
    riviste.forEach(function (r) {
      const c = r.firstElementChild, l = c.offsetWidth / 2, a = c.offsetHeight / 2;
      c.querySelector('.dorso').style.transform = 'rotateY(-90deg) translateZ(' + l + 'px)';
      c.querySelector('.pagine-destra').style.transform = 'rotateY(90deg) translateZ(' + l + 'px)';
      c.querySelector('.pagine-sopra').style.transform = 'rotateX(90deg) translateZ(' + a + 'px)';
      c.querySelector('.pagine-sotto').style.transform = 'rotateX(-90deg) translateZ(' + a + 'px)';
    });
  }

  function muovi() {
    if (fotogramma) return;
    fotogramma = requestAnimationFrame(function () {
      fotogramma = 0;
      attuale.x += (arrivo.x - attuale.x) * .1;
      attuale.y += (arrivo.y - attuale.y) * .1;
      const fermo = Math.abs(arrivo.x - attuale.x) + Math.abs(arrivo.y - attuale.y) < .05;
      if (fermo) attuale = { x: arrivo.x, y: arrivo.y };
      fila.style.setProperty('--rx', attuale.x + 'deg');
      fila.style.setProperty('--ry', attuale.y + 'deg');
      if (!fermo) muovi();
    });
  }

  misura();
  new ResizeObserver(misura).observe(fila);
  if (calma.matches) return;

  fila.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    const r = fila.getBoundingClientRect();
    arrivo = { x: 12 - 24 * (e.clientY - r.top) / r.height, y: -38 + 76 * (e.clientX - r.left) / r.width };
    muovi();
  });
  fila.addEventListener('pointerleave', function () { arrivo = { x: RIPOSO.x, y: RIPOSO.y }; muovi(); });

  if (window.matchMedia('(hover: none)').matches) window.addEventListener('scroll', function () {
    const r = fila.getBoundingClientRect(), q = (r.top + r.height / 2) / window.innerHeight;   // 1 in basso, 0 in alto
    if (q < -.3 || q > 1.3) return;
    arrivo = { x: RIPOSO.x, y: -50 + 38 * Math.min(1, Math.max(0, 1 - q)) };
    muovi();
  }, { passive: true });
})();

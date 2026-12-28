// menu.js: apre e chiude il menu su smartphone e adatta la barra a quello che ha sotto.
const barra = document.querySelector('.barra');
const tasto = document.querySelector('.barra-tasto');

function apri(aperto) {
  barra.classList.toggle('aperta', aperto);
  tasto.setAttribute('aria-expanded', aperto);
  tasto.textContent = aperto ? 'Chiudi' : 'Menu';
}
tasto.addEventListener('click', function () { apri(!barra.classList.contains('aperta')); });
document.querySelectorAll('.barra a').forEach(function (a) { a.addEventListener('click', function () { apri(false); }); });
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') apri(false); });

// sulle parti chiare si vede solo il testo del menu, sul nero la barra è nera
const chiare = [...document.querySelectorAll('.scena, .controluce, .contatti')];
const contenuti = [...document.querySelectorAll('.scena .titolone span, .scena .inverso:not(span), .nome, .home .pulsante, .colonna, .controluce .container > .row, .persona img, .figura, .contatti .container > .row')];
function adatta() {
  const alta = 70, meta = 35;   // altezza della barra e centro del suo testo
  // il tratto nero: tutta la barra, meno quello che sta su una parte chiara
  let da = 0, a = alta, sullaLuce = false;
  chiare.forEach(function (parte) {
    const r = parte.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= alta) return;
    if (r.top <= 0) da = Math.max(da, r.bottom); else a = Math.min(a, r.top);
    if (r.top <= meta && r.bottom > meta) sullaLuce = true;
  });
  barra.style.setProperty('--da', da + 'px');
  barra.style.setProperty('--alto', Math.max(0, a - da) + 'px');
  barra.classList.toggle('scura', !sullaLuce);
  // prima si leggono tutte le posizioni, poi si scrive: così il telefono non ricalcola la pagina ogni volta
  contenuti.map(function (e) { return e.getBoundingClientRect(); }).forEach(function (r, i) {
    const e = contenuti[i], limite = e.matches('.figura') ? -1 : alta + 8;   // la figura ferma sullo schermo sta già sotto la barra
    const sotto = r.top < limite && r.bottom > 0;
    e.classList.toggle('sfuma', sotto);
    if (sotto) e.style.setProperty('--taglio', 52 - r.top + 'px');
  });
}
window.addEventListener('scroll', adatta, { passive: true });
window.addEventListener('resize', adatta);
adatta();

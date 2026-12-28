// menu.js: apre e chiude il menu su smartphone e cambia colore alla barra mentre si scorre.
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

// la barra è trasparente in cima, bianca sopra le parti in controluce, nera sul resto della pagina
const chiare = [...document.querySelectorAll('.scena, .controluce')];
function scurisci() {
  const sullaLuce = chiare.some(function (parte) {
    const r = parte.getBoundingClientRect();
    return r.top <= 74 && r.bottom > 74;
  });
  barra.classList.toggle('scura', !sullaLuce);
  barra.classList.toggle('chiara', sullaLuce && window.scrollY > 40);
}
window.addEventListener('scroll', scurisci, { passive: true });
scurisci();

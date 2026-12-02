// Muzi · intro de apertura (inspirada en las webs de estudio: montaje rápido + logo gigante + cursor propio).
//
//   0,0 s  contador 00→100 y el cursor "▶ Entrar" que sigue al mouse
//   0,2 s  montaje: tarjetas de colores que cambian al ritmo (PIDE · VOTA · REACCIONA · MEZCLA…)
//          si ya hay canciones en la cola, salen sus portadas
//   1,6 s  las tarjetas se van, cae el logo MUZiii gigante y sube la frase
//   3,7 s  se abre la app en un círculo que nace donde está el mouse
//
// Interacción: mover el mouse inclina el montaje · clic (o Enter/Espacio/Esc) entra al instante desde ese punto ·
// tocar el logo lo hace saltar y sonar · la segunda vez en la misma sesión la intro es corta.

import { $, thumb, REDUCED_MOTION } from '../core/utils.js';
import { state } from '../core/store.js';

const CARDS = [
  { w: 'Pide', e: '🎵', bg: 'linear-gradient(135deg,#FF3D8B,#FF8A3D)' },
  { w: 'Vota', e: '🔥', bg: '#FFD23F', dark: true },
  { w: 'Reacciona', e: '😍', bg: '#3DF2B0', dark: true },
  { w: 'Mezcla', e: '🎧', bg: '#4D7CFF' },
  { w: 'En vivo', e: '📡', bg: '#A78BFA', dark: true },
  { w: 'Suena', e: '🔊', bg: 'linear-gradient(100deg,#FF3D8B,#FF8A3D 55%,#FFD23F)', dark: true },
  { w: 'Tu clase', e: '🙌', bg: '#FF3D8B' }
];
const STEP = 0.2;            // segundos entre tarjeta y tarjeta (corte de videoclip)
const SEEN = 'muzi.introSeen';

function clockText() {
  let city = 'Hora';
  try { city = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' '); } catch { /* sin zona */ }
  const t = new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${city.toUpperCase()} ${t}`;
}

function buildReel(short) {
  const reel = $('inReel');
  if (short) { reel.remove(); return 0; }
  // portadas reales de la cola, intercaladas con las tarjetas de palabras
  const thumbs = state.tracks.slice(-6).map(t => thumb(t.vid, 'hqdefault'));
  const html = CARDS.map((c, i) => {
    const img = i % 2 === 1 && thumbs.length ? thumbs[(i >> 1) % thumbs.length] : null;
    const rot = ((i * 37) % 11) - 5, x = ((i * 53) % 9) - 4, y = ((i * 29) % 7) - 3;
    return `<div class="in-card${c.dark && !img ? ' dark' : ''}${i % 3 === 0 ? ' striped' : ''}" style="--d:${(0.2 + i * STEP).toFixed(2)}s;--r:${rot}deg;--x:${x}vw;--y:${y}vh;background:${img ? `#0D0B1A url(${img}) center/cover` : c.bg}">
      ${img ? '<i class="shade"></i>' : ''}<b>${c.w}</b><span class="em">${c.e}</span><small>0${i + 1} / 0${CARDS.length}</small></div>`;
  }).join('');
  reel.innerHTML = html;
  return 0.2 + CARDS.length * STEP;           // cuándo termina el montaje
}

export function intro({ onDone } = {}) {
  const s = $('splash');
  const done = () => { onDone?.(); };
  if (!s) return done();
  if (REDUCED_MOTION) { s.remove(); return done(); }

  let short = false;
  try { short = sessionStorage.getItem(SEEN) === '1'; sessionStorage.setItem(SEEN, '1'); } catch { /* sin almacenamiento */ }
  s.classList.toggle('short', short);
  document.body.classList.add('booting');

  const reelEnd = buildReel(short);
  const lg = s.querySelector('[data-logo]');
  if (lg) lg.dataset.logoDelay = Math.round((short ? 0.1 : reelEnd - 0.1) * 1000);
  s.style.setProperty('--reelEnd', reelEnd + 's');
  $('inClock').textContent = clockText();

  // contador 00 → 100
  const count = $('inCount'), total = short ? 700 : reelEnd * 1000;
  const t0 = performance.now();
  const tick = now => {
    const k = Math.min(1, (now - t0) / total);
    count.textContent = String(Math.round(k * 100)).padStart(2, '0');
    if (k < 1 && s.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // cursor propio + inclinación del montaje
  const cur = $('inCursor'), label = cur.querySelector('span');
  let mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my, raf = 0;
  const follow = () => {
    cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
    cur.style.transform = `translate(${cx}px,${cy}px)`;
    const rx = (my / innerHeight - .5) * -10, ry = (mx / innerWidth - .5) * 14;
    s.style.setProperty('--rx', rx.toFixed(2) + 'deg'); s.style.setProperty('--ry', ry.toFixed(2) + 'deg');
    raf = requestAnimationFrame(follow);
  };
  const onMove = e => {
    mx = e.clientX; my = e.clientY; s.classList.add('has-mouse');
    const overLogo = e.target.closest?.('.mzl-g');   // solo sobre las letras del logo
    cur.classList.toggle('big', !!overLogo);
    label.textContent = overLogo ? '¡Tócame!' : 'Entrar';
  };
  s.addEventListener('pointermove', onMove);
  raf = requestAnimationFrame(follow);

  // salida: la app aparece en un círculo que nace donde hiciste clic
  let gone = false;
  const exit = (x = mx, y = my) => {
    if (gone) return; gone = true;
    s.style.setProperty('--ox', x + 'px'); s.style.setProperty('--oy', y + 'px');
    s.classList.add('out');
    document.body.classList.remove('booting');
    document.body.classList.add('entering');
    setTimeout(() => document.body.classList.remove('entering'), 1600);
    setTimeout(() => { cancelAnimationFrame(raf); s.remove(); }, 900);
    done();
  };
  s.addEventListener('click', e => { if (e.target.closest('.mzl')) return; exit(e.clientX, e.clientY); });
  const onKey = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); exit(innerWidth / 2, innerHeight / 2); removeEventListener('keydown', onKey, true); } };
  addEventListener('keydown', onKey, true);
  setTimeout(() => exit(), (short ? 1.7 : reelEnd + 2.3) * 1000);
}

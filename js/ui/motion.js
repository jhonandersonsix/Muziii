// Muzi · capa de movimiento (sin sonido de fondo), inspirada en webs de estudio:
//   1. Cursor propio con etiqueta según lo que tocas (▶ Reproducir, 🔥 Votar, Mezclar, Ampliar…)
//   2. Scroll suave con inercia en la columna central
//   3. Portada que reacciona al scroll (el título sube, la portada gira y se achica)
//   4. Cinta de texto que corre y se acelera con el scroll
//   5. Textos que entran línea por línea al aparecer
//   6. Vista previa de la canción que sigue al mouse sobre la cola
//   7. La lista se inclina un poquito según la velocidad del scroll · reloj y sección actual
// Todo usa un solo ciclo de animación. En celular se apaga lo que depende del mouse y con
// "reducir movimiento" no se activa nada.

import { $, $$, thumb, cleanTitle, REDUCED_MOTION } from '../core/utils.js';
import { state, byId } from '../core/store.js';
import { beatClock } from './logo.js';

const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- 1. cursor propio ---------- */
let mx = -100, my = -100, cx = -100, cy = -100, lx = -100, ly = -100;
let cursor, curLabel;
function cursorLabel(t) {
  if (!t || !t.closest) return '';
  if (t.closest('input,textarea,select,.rng')) return null;          // aquí vuelve el cursor normal
  if (t.closest('.mzl-g')) return '¡Tócame!';
  if (t.closest('[data-act=vote]')) return '🔥 Votar';
  if (t.closest('[data-act=like]')) return '❤ Me gusta';
  if (t.closest('[data-act=del]')) return 'Quitar';
  if (t.closest('.bigplay,.pp')) return state.playing ? '❚❚ Pausa' : '▶ Play';
  if (t.closest('.mixnow,#next')) return 'Mezclar ⏭';
  if (t.closest('.qrzoom,.qrbox,.qrbig-btn')) return '🔍 Ampliar';
  if (t.closest('#voteMode')) return state.voteMode ? 'Apagar' : 'Prender';
  if (t.closest('.chip')) return 'Filtrar';
  if (t.closest('#upnext .it')) return '▶ Poner ya';
  const row = t.closest('.tr');
  if (row && !t.closest('button')) return row.classList.contains('cur') ? '♪ Sonando' : '▶ Reproducir';
  if (t.closest('a[href]')) return 'Abrir ↗';
  if (t.closest('button,[role=button],label')) return '•';
  return '';
}
function initCursor() {
  cursor = document.createElement('div');
  cursor.className = 'mcur';
  cursor.innerHTML = '<i class="mcur-dot"></i><span class="mcur-pill"><span></span></span>';
  document.body.append(cursor);
  curLabel = cursor.querySelector('.mcur-pill span');
  document.documentElement.classList.add('mc-on');
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    const label = cursorLabel(e.target);
    cursor.classList.toggle('native', label === null);
    cursor.classList.toggle('btn', label === '•');
    const text = label && label !== '•' ? label : '';
    if (curLabel.textContent !== text) curLabel.textContent = text;
    cursor.classList.toggle('lbl', !!text);
  }, { passive: true });
  addEventListener('pointerdown', () => cursor.classList.add('down'));
  addEventListener('pointerup', () => cursor.classList.remove('down'));
  document.addEventListener('pointerleave', () => cursor.classList.add('gone'));
  document.addEventListener('pointerenter', () => cursor.classList.remove('gone'));
}

/* ---------- 2. scroll suave con inercia (rueda del mouse) ---------- */
let main, target = 0, pos = 0, smoothing = false, lastTop = 0, vel = 0;
function initSmoothScroll() {
  main = $('main');
  main.style.scrollBehavior = 'auto';
  target = pos = main.scrollTop;
  main.addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented) return;
    if (e.target.closest('.np,.qrbig')) return;
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * main.clientHeight : e.deltaY;
    if (!smoothing) target = pos = main.scrollTop;
    target = clamp(target + d, 0, main.scrollHeight - main.clientHeight);
    smoothing = true;
    e.preventDefault();
  }, { passive: false });
  // si algo más mueve el scroll (menú, teclado, arrastrar la barra), lo seguimos
  main.addEventListener('scroll', () => { if (!smoothing) target = pos = main.scrollTop; }, { passive: true });
}

/* ---------- 3. portada que reacciona al scroll ---------- */
let hero, heroH = 1;
/* ---------- 4. cinta de texto ---------- */
const WORDS = ['Pide 🎵', 'Vota 🔥', 'Reacciona 😍', 'Mezcla 🎧', 'En vivo 📡', 'Suena 🔊', 'Tu clase 🙌'];
let tapes = [], tapeX = [0, 0];
function initTape() {
  const band = document.createElement('div');
  band.className = 'tape';
  band.setAttribute('aria-hidden', 'true');
  const line = cls => `<div class="tape-row ${cls}"><div class="tape-track">${Array(4).fill(WORDS.map(w => `<span>${w}</span><i>✦</i>`).join('')).join('')}</div></div>`;
  band.innerHTML = line('a') + line('b');
  $('top').after(band);
  tapes = [...band.querySelectorAll('.tape-track')];
}

/* ---------- 5. textos que entran línea por línea ---------- */
function splitWords(el) {
  if (!el || el.dataset.split) return;
  el.dataset.split = '1';
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement('span'); o.className = 'w';
          const i = document.createElement('span'); i.textContent = w;
          o.append(i); frag.append(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.classList.contains('w')) {
        // un bloque con estilo propio (p. ej. "ustedes." con degradado) entra como una sola palabra
        const o = document.createElement('span'); o.className = 'w';
        n.replaceWith(o); o.append(n);
      }
    });
  };
  walk(el);
  [...el.querySelectorAll('.w')].forEach((w, k) => w.style.setProperty('--k', k));
}
function initReveals() {
  splitWords(document.querySelector('.hero h1'));
  const els = [document.querySelector('.hero h1'), ...$$('.main .lbl, .hero .sub, .hero .meta, .add, .filters, .np .box, .np .room, .np .xf, .np .qrcard, .np .wa, .side .stat, .side .howto')].filter(Boolean);
  els.forEach((el, i) => { el.classList.add('rv'); el.style.setProperty('--rd', (i % 6) * 60 + 'ms'); });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  els.forEach(el => io.observe(el));
}

/* ---------- 6. vista previa que sigue al mouse sobre la cola ---------- */
let prev, prevImg, prevT, prevOn = false, prevId = null, px = 0, py = 0;
function initPreview() {
  prev = document.createElement('div');
  prev.className = 'hprev';
  prev.innerHTML = '<img alt=""><p></p>';
  document.body.append(prev);
  prevImg = prev.querySelector('img'); prevT = prev.querySelector('p');
  const list = $('list');
  list.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const row = e.target.closest('.tr');
    const show = row && !e.target.closest('button') && !document.body.classList.contains('proj');
    if (show && row.dataset.id !== prevId) {
      const t = byId(row.dataset.id);
      if (t) { prevId = t.id; prevImg.src = thumb(t.vid, 'hqdefault'); prevT.textContent = cleanTitle(t.title) || 'Cargando…'; }
    }
    prevOn = !!show;
    prev.classList.toggle('on', prevOn);
  });
  list.addEventListener('pointerleave', () => { prevOn = false; prev.classList.remove('on'); prevId = null; });
}

/* ---------- 7. reloj y sección actual ---------- */
let tag;
function initTag() {
  tag = document.createElement('div');
  tag.className = 'sectag';
  tag.innerHTML = '<span class="where">/Inicio</span><span class="clk"></span>';
  $('top').append(tag);
  let city = 'Hora';
  try { city = Intl.DateTimeFormat().resolvedOptions().timeZone.split('/').pop().replace(/_/g, ' '); } catch { /* sin zona */ }
  const clk = tag.querySelector('.clk');
  const tick = () => { clk.textContent = city.toUpperCase() + ' ' + new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false }); };
  tick(); setInterval(tick, 15000);
}
function sectionName(top) {
  // posición real de cada sección dentro de la columna (no depende de offsetParent)
  const base = main.getBoundingClientRect().top - top;
  const at = id => $(id).getBoundingClientRect().top - base;
  if (top < 40) return '/Inicio';
  if (top >= at('list-anchor') - 200) return '/La cola';
  return top >= at('add') - 160 ? '/Agregar' : '/Inicio';
}

/* ---------- ciclo único ---------- */
function frame() {
  // scroll suave
  if (smoothing) {
    pos = lerp(pos, target, 0.12);
    if (Math.abs(target - pos) < 0.4) { pos = target; smoothing = false; }
    main.scrollTop = pos;
  }
  const top = main.scrollTop;
  vel = lerp(vel, top - lastTop, 0.25); lastTop = top;

  // portada
  const p = clamp(top / heroH, 0, 1);
  hero.style.setProperty('--hp', p.toFixed(3));

  // inclinación de la lista según la velocidad
  $('list').style.transform = Math.abs(vel) > 0.2 ? `skewY(${clamp(vel * 0.05, -2.5, 2.5).toFixed(2)}deg)` : '';

  // cinta: avanza sola, más rápido con el scroll y con el ritmo de la música
  const beat = beatClock.beat || 0;
  const speed = 0.6 + Math.abs(vel) * 0.5 + (state.playing ? 0.5 + beat * 2 : 0);
  tapes.forEach((tr, i) => {
    const w = tr.scrollWidth / 4;
    tapeX[i] = (tapeX[i] + speed * (i ? -1 : 1)) % w;
    tr.style.transform = `translateX(${(i ? tapeX[i] - w : -tapeX[i]).toFixed(1)}px)`;
  });

  // sección actual
  if (tag) { const s = sectionName(top); const el = tag.firstChild; if (el.textContent !== s) { el.textContent = s; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }

  // cursor y vista previa
  if (cursor) {
    cx = lerp(cx, mx, 0.35); cy = lerp(cy, my, 0.35);
    lx = lerp(lx, mx, 0.16); ly = lerp(ly, my, 0.16);
    cursor.firstChild.style.transform = `translate(${cx}px,${cy}px)`;
    cursor.lastChild.style.transform = `translate(${lx}px,${ly}px)`;
  }
  if (prev && prevOn) {
    px = lerp(px, mx, 0.14); py = lerp(py, my, 0.14);
    prev.style.transform = `translate(${px + 28}px,${py - 70}px) rotate(${clamp((mx - px) * 0.08, -10, 10).toFixed(1)}deg)`;
  } else if (prev) { px = mx; py = my; }

  requestAnimationFrame(frame);
}

export function initMotion() {
  if (REDUCED_MOTION) return;
  hero = $('top');
  const measure = () => { heroH = Math.max(1, hero.offsetHeight); };
  measure(); addEventListener('resize', measure);
  initTape();
  initTag();
  initReveals();
  initSmoothScroll();
  if (FINE) { initCursor(); initPreview(); }
  // saltos del menú: una barrida de color cruza la columna central
  $$('.menu button').forEach(b => b.addEventListener('click', () => {
    smoothing = false;
    main.classList.remove('jump'); void main.offsetWidth; main.classList.add('jump');
  }));
  requestAnimationFrame(frame);
}

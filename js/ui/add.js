// Muzi · agregar canciones, filtros, búsqueda, compartir la lista y QR para pedir por WhatsApp.

import { $, $$, storage } from '../core/utils.js';
import { state, update, addTracks, shareLink, current } from '../core/store.js';
import { WA_NUMBER, WA_MESSAGE, WHO_KEY, PLAYLIST_LIMIT } from '../core/config.js';
import { parseLinks } from '../services/parser.js';
import { readPlaylist } from '../services/decks.js';
import { onAdded } from '../core/player.js';
import { toast, burst, shake } from './effects.js';

async function onSubmit(e) {
  e.preventDefault();
  const { vids, lists } = parseLinks($('url').value);
  const who = $('who').value.trim().slice(0, 30);
  if (!vids.length && !lists.length) { toast('Ese link no parece de YouTube. Copia el link del video y pégalo aquí.'); shake($('addForm')); return; }

  const added = addTracks(vids, who);
  $('url').value = '';
  if (added.length) { toast(added.length === 1 ? '¡Entró a la cola! 🔥' : `${added.length} canciones entraron a la cola 🔥`); burst(60); }
  else if (vids.length) toast('Esa canción ya está en la cola 😉');
  onAdded(added);

  for (const id of lists) {
    const loading = toast('Leyendo la playlist de YouTube…', { sticky: true });
    const ids = await readPlaylist(id, PLAYLIST_LIMIT);
    loading.close();
    const fromList = addTracks(ids, who);
    const n = fromList.length;
    toast(n ? `${n} canciones de la playlist entraron a la cola 🔥`
      : ids.length ? 'Todas las canciones de esa playlist ya estaban en la cola 😉'
      : 'No pude leer esa playlist. ¿Es pública?');
    if (n) { burst(80); onAdded(fromList); }
  }
}

let qrLib = null;
const loadQR = () => qrLib ??= new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  s.onload = ok; s.onerror = fail;
  document.head.appendChild(s);
});

export const WA_URL = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(WA_MESSAGE);

// Lo que muestra el QR gigante (se actualiza al abrir o cerrar la sala).
let qrInfo = { url: '', title: 'Pide tu canción', room: '', steps: 'Te abre WhatsApp con el mensaje listo: pega tu link de YouTube y envíalo.' };
export function setQRInfo(info) { qrInfo = { ...qrInfo, ...info }; if (!$('qrBig').hidden) paintBig(); }

/** Dibuja los dos QR (panel y proyector) apuntando a `url`. Se dibujan grandes y se achican con CSS: siempre nítidos. */
export async function setQR(url) {
  qrInfo.url = url;
  try {
    await loadQR();
    ['qr', 'qr2'].forEach(id => {
      $(id).innerHTML = '';
      new QRCode($(id), { text: url, width: 320, height: 320, colorDark: '#0B0B0D', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    });
    if (!$('qrBig').hidden) paintBig();
  } catch { $('qr').closest('.qrcard').hidden = true; document.querySelector('.qrbox').hidden = true; }
}

/* ---------- QR en grande (para que lo escaneen desde el fondo del salón) ---------- */
let lastFocus = null;
async function paintBig() {
  $('qrBigT').textContent = qrInfo.title;
  $('qrBigRoom').innerHTML = qrInfo.room ? `Código <b>${qrInfo.room}</b>` : '';
  $('qrBigS').textContent = qrInfo.steps;
  $('qrBigU').textContent = qrInfo.url.replace(/^https?:\/\//, '').replace(/\?text=.*/, '');
  try {
    await loadQR();
    $('qrBigImg').innerHTML = '';
    new QRCode($('qrBigImg'), { text: qrInfo.url, width: 1024, height: 1024, colorDark: '#0B0B0D', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  } catch { $('qrBigImg').textContent = 'No se pudo dibujar el QR. Revisa tu internet.'; }
}
export function openBigQR() {
  if (!qrInfo.url) return;
  lastFocus = document.activeElement;
  $('qrBig').hidden = false;
  document.body.classList.add('qr-open');
  paintBig();
  $('qrBigX').focus();
}
export function closeBigQR() {
  if ($('qrBig').hidden) return;
  $('qrBig').hidden = true;
  document.body.classList.remove('qr-open');
  lastFocus?.focus?.();
}
export const bigQROpen = () => !$('qrBig').hidden;

function initBigQR() {
  $('qrZoom').onclick = openBigQR;
  $('qrBigBtn').onclick = openBigQR;
  $('qrBox').onclick = openBigQR;
  $('qrBox').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openBigQR(); } };
  $('qrBigX').onclick = closeBigQR;
  $('qrBig').addEventListener('click', e => { if (e.target === $('qrBig')) closeBigQR(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && bigQROpen()) { e.stopImmediatePropagation(); closeBigQR(); } }, true);
}

function initQR() {
  $('waLink').href = WA_URL;
  setQR(WA_URL);
  initBigQR();
}

export function initAdd() {
  $('who').value = storage.get(WHO_KEY, '') || '';
  $('who').addEventListener('change', () => storage.set(WHO_KEY, $('who').value));
  $('addForm').addEventListener('submit', onSubmit);

  const filters = $$('.chip[data-f]');
  filters.forEach(x => x.classList.toggle('on', x.dataset.f === state.filter));
  filters.forEach(c => c.addEventListener('click', () => {
    filters.forEach(x => x.classList.toggle('on', x === c));
    state.filter = c.dataset.f; update();
  }));
  // el orden por votos es un modo de reproducción: no depende del filtro que estés viendo
  const vm = $('voteMode');
  const paintVm = () => { vm.classList.toggle('on', state.voteMode); vm.setAttribute('aria-checked', state.voteMode); };
  vm.addEventListener('click', () => {
    state.voteMode = !state.voteMode; paintVm(); update();
    toast(state.voteMode ? 'Ahora suenan primero las más votadas 🔥 (si empatan, manda el orden de la cola)' : 'Vuelve el orden de la cola');
  });
  paintVm();
  vm.addEventListener('muzi:paint', paintVm);
  $('q').addEventListener('input', e => { state.query = e.target.value.trim().toLowerCase(); update(); });

  $('btnShare').onclick = async () => {
    const url = shareLink();
    try { await navigator.clipboard.writeText(url); toast('Link copiado: quien lo abra recibe esta lista 📋'); }
    catch { prompt('Copia este link:', url); }
  };
  $('btnClear').onclick = () => {
    const b = $('btnClear');
    if (!b.dataset.sure) {
      b.dataset.sure = '1'; b.textContent = 'Toca otra vez para vaciar';
      setTimeout(() => { delete b.dataset.sure; b.textContent = 'Vaciar la cola'; }, 3000);
      return;
    }
    const keep = current();
    const before = { tracks: [...state.tracks], played: new Set(state.played) };
    state.tracks = keep ? [keep] : []; state.played.clear(); update();
    delete b.dataset.sure; b.textContent = 'Vaciar la cola';
    toast(keep ? 'Cola vaciada (se queda la que suena)' : 'Cola vaciada', {
      action: { label: 'Deshacer', fn: () => { state.tracks = before.tracks; state.played = before.played; update(); toast('Cola recuperada 🎧'); } }
    });
  };
  initQR();
}

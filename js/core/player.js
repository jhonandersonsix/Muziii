// Muzi · lógica de reproducción: qué suena, qué sigue, mezcla automática.

import { state, update, current, byId, score, hype } from './store.js';
import * as decks from '../services/decks.js';
import { toast, burst } from '../ui/effects.js';

// Orden aleatorio decidido de antemano: así "Sigue en la cola" muestra lo que de verdad va a sonar.
let bag = [];
let roundBag = [];   // orden aleatorio de la próxima vuelta (con "repetir")

const playable = t => !t.blocked;
const pendingTracks = () => state.tracks.filter(t => t.id !== state.cur && !state.played.has(t.id) && playable(t));

/** Más votos primero; si empatan, manda el orden de la cola (nunca se mezclan al azar). */
const byVotes = list => list.map((t, i) => [t, i]).sort((a, b) => score(b[0]) - score(a[0]) || hype(b[0]) - hype(a[0]) || a[1] - b[1]).map(x => x[0]);

function shuffleBag() {
  const pending = pendingTracks();
  const ids = new Set(pending.map(t => t.id));
  bag = bag.filter(id => ids.has(id));
  // las canciones nuevas entran en un lugar al azar
  pending.forEach(t => { if (!bag.includes(t.id)) bag.splice(Math.floor(Math.random() * (bag.length + 1)), 0, t.id); });
  return bag.map(byId);
}

/** Lo que falta sonar en esta vuelta, en el orden REAL en que va a sonar. */
export function pendingOrder() {
  if (state.voteMode) return byVotes(pendingTracks());
  if (state.shuffle) return shuffleBag();
  // orden de la cola: primero lo que viene después de la actual y luego lo que quedó atrás sin sonar
  const q = state.tracks, idx = q.findIndex(t => t.id === state.cur);
  const ok = t => t.id !== state.cur && !state.played.has(t.id) && playable(t);
  return [...q.slice(idx + 1).filter(ok), ...(idx > 0 ? q.slice(0, idx).filter(ok) : [])];
}

/** Orden de la vuelta siguiente (cuando ya sonó todo y está activo "repetir"). */
function roundOrder() {
  let list = state.tracks.filter(t => playable(t) && t.id !== state.cur);
  if (!list.length) list = state.tracks.filter(playable);          // si es la única, se repite ella
  if (state.voteMode) return byVotes(list);
  if (state.shuffle) {
    const ids = new Set(list.map(t => t.id));
    roundBag = roundBag.filter(id => ids.has(id));
    list.forEach(t => { if (!roundBag.includes(t.id)) roundBag.splice(Math.floor(Math.random() * (roundBag.length + 1)), 0, t.id); });
    return roundBag.map(byId);
  }
  return list;
}

/** Qué suena después y si eso empieza una vuelta nueva. */
function nextPick() {
  const p = pendingOrder();
  if (p.length) return { t: p[0], round: false };
  if (!state.repeat || !state.tracks.some(playable)) return { t: null, round: false };
  return { t: roundOrder()[0] || null, round: true };
}

/** Las próximas canciones, en el orden real en que van a sonar (incluye la vuelta siguiente si se repite). */
export function upcoming(limit = Infinity) {
  if (!state.tracks.length) return [];
  let list = pendingOrder();
  if (list.length < limit && state.repeat) {
    const seen = new Set(list.map(t => t.id));
    list = list.concat(roundOrder().filter(t => !seen.has(t.id) && t.id !== state.cur));
  }
  return list.slice(0, limit);
}

/** Siguiente canción según el modo (votos, aleatorio u orden de la cola). */
export const pickNext = () => nextPick().t;

export function play(id, fade = state.fade, { back = false, round = false } = {}) {
  const t = byId(id); if (!t) return;
  state.started = true;
  state.ended = false;
  t.blocked = false;               // si la eliges a mano, se vuelve a intentar
  if (state.cur && state.cur !== t.id && !back) { state.played.add(state.cur); state.history.push(state.cur); }
  if (round) { state.played.clear(); roundBag = []; }   // vuelta nueva: todo vuelve a estar "por sonar"
  state.played.delete(t.id);
  state.cur = t.id;
  bag = bag.filter(x => x !== t.id);
  roundBag = roundBag.filter(x => x !== t.id);
  decks.load(t.vid, fade, state.vol);
  document.getElementById('idle').hidden = true;
  update();
  burst(14);
}

export function advance(fade = state.fade) {
  const { t: next, round } = nextPick();
  if (next) { play(next.id, fade, { round }); return; }
  setPlaying(false);
  if (state.cur) { state.played.add(state.cur); state.history.push(state.cur); }
  state.ended = true;
  update();
  const anyPlayable = state.tracks.some(playable);
  toast(anyPlayable ? 'Se acabó la cola. Agrega más canciones 🎶' : 'Ninguna canción de la cola se puede reproducir aquí. Prueba con otros links 🎧');
}

export function previous() {
  if (decks.time() > 5) { decks.seekTo(0); return; }
  while (state.history.length) {
    const id = state.history.pop();
    if (byId(id) && id !== state.cur) { if (state.cur) bag.unshift(state.cur); play(id, Math.min(2, state.fade), { back: true }); return; }
  }
  const q = state.tracks, i = q.findIndex(t => t.id === state.cur);
  if (i > 0) play(q[i - 1].id, Math.min(2, state.fade), { back: true });
  else decks.seekTo(0);
}

/** Empieza desde el principio (o al azar) cuando no hay nada sonando. */
function startFresh() {
  state.played.clear();
  const list = state.tracks.filter(playable);
  if (!list.length) { toast('Ninguna canción de la cola se puede reproducir aquí. Prueba con otros links 🎧'); return; }
  const first = state.voteMode ? byVotes(list)[0]
    : state.shuffle ? list[Math.floor(Math.random() * list.length)] : list[0];
  play(first.id, 0);
}

export function toggle() {
  if (!state.tracks.length) { toast('Primero agrega una canción 🎧'); document.getElementById('url').focus(); return; }
  if (state.ended) {
    const { t: next, round } = nextPick();
    if (next) play(next.id, 0, { round }); else startFresh();
    return;
  }
  if (!state.cur || !byId(state.cur)) { startFresh(); return; }
  if (!decks.hasVideo()) { play(state.cur, 0, { back: true }); return; }   // tras recargar la página
  if (state.playing) { decks.pause(); setPlaying(false); }
  else { decks.play(); setPlaying(true); }
}

/** Canciones que acaban de entrar: si la música se había detenido por fin de cola, arranca sola. */
export function onAdded(tracks) {
  if (!tracks.length || state.playing || !state.started) return;
  if (state.ended || !state.cur) play((tracks.find(playable) || tracks[0]).id, 0);
}

export const mixNow = () => { if (state.cur) advance(state.fade); };

export function setPlaying(on) {
  if (state.playing === on) return;
  state.playing = on;
  update();
}

let errorRun = 0;   // errores seguidos: corta el bucle si nada se puede reproducir

export function init() {
  decks.on('playing', p => {
    errorRun = 0;
    setPlaying(true);
    const t = current(); if (!t) return;
    const d = p.getDuration();
    if (d && t.dur !== d) t.dur = d;
    const data = p.getVideoData && p.getVideoData();
    if (data && data.title && !t.title) { t.title = data.title; t.ch = data.author || ''; }
    update();
  });
  decks.on('paused', () => setPlaying(false));
  decks.on('ended', () => advance(0));
  decks.on('error', code => {
    const t = current();
    if (t) t.blocked = true;
    errorRun++;
    const next = pickNext();
    if (!next || errorRun > state.tracks.length) {
      errorRun = 0;
      setPlaying(false);
      state.ended = true;
      update();
      toast('Ninguna canción de la cola se puede reproducir aquí. Prueba con otros links 🎧');
      return;
    }
    toast((code === 101 || code === 150)
      ? `«${t?.title || 'Este video'}» no permite sonar fuera de YouTube. Paso a la siguiente.`
      : 'Ese video no está disponible. Paso a la siguiente.');
    setTimeout(() => advance(0), 600);
  });
  decks.init();

  // Mezcla automática: cuando falta lo que dura la mezcla, entra la siguiente.
  setInterval(() => {
    if (!state.playing || decks.isMixing() || state.fade <= 0) return;
    const d = decks.duration(), c = decks.time();
    const f = Math.min(state.fade, d / 3);
    if (d > 0 && d - c <= f && d - c > 0.3) {
      const n = pickNext();
      if (n && n.id !== state.cur) advance(f);
    }
  }, 250);
}

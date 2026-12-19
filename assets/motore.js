/* FIR — motore leggero per le pagine statiche (GitHub Pages).
 *
 * Sostituisce, per queste pagine, il motore delle dashboard di claude.ai: legge i dati dai file JSON
 * accanto alla pagina, ridisegna le parti marcate data-draw, tiene i filtri e le cose salvate
 * (pronostici, risultati provvisori) nel browser e nel link, senza account.
 *
 * Cosa offre alle pagine: window.dash (data, calc, draw, onData, params, setParams, resetParams,
 * setLink, colors, refresh) e window.claude.use('db' | 'user').
 *
 * Il link: #<scheda>~<stato>. <stato> è JSON compresso in base64url con i filtri e le righe salvate.
 * #ricomincia cancella tutto quello che la pagina ha salvato in questo browser.
 */
(function () {
  'use strict';
  const CFG = window.FIR_SITO || {};
  const PAGINA = CFG.pagina || 'pagina';
  const LS = 'fir:' + PAGINA + ':';
  const SORGENTI = CFG.sorgenti || {};
  const PARAM_DEF = CFG.params || {};

  // ── tema chiaro / scuro ──
  const TEMA_KEY = 'fir:tema';
  function temaAttivo() {
    const t = document.documentElement.getAttribute('data-tema');
    if (t === 'chiaro' || t === 'scuro') return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'scuro' : 'chiaro';
  }
  try { const t = localStorage.getItem(TEMA_KEY); if (t) document.documentElement.setAttribute('data-tema', t); } catch (e) { /* niente */ }
  const COLORI = {
    chiaro: ['#2f6db5', '#d9822b', '#3a9a6b', '#b8476d', '#7a5cc4', '#a9862f', '#3b9bb0', '#c4563c'],
    scuro: ['#6ea5ea', '#f0a35c', '#62c296', '#e27c9e', '#a68ff0', '#d4b25a', '#6cc4d6', '#ec8466'],
  };

  // ── stato salvato: browser + link ──
  function leggi(k, def) { try { const v = localStorage.getItem(LS + k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function scrivi(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* niente */ } }
  function b64e(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function b64d(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); }

  const hashGrezzo = () => { try { return decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return (location.hash || '').slice(1); } };
  // la parte del link che le pagine leggono come scheda: prima della tilde
  window.FIR_LINK = { scheda: () => hashGrezzo().split('~')[0] };

  if (hashGrezzo() === 'ricomincia') {
    try {
      Object.keys(localStorage).filter((k) => k.startsWith('fir:')).forEach((k) => localStorage.removeItem(k));
    } catch (e) { /* niente */ }
    history.replaceState(null, '', location.pathname + location.search);
    document.documentElement.setAttribute('data-ricominciato', '');
  }

  let params = Object.assign({}, PARAM_DEF, leggi('params', {}));
  let store = leggi('store', {}); // { path: { docId: data } }

  // dal link: se porta uno stato, quello vince (è il link che qualcuno ha condiviso)
  (function dalLink() {
    const h = hashGrezzo();
    const i = h.indexOf('~');
    if (i < 0) return;
    try {
      const s = JSON.parse(b64d(h.slice(i + 1)));
      if (s && typeof s === 'object') {
        if (s.p && typeof s.p === 'object') params = Object.assign({}, PARAM_DEF, s.p);
        if (s.s && typeof s.s === 'object') store = s.s;
        scrivi('params', params); scrivi('store', store);
      }
    } catch (e) { /* link rovinato: si tiene quello del browser */ }
  })();

  function statoPerLink() {
    const p = {};
    for (const [k, v] of Object.entries(params)) if (JSON.stringify(v) !== JSON.stringify(PARAM_DEF[k])) p[k] = v;
    const s = {};
    for (const [k, v] of Object.entries(store)) if (v && Object.keys(v).length) s[k] = v;
    if (!Object.keys(p).length && !Object.keys(s).length) return '';
    return '~' + b64e(JSON.stringify({ p, s }));
  }
  let schedaLink = window.FIR_LINK.scheda();
  function aggiornaLink(push) {
    const h = (schedaLink || statoPerLink() ? '#' + encodeURIComponent(schedaLink || '') : '') + statoPerLink();
    const url = location.pathname + location.search + h;
    if (url === location.pathname + location.search + location.hash) return;
    if (push) history.pushState(null, '', url); else history.replaceState(null, '', url);
  }
  window.addEventListener('hashchange', () => { schedaLink = window.FIR_LINK.scheda(); });

  // ── dati ──
  const fonti = {}; // id -> {status, data, columns, meta, message}
  const calcs = {}; // id -> {inputs, fn}
  const cacheCalc = {};
  let versione = 0;

  function righe(j) {
    if (Array.isArray(j)) return { data: j, meta: [] };
    if (j && Array.isArray(j.rows)) return { data: j.rows, meta: j.meta || [] };
    if (j && Array.isArray(j.data)) return { data: j.data, meta: j.meta || [] };
    if (j && Array.isArray(j.results)) return { data: j.results, meta: j.meta || [] };
    return { data: j, meta: [] };
  }
  function colonne(data) {
    if (!Array.isArray(data)) return [];
    const c = [];
    for (const r of data.slice(0, 50)) if (r && typeof r === 'object') for (const k of Object.keys(r)) if (!c.includes(k)) c.push(k);
    return c;
  }
  function righeStore(path) {
    const docs = store[path] || {};
    return Object.keys(docs).sort().map((id) => Object.assign({ id }, docs[id]));
  }
  // un file si scarica la prima volta che una parte visibile lo chiede (come nella dashboard originale)
  function carica(id) {
    const s = SORGENTI[id];
    if (!s || s.store || fonti[id]) return;
    fonti[id] = { status: 'loading', data: [], columns: [], meta: [] };
    fetch(s.file, { cache: 'no-cache' })
      .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then((j) => { const x = righe(j); fonti[id] = { status: 'ok', data: x.data, columns: colonne(x.data), meta: x.meta }; })
      .catch((e) => { fonti[id] = { status: 'error', data: [], columns: [], meta: [], message: String(e.message || e) }; })
      .finally(() => { versione++; ridisegna(); });
  }

  function datiDi(id) {
    const s = SORGENTI[id];
    if (s && s.store) {
      const d = righeStore(s.store);
      return { status: 'ok', data: d, columns: colonne(d), meta: [], message: null, refreshing: false, truncated: false };
    }
    if (calcs[id]) return calcola(id);
    carica(id);
    const f = fonti[id];
    if (!f) return { status: 'missing', data: [], columns: [], meta: [], message: 'Fonte sconosciuta: ' + id, refreshing: false, truncated: false };
    return Object.assign({ message: null, refreshing: false, truncated: false }, f, { data: f.data });
  }
  function calcola(id) {
    const c = calcs[id];
    const k = versione + '|' + JSON.stringify(params);
    const hit = cacheCalc[id];
    if (hit && hit.k === k) return hit.v;
    const ins = c.inputs.map((i) => datiDi(i));
    let v;
    const male = ins.find((x) => x.status !== 'ok');
    if (male) v = { status: male.status === 'missing' ? 'error' : male.status, data: null, columns: [], meta: [], message: male.message || null, refreshing: false, truncated: false };
    else {
      try {
        const out = c.fn(...ins.map((x) => x.data));
        v = { status: 'ok', data: out, columns: colonne(out), meta: [], message: null, refreshing: false, truncated: false };
      } catch (e) {
        console.error('calc', id, e);
        v = { status: 'error', data: null, columns: [], meta: [], message: String(e && e.message || e), refreshing: false, truncated: false };
      }
    }
    cacheCalc[id] = { k, v };
    return v;
  }

  // ── disegni ──
  const disegni = {}; // nome -> {fn} | {mount, update, unmount}
  const montati = new WeakMap(); // el -> {nome, made}
  const ascoltatori = [];
  let pronto = false;
  let inCoda = false;

  function nascosto(el) { return !!el.closest('[hidden]'); }
  function eseguiDisegno(nome, el) {
    const d = disegni[nome];
    if (!d) return;
    try {
      if (typeof d === 'function') { d(el); return; }
      let m = montati.get(el);
      if (!m || m.nome !== nome) {
        el.replaceChildren();
        m = { nome, made: d.mount ? d.mount(el) : undefined };
        montati.set(el, m);
      }
      if (d.update) d.update(el, m.made);
    } catch (e) {
      console.error('disegno', nome, e);
      const m = montati.get(el);
      if (m && d.unmount) { try { d.unmount(el, m.made); } catch (e2) { /* niente */ } }
      montati.delete(el);
    }
  }
  function ridisegnaOra() {
    inCoda = false;
    if (!pronto) return;
    for (const fn of ascoltatori) { try { fn(); } catch (e) { console.error('onData', e); } }
    document.querySelectorAll('[data-draw]').forEach((el) => {
      if (nascosto(el)) return;
      if (el.parentElement && el.parentElement.closest('[data-draw]') && !el.closest('[data-draw-libero]')) return; // un disegno dentro un altro non si chiama (salvo i pannelli spostati dentro, segnati data-draw-libero)
      eseguiDisegno(el.getAttribute('data-draw'), el);
    });
  }
  function ridisegna() { if (inCoda) return; inCoda = true; requestAnimationFrame(ridisegnaOra); }

  const dash = {
    data: datiDi,
    calc(id, def) { calcs[id] = { inputs: def.inputs || [], fn: def.fn }; },
    loader() { /* non usato da queste pagine */ },
    draw(nome, fn) {
      if (fn === undefined) {
        document.querySelectorAll('[data-draw="' + CSS.escape(nome) + '"]').forEach((el) => { if (!nascosto(el)) eseguiDisegno(nome, el); });
        return;
      }
      disegni[nome] = fn;
      if (pronto) ridisegna();
    },
    onData(fn) { ascoltatori.push(fn); if (pronto) { try { fn(); } catch (e) { console.error(e); } } },
    params() { return Object.assign({}, params); },
    setParams(o) {
      for (const [k, v] of Object.entries(o || {})) { if (v == null) delete params[k]; else params[k] = v; }
      scrivi('params', params); aggiornaLink(false); versione++; ridisegna();
    },
    resetParams() { params = Object.assign({}, PARAM_DEF); scrivi('params', params); aggiornaLink(false); versione++; ridisegna(); },
    // una scheda nuova è un passo nella cronologia: il tasto «indietro» torna alla scheda di prima
    setLink(nome) {
      const nuovo = (nome || '') !== (schedaLink || '');
      schedaLink = nome || '';
      if (!pronto && !location.hash) return; // all'apertura senza # la pagina resta in cima: il link si scrive al primo cambio
      aggiornaLink(pronto && nuovo);
    },
    refresh() { /* i file sono fissi: niente da rifare */ },
    get colors() { return COLORI[temaAttivo()].slice(); },
  };
  window.dash = dash;

  // ── salvataggi (pronostici, risultati provvisori): solo in questo browser e nel link ──
  function docRef(path) {
    const parti = String(path).split('/');
    const id = parti.pop();
    const coll = parti.join('/');
    return {
      async get() { const d = (store[coll] || {})[id]; return d ? Object.assign({}, d) : null; },
      async set(row) {
        store[coll] = store[coll] || {};
        store[coll][id] = JSON.parse(JSON.stringify(row));
        scrivi('store', store); aggiornaLink(false); versione++; ridisegna();
      },
      async update(row) { const prima = (store[coll] || {})[id] || {}; return this.set(Object.assign({}, prima, row)); },
      async delete() {
        if (store[coll]) { delete store[coll][id]; if (!Object.keys(store[coll]).length) delete store[coll]; }
        scrivi('store', store); aggiornaLink(false); versione++; ridisegna();
      },
    };
  }
  const db = {
    doc: docRef,
    collection(path) {
      return {
        doc: (id) => docRef(path + '/' + id),
        async add(row) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); await docRef(path + '/' + id).set(row); return { id }; },
      };
    },
  };
  window.claude = window.claude || {};
  window.claude.use = async (nome) => {
    if (nome === 'db') return db;
    if (nome === 'user') return { id: async () => 'me', name: async () => '' };
    throw new Error('Non disponibile su questo sito: ' + nome);
  };

  // ── avvio ──
  window.FIR_TEMA = {
    attivo: temaAttivo,
    cambia() {
      const nuovo = temaAttivo() === 'scuro' ? 'chiaro' : 'scuro';
      document.documentElement.setAttribute('data-tema', nuovo);
      try { localStorage.setItem(TEMA_KEY, nuovo); } catch (e) { /* niente */ }
      ridisegna();
    },
  };
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', ridisegna);

  new MutationObserver((ms) => {
    if (ms.some((m) => m.attributeName === 'hidden' && !m.target.hidden)) ridisegna();
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
  let larghezza = window.innerWidth;
  window.addEventListener('resize', () => { if (window.innerWidth !== larghezza) { larghezza = window.innerWidth; ridisegna(); } });

  document.addEventListener('DOMContentLoaded', () => { pronto = true; ridisegnaOra(); });
})();

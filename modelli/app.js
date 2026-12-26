/* FIR — la pagina di Dati (raccolta e quote), Modelli, Forecast e Benchmark. Tutto ciò che dipende dai dati è disegnato qui. */

const FC = window.FC = window.FC || {};
FC.ORDER = ['FIR-BASE-v1.0', 'FIR-PRIOR-v0.1', 'FIR-HYB-v0.1', 'FIR-XGATT-v0.2', 'FIR-STYLE-v0.1', 'FIR-OPP-v0.1', 'FIR-XG-v0.1', 'FIR-SOT-v0.1', 'FIR-GXG-v0.1', 'FIR-ENS-v0.1', 'FIR-PK-v0.1', 'FIR-PKS-v0.1', 'FIR-SOTK-v0.1', 'FIR-XGATT-v0.1', 'MKT-onexbet', 'MKT-pinnacle', 'FIR-TEAM-v0.1', 'FIR-CORNERS-v0.1', 'FIR-CARDS-v0.1', 'FIR-CORNERS-BASE-v0.1', 'FIR-CARDS-BASE-v0.1'];
FC.live = (r) => (r.dal_vivo != null ? r.dal_vivo : r.scopo !== 'RESEARCH');
FC.SEL = { '1X2': ['1', 'X', '2'], 'OU2.5': ['O2.5', 'U2.5'], 'BTTS': ['YES', 'NO'] };
FC.SEL_LABEL = { '1': '1 (vince la squadra di casa)', 'X': 'X (pareggio)', '2': '2 (vince la squadra in trasferta)',
  'O2.5': 'Over 2,5 (3 gol o più)', 'U2.5': 'Under 2,5', 'YES': 'Sì, entrambe segnano', 'NO': 'No' };
FC.MET_LABEL = { log_loss: 'Log-loss', brier: 'Brier', rps: 'RPS' };

FC.color = (f) => {
  let i = FC.ORDER.indexOf(f);
  if (i < 0) { FC.ORDER.push(f); i = FC.ORDER.length - 1; }
  return dash.colors[i % dash.colors.length];
};
FC.isMkt = (f) => String(f).startsWith('MKT-');
FC.sortFonti = (xs) => [...xs].sort((a, b) => ((FC.ORDER.indexOf(a) + 1) || 99) - ((FC.ORDER.indexOf(b) + 1) || 99) || (a < b ? -1 : 1));
FC.p = () => dash.params() || {};
FC.num = (x, d) => (x == null || isNaN(x)) ? '—'
  : Number(x).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
FC.signed = (x, d) => (x == null || isNaN(x)) ? '—' : (x > 0 ? '+' : x < 0 ? '-' : '') + FC.num(Math.abs(x), d);
FC.pct = (x) => (x == null || isNaN(x)) ? '—' : FC.num(x * 100, 1) + '%';
FC.utc = (s) => (s ? String(s).replace('T', ' ').replace(/(:\d\d)(\.\d+)?(Z|\+00:00)$/, '$1').slice(0, 16) : '—');
FC.rome = (d) => new Date(d).toLocaleString('it-IT', { timeZone: 'Europe/Rome', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

FC.el = (tag, attrs, kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null) continue;
    if (k === 'text') e.textContent = v;
    else if (k === 'cls') e.className = v;
    else e.setAttribute(k, v);
  }
  for (const c of [].concat(kids || [])) if (c != null) e.append(c);
  return e;
};
FC.where = (col, val) => `${col}=${encodeURIComponent(String(val)).replace(/%20/g, ' ')}`;

/* stato d'insieme di più sorgenti: 'ok', 'loading' o 'error' */
FC.state = (...ids) => {
  const s = ids.map((id) => dash.data(id).status);
  if (s.every((x) => x === 'ok')) return 'ok';
  if (s.some((x) => x === 'error' || x === 'missing')) return 'error';
  return 'loading';
};
FC.placeholder = (el, st, text) => {
  el.classList.toggle('dash-skeleton', st === 'loading');
  el.replaceChildren();
  if (st === 'error') el.append(FC.el('p', { cls: 'fc-empty', text: text || 'Questi dati non si sono caricati.' }));
};

/* tooltip dentro il proprio grafico */
FC.tip = (box) => {
  const t = FC.el('div', { cls: 'fc-tip', hidden: '' });
  box.append(t);
  return {
    show(ev, lines) {
      t.replaceChildren(...lines.map((l, i) => FC.el('div', { cls: i ? 'fc-tip-m' : '', text: l })));
      t.hidden = false;
      const r = box.getBoundingClientRect(), z = box.offsetWidth ? r.width / box.offsetWidth || 1 : 1; // z: ingrandimento del monitor grande
      const x = (ev.clientX - r.left) / z, y = (ev.clientY - r.top) / z;
      const w = t.offsetWidth, h = t.offsetHeight;
      t.style.left = Math.max(0, Math.min(r.width / z - w, x + 12)) + 'px';
      t.style.top = Math.max(0, y - h - 10) + 'px';
    },
    hide() { t.hidden = true; },
  };
};
FC.measure = (svg, texts) => {
  const g = svg.append('g').attr('opacity', 0);
  let m = 0;
  texts.forEach((s) => { const n = g.append('text').text(s).node(); m = Math.max(m, n.getComputedTextLength()); });
  g.remove();
  return m;
};

/* benchmark predefinito: un OFFICIAL se c'è, altrimenti il più recente */
FC.bmList = (rows) => [...new Map(rows.map((r) => [r.benchmark, r])).values()]
  .sort((a, b) => (b.scopo === 'OFFICIAL') - (a.scopo === 'OFFICIAL') || (b.eseguito > a.eseguito ? 1 : -1));
FC.bmPick = () => {
  const d = dash.data('benchmark');
  const list = d.status === 'ok' ? FC.bmList(d.data) : [];
  const want = FC.p().bm;
  return list.find((r) => r.benchmark === want) || list[0] || null;
};
FC.bmMk = () => FC.p().bm_mk || '1X2';
FC.bmMet = () => { const m = FC.p().bm_met || 'log_loss'; return m === 'rps' && FC.bmMk() !== '1X2' ? 'log_loss' : m; };

/* ── valori derivati ─────────────────────────────────────────── */

dash.calc('riepilogo', {
  title: 'Riepilogo', description: 'Modelli per ruolo, prossima giornata e candidati che battono il metro al backtest.',
  inputs: ['modelli', 'giornate'],
  fn: (modelli, giornate) => {
    const next = giornate.find((g) => g.stato !== 'conclusa') || giornate[giornate.length - 1];
    const best = modelli.filter((m) => m.backtest_delta_logloss_1x2 != null && m.backtest_es
      && (m.backtest_riferimento || 'FIR-BASE-v1.0') === 'FIR-BASE-v1.0'
      && m.backtest_delta_logloss_1x2 / m.backtest_es <= -2).map((m) => m.modello);
    return [{
      ufficiali: modelli.filter((m) => m.ruolo === 'UFFICIALE').length,
      in_prova: modelli.filter((m) => m.ruolo === 'IN PROVA').length,
      prova_vivo: modelli.filter((m) => m.ruolo === 'PROVA DAL VIVO').length,
      prova_vivo_nomi: modelli.filter((m) => m.ruolo === 'PROVA DAL VIVO').map((m) => m.modello).join(', ') || 'nessuno',
      scartati: modelli.filter((m) => m.ruolo === 'RESPINTO' || m.ruolo === 'DEPRECATO').length,
      giornata: next ? next.giornata : null,
      concluse: next ? next.partite_concluse : null,
      partite: next ? next.partite : null,
      migliori: best.length ? best.join(', ') + ' (log-loss 1X2, oltre 2 errori standard)' : 'nessun modello',
    }];
  },
});

dash.calc('bm_giornate', {
  title: 'Punteggio medio per giornata', description: 'Media della metrica scelta per fonte e giornata, nel benchmark scelto.',
  inputs: ['benchmark'],
  fn: (benchmark) => {
    const p = dash.params() || {};
    const list = [...new Map(benchmark.map((r) => [r.benchmark, r])).values()]
      .sort((a, b) => (b.scopo === 'OFFICIAL') - (a.scopo === 'OFFICIAL') || (b.eseguito > a.eseguito ? 1 : -1));
    const bm = (list.find((r) => r.benchmark === p.bm) || list[0] || {}).benchmark;
    const mk = p.bm_mk || '1X2';
    const met = p.bm_met === 'rps' && mk !== '1X2' ? 'log_loss' : (p.bm_met || 'log_loss');
    const acc = new Map();
    for (const r of benchmark) {
      if (r.benchmark !== bm || r.mercato !== mk || r[met] == null) continue;
      const k = r.giornata + '|' + r.fonte;
      const a = acc.get(k) || { giornata: r.giornata, fonte: r.fonte, tipo: r.tipo, somma: 0, n: 0 };
      a.somma += r[met]; a.n += 1; acc.set(k, a);
    }
    return [...acc.values()].map((a) => ({ giornata: a.giornata, fonte: a.fonte, tipo: a.tipo, n: a.n, media: a.somma / a.n }))
      .sort((a, b) => a.giornata - b.giornata);
  },
});

dash.calc('bm_medie', {
  title: 'Medie del benchmark', description: 'Media della metrica scelta per fonte, sull’intero benchmark scelto.',
  inputs: ['benchmark'],
  fn: (benchmark) => {
    const p = dash.params() || {};
    const list = [...new Map(benchmark.map((r) => [r.benchmark, r])).values()]
      .sort((a, b) => (b.scopo === 'OFFICIAL') - (a.scopo === 'OFFICIAL') || (b.eseguito > a.eseguito ? 1 : -1));
    const bm = (list.find((r) => r.benchmark === p.bm) || list[0] || {}).benchmark;
    const mk = p.bm_mk || '1X2';
    const met = p.bm_met === 'rps' && mk !== '1X2' ? 'log_loss' : (p.bm_met || 'log_loss');
    const acc = new Map();
    for (const r of benchmark) {
      if (r.benchmark !== bm || r.mercato !== mk || r[met] == null) continue;
      const a = acc.get(r.fonte) || { fonte: r.fonte, tipo: r.tipo, somma: 0, n: 0 };
      a.somma += r[met]; a.n += 1; acc.set(r.fonte, a);
    }
    return [...acc.values()].map((a) => ({ fonte: a.fonte, tipo: a.tipo, n: a.n, media: a.somma / a.n }))
      .sort((a, b) => a.media - b.media);
  },
});

FC.MK = [
  ['1X2', '1X2', 'chi vince'], ['DC1X', 'Doppia chance 1X', 'chi vince'], ['DCX2', 'Doppia chance X2', 'chi vince'],
  ['DC12', 'Doppia chance 12 (no pareggio)', 'chi vince'], ['AH-H1.5', 'Casa vince di 2+', 'chi vince'],
  ['AH-A1.5', 'Ospite vince di 2+', 'chi vince'], ['OU0.5', 'Over/Under 0,5', 'quanti gol'], ['OU1.5', 'Over/Under 1,5', 'quanti gol'],
  ['OU2.5', 'Over/Under 2,5', 'quanti gol'], ['OU3.5', 'Over/Under 3,5', 'quanti gol'], ['OU4.5', 'Over/Under 4,5', 'quanti gol'],
  ['BTTS', 'Entrambe segnano', 'per squadra'], ['CS-H', 'Porta inviolata casa', 'per squadra'],
  ['CS-A', 'Porta inviolata ospite', 'per squadra'], ['TG-H1.5', 'Casa segna 2+', 'per squadra'],
  ['TG-H2.5', 'Casa segna 3+', 'per squadra'], ['TG-A1.5', 'Ospite segna 2+', 'per squadra'], ['TG-A2.5', 'Ospite segna 3+', 'per squadra'],
];
FC.mkLabel = (k) => (FC.MK.find((m) => m[0] === k) || [k, k])[1];

dash.calc('bm_superfici', {
  title: 'Il migliore per superficie',
  description: 'Una riga per mercato del benchmark scelto: il modello con la log-loss media più bassa e, per ogni fonte, la differenza a coppie contro il riferimento scelto (Δ < 0 = meglio) con errore standard.',
  inputs: ['benchmark'],
  fn: (benchmark) => {
    const p = dash.params() || {};
    const list = [...new Map(benchmark.map((r) => [r.benchmark, r])).values()]
      .sort((a, b) => (b.scopo === 'OFFICIAL') - (a.scopo === 'OFFICIAL') || (b.eseguito > a.eseguito ? 1 : -1));
    const bm = (list.find((r) => r.benchmark === p.bm) || list[0] || {}).benchmark;
    const rows = benchmark.filter((r) => r.benchmark === bm && r.log_loss != null);
    const fonti = [...new Set(rows.map((r) => r.fonte))];
    const models = fonti.filter((f) => !FC.isMkt(f));
    const ref = models.includes(p.bm_ref) ? p.bm_ref : (models.includes('FIR-BASE-v1.0') ? 'FIR-BASE-v1.0' : models[0]);
    const by = new Map();
    for (const r of rows) {
      const k = r.mercato + '|' + r.fonte;
      if (!by.has(k)) by.set(k, new Map());
      by.get(k).set(r.giornata + '|' + r.partita, r.log_loss);
    }
    const order = FC.MK.map((m) => m[0]);
    const markets = [...new Set(rows.map((r) => r.mercato))].sort((a, b) => ((order.indexOf(a) + 1) || 99) - ((order.indexOf(b) + 1) || 99));
    return markets.map((mk) => {
      const meta = FC.MK.find((m) => m[0] === mk) || [mk, mk, ''];
      const o = { mercato: mk, superficie: meta[1], componente: meta[2], riferimento: ref, fonti: [] };
      const rs = by.get(mk + '|' + ref);
      let best = null;
      for (const f of FC.sortFonti(fonti)) {
        const fs = by.get(mk + '|' + f);
        if (!fs) continue;
        const vals = [...fs.values()];
        const media = vals.reduce((s, x) => s + x, 0) / vals.length;
        if (!FC.isMkt(f) && (best == null || media < best.media)) best = { f, media };
        if (f === ref || !rs) continue;
        const d = [];
        for (const [k, v] of fs) if (rs.has(k)) d.push(v - rs.get(k));
        if (d.length < 2) continue;
        const m = d.reduce((s, x) => s + x, 0) / d.length;
        const se = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (d.length - 1) / d.length);
        o['d_' + f] = m; o['es_' + f] = se; o.fonti.push(f);
        o.n = d.length;
      }
      o.migliore = best ? best.f : '';
      const zb = best && best.f !== ref && o['es_' + best.f] ? o['d_' + best.f] / o['es_' + best.f] : null;
      o.campione = zb != null && zb <= -2 && !(Math.abs(o['d_' + best.f]) < 1e-4) ? best.f : ref;
      return o;
    });
  },
});

/* ── schede e controlli statici ──────────────────────────────── */

/* il menu del sito ha cinque passi (Dati, Modelli, Forecast, Benchmark, Giocate): questa pagina ne contiene quattro.
   Per ogni sezione: a che passo appartiene; per ogni passo: titolo e frase in cima. */
FC.PASSO_DI = { dati: 'dati', quote: 'dati', modelli: 'modelli', forecast: 'forecast', sintesi: 'benchmark', superfici: 'benchmark', benchmark: 'benchmark', vivo: 'benchmark' };
FC.PASSI = {
  dati: ['Dati', 'Quando e come raccogliamo i dati, e come si muovono le quote.'],
  modelli: ['Modelli', 'Quali modelli ci sono, che dati usano e quanto possono crescere. Le quote non entrano nei modelli: servono solo a misurarli.'],
  forecast: ['Forecast', 'Che cosa prevede ogni modello per la giornata, prima delle partite.'],
  benchmark: ['Benchmark', 'Chi ha sbagliato meno, fra i modelli e contro il mercato, con previsioni fatte prima delle partite.'],
};
FC.passo = (id) => {
  const k = FC.PASSO_DI[id], qui = (a, si) => { if (si) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); };
  document.querySelectorAll('.sito-passi a[data-passo]').forEach((a) => qui(a, a.dataset.passo === k));
  document.querySelectorAll('.sito-sotto').forEach((n) => { n.hidden = n.dataset.passo !== k; });
  document.querySelectorAll('.sito-sotto a').forEach((a) => qui(a, a.dataset.go === id));
  // sul telefono la riga scorre: la voce aperta si vede sempre intera
  const voce = document.querySelector('.sito-sotto:not([hidden]) a[aria-current]');
  if (voce) voce.parentElement.scrollLeft = voce.offsetLeft - (voce.parentElement.clientWidth - voce.offsetWidth) / 2;
  document.getElementById('passo-titolo').textContent = FC.PASSI[k][0];
  document.getElementById('passo-guida').textContent = FC.PASSI[k][1];
  document.title = 'FIR — ' + FC.PASSI[k][0];
};

FC.current = 'sintesi';
FC.open = (id) => {
  // un link a un punto dentro una sezione (per esempio #titolo-decisioni) apre la sua sezione e ci va
  const punto = document.getElementById(id), sez = punto && punto.closest('.fc-section');
  id = sez ? sez.id : 'sintesi';
  if (sez && sez !== punto) requestAnimationFrame(() => punto.scrollIntoView({ block: 'start' }));
  FC.current = id;
  document.querySelectorAll('.fc-section').forEach((s) => { s.hidden = s.id !== id; });
  FC.passo(id);
  dash.setLink(id);
};
document.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (ev) => {
  ev.preventDefault();
  FC.open(a.dataset.go);
  window.scrollTo({ top: 0 });
}));
FC.open((window.FIR_LINK ? window.FIR_LINK.scheda() : (location.hash || '').slice(1)) || 'sintesi');
window.addEventListener('beforeprint', () => document.querySelectorAll('.fc-section').forEach((s) => { s.hidden = false; }));
window.addEventListener('afterprint', () => FC.open(FC.current));

const bindSelect = (sel, fn) => document.querySelectorAll(sel).forEach((s) => s.addEventListener('change', () => fn(s.value)));
bindSelect('#tl-range', (v) => dash.setParams({ tl_range: v }));
bindSelect('#bm-mk', (v) => dash.setParams({ bm_mk: v }));
bindSelect('#bm-met', (v) => dash.setParams({ bm_met: v }));
dash.onData(() => {
  const p = FC.p();
  const set = (sel, v) => document.querySelectorAll(sel).forEach((s) => { if (document.activeElement !== s) s.value = v; });
  set('#tl-range', p.tl_range || 'recente');
  set('#bm-mk', FC.bmMk());
  set('#bm-met', FC.bmMet());
  document.querySelectorAll('#bm-met option[value="rps"]').forEach((o) => { o.disabled = FC.bmMk() !== '1X2'; });
});

/* ── intestazione ────────────────────────────────────────────── */

[['lead-uff', 'ufficiali'], ['lead-prova', 'in_prova'], ['lead-scart', 'scartati'], ['lead-md', 'giornata'],
  ['lead-conc', 'concluse'], ['lead-tot', 'partite'], ['lead-best', 'migliori'],
  ['lead-vivo', 'prova_vivo'], ['lead-vivo-nomi', 'prova_vivo_nomi']].forEach(([name, field]) => {
  dash.draw(name, (el) => {
    const d = dash.data('riepilogo');
    el.textContent = d.status === 'ok' && d.data && d.data[0] && d.data[0][field] != null ? String(d.data[0][field]) : '—';
  });
});

/* ── analisi ─────────────────────────────────────────────────── */

FC.short = (f) => String(f).replace(/^FIR-/, '').replace(/-v[0-9.]+$/, '');

dash.draw('an-classifica', (tbl) => {
  const st = FC.state('analisi_classifica');
  if (st !== 'ok') return FC.placeholder(tbl, st);
  tbl.classList.remove('dash-skeleton');
  const E = FC.el;
  const rows = dash.data('analisi_classifica').data;
  const by = new Map();
  for (const r of rows) { if (!by.has(r.mercato)) by.set(r.mercato, []); by.get(r.mercato).push(r); }
  const nPos = Math.max(...rows.map((r) => r.posizione));
  const head = E('tr', {}, [E('th', { text: 'Superficie' }),
    ...Array.from({ length: nPos }, (_, i) => E('th', { cls: 'fc-c', text: (i + 1) + '°' })),
    E('th', { cls: 'fc-r', text: 'Mercato (chiusura)' })]);
  const tb = E('tbody', {});
  let comp = '';
  for (const [mk, rs] of [...by.entries()].sort((a, b) => a[1][0].ordine - b[1][0].ordine)) {
    rs.sort((a, b) => a.posizione - b.posizione);
    const r0 = rs[0];
    const w = (r) => JSON.stringify({ mercato: r.mercato, modello: r.modello });
    const cells = rs.map((r) => E('td', {
      cls: 'fc-rk' + (r.testa ? '' : ' fc-out') + (r.posizione === 1 ? ' fc-first' : ''),
      'data-source': 'analisi_classifica', 'data-field': 'modello', 'data-where': w(r),
      title: `${r.posizione}° ${r.modello} · log-loss ${FC.num(r.log_loss, 4)}` + (r.posizione > 1 ? ` · dal primo ${FC.signed(r.delta_dal_primo, 4)} ± ${FC.num(r.es, 4)} (z ${FC.signed(r.z, 1)})` : ''),
    }, [E('span', { cls: 'fc-sw', style: 'background:' + FC.color(r.modello) }), ' ', E('b', { text: FC.short(r.modello) }),
      E('div', { cls: 'fc-rk-d', text: r.posizione === 1 ? FC.num(r.log_loss, 3) : FC.signed(r.delta_dal_primo, 3) })]));
    const mcell = r0.mercato_log_loss != null
      ? E('td', { cls: 'fc-r', 'data-source': 'analisi_classifica', 'data-field': 'primo_meno_mercato', 'data-where': w(r0),
        title: `log-loss del mercato ${FC.num(r0.mercato_log_loss, 4)}; primo − mercato ${FC.signed(r0.primo_meno_mercato, 4)} ± ${FC.num(r0.primo_meno_mercato_es, 4)}` },
        [FC.num(r0.mercato_log_loss, 3), E('div', { cls: 'fc-rk-d', text: 'primo ' + FC.signed(r0.primo_meno_mercato, 3) + ' (' + FC.signed(r0.primo_meno_mercato / r0.primo_meno_mercato_es, 1) + ')' })])
      : E('td', { cls: 'fc-r fc-muted', text: '—' });
    tb.append(E('tr', { 'data-key': mk, cls: r0.componente !== comp ? 'fc-sep' : '' }, [
      E('td', {}, [E('b', { text: r0.superficie }), E('div', { cls: 'fc-rk-d', text: r0.componente })]), ...cells, mcell]));
    comp = r0.componente;
  }
  tbl.replaceChildren(E('thead', {}, head), tb);
});

dash.draw('an-lead', (el) => {
  const d = dash.data('analisi_classifica');
  if (d.status !== 'ok' || !d.data.length) return;
  const r = d.data[0];
  el.textContent = `Benchmark ${r.benchmark}, ${r.partite} partite (MD2–13, backtest nel DB di sviluppo). Le diagnosi sono descrittive: dicono dove guardare; ogni correzione si registra prima e si tara su un'altra stagione.`;
});

dash.draw('an-operativita', (tbl) => {
  const st = FC.state('analisi_modelli');
  if (st !== 'ok') return FC.placeholder(tbl, st);
  tbl.classList.remove('dash-skeleton');
  const E = FC.el;
  const head = E('tr', {}, ['Modello', 'Ruolo', 'Operatività', 'Chi vince', 'O/U 2,5', 'Dati parziali o mancanti']
    .map((t, i) => E('th', { cls: i >= 2 && i <= 4 ? 'fc-r' : '', text: t })));
  const tb = E('tbody', {});
  for (const m of dash.data('analisi_modelli').data) {
    const w = FC.where('modello', m.modello);
    const role = (m.ruolo || '').replace(/ /g, '_');
    const op = m.operativita;
    const gaps = (m.ingressi || []).filter((i) => i.copertura < 1);
    tb.append(E('tr', { 'data-key': m.modello }, [
      E('td', {}, [E('a', { href: '#an-' + m.modello, text: m.modello })]),
      E('td', {}, m.ruolo ? E('span', { cls: `fc-badge fc-r-${role}`, text: m.ruolo }) : ''),
      E('td', { cls: 'fc-r', 'data-source': 'analisi_modelli', 'data-field': 'operativita', 'data-where': w }, [
        E('span', { cls: 'fc-bar' }, E('span', { style: `width:${Math.round((op || 0) * 100)}%`, cls: op >= 0.999 ? 'fc-bar-ok' : op >= 0.6 ? 'fc-bar-mid' : 'fc-bar-low' })),
        ' ' + FC.pct(op)]),
      E('td', { cls: 'fc-r', text: m.pos_1x2 ? m.pos_1x2 + '°' : '—' }),
      E('td', { cls: 'fc-r', text: m.pos_ou25 ? m.pos_ou25 + '°' : '—' }),
      E('td', {}, gaps.length ? gaps.map((g) => E('div', { cls: 'fc-gap' }, [E('b', { text: `${g.ingresso}: ${FC.pct(g.copertura)}` }),
        ...g.lacune.map((l) => E('div', { cls: 'fc-muted', text: l }))])) : E('span', { cls: 'fc-muted', text: 'tutto ciò che dichiara è disponibile' })),
    ]));
  }
  tbl.replaceChildren(E('thead', {}, head), tb);
});

dash.draw('an-modelli', (el) => {
  const st = FC.state('analisi_modelli');
  if (st !== 'ok') return FC.placeholder(el, st);
  el.classList.remove('dash-skeleton');
  const E = FC.el;
  const cards = dash.data('analisi_modelli').data.map((m) => {
    const w = FC.where('modello', m.modello);
    const role = (m.ruolo || '').replace(/ /g, '_');
    const nums = [];
    const z = (d, s) => (d != null && s ? ` (${FC.signed(d / s, 1)})` : '');
    if (m.vs_base_1x2 != null) {
      if (m.modello !== 'FIR-BASE-v1.0') nums.push(['Chi vince vs FIR-BASE', FC.signed(m.vs_base_1x2, 3) + ' ± ' + FC.num(m.vs_base_1x2_es, 3) + z(m.vs_base_1x2, m.vs_base_1x2_es)]);
      if (m.vs_mercato_1x2 != null) nums.push(['Chi vince vs mercato', FC.signed(m.vs_mercato_1x2, 3) + ' ± ' + FC.num(m.vs_mercato_1x2_es, 3) + z(m.vs_mercato_1x2, m.vs_mercato_1x2_es)]);
      if (m.modello !== 'FIR-BASE-v1.0') nums.push(['O/U 2,5 vs FIR-BASE', FC.signed(m.vs_base_ou25, 3) + ' ± ' + FC.num(m.vs_base_ou25_es, 3) + z(m.vs_base_ou25, m.vs_base_ou25_es)]);
      nums.push(['Temperatura 1X2', FC.num(m.temperatura, 2) + (m.temperatura < 1 ? ' (troppo prudente)' : '')]);
      nums.push(['Gol in casa attesi / segnati', FC.num(m.gol_casa_attesi, 2) + ' / ' + FC.num(m.gol_casa_segnati, 2)]);
      nums.push(['Over 2,5 previsto / avvenuto', FC.pct(m.over25_prevista) + ' / ' + FC.pct(m.over25_avvenuta)]);
      nums.push(['Pareggi previsti / avvenuti', FC.pct(m.pareggi_previsti) + ' / ' + FC.pct(m.pareggi_avvenuti)]);
      if (m.modello !== 'FIR-BASE-v1.0') nums.push(['Chi vince vs BASE per fasi', Object.entries(m.fasi || {}).sort((x, y) => parseInt(x[0].slice(2), 10) - parseInt(y[0].slice(2), 10)).map(([k, v]) => `${k.replace('MD', '')}: ${FC.signed(v, 3)}`).join(' · ')]);
      if (m.squadre_peggiori && m.squadre_peggiori.length) nums.push(['Dove perde di più col mercato', m.squadre_peggiori.join(', ')]);
    }
    const dl = E('dl', { cls: 'fc-mdl' });
    nums.forEach(([k, v]) => dl.append(E('dt', { text: k }), E('dd', { text: v })));
    const list = (title, items, field) => [E('h4', { cls: 'fc-h4', text: title }),
      E('ul', { cls: 'fc-ul', 'data-source': 'analisi_modelli', 'data-field': field, 'data-where': w }, items.map((t) => E('li', { text: t })))];
    return E('article', { cls: `fc-mcard fc-r-${role}`, id: 'an-' + m.modello }, [
      E('div', { cls: 'fc-mtop' }, [E('span', { cls: 'fc-mname', text: m.modello }),
        m.ruolo ? E('span', { cls: `fc-badge fc-r-${role}`, text: m.ruolo }) : null]),
      E('div', { cls: 'fc-mfam' }, `operatività ${FC.pct(m.operativita)}` + (m.pos_1x2 ? ` · ${m.pos_1x2}° su chi vince · ${m.pos_ou25}° su O/U 2,5` : ' · mai valutato al backtest')),
      E('p', { cls: 'fc-mhyp', 'data-source': 'analisi_modelli', 'data-field': 'sintesi', 'data-where': w, text: m.sintesi }),
      nums.length ? dl : null,
      ...list('Diagnosi', m.diagnosi || [], 'diagnosi'),
      ...list('Come migliorarlo', m.come_migliorare || [], 'come_migliorare'),
    ]);
  });
  el.replaceChildren(...cards);
});

dash.draw('an-comuni', (el) => {
  const st = FC.state('analisi_comuni');
  if (st !== 'ok') return FC.placeholder(el, st);
  el.classList.remove('dash-skeleton');
  const E = FC.el;
  el.replaceChildren(...dash.data('analisi_comuni').data.map((c) => {
    const w = FC.where('n', c.n);
    return E('article', { cls: 'fc-card fc-ccard' + (c.priorita === 0 ? ' fc-ccard-main' : '') }, [
      E('div', { cls: 'fc-mtop' }, [E('b', { 'data-source': 'analisi_comuni', 'data-field': 'titolo', 'data-where': w, text: c.titolo }),
        c.priorita ? E('span', { cls: 'fc-badge', text: 'priorità ' + c.priorita }) : null]),
      E('p', { 'data-source': 'analisi_comuni', 'data-field': 'testo', 'data-where': w, text: c.testo }),
      c.come_migliorare ? E('p', { cls: 'fc-muted' }, [E('b', { text: 'Come migliorare: ' }), c.come_migliorare]) : null,
    ]);
  }));
});

/* ── modelli ─────────────────────────────────────────────────── */

/* modelli G8: il criterio registrato, componente per componente, e la prova dal vivo */
/* un campo con una lista di oggetti arriva come testo JSON */
FC.arr = (x) => {
  if (Array.isArray(x)) return x;
  if (typeof x !== 'string' || !x) return [];
  try { const v = JSON.parse(x); return Array.isArray(v) ? v : []; } catch (e) { return []; }
};
FC.g8Block = (m, w) => {
  const E = FC.el;
  const z = (d, s) => (d != null && s ? FC.signed(d / s, 1) : '—');
  const parts = FC.arr(m.verdetto_g8).map((c) => E('p', {}, [
    E('b', { text: c.componente }), ' contro ', E('code', { text: c.riferimento }), ` (${c.misura}): storico 2020/21–2025/26 Δ `,
    E('b', { text: FC.signed(c.storico_delta, 3) }), ` ± ${FC.num(c.storico_es, 3)} (${z(c.storico_delta, c.storico_es)} e.s., ${FC.num(c.storico_n, 0)} partite) · 26/27 MD2–13 Δ `,
    E('b', { text: FC.signed(c.bt_delta, 3) }), ` ± ${FC.num(c.bt_es, 3)} (${z(c.bt_delta, c.bt_es)} e.s., ${c.bt_n == null ? '—' : c.bt_n} partite) → `,
    E('b', { cls: c.in_prova ? 'fc-good' : 'fc-warn', text: c.esito }), '.',
  ]));
  const live = FC.arr(m.dal_vivo_g8).map((v) => E('p', { cls: 'fc-muted' },
    `Dal vivo ${v.giornate}: ${v.n} di ${v.partite} partite con esito` +
    (v.delta != null ? ` · Δ ${FC.signed(v.delta, 3)} ± ${FC.num(v.es, 3)} (${z(v.delta, v.es)} e.s.)` : '') + ` · ${v.nota}.`));
  return E('div', { cls: 'fc-mbt fc-g8', 'data-source': 'modelli', 'data-field': 'verdetto_g8', 'data-where': w }, [
    E('p', { cls: 'fc-muted', text: 'Criterio registrato (G8): in prova dal vivo se lo storico batte il riferimento di almeno 2 e.s. e il backtest 26/27 non lo contraddice (meno di +1 e.s.).' }),
    ...parts, ...live]);
};

dash.draw('model-cards', (el) => {
  const st = FC.state('modelli');
  if (st !== 'ok') return FC.placeholder(el, st);
  el.classList.remove('dash-skeleton');
  const E = FC.el;
  const cards = dash.data('modelli').data.map((m) => {
    const w = FC.where('modello', m.modello);
    const mk = (field, text, tag = 'span') => E(tag, { 'data-source': 'modelli', 'data-field': field, 'data-where': w, text });
    const role = m.ruolo.replace(/ /g, '_');
    const dl = E('dl', { cls: 'fc-mdl' });
    const row = (label, node) => dl.append(E('dt', { text: label }), E('dd', {}, node));
    row('Forza da', mk('forza_da', m.forza_da));
    row('Contrazione verso', mk('contrazione_verso', m.contrazione_verso));
    row('Avversario', mk('aggiustamento_avversario', m.aggiustamento_avversario));
    if (m.k_testo) {
      row('Contrazione (K)', mk('k_testo', m.k_testo));
      row('Distribuzione', mk('griglia', String(m.griglia)));
    } else {
      row('K · griglia', E('span', {}, [mk('k', FC.num(m.k, 0)), ' partite fittizie · ', mk('griglia', String(m.griglia)), '×', String(m.griglia)]));
    }
    row('Dati usati', mk('dati_usati', m.dati_usati));
    row('Dove vive', E('span', {}, [mk('dove', m.dove), ' (fir.db: ', mk('stato_fir_db', m.stato_fir_db), ', sviluppo: ', mk('stato_shadow_db', m.stato_shadow_db), ')']));
    row('Forecast', E('span', {}, [mk('run_dal_vivo', String(m.run_dal_vivo)), ' dal vivo · ', mk('run_backtest', String(m.run_backtest)), ' di backtest']));

    let bt;
    if (FC.arr(m.verdetto_g8).length) {
      bt = FC.g8Block(m, w);
    } else if (m.backtest_delta_logloss_1x2 != null) {
      const z = m.backtest_es ? m.backtest_delta_logloss_1x2 / m.backtest_es : 0;
      const cls = z <= -2 ? 'fc-good' : z >= 2 ? 'fc-bad' : '';
      const ref = m.backtest_riferimento || 'FIR-BASE-v1.0';
      const verdict = (z <= -2 ? 'migliore di ' : z >= 2 ? 'peggiore di ' : 'non distinguibile da ') + ref;
      bt = E('div', { cls: 'fc-mbt' }, [
        'Backtest contro ', E('code', { text: ref }), ' su ', mk('backtest_n', String(m.backtest_n)), ' partite, log-loss 1X2: Δ ',
        E('b', { cls }, [mk('backtest_delta_logloss_1x2', FC.signed(m.backtest_delta_logloss_1x2, 3))]),
        ' ± ', mk('backtest_es', FC.num(m.backtest_es, 3)), ` (${FC.signed(z, 1)} e.s.) → `, E('b', { cls, text: verdict }), '.',
      ]);
    } else {
      bt = E('div', { cls: 'fc-mbt fc-muted', text: m.ruolo === 'UFFICIALE' ? 'È il metro: ogni backtest si misura contro di lui.' : 'Nessun backtest registrato.' });
    }
    return E('article', { cls: `fc-mcard fc-r-${role}`, id: 'modello-' + m.modello }, [
      E('div', { cls: 'fc-mtop' }, [mk('modello', m.modello, 'span'), E('span', { cls: `fc-badge fc-r-${role}`, 'data-source': 'modelli', 'data-field': 'ruolo', 'data-where': w, text: m.ruolo })]),
      E('div', { cls: 'fc-mfam' }, [mk('famiglia', m.famiglia), ' · versione ', mk('versione', m.versione)]),
      E('p', { cls: 'fc-mhyp' }, mk('ipotesi', m.ipotesi)),
      dl, bt,
      m.ultimo_cambio_stato ? E('div', { cls: 'fc-mbt fc-muted' }, mk('ultimo_cambio_stato', m.ultimo_cambio_stato)) : null,
    ]);
  });
  cards.forEach((c) => { const n = c.querySelector('[data-field="modello"]'); if (n) n.className = 'fc-mname'; });
  el.replaceChildren(...cards);
});

/* ── dati e cutoff ───────────────────────────────────────────── */

dash.draw('timeline', (el) => {
  const st = FC.state('giornate', 'fonti_dati', 'forecast_run');
  if (st !== 'ok') return FC.placeholder(el, st);
  el.classList.remove('dash-skeleton');
  el.replaceChildren();
  const G = dash.data('giornate').data, F = dash.data('fonti_dati').data, R = dash.data('forecast_run').data;
  const now = new Date();
  const recent = (FC.p().tl_range || 'recente') === 'recente';
  const x0 = recent ? d3.utcDay.offset(now, -24) : d3.utcDay.offset(new Date(d3.min(G, (g) => g.primo_calcio)), -7);
  const x1 = recent ? d3.utcDay.offset(now, 14) : d3.utcDay.offset(now, 21);
  const inR = (t) => t >= x0 && t <= x1;
  const groupBy = (rows, key) => [...d3.group(rows, key).entries()];
  const lanes = [
    { name: 'Giornate', kind: 'bar', items: G.map((g) => ({ a: new Date(g.primo_calcio), b: new Date(g.ultimo_calcio), label: 'MD' + g.giornata,
      done: g.stato === 'conclusa', tip: [`MD${g.giornata} · ${g.stato}`, `${FC.rome(g.primo_calcio)} → ${FC.rome(g.ultimo_calcio)}`, `${g.partite_concluse}/${g.partite} concluse`] }))
      .filter((d) => d.b >= x0 && d.a <= x1) },
    { name: 'Risultati acquisiti', kind: 'dot', items: F.filter((f) => f.fonte === 'Risultati acquisiti' && f.conosciuto_al)
      .map((f) => ({ t: new Date(f.conosciuto_al), tip: ['Ultimo risultato acquisito', FC.rome(f.conosciuto_al), f.dove] })) },
    { name: 'Snapshot Opta', kind: 'dot', items: F.filter((f) => f.fonte === 'Cumulati Opta per giocatore')
      .map((f) => ({ t: new Date(f.conosciuto_al), tip: [f.id, 'noto al ' + FC.rome(f.conosciuto_al), f.dove, 'usato da: ' + f.usato_da] })) },
    { name: 'Quote', kind: 'diamond', items: groupBy(F.filter((f) => f.fonte === 'Quote di mercato'), (f) => f.conosciuto_al)
      .map(([t, fs]) => ({ t: new Date(t), tip: ['Quote · ' + FC.rome(t), ...fs.map((f) => `${f.note}: ${f.dove}`)] })) },
    { name: 'Cutoff dal vivo', kind: 'tick', items: groupBy(R.filter((r) => FC.live(r)), (r) => r.cutoff)
      .map(([t, rs]) => ({ t: new Date(t), tip: ['Cutoff ' + FC.rome(t), ...rs.map((r) => `${r.modello} · MD${r.giornata} · ${r.scopo}`)] })) },
    { name: 'Cutoff backtest', kind: 'tick', items: groupBy(R.filter((r) => !FC.live(r)), (r) => r.cutoff)
      .map(([t, rs]) => ({ t: new Date(t), tip: ['Cutoff ' + FC.rome(t), ...rs.map((r) => `${r.modello} · MD${r.giornata} (backtest)`)] })) },
  ];
  lanes.forEach((l) => { if (l.kind !== 'bar') l.items = l.items.filter((d) => inR(d.t)); });

  const W = Math.max(280, el.clientWidth);
  const laneH = 34, top = 8, bottom = 26;
  const svg = d3.select(el).append('svg').attr('role', 'img')
    .attr('aria-label', 'Linea del tempo di giornate, risultati, snapshot, quote e cutoff dei forecast');
  const ml = Math.ceil(FC.measure(svg, lanes.map((l) => l.name))) + 14, mr = 12;
  const H = top + lanes.length * laneH + bottom;
  svg.attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
  const x = d3.scaleUtc().domain([x0, x1]).range([ml, W - mr]);
  const tip = FC.tip(el);
  svg.append('g').attr('class', 'fc-grid').attr('transform', `translate(0,${top})`)
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - ml) / 110))).tickSize(lanes.length * laneH).tickFormat(''))
    .call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(0,${top + lanes.length * laneH})`)
    .call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - ml) / 110))).tickFormat(d3.utcFormat('%d/%m')));

  lanes.forEach((l, i) => {
    const y = top + i * laneH + laneH / 2;
    svg.append('text').attr('x', 0).attr('y', y).attr('dy', '0.32em').attr('class', 'fc-strong').text(l.name);
    const g = svg.append('g');
    const on = (sel) => sel.style('cursor', 'default')
      .on('mouseenter mousemove click', (ev, d) => tip.show(ev, d.tip)).on('mouseleave', () => tip.hide());
    if (l.kind === 'bar') {
      const bars = g.selectAll('g').data(l.items).join('g');
      bars.append('rect').attr('x', (d) => Math.max(ml, x(d.a))).attr('y', y - 9)
        .attr('width', (d) => Math.max(3, Math.min(W - mr, x(d.b)) - Math.max(ml, x(d.a)))).attr('height', 18).attr('rx', 3)
        .style('fill', (d) => d.done ? 'var(--cds-chart-muted)' : dash.colors[0]).call(on);
      bars.append('text').attr('x', (d) => Math.max(ml, x(d.a)) + 4).attr('y', y).attr('dy', '0.32em')
        .text((d) => (Math.min(W - mr, x(d.b)) - Math.max(ml, x(d.a)) > 34 ? d.label : '')).style('pointer-events', 'none');
      bars.append('text').attr('x', (d) => Math.max(ml, x(d.a))).attr('y', y - 12)
        .text((d) => (Math.min(W - mr, x(d.b)) - Math.max(ml, x(d.a)) > 34 ? '' : d.label)).style('pointer-events', 'none');
    } else if (l.kind === 'dot') {
      g.selectAll('circle').data(l.items).join('circle').attr('cx', (d) => x(d.t)).attr('cy', y).attr('r', 5)
        .style('fill', dash.colors[1]).call(on);
    } else if (l.kind === 'diamond') {
      g.selectAll('path').data(l.items).join('path').attr('transform', (d) => `translate(${x(d.t)},${y})`)
        .attr('d', d3.symbol(d3.symbolDiamond, 70)).style('fill', 'var(--color-bg)').style('stroke', dash.colors[2]).style('stroke-width', 2).call(on);
    } else {
      g.selectAll('line').data(l.items).join('line').attr('x1', (d) => x(d.t)).attr('x2', (d) => x(d.t))
        .attr('y1', y - 10).attr('y2', y + 10).style('stroke', dash.colors[3]).style('stroke-width', 3).call(on);
    }
  });
  if (inR(now)) {
    svg.append('line').attr('class', 'fc-ref').attr('x1', x(now)).attr('x2', x(now)).attr('y1', top - 4).attr('y2', top + lanes.length * laneH);
    svg.append('text').attr('x', x(now) + 4).attr('y', top + 2).attr('dy', '0.6em').text('adesso');
  }
});

dash.draw('fonti-table', (tb) => {
  const d = dash.data('fonti_dati');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const E = FC.el;
  tb.append(...d.data.map((r) => E('tr', { 'data-key': r.id }, [
    E('td', { text: r.fonte }), E('td', {}, E('code', { text: r.id })), E('td', { text: FC.utc(r.conosciuto_al) }),
    E('td', { text: r.stato }), E('td', { cls: 'fc-wrap', text: r.dove }), E('td', { cls: 'fc-wrap', text: r.usato_da }), E('td', { text: r.note || '' }),
  ])));
});

dash.draw('giornate-table', (tb) => {
  const d = dash.data('giornate');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const E = FC.el;
  tb.append(...d.data.map((g) => E('tr', { 'data-key': String(g.giornata) }, [
    E('td', { cls: 'fc-r', text: String(g.giornata) }), E('td', { text: FC.utc(g.primo_calcio) }), E('td', { text: FC.utc(g.ultimo_calcio) }),
    E('td', { text: g.stato }), E('td', { cls: 'fc-r', text: `${g.partite_concluse}/${g.partite}` }),
    E('td', { cls: 'fc-wrap', text: g.forecast || '—' }), E('td', { cls: 'fc-r', text: String(g.benchmark) }),
  ])));
});

/* ── legenda (la usa il benchmark) ───────────────────────────── */

FC.legend = (el, fonti) => {
  el.replaceChildren(...fonti.map((f) => FC.el('span', { cls: 'fc-key' }, [
    FC.el('span', { cls: 'fc-sw' + (FC.isMkt(f) ? ' fc-mkt' : ''), style: FC.isMkt(f) ? `color:${FC.color(f)}` : `background:${FC.color(f)}` }),
    f + (FC.isMkt(f) ? ' (mercato)' : ''),
  ])));
};

/* ── benchmark ───────────────────────────────────────────────── */

dash.draw('bm-pick', (s) => {
  const d = dash.data('benchmark');
  const list = d.status === 'ok' ? FC.bmList(d.data) : [];
  s.replaceChildren(...list.map((r) => new Option(r.etichetta, r.benchmark)));
  const cur = FC.bmPick();
  if (cur) s.value = cur.benchmark;
  s.onchange = () => dash.setParams({ bm: s.value });
});

dash.draw('bm-forest', (el) => {
  const st = FC.state('benchmark_confronti', 'benchmark');
  if (st !== 'ok') return FC.placeholder(el, st);
  el.classList.remove('dash-skeleton');
  el.replaceChildren();
  const bm = FC.bmPick(), mk = FC.bmMk(), met = FC.bmMet();
  const rows = bm ? dash.data('benchmark_confronti').data
    .filter((r) => r.benchmark === bm.benchmark && r.mercato === mk && r.metrica === met)
    .sort((a, b) => (a.tipo_riferimento > b.tipo_riferimento ? 1 : -1) || FC.ORDER.indexOf(a.candidato) - FC.ORDER.indexOf(b.candidato)) : [];
  if (!rows.length) { el.append(FC.el('p', { cls: 'fc-empty', text: 'Questo benchmark non ha confronti per questa scelta (un solo modello, o mercato non coperto).' })); return; }
  const W = Math.max(280, el.clientWidth);
  const svg = d3.select(el).append('svg').attr('role', 'img')
    .attr('aria-label', `Differenze a coppie di ${FC.MET_LABEL[met]} sul mercato ${mk}, con intervallo di due errori standard`);
  const label = (r) => `${r.candidato} vs ${r.riferimento}`;
  const val = (r) => `Δ ${FC.signed(r.delta, 4)} ± ${FC.num(r.es, 4)}` + (r.es ? ` · ${FC.signed(r.delta / r.es, 1)} e.s.` : '') + ` · n=${r.n}`;
  const compact = W < 640;
  const lw = compact ? 0 : Math.ceil(FC.measure(svg, rows.map(label))) + 12;
  const vw = compact ? 0 : Math.ceil(FC.measure(svg, rows.map(val))) + 12;
  const rowH = compact ? 50 : 30, top = 6, bottom = 26;
  const H = top + rows.length * rowH + bottom;
  svg.attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`);
  const lim = d3.max(rows, (r) => Math.abs(r.delta) + 2 * (r.es || 0)) * 1.1 || 0.01;
  const x = d3.scaleLinear().domain([-lim, lim]).range([lw + 8, W - vw - 8]).nice();
  const tip = FC.tip(el);
  svg.append('g').attr('transform', `translate(0,${top + rows.length * rowH})`).call(d3.axisBottom(x).ticks(W < 420 ? 3 : 6).tickFormat((v) => FC.signed(v, 2)));
  svg.append('line').attr('class', 'fc-ref').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top).attr('y2', top + rows.length * rowH);
  rows.forEach((r, i) => {
    const y0 = top + i * rowH, y = compact ? y0 + rowH - 12 : y0 + rowH / 2;
    const z = r.es ? r.delta / r.es : 0;
    const col = z <= -2 ? 'var(--color-ok)' : z >= 2 ? 'var(--color-bad)' : 'var(--cds-chart-muted)';
    svg.append('text').attr('x', compact ? x.range()[0] : 0).attr('y', compact ? y0 + 12 : y).attr('dy', compact ? 0 : '0.32em').attr('class', 'fc-strong').text(label(r));
    if (compact) svg.append('text').attr('x', W).attr('y', y0 + 12).attr('text-anchor', 'end').text(val(r));
    else svg.append('text').attr('x', W).attr('y', y).attr('dy', '0.32em').attr('text-anchor', 'end').text(val(r));
    const g = svg.append('g').style('cursor', 'default');
    g.append('line').attr('x1', x(r.delta - 2 * (r.es || 0))).attr('x2', x(r.delta + 2 * (r.es || 0))).attr('y1', y).attr('y2', y)
      .style('stroke', col).style('stroke-width', 2);
    g.append('circle').attr('cx', x(r.delta)).attr('cy', y).attr('r', 5).style('fill', col);
    g.append('rect').attr('x', x.range()[0]).attr('width', x.range()[1] - x.range()[0]).attr('y', y - 10).attr('height', 20).style('fill', 'transparent')
      .on('mouseenter mousemove click', (ev) => tip.show(ev, [label(r), val(r),
        `${r.candidato}: ${FC.num(r.media_candidato, 4)} · ${r.riferimento}: ${FC.num(r.media_riferimento, 4)}`,
        z <= -2 ? 'Il candidato fa meglio, oltre 2 errori standard' : z >= 2 ? 'Il candidato fa peggio, oltre 2 errori standard' : 'Differenza non distinguibile dal rumore']))
      .on('mouseleave', () => tip.hide());
  });
});

dash.draw('bm-legend', (el) => {
  const d = dash.data('bm_giornate');
  const fonti = d.status === 'ok' && d.data ? [...new Set(d.data.map((r) => r.fonte))].sort((a, b) => FC.ORDER.indexOf(a) - FC.ORDER.indexOf(b)) : [];
  FC.legend(el, fonti);
});

dash.draw('bm-trend', (el) => {
  const d = dash.data('bm_giornate');
  if (d.status !== 'ok') return FC.placeholder(el, d.status === 'loading' ? 'loading' : 'error');
  el.classList.remove('dash-skeleton');
  el.replaceChildren();
  const rows = d.data || [];
  if (!rows.length) { el.append(FC.el('p', { cls: 'fc-empty', text: 'Nessun punteggio per questa scelta.' })); return; }
  const met = FC.bmMet();
  const mds = [...new Set(rows.map((r) => r.giornata))].sort((a, b) => a - b);
  const series = [...d3.group(rows, (r) => r.fonte).entries()].sort((a, b) => FC.ORDER.indexOf(a[0]) - FC.ORDER.indexOf(b[0]));
  const W = Math.max(280, el.clientWidth), H = 260, mt = 10, mb = 26, mr = 12;
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img')
    .attr('aria-label', `${FC.MET_LABEL[met]} medio per giornata e per fonte`);
  const y = d3.scaleLinear().domain(d3.extent(rows, (r) => r.media)).nice().range([H - mb, mt]);
  const ml = Math.ceil(FC.measure(svg, y.ticks(5).map((v) => FC.num(v, 2)))) + 10;
  const x = d3.scalePoint().domain(mds).range([ml + 10, W - mr - 10]).padding(mds.length === 1 ? 0.5 : 0);
  svg.append('g').attr('class', 'fc-grid').attr('transform', `translate(${ml},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(W - ml - mr)).tickFormat('')).call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((v) => FC.num(v, 2)));
  const every = Math.ceil(mds.length / Math.max(1, Math.floor((W - ml) / 40)));
  svg.append('g').attr('transform', `translate(0,${H - mb})`)
    .call(d3.axisBottom(x).tickValues(mds.filter((m, i) => i % every === 0)).tickFormat((m) => 'MD' + m));
  const line = d3.line().x((r) => x(r.giornata)).y((r) => y(r.media));
  series.forEach(([f, rs]) => {
    rs.sort((a, b) => a.giornata - b.giornata);
    if (rs.length > 1) svg.append('path').attr('d', line(rs)).style('fill', 'none').style('stroke', FC.color(f)).style('stroke-width', 2)
      .style('stroke-dasharray', FC.isMkt(f) ? '5 4' : null);
    svg.append('g').selectAll('circle').data(rs).join('circle').attr('cx', (r) => x(r.giornata)).attr('cy', (r) => y(r.media))
      .attr('r', 3.5).style('fill', FC.color(f));
  });
  const tip = FC.tip(el);
  const hover = svg.append('line').attr('class', 'fc-ref').attr('y1', mt).attr('y2', H - mb).style('opacity', 0);
  svg.append('rect').attr('x', ml).attr('y', mt).attr('width', W - ml - mr).attr('height', H - mt - mb).style('fill', 'transparent')
    .on('mousemove click', (ev) => {
      const [px] = d3.pointer(ev);
      const md = mds.reduce((best, m) => (Math.abs(x(m) - px) < Math.abs(x(best) - px) ? m : best), mds[0]);
      hover.attr('x1', x(md)).attr('x2', x(md)).style('opacity', 1);
      const at = rows.filter((r) => r.giornata === md).sort((a, b) => a.media - b.media);
      tip.show(ev, [`MD${md} · ${FC.MET_LABEL[met]} medio`, ...at.map((r) => `${r.fonte}: ${FC.num(r.media, 4)} (n=${r.n})`)]);
    })
    .on('mouseleave', () => { tip.hide(); hover.style('opacity', 0); });
});

dash.draw('bm-medie', (tb) => {
  const d = dash.data('bm_medie');
  tb.replaceChildren();
  if (d.status !== 'ok' || !d.data) return;
  const E = FC.el;
  tb.append(...d.data.map((r) => E('tr', { 'data-key': r.fonte }, [
    E('td', {}, [E('span', { cls: 'fc-sw' + (FC.isMkt(r.fonte) ? ' fc-mkt' : ''), style: (FC.isMkt(r.fonte) ? 'color:' : 'background:') + FC.color(r.fonte) }), ' ', r.fonte]),
    E('td', { text: r.tipo }), E('td', { cls: 'fc-r', text: String(r.n) }), E('td', { cls: 'fc-r', text: FC.num(r.media, 4) }),
  ])));
});

dash.draw('bm-ref', (sel) => {
  const d = dash.data('bm_superfici');
  if (d.status !== 'ok' || !d.data || !d.data.length) { sel.replaceChildren(); return; }
  const ref = d.data[0].riferimento;
  const fonti = FC.sortFonti([...new Set(d.data.flatMap((r) => [r.riferimento, ...r.fonti]))].filter((f) => !FC.isMkt(f)));
  sel.replaceChildren(...fonti.map((f) => new Option(f, f, false, f === ref)));
  sel.onchange = () => dash.setParams({ bm_ref: sel.value });
});

dash.draw('bm-superfici', (tbl) => {
  const d = dash.data('bm_superfici');
  tbl.replaceChildren();
  if (d.status !== 'ok' || !d.data || !d.data.length) return;
  const E = FC.el;
  const fonti = FC.sortFonti([...new Set(d.data.flatMap((r) => r.fonti))]);
  const short = (f) => f.replace(/^FIR-/, '').replace(/-v[0-9.]+$/, '').replace(/^MKT-/, 'mercato ');
  tbl.append(E('thead', {}, E('tr', {}, [
    E('th', { 'data-field': 'superficie', text: 'Superficie' }), E('th', { 'data-field': 'componente', text: 'Componente' }),
    E('th', { 'data-field': 'campione', text: 'Batte ' + short(d.data[0].riferimento) + '?' }),
    ...fonti.map((f) => E('th', { cls: 'fc-r', 'data-field': 'd_' + f, title: f }, [E('span', { cls: 'fc-sw' + (FC.isMkt(f) ? ' fc-mkt' : ''), style: (FC.isMkt(f) ? 'color:' : 'background:') + FC.color(f) }), ' ' + short(f)])),
  ])));
  const tb = E('tbody', {});
  let comp = '';
  for (const r of d.data) {
    const w = JSON.stringify({ mercato: r.mercato });
    const cells = fonti.map((f) => {
      const dd = r['d_' + f], es = r['es_' + f];
      if (dd == null) return E('td', { cls: 'fc-r fc-muted', text: '—' });
      if (Math.abs(dd) < 1e-4 && es < 1e-4) return E('td', { cls: 'fc-r fc-muted', text: '≈ uguale' });
      const z = dd / es;
      const cls = 'fc-r' + (z <= -2 ? ' fc-good' : z >= 2 ? ' fc-bad' : '') + (f === r.migliore ? ' fc-best' : '');
      return E('td', { cls, 'data-source': 'bm_superfici', 'data-field': 'd_' + f, 'data-where': w, title: `${f}: Δ ${FC.signed(dd, 4)} ± ${FC.num(es, 4)}` },
        [E('b', { text: FC.signed(dd, 3) }), ' (' + FC.signed(z, 1) + ')']);
    });
    const champ = r.campione !== r.riferimento
      ? E('td', { cls: 'fc-good', 'data-source': 'bm_superfici', 'data-field': 'campione', 'data-where': w }, [E('b', { text: 'sì: ' + short(r.campione) })])
      : E('td', { cls: 'fc-muted', text: 'no' });
    const sep = r.componente !== comp ? ' fc-sep' : '';
    comp = r.componente;
    tb.append(E('tr', { 'data-key': r.mercato, cls: sep.trim() }, [E('td', { text: r.superficie }), E('td', { cls: 'fc-muted', text: r.componente }), champ, ...cells]));
  }
  tbl.append(tb);
});

/* ── prossimi passi ──────────────────────────────────────────── */

dash.draw('passi-table', (tb) => {
  const d = dash.data('prossimi_passi');
  tb.replaceChildren();
  if (d.status !== 'ok') return;
  const E = FC.el;
  tb.append(...d.data.map((r) => E('tr', { 'data-key': String(r.passo), title: r.comando ? 'Comando: ' + r.comando : null }, [
    E('td', { cls: 'fc-r', text: String(r.passo) }),
    E('td', { cls: 'fc-wrap' }, [E('b', { text: r.cosa }), r.acquisisce ? E('div', { cls: 'fc-rk-d', text: r.acquisisce }) : null]),
    E('td', { cls: 'fc-wrap', text: r.quando }),
    E('td', {}, E('span', { cls: 'fc-badge fc-s-' + r.stato.replace(/ /g, '_'), text: r.stato })),
    E('td', { cls: 'fc-wrap', text: r.situazione }),
  ])));
});

/* ── dove siamo ──────────────────────────────────────────────── */

dash.draw('sx-vivo', (el) => {
  const d = dash.data('modelli');
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const live = d.data.filter((m) => m.ruolo !== 'DEPRECATO' && Number(m.run_dal_vivo) > 0);
  const soon = d.data.filter((m) => m.ruolo === 'PROVA DAL VIVO' && !(Number(m.run_dal_vivo) > 0));
  el.textContent = String(live.length) + (soon.length ? ` + ${soon.length}` : '');
  el.title = live.map((m) => m.modello).join(', ') + (soon.length ? ` · in arrivo: ${soon.map((m) => m.modello).join(', ')}` : '');
});

/* sito statico: il tasto «indietro» torna alla scheda di prima; un link a un punto dentro una scheda apre quella scheda */
window.addEventListener('hashchange', () => {
  const k = (window.FIR_LINK ? window.FIR_LINK.scheda() : '') || 'sintesi';
  const el = document.getElementById(k);
  const sez = el && (el.classList.contains('fc-section') ? el : el.closest('.fc-section'));
  if (!sez) { if (!el) FC.open('sintesi'); return; }
  if (sez.id !== FC.current) FC.open(sez.id);
  if (sez !== el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
});

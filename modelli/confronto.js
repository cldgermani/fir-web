/* FIR — Forecast della giornata: tutti i modelli a confronto col mercato (solo descrittivo).
   Dati da tools/fir_confronto_export.py. Tutto ciò che dipende dai dati è disegnato qui. */
(() => {
  const FC = window.FC;
  const E = (...a) => FC.el(...a);
  const SU = '#2a78d6', GIU = '#d6452a';
  const NEUTRO = 2, PIENO = 12, TOP = 7;           // punti: sotto NEUTRO «in linea», colore pieno da PIENO
  const MEDIA = 'MEDIA', MERCATO = 'MERCATO';
  // esito della panoramica → superficie G9 della classifica (le selezioni complementari stanno sulla stessa)
  const CODICE = {
    '1X2|1': '1X2', '1X2|X': '1X2', '1X2|2': '1X2', 'DC|1X': 'DC1X', 'DC|12': 'DC12', 'DC|X2': 'DCX2',
    'OU|O0.5': 'OU0.5', 'OU|O1.5': 'OU1.5', 'OU|O2.5': 'OU2.5', 'OU|O3.5': 'OU3.5', 'OU|O4.5': 'OU4.5',
    'BTTS|YES': 'BTTS', 'BTTS|NO': 'BTTS',
    'TEAM_GOALS|HOME_O0.5': 'CS-A', 'TEAM_GOALS|HOME_O1.5': 'TG-H1.5', 'TEAM_GOALS|HOME_O2.5': 'TG-H2.5',
    'TEAM_GOALS|AWAY_O0.5': 'CS-H', 'TEAM_GOALS|AWAY_O1.5': 'TG-A1.5', 'TEAM_GOALS|AWAY_O2.5': 'TG-A2.5',
    'CS|HOME': 'CS-H', 'CS|AWAY': 'CS-A',
    'AH|H-1.5': 'AH-H1.5', 'AH|A+1.5': 'AH-H1.5', 'AH|A-1.5': 'AH-A1.5', 'AH|H+1.5': 'AH-A1.5',
  };
  // colonne della matrice «una partita»: [superficie, selezione, intestazione, gruppo]
  const COLONNE = [
    ['1X2', '1', '1', '1X2'], ['1X2', 'X', 'X', '1X2'], ['1X2', '2', '2', '1X2'],
    ['DC', '1X', '1X', 'Doppia chance'], ['DC', '12', '12', 'Doppia chance'], ['DC', 'X2', 'X2', 'Doppia chance'],
    ['OU', 'O0.5', 'O 0,5', 'Over'], ['OU', 'O1.5', 'O 1,5', 'Over'], ['OU', 'O2.5', 'O 2,5', 'Over'],
    ['OU', 'O3.5', 'O 3,5', 'Over'], ['OU', 'O4.5', 'O 4,5', 'Over'],
    ['BTTS', 'YES', 'Sì', 'Entrambe segnano'],
    ['TEAM_GOALS', 'HOME_O0.5', '1+', 'Gol casa'], ['TEAM_GOALS', 'HOME_O1.5', '2+', 'Gol casa'], ['TEAM_GOALS', 'HOME_O2.5', '3+', 'Gol casa'],
    ['TEAM_GOALS', 'AWAY_O0.5', '1+', 'Gol ospite'], ['TEAM_GOALS', 'AWAY_O1.5', '2+', 'Gol ospite'], ['TEAM_GOALS', 'AWAY_O2.5', '3+', 'Gol ospite'],
    ['CS', 'HOME', 'casa', 'Porta inviolata'], ['CS', 'AWAY', 'ospite', 'Porta inviolata'],
    ['AH', 'H-1.5', 'casa −1,5', 'Handicap'], ['AH', 'H+1.5', 'casa +1,5', 'Handicap'],
    ['AH', 'A-1.5', 'osp. −1,5', 'Handicap'], ['AH', 'A+1.5', 'osp. +1,5', 'Handicap'],
  ];
  const nome = (m) => {
    if (m === MEDIA) return 'Media';
    if (m === MERCATO) return 'Mercato';
    const s = String(m).replace(/^FIR-/, '');
    const [b, v] = s.split('-v');
    return ['STYLE', 'XGATT'].includes(b) && v ? `${b} ${v.split('.')[1]}` : b;
  };
  const vista = () => (['p', 'd_mkt', 'd_altri'].includes(FC.p().fc_vista) ? FC.p().fc_vista : 'p');
  const esito = () => (CODICE[FC.p().fc_esito] ? FC.p().fc_esito : '1X2|1');
  const segno = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + FC.num(Math.abs(v), 1);
  const testo = (v, campo) => (v == null ? '·' : campo === 'p' ? FC.num(v, 1) : segno(v));
  // il colore dice sempre di quanto la cella sta sopra (blu) o sotto (rosso) il mercato
  const colore = (d) => {
    if (d == null || Math.abs(d) < NEUTRO) return '';
    const a = Math.round(Math.min(Math.abs(d) / PIENO, 1) * 55);
    return `color-mix(in srgb, ${d > 0 ? SU : GIU} ${Math.max(a, 10)}%, transparent)`;
  };

  /* ── valori derivati ─────────────────────────────────────────── */

  dash.calc('fc_matrice', {
    title: 'Forecast a confronto col mercato',
    description: 'Per giornata, partita, esito e modello: probabilità, scarto dal mercato (Pinnacle senza margine; se Pinnacle non quota l’esito, dalla mediana dei modelli) e scarto dalla media degli altri modelli, in punti percentuali a un decimale. MEDIA è la media di tutti i modelli; MERCATO è Pinnacle.',
    inputs: ['fc_previsioni', 'fc_mercato'],
    fn: (previsioni, mercato) => {
      const pct = (x) => Math.round(x * 1000) / 10;
      const gruppi = new Map();
      for (const r of previsioni) {
        const g = `${r.giornata}|${r.fid}|${r.superficie}|${r.selezione}`;
        if (!gruppi.has(g)) gruppi.set(g, { giornata: Number(r.giornata), fid: r.fid, partita: r.partita, superficie: r.superficie, selezione: r.selezione, p: {} });
        gruppi.get(g).p[r.modello] = Number(r.p);
      }
      const pin = new Map(mercato.map((r) => [`${r.giornata}|${r.fid}|${r.superficie}|${r.selezione}`, Number(r.p)]));
      const righe = [];
      for (const [g, x] of gruppi) {
        const mods = Object.keys(x.p);
        const vals = mods.map((m) => x.p[m]).sort((a, b) => a - b);
        const somma = vals.reduce((s, v) => s + v, 0);
        const media = somma / vals.length;
        const mediana = vals.length % 2 ? vals[(vals.length - 1) / 2] : (vals[vals.length / 2 - 1] + vals[vals.length / 2]) / 2;
        const haMkt = pin.has(g);
        const rif = haMkt ? pin.get(g) : mediana;
        const info = { giornata: x.giornata, fid: x.fid, partita: x.partita, superficie: x.superficie, selezione: x.selezione, rif: haMkt ? 'mercato' : 'mediana dei modelli' };
        for (const m of mods) {
          const altri = mods.length > 1 ? (somma - x.p[m]) / (mods.length - 1) : null;
          righe.push({ k: `${g}|${m}`, ...info, modello: m, p: pct(x.p[m]), d_mkt: pct(x.p[m] - rif), d_altri: altri == null ? null : pct(x.p[m] - altri) });
        }
        righe.push({ k: `${g}|${MEDIA}`, ...info, modello: MEDIA, p: pct(media), d_mkt: pct(media - rif), d_altri: null });
        if (haMkt) righe.push({ k: `${g}|${MERCATO}`, ...info, modello: MERCATO, p: pct(rif), d_mkt: null, d_altri: pct(rif - media) });
      }
      return righe;
    },
  });

  dash.calc('fc_distanza', {
    title: 'Distanza media dal mercato, per giornata',
    description: 'Scarto medio assoluto, in punti percentuali, fra la probabilità del modello e quella di Pinnacle senza margine, sulle partite della giornata dove Pinnacle quota: 1X2 (tre esiti), Over 1,5/2,5/3,5, entrambe segnano Sì. MEDIA è la media dei modelli.',
    inputs: ['fc_previsioni', 'fc_mercato'],
    fn: (previsioni, mercato) => {
      const pin = new Map(mercato.map((r) => [`${r.giornata}|${r.fid}|${r.superficie}|${r.selezione}`, Number(r.p)]));
      const col = (r) => (r.superficie === '1X2' ? 'd_1x2' : r.superficie === 'OU' && ['O1.5', 'O2.5', 'O3.5'].includes(r.selezione) ? 'd_ou'
        : r.superficie === 'BTTS' && r.selezione === 'YES' ? 'd_btts' : null);
      const acc = new Map();
      const somme = new Map();
      const add = (md, m, c, d) => {
        const k = `${md}|${m}`;
        if (!acc.has(k)) acc.set(k, { giornata: md, modello: m });
        const a = acc.get(k);
        a[c] = a[c] || [0, 0]; a[c][0] += d; a[c][1] += 1;
      };
      for (const r of previsioni) {
        const c = col(r);
        const g = `${r.giornata}|${r.fid}|${r.superficie}|${r.selezione}`;
        if (!c || !pin.has(g)) continue;
        add(Number(r.giornata), r.modello, c, Math.abs(Number(r.p) - pin.get(g)));
        const s = somme.get(g) || { md: Number(r.giornata), c, tot: 0, n: 0 };
        s.tot += Number(r.p); s.n += 1; somme.set(g, s);
      }
      for (const [g, s] of somme) add(s.md, MEDIA, s.c, Math.abs(s.tot / s.n - pin.get(g)));
      const avg = (v) => (v ? Math.round((v[0] / v[1]) * 1000) / 10 : null);
      return [...acc.values()].map((a) => ({ k: `${a.giornata}|${a.modello}`, giornata: a.giornata, modello: a.modello, d_1x2: avg(a.d_1x2), d_ou: avg(a.d_ou), d_btts: avg(a.d_btts) }));
    },
  });

  /* ── scelte ──────────────────────────────────────────────────── */

  const giornate = () => {
    const d = dash.data('fc_previsioni');
    return d.status === 'ok' ? [...new Set(d.data.map((r) => Number(r.giornata)))].sort((a, b) => a - b) : [];
  };
  const giornata = () => {
    const mds = giornate();
    const want = Number(FC.p().fc_md);
    return mds.includes(want) ? want : mds[mds.length - 1];
  };
  let cache = null;
  const indice = () => {
    const m = dash.data('fc_matrice');
    if (m.status !== 'ok' || !Array.isArray(m.data)) return null;
    if (!cache || cache.dati !== m.data) {
      const k = new Map(m.data.map((r) => [r.k, r]));
      const partite = new Map();
      for (const r of m.data) if (!partite.has(r.fid)) partite.set(r.fid, { fid: r.fid, partita: r.partita, giornata: r.giornata });
      const mods = [...new Set(m.data.map((r) => r.modello))].filter((x) => x !== MEDIA && x !== MERCATO);
      cache = { dati: m.data, k, partite: [...partite.values()], mods };
    }
    return cache;
  };
  // classifica della superficie prima della giornata: {dentro: [righe], fuori: [righe]}
  const classifica = (md, codice) => {
    const d = dash.data('fc_ordine');
    if (d.status !== 'ok') return null;
    const rs = d.data.filter((r) => Number(r.giornata) === md && r.codice === codice).sort((a, b) => a.pos - b.pos);
    const ok = rs.filter((r) => !r.escluso);
    return { righe: rs, dentro: ok.slice(0, TOP), fuori: [...ok.slice(TOP), ...rs.filter((r) => r.escluso)] };
  };

  document.querySelectorAll('#fc-vista').forEach((s) => s.addEventListener('change', () => dash.setParams({ fc_vista: s.value })));
  document.querySelectorAll('#fc-esito').forEach((s) => s.addEventListener('change', () => dash.setParams({ fc_esito: s.value })));
  dash.onData(() => {
    document.querySelectorAll('#fc-vista').forEach((s) => { if (document.activeElement !== s) s.value = vista(); });
    document.querySelectorAll('#fc-esito').forEach((s) => { if (document.activeElement !== s) s.value = esito(); });
    document.querySelectorAll('.fc-cf-sw-su').forEach((s) => { s.style.background = colore(PIENO); });
    document.querySelectorAll('.fc-cf-sw-giu').forEach((s) => { s.style.background = colore(-PIENO); });
  });

  dash.draw('fc-md', (sel) => {
    const mds = giornate();
    sel.replaceChildren(...mds.map((m) => new Option('MD' + m, String(m))));
    if (mds.length) sel.value = String(giornata());
    sel.onchange = () => dash.setParams({ fc_md: sel.value, fc_partita: null });
  });

  dash.draw('fc-partita', (sel) => {
    const ix = indice();
    const md = giornata();
    const ps = ix ? ix.partite.filter((p) => p.giornata === md) : [];
    sel.replaceChildren(...ps.map((p) => new Option(p.partita, p.fid)));
    if (ps.length) sel.value = ps.some((p) => p.fid === FC.p().fc_partita) ? FC.p().fc_partita : ps[0].fid;
    sel.onchange = () => dash.setParams({ fc_partita: sel.value });
  });

  /* ── frasi ───────────────────────────────────────────────────── */

  const mercatoMd = () => {
    const d = dash.data('fc_mercato');
    const md = giornata();
    return d.status === 'ok' ? d.data.filter((r) => Number(r.giornata) === md) : null;
  };
  [['fc-cat-n', (rs) => String(new Set(rs.map((r) => r.fid)).size)],
    ['fc-cat-tot', () => { const ix = indice(); return ix ? String(ix.partite.filter((p) => p.giornata === giornata()).length) : '—'; }],
    ['fc-cat-da', (rs) => (rs.length ? FC.before(Math.max(...rs.map((r) => r.minuti_prima))) : '—')],
    ['fc-cat-a', (rs) => (rs.length ? FC.before(Math.min(...rs.map((r) => r.minuti_prima))) : '—')],
  ].forEach(([name, fn]) => dash.draw(name, (el) => {
    const rs = mercatoMd();
    el.textContent = rs ? fn(rs) : '—';
  }));

  /* ── panoramica: partite × i primi 7 della superficie ────────── */

  const cella = (td, r, campo) => {
    if (r && r.modello === MERCATO) campo = 'p';       // il mercato è il paragone: sempre la sua probabilità
    if (!r || r[campo] == null) {
      td.textContent = '·'; td.classList.add('fc-muted'); td.style.background = '';
      return td;
    }
    td.textContent = testo(r[campo], campo);
    if (r.modello !== MERCATO) td.style.background = colore(r.d_mkt);
    if (r.rif !== 'mercato') td.classList.add('fc-cf-norif');
    td.setAttribute('data-source', 'fc_matrice');
    td.setAttribute('data-field', campo);
    td.setAttribute('data-where', `k=${r.k}`);
    td.title = `${nome(r.modello)}: ${FC.num(r.p, 1)}%` + (r.d_mkt != null ? ` · ${segno(r.d_mkt)} dal ${r.rif}` : '')
      + (r.d_altri != null ? ` · ${segno(r.d_altri)} dalla media degli altri` : '');
    return td;
  };

  dash.draw('fc-heat', (tbl) => {
    const ix = indice();
    const st = FC.state('fc_matrice', 'fc_ordine');
    if (!ix || st !== 'ok') return FC.placeholder(tbl, st === 'ok' ? 'loading' : st);
    tbl.classList.remove('dash-skeleton');
    const md = giornata(), es = esito(), campo = vista();
    const cl = classifica(md, CODICE[es]);
    const cols = [...(cl ? cl.dentro.map((r) => r.modello) : ix.mods.slice(0, TOP)), MEDIA, MERCATO];
    const head = E('tr', {}, [E('th', { text: 'Partita' }), ...cols.map((m, i) => {
      const r = cl && cl.dentro[i] && cl.dentro[i].modello === m ? cl.dentro[i] : null;
      return E('th', { cls: 'fc-r' + (m === MEDIA || m === MERCATO ? ' fc-cf-ref' : ''),
        title: r ? `${r.pos}° ${r.modello} · Δ log-loss da FIR-BASE ${FC.signed(r.delta, 4)}${r.z != null ? ` (z ${FC.signed(r.z, 1)})` : ''} su ${r.n} partite` : null },
      r ? [E('span', { cls: 'fc-rk-d', text: r.pos + '° ' }), nome(m)] : nome(m));
    })]);
    const [sup, sel] = es.split('|');
    const body = ix.partite.filter((p) => p.giornata === md).map((p) => E('tr', { 'data-key': p.fid }, [
      E('td', { cls: 'fc-cf-name', text: p.partita }),
      ...cols.map((m) => cella(E('td', { cls: 'fc-r' + (m === MEDIA || m === MERCATO ? ' fc-cf-ref' : '') }), ix.k.get(`${md}|${p.fid}|${sup}|${sel}|${m}`), campo)),
    ]));
    tbl.replaceChildren(E('thead', {}, head), E('tbody', {}, body));
  });

  dash.draw('fc-esclusi', (el) => {
    const cl = classifica(giornata(), CODICE[esito()]);
    if (!cl) { el.textContent = '—'; return; }
    const fuori = cl.fuori.map((r) => (r.escluso ? `${nome(r.modello)} (${r.escluso})` : `${nome(r.modello)} ${r.pos}°`));
    el.textContent = fuori.length ? fuori.join(', ') : 'nessuno';
  });
  dash.draw('fc-classifica-md', (el) => {
    const md = giornata();
    el.textContent = md ? (md - 1 >= 14 ? `backtest MD2–13 e dal vivo MD14–${md - 1}` : 'backtest MD2–13') : '—';
  });

  /* ── una partita, tutte le superfici: una matrice sola ───────── */

  dash.draw('fc-matrice', (tbl) => {
    const ix = indice();
    const st = FC.state('fc_matrice', 'fc_ordine');
    if (!ix || st !== 'ok') return FC.placeholder(tbl, st === 'ok' ? 'loading' : st);
    tbl.classList.remove('dash-skeleton');
    const md = giornata();
    const ps = ix.partite.filter((p) => p.giornata === md);
    const fid = ps.some((p) => p.fid === FC.p().fc_partita) ? FC.p().fc_partita : (ps[0] || {}).fid;
    if (!fid) { tbl.replaceChildren(); return; }
    const cl = classifica(md, '1X2');
    const ordine = cl ? cl.righe.map((r) => r.modello) : ix.mods;
    const righe = [...ordine.filter((m) => ix.mods.includes(m)), ...ix.mods.filter((m) => !ordine.includes(m)), MEDIA, MERCATO];
    const top = {};                                  // per superficie G9, i primi 7
    const dentro = (s, sel, m) => {
      const c = CODICE[`${s}|${sel}`];
      if (!c) return false;
      if (!(c in top)) { const x = classifica(md, c); top[c] = new Set(x ? x.dentro.map((r) => r.modello) : []); }
      return top[c].has(m);
    };
    const gruppi = [];
    COLONNE.forEach(([, , , g]) => { if (!gruppi.length || gruppi[gruppi.length - 1][0] !== g) gruppi.push([g, 0]); gruppi[gruppi.length - 1][1] += 1; });
    const senzaMkt = (s, sel) => !ix.k.has(`${md}|${fid}|${s}|${sel}|${MERCATO}`);
    const h1 = E('tr', {}, [E('th', { text: '' }), ...gruppi.map(([g, n]) => E('th', { cls: 'fc-cf-grp', colspan: String(n), text: g }))]);
    const h2 = E('tr', {}, [E('th', { text: 'Modello' }), ...COLONNE.map(([s, sel, lab]) => E('th', {
      cls: 'fc-r' + (senzaMkt(s, sel) ? ' fc-cf-norif' : ''),
      title: senzaMkt(s, sel) ? 'Pinnacle non quota questo esito: colori rispetto alla mediana dei modelli' : null, text: lab }))]);
    const body = righe.map((m) => E('tr', { 'data-key': m, cls: m === MEDIA ? 'fc-sep fc-cf-refrow' : m === MERCATO ? 'fc-cf-refrow' : '' }, [
      E('td', { cls: 'fc-cf-name', title: m }, [E('b', { text: nome(m) }), cl && m !== MEDIA && m !== MERCATO
        ? E('span', { cls: 'fc-rk-d', text: (() => { const r = cl.righe.find((x) => x.modello === m); return r && !r.escluso ? ` ${r.pos}°` : ''; })() }) : null]),
      ...COLONNE.map(([s, sel]) => {
        const td = cella(E('td', { cls: 'fc-r' }), ix.k.get(`${md}|${fid}|${s}|${sel}|${m}`), 'p');
        if (dentro(s, sel, m)) td.classList.add('fc-cf-top');
        return td;
      }),
    ]));
    tbl.replaceChildren(E('thead', {}, [h1, h2]), E('tbody', {}, body));
  });

  /* ── distanza dal mercato e angoli e gialli ─────────────────── */

  dash.draw('fc-dist', (tb) => {
    const d = dash.data('fc_distanza');
    tb.replaceChildren();
    if (d.status !== 'ok' || !Array.isArray(d.data)) return;
    const md = giornata();
    const rs = d.data.filter((r) => r.giornata === md).sort((a, b) => (a.d_1x2 ?? 99) - (b.d_1x2 ?? 99));
    tb.append(...rs.map((r) => E('tr', { 'data-key': r.k, cls: r.modello === MEDIA ? 'fc-cf-refrow' : '' }, [
      E('td', { title: r.modello }, E('b', { text: nome(r.modello) })),
      ...['d_1x2', 'd_ou', 'd_btts'].map((c) => E('td', { cls: 'fc-r', 'data-source': 'fc_distanza', 'data-field': c, 'data-where': `k=${r.k}`,
        text: r[c] == null ? '·' : FC.num(r[c], 1) })),
    ])));
  });

  dash.draw('fc-spec', (tb) => {
    const d = dash.data('fc_speciali');
    tb.replaceChildren();
    if (d.status !== 'ok') return;
    const md = giornata();
    tb.append(...d.data.filter((r) => Number(r.giornata) === md).map((r) => E('tr', { 'data-key': r.fid }, [
      E('td', { text: r.partita }),
      ...['angoli', 'angoli_base', 'gialli', 'gialli_base'].map((c) => E('td', { cls: 'fc-r', text: r[c] == null ? '·' : FC.num(Number(r[c]), 2) })),
    ])));
  });

  /* ── l'angolo del Professore ─────────────────────────────────── */

  const profRighe = () => {
    const d = dash.data('fc_professore');
    if (d.status !== 'ok') return null;
    const md = giornata();
    return d.data.filter((r) => Number(r.giornata) === md);
  };
  dash.draw('fc-prof-nota', (el) => {
    const rs = profRighe();
    if (!rs) { el.textContent = '—'; return; }
    if (!rs.length) { el.textContent = 'Per questa giornata il Professore non ha ancora scritto.'; return; }
    const r = rs[0];
    el.textContent = r.nota || (r.prima_del_via ? `Scritto il ${FC.utc(r.scritto)} UTC, prima del primo calcio d'inizio.` : `Scritto il ${FC.utc(r.scritto)} UTC, dopo il primo calcio d'inizio: non conta.`);
    el.classList.toggle('fc-warn', !r.prima_del_via);
  });
  dash.draw('fc-prof-sintesi', (el) => {
    const rs = profRighe();
    el.textContent = rs && rs.length && rs[0].sintesi ? rs[0].sintesi : '';
  });
  dash.draw('fc-prof-cards', (el) => {
    const rs = profRighe();
    el.classList.remove('dash-skeleton');
    if (!rs) { el.replaceChildren(); return; }
    const p1 = (v) => (v == null ? '—' : segno(v));
    el.replaceChildren(...[...rs].sort((a, b) => (b.primi7 - a.primi7) || ((a.dist_1x2 ?? 99) - (b.dist_1x2 ?? 99))).map((r) => {
      const w = `giornata=${r.giornata}&modello=${encodeURIComponent(r.modello)}`;
      const num = (lab, field, txt) => E('span', { cls: 'fc-prof-n', 'data-source': 'fc_professore', 'data-field': field, 'data-where': w }, [E('span', { cls: 'fc-muted', text: lab + ' ' }), txt]);
      return E('article', { cls: 'fc-card fc-prof', id: 'prof-' + r.modello }, [
        E('div', { cls: 'fc-mtop' }, [E('span', { cls: 'fc-mname', title: r.modello, text: nome(r.modello) }),
          E('span', { cls: 'fc-badge', text: `fra i primi 7 su ${r.primi7} superfici` })]),
        E('div', { cls: 'fc-prof-nums' }, [
          num('1X2 dal mercato', 'dist_1x2', FC.num(r.dist_1x2, 1)), num('gol', 'dist_ou', FC.num(r.dist_ou, 1)),
          num('pareggio', 'bias_x', p1(r.bias_x)), num('Over 2,5', 'bias_over25', p1(r.bias_over25)),
          num('eccentricità', 'eccentricita', FC.num(r.eccentricita, 1)), num('gambe 15+', 'gambe_15', String(r.gambe_15)),
          r.ll_1x2 != null ? num('log-loss 1X2', 'll_1x2', `${FC.num(r.ll_1x2, 3)} (mercato ${FC.num(r.ll_mercato, 3)})`) : null]),
        E('p', { cls: 'fc-mhyp', text: r.giudizio || 'Nessun giudizio.' }),
        r.da_verificare ? E('p', { cls: 'fc-mhyp' }, [E('b', { text: 'Da verificare: ' }), r.da_verificare]) : null,
        E('p', { cls: 'fc-rk-d', text: r.esito ? 'Esito: ' + r.esito : 'Esito: dopo la giornata.' }),
      ]);
    }));
  });
})();

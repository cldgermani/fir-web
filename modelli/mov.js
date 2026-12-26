/* FIR — come si muovono le quote nella settimana (solo descrittivo). Dati da tools/explore/movimento_export.py.
   Tutto ciò che dipende dai dati è disegnato qui. */
(() => {
  const FC = window.FC;
  const E = (...a) => FC.el(...a);
  const ORDINE = ['anticipata', 'apertura', 'metà settimana', 'laboratorio', 'prima del via', 'altro'];
  const ESITI = { '1X2': ['1', 'X', '2'], 'OU': ['O2.5', 'U2.5'] };
  const LAB = { '1': '1', 'X': 'X', '2': '2', 'O2.5': 'Over 2,5', 'U2.5': 'Under 2,5' };
  const pt = (x) => (x == null ? '—' : FC.signed(x * 100, 1));

  const righe = () => { const d = dash.data('quote_movimento'); return d.status === 'ok' ? d.data : null; };
  const mds = (rs) => [...new Set(rs.map((r) => Number(r.giornata)))].sort((a, b) => a - b);
  const md = (rs) => { const m = mds(rs); const w = Number(FC.p().mov_md); return m.includes(w) ? w : m[m.length - 1]; };
  const mk = () => (FC.p().mov_mk === 'OU' ? 'OU' : '1X2');
  const mkOf = (r) => (r.esito === 'O2.5' || r.esito === 'U2.5' ? 'OU' : '1X2');
  // per partita ed esito: la serie delle catture in ordine di ora
  const serie = (rs, giornata) => {
    const g = new Map();
    for (const r of rs) {
      if (Number(r.giornata) !== giornata) continue;
      const k = r.partita + '|' + r.esito;
      if (!g.has(k)) g.set(k, []);
      g.get(k).push(r);
    }
    for (const v of g.values()) v.sort((a, b) => (a.cattura < b.cattura ? -1 : 1));
    return g;
  };
  const partite = (rs, giornata) => {
    const m = new Map();
    rs.filter((r) => Number(r.giornata) === giornata).forEach((r) => { if (!m.has(r.partita)) m.set(r.partita, r.calcio_inizio); });
    return [...m.entries()].sort((a, b) => (a[1] < b[1] ? -1 : 1)).map(([p, k]) => ({ partita: p, calcio_inizio: k }));
  };

  /* ── valori derivati ─────────────────────────────────────────── */

  dash.calc('mov_sintesi', {
    title: 'Movimento delle quote: sintesi',
    description: 'Nella giornata scelta: partite, catture, mediana e massimo dello spostamento più grande sull’1X2 di Pinnacle (senza margine) fra la prima e l’ultima cattura, partite oltre 2 punti, esiti pagati sopra il giusto di Pinnacle all’ultima cattura.',
    inputs: ['quote_movimento'],
    fn: (rs) => {
      const giornata = md(rs);
      const s = serie(rs, giornata);
      const mx = new Map();
      for (const [k, v] of s) {
        if (v.length < 2 || mkOf(v[0]) !== '1X2') continue;
        const p = k.split('|')[0];
        mx.set(p, Math.max(mx.get(p) || 0, Math.abs(v[v.length - 1].p_pin - v[0].p_pin)));
      }
      const m = [...mx.values()].sort((a, b) => a - b);
      const last = [...s.values()].map((v) => v[v.length - 1]);
      const catt = [...new Set(rs.filter((r) => Number(r.giornata) === giornata).map((r) => r.cattura))].sort();
      return [{
        giornata, partite: partite(rs, giornata).length, catture: catt.length,
        prima: catt[0] || null, ultima: catt[catt.length - 1] || null,
        mediana_punti: m.length ? m[Math.floor(m.length / 2)] * 100 : null, massimo_punti: m.length ? m[m.length - 1] * 100 : null,
        oltre_2: m.filter((x) => x > 0.02).length,
        sopra_giusto: last.filter((r) => r.valore_migliore > 0).length, esiti: last.length,
      }];
    },
  });

  /* ── controlli ───────────────────────────────────────────────── */

  document.querySelectorAll('#mov-mk').forEach((s) => s.addEventListener('change', () => dash.setParams({ mov_mk: s.value })));
  dash.onData(() => {
    document.querySelectorAll('#mov-mk').forEach((s) => { if (document.activeElement !== s) s.value = mk(); });
  });
  dash.draw('mov-md', (sel) => {
    const rs = righe() || [];
    const m = mds(rs);
    sel.replaceChildren(...m.map((x) => new Option('MD' + x, String(x))));
    if (m.length) sel.value = String(md(rs));
    sel.onchange = () => dash.setParams({ mov_md: sel.value, mov_partita: null });
  });
  dash.draw('mov-partita', (sel) => {
    const rs = righe() || [];
    const ps = rs.length ? partite(rs, md(rs)) : [];
    sel.replaceChildren(...ps.map((p) => new Option(p.partita, p.partita)));
    if (ps.length) sel.value = ps.some((p) => p.partita === FC.p().mov_partita) ? FC.p().mov_partita : ps[0].partita;
    sel.onchange = () => dash.setParams({ mov_partita: sel.value });
  });

  /* ── frase in testa ──────────────────────────────────────────── */

  [['mov-md-n', 'giornata', (v) => String(v)], ['mov-n', 'partite', (v) => String(v)], ['mov-c', 'catture', (v) => String(v)],
    ['mov-da', 'prima', (v) => FC.rome(v)], ['mov-a', 'ultima', (v) => FC.rome(v)],
    ['mov-med', 'mediana_punti', (v) => FC.num(v, 1)], ['mov-max', 'massimo_punti', (v) => FC.num(v, 1)],
    ['mov-oltre', 'oltre_2', (v) => String(v)], ['mov-sopra', 'sopra_giusto', (v) => String(v)], ['mov-esiti', 'esiti', (v) => String(v)],
  ].forEach(([name, field, fmt]) => dash.draw(name, (el) => {
    const d = dash.data('mov_sintesi');
    const r = d.status === 'ok' && d.data ? d.data[0] : null;
    el.textContent = r && r[field] != null ? fmt(r[field]) : '—';
  }));

  /* ── partita per partita ─────────────────────────────────────── */

  dash.draw('mov-table', (tbl) => {
    const st = FC.state('quote_movimento');
    if (st !== 'ok') return FC.placeholder(tbl, st);
    tbl.classList.remove('dash-skeleton');
    const rs = righe(), giornata = md(rs), m = mk();
    const s = serie(rs, giornata);
    const tipi = ORDINE.filter((t) => rs.some((r) => Number(r.giornata) === giornata && r.tipo === t));
    const head = E('tr', {}, [E('th', { text: 'Partita' }), E('th', { text: 'Esito' }),
      ...tipi.map((t) => E('th', { cls: 'fc-r', text: t[0].toUpperCase() + t.slice(1) })),
      E('th', { cls: 'fc-r', text: 'Movimento' }), E('th', { cls: 'fc-r', text: 'Quota migliore oggi' }),
      E('th', { cls: 'fc-r', text: 'Contro il giusto' }), E('th', { cls: 'fc-r', text: '1xBet' })]);
    const tb = E('tbody', {});
    for (const p of partite(rs, giornata)) {
      ESITI[m].forEach((es, i) => {
        const v = s.get(p.partita + '|' + es);
        if (!v) return;
        const per = {};
        v.forEach((r) => { per[r.tipo] = r; });   // per tipo l'ultima cattura di quel tipo
        const a = v[0], z = v[v.length - 1], d = z.p_pin - a.p_pin;
        const w = `partita=${encodeURIComponent(p.partita)}&esito=${encodeURIComponent(es)}&cattura=${encodeURIComponent(z.cattura)}`;
        tb.append(E('tr', { 'data-key': p.partita + '|' + es, cls: i === 0 ? 'fc-sep' : '' }, [
          E('td', {}, i === 0 ? [E('b', { text: p.partita }), E('div', { cls: 'fc-rk-d', text: FC.rome(p.calcio_inizio) })] : ''),
          E('td', { text: LAB[es] }),
          ...tipi.map((t) => (per[t]
            ? E('td', { cls: 'fc-r', title: `${t}, ${FC.utc(per[t].cattura)} UTC · Pinnacle ${FC.num(per[t].quota_pin, 2)}` },
              [FC.pct(per[t].p_pin), E('div', { cls: 'fc-rk-d', text: 'quota ' + FC.num(per[t].quota_pin, 2) })])
            : E('td', { cls: 'fc-r fc-muted', text: '·' }))),
          E('td', { cls: 'fc-r ' + (Math.abs(d) > 0.02 ? (d > 0 ? 'fc-mov-su' : 'fc-mov-giu') : 'fc-muted') }, E('b', { text: pt(d) })),
          E('td', { cls: 'fc-r' }, z.quota_migliore ? [FC.num(z.quota_migliore, 2), E('div', { cls: 'fc-rk-d', text: `${z.bookmaker_migliore} · su ${z.bookmaker_n}` })] : '—'),
          E('td', { cls: 'fc-r' + (z.valore_migliore > 0 ? ' fc-good' : ''), 'data-source': 'quote_movimento', 'data-field': 'valore_migliore', 'data-where': w },
            z.valore_migliore == null ? '—' : FC.signed(z.valore_migliore * 100, 1) + '%'),
          E('td', { cls: 'fc-r' + (z.valore_1xbet > 0 ? ' fc-good' : ''), 'data-source': 'quote_movimento', 'data-field': 'valore_1xbet', 'data-where': w },
            z.quota_1xbet ? [FC.num(z.quota_1xbet, 2), E('div', { cls: 'fc-rk-d', text: (a.quota_1xbet && a.quota_1xbet !== z.quota_1xbet ? `era ${FC.num(a.quota_1xbet, 2)} · ` : a.quota_1xbet ? 'ferma · ' : '') + FC.signed(z.valore_1xbet * 100, 1) + '%' })] : '—'),
        ]));
      });
    }
    tbl.replaceChildren(E('thead', {}, head), tb);
  });

  /* ── una partita nel tempo ───────────────────────────────────── */

  dash.draw('mov-chart', (el) => {
    const st = FC.state('quote_movimento');
    if (st !== 'ok') return FC.placeholder(el, st);
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    const rs = righe(), giornata = md(rs), m = mk();
    const ps = partite(rs, giornata);
    const p = ps.some((x) => x.partita === FC.p().mov_partita) ? FC.p().mov_partita : (ps[0] || {}).partita;
    const s = serie(rs, giornata);
    const lines = ESITI[m].map((es) => [es, (s.get(p + '|' + es) || []).map((r) => ({ ...r, t: new Date(r.cattura) }))]).filter(([, v]) => v.length);
    if (!lines.length) { el.append(E('p', { cls: 'fc-empty', text: 'Nessuna quota Pinnacle per questa scelta.' })); return; }
    const color = (i) => dash.colors[i];
    el.append(E('div', { cls: 'fc-legend' }, lines.map(([es], i) => E('span', { cls: 'fc-key' }, [E('span', { cls: 'fc-sw', style: `background:${color(i)}` }), LAB[es]]))));
    const all = lines.flatMap(([, v]) => v);
    const W = Math.max(280, el.clientWidth), H = 240, mt = 12, mr = 70, mb = 28;
    const ko = new Date(all[0].calcio_inizio);
    const x0 = d3.min(all, (r) => r.t), x1 = ko;
    const y = d3.scaleLinear().domain([Math.max(0, d3.min(all, (r) => r.p_pin) - 0.03), Math.min(1, d3.max(all, (r) => r.p_pin) + 0.03)]).nice().range([H - mb, mt]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', `${p}: probabilità giusta di Pinnacle per esito, cattura per cattura fino al calcio d'inizio`);
    const ml = 10 + FC.measure(svg, y.ticks(5).map((v) => FC.pct(v)));
    const x = d3.scaleUtc().domain([x0, x1]).range([ml, W - mr]);
    svg.append('g').attr('class', 'fc-grid').attr('transform', `translate(${ml},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(-(W - ml - mr)).tickFormat('')).call((g) => g.select('.domain').remove());
    svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((v) => FC.pct(v)));
    svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - ml - mr) / 90))).tickFormat(d3.utcFormat('%d/%m')));
    svg.append('line').attr('class', 'fc-ref').attr('x1', x(ko)).attr('x2', x(ko)).attr('y1', mt).attr('y2', H - mb);
    svg.append('text').attr('x', x(ko) - 4).attr('y', mt + 8).attr('text-anchor', 'end').text('via');
    lines.forEach(([es, v], i) => {
      const g = svg.append('g').style('color', color(i));
      g.append('path').attr('fill', 'none').style('stroke', 'currentColor').attr('stroke-width', 2).attr('d', d3.line().x((r) => x(r.t)).y((r) => y(r.p_pin))(v));
      g.selectAll('circle').data(v).join('circle').attr('r', 4).style('fill', 'currentColor').attr('cx', (r) => x(r.t)).attr('cy', (r) => y(r.p_pin));
      const z = v[v.length - 1];
      g.append('text').attr('x', x(z.t) + 8).attr('y', y(z.p_pin)).attr('dy', '0.32em').style('fill', 'currentColor').text(`${LAB[es]} ${FC.pct(z.p_pin)}`);
    });
    const tip = FC.tip(el);
    const ts = [...new Set(all.map((r) => +r.t))].sort((a, b) => a - b);
    svg.append('rect').attr('x', ml).attr('y', mt).attr('width', Math.max(0, W - mr - ml)).attr('height', H - mt - mb).style('fill', 'transparent')
      .on('mousemove click', (ev) => {
        const [px] = d3.pointer(ev);
        const t = ts.reduce((b, c) => (Math.abs(x(c) - px) < Math.abs(x(b) - px) ? c : b), ts[0]);
        const at = all.filter((r) => +r.t === t);
        tip.show(ev, [`${at[0].tipo} · ${FC.rome(at[0].cattura)} (ora italiana) · ${FC.before(at[0].minuti_prima)}`,
          ...at.map((r) => `${LAB[r.esito]}: ${FC.pct(r.p_pin)} (Pinnacle ${FC.num(r.quota_pin, 2)}; migliore ${r.quota_migliore ? FC.num(r.quota_migliore, 2) + ' ' + r.bookmaker_migliore : '—'})`)]);
      })
      .on('mouseleave', () => tip.hide());
  });

  /* ── chi paga sopra il giusto, all'ultima cattura ────────────── */

  dash.draw('mov-sopra', (tb) => {
    const rs = righe();
    tb.replaceChildren();
    if (!rs) return;
    const giornata = md(rs);
    const last = [...serie(rs, giornata).values()].map((v) => v[v.length - 1]).filter((r) => r.valore_migliore > 0)
      .sort((a, b) => b.valore_migliore - a.valore_migliore);
    if (!last.length) { tb.append(E('tr', {}, E('td', { colspan: '6', cls: 'fc-empty', text: 'All’ultima cattura nessun bookmaker paga sopra il giusto di Pinnacle.' }))); return; }
    tb.append(...last.map((r) => E('tr', { 'data-key': r.partita + '|' + r.esito }, [
      E('td', {}, [E('b', { text: r.partita }), E('div', { cls: 'fc-rk-d', text: FC.rome(r.calcio_inizio) })]),
      E('td', { text: LAB[r.esito] }),
      E('td', { cls: 'fc-r', text: FC.num(r.quota_pin, 2) + ' · ' + FC.pct(r.p_pin) }),
      E('td', { cls: 'fc-r' }, [E('b', { text: FC.num(r.quota_migliore, 2) }), E('div', { cls: 'fc-rk-d', text: r.bookmaker_migliore })]),
      E('td', { cls: 'fc-r fc-good', text: FC.signed(r.valore_migliore * 100, 1) + '%' }),
      E('td', { text: `${r.tipo}, ${FC.rome(r.cattura)}` }),
    ])));
  });
})();

/* ── FIR sito: «chi prevede meglio» (tabella a colori, classifica per superficie, il migliore) ── */
(() => {
  const BASE = 'FIR-BASE-v1.0';
  const ok = (n) => { const d = dash.data(n); return d && d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const corto = (m) => String(m || '').replace('FIR-', '').replace(/-v(\d)\.(\d)$/, (a, x, y) => (x === '0' && y === '1') || (x === '1' && y === '0') ? '' : ' v' + x + '.' + y);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const f3 = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('it-IT', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  // probabilità normale cumulata
  const Phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2);
    const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  // «caso»: con modelli uguali, quante volte su 100 un vantaggio almeno così (una coda)
  const caso = (z) => (z == null || isNaN(z) ? null : Math.round(100 * (1 - Phi(Math.abs(z)))));
  const casoTxt = (c) => (c == null ? '—' : c < 1 ? 'meno di 1 su 100' : c + ' su 100');
  const casoCls = (c) => (c == null ? 'mu' : c < 5 ? 'ok' : c <= 20 ? 'warn' : 'mu');
  const superfici = () => (ok('superfici') || []).filter((s) => !['CORNERS', 'CARDS'].includes(s.codice));
  const ultima = (cl) => cl.filter((r) => r.ultima);
  const backtest = (cl) => cl.filter((r) => r.fase === 'backtest');
  const ruoli = () => { const m = new Map(); (ok('modelli') || []).forEach((r) => m.set(r.modello, r.ruolo)); return m; };
  const chip = (ru) => (ru ? `<span class="fir-mx-chip r-${esc(ru.split(' ')[0])}">${esc(ru.toLowerCase())}</span>` : '');
  const netto = (r) => r && r.modello !== BASE && r.delta != null && r.es != null && r.delta + 2 * r.es < 0;
  const nettoPeggio = (r) => r && r.modello !== BASE && r.delta != null && r.es != null && r.delta - 2 * r.es > 0;
  const vuoto = (el, t) => { el.innerHTML = `<tbody><tr><td class="mu">${esc(t)}</td></tr></tbody>`; };
  const etichetta = (s) => s.codice.replace('OU', 'O/U ').replace('AH-', '').replace('TG-', '');

  dash.draw('mx-finestra', (el) => {
    const cl = ok('classifica_dal_vivo'); if (!cl) return;
    const s = superfici()[0]; const u = ultima(cl)[0];
    el.textContent = s && s.giornate_dal_vivo ? `${s.giornate_dal_vivo}, aggiornata alla ${u ? u.colonna : ''}` : (u ? 'fino alla ' + u.colonna : '—');
  });
  dash.draw('mx-bt-col', (el) => { const cl = ok('classifica_dal_vivo'); const b = cl && backtest(cl)[0]; el.textContent = b ? b.colonna : '—'; });

  /* 1 · tabella a colori */
  dash.draw('mx-heat', (el) => {
    const cl = ok('classifica_dal_vivo'), cm = ok('classifica_media'), sup = superfici();
    if (!cl || !cm || !sup.length) return vuoto(el, 'Questi dati non si sono caricati.');
    const ru = ruoli();
    const colonne = [...new Set(cm.map((r) => r.colonna))];
    const ult = cm.filter((r) => r.ultima).sort((a, b) => a.pos - b.pos);
    const cel = new Map(ultima(cl).map((r) => [r.modello + '|' + r.codice, r]));
    const nMax = Math.max(...cm.map((r) => r.n_modelli || 0), 2);
    const gruppi = []; sup.forEach((s) => { const g = gruppi[gruppi.length - 1]; if (g && g.n === s.gruppo) g.c++; else gruppi.push({ n: s.gruppo, c: 1 }); });
    let h = '<thead><tr><th class="fir-mx-sticky"></th>' + gruppi.map((g) => `<th class="g" colspan="${g.c}">${esc(g.n)}</th>`).join('') + '<th colspan="3"></th></tr>';
    h += '<tr><th class="fir-mx-sticky">Modello</th>' + sup.map((s) => `<th class="c" title="${esc(s.superficie)}">${esc(etichetta(s))}</th>`).join('') + '<th>Meglio di BASE</th><th>Posto medio</th><th>Il posto nel tempo</th></tr></thead><tbody>';
    ult.forEach((r) => {
      const base = r.modello === BASE;
      h += `<tr${base ? ' class="base"' : ''}><td class="fir-mx-sticky nome"><b title="${esc(r.modello)}">${esc(corto(r.modello))}</b>${chip(ru.get(r.modello))}</td>`;
      sup.forEach((s) => {
        const c = cel.get(r.modello + '|' + s.codice);
        if (base) { h += '<td class="v mu">0</td>'; return; }
        if (!c || c.delta == null) { h += '<td class="v mu">·</td>'; return; }
        const v = c.delta, a = Math.min(55, Math.round(8 + Math.abs(c.z || 0) * 16));
        const col = v < 0 ? 'var(--fir-mx-ok)' : 'var(--fir-mx-ko)';
        const forte = Math.abs(c.z || 0) >= 2 ? ' forte ' + (v < 0 ? 'ok' : 'ko') : '';
        h += `<td class="v${forte}" style="background:color-mix(in srgb, ${col} ${a}%, #fff)" title="${esc(corto(r.modello))} su ${esc(s.superficie)}: ${f3(v)} rispetto a BASE · caso ${casoTxt(caso(c.z))}">${Math.round(v * 1000)}</td>`;
      });
      h += `<td class="n">${base ? '<span class="mu">—</span>' : `<b>${r.meglio_di_base}</b><span class="mu"> su ${r.superfici}</span>`}</td>`;
      h += `<td class="n">${(r.pos_media != null ? r.pos_media.toLocaleString('it-IT') : '—')}</td>`;
      const se = colonne.map((c) => cm.find((x) => x.modello === r.modello && x.colonna === c)).filter(Boolean);
      const w = 120, hh = 28, xs = (i) => 6 + (colonne.length < 2 ? 0 : i * (w - 30) / (colonne.length - 1)), ys = (p) => 4 + (p - 1) * (hh - 8) / Math.max(1, nMax - 1);
      const pts = se.map((p) => [xs(colonne.indexOf(p.colonna)), ys(p.pos), p]);
      const last = pts[pts.length - 1];
      h += `<td class="sp"><svg width="${w}" height="${hh}" role="img" aria-label="Posto: ${se.map((p) => p.colonna + ' ' + p.pos + '°').join(', ')}">`
        + (pts.length > 1 ? `<polyline points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}" fill="none" stroke="#1f1e1b" stroke-width="1.6"/>` : '')
        + pts.map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" fill="#1f1e1b"><title>${esc(p[2].colonna)}: ${p[2].pos}°</title></circle>`).join('')
        + (last ? `<text x="${(last[0] + 6).toFixed(1)}" y="${(last[1] + 4).toFixed(1)}">${last[2].pos}°</text>` : '') + '</svg></td></tr>';
    });
    el.innerHTML = h + '</tbody>';
    el.insertAdjacentHTML('beforeend', `<caption>Il posto nel tempo: ${esc(colonne.join(' → '))}; più in alto è meglio.</caption>`);
  });

  /* 2 · frase e classifica per superficie */
  dash.draw('mx-sintesi', (el) => {
    const cl = ok('classifica_dal_vivo'), cm = ok('classifica_media'), sup = superfici();
    if (!cl || !cm || !sup.length) { el.textContent = '—'; return; }
    const nb = cm.filter((r) => r.ultima), bp = nb.find((r) => r.modello === BASE);
    const u = ultima(cl), bt = backtest(cl);
    const nettiSup = new Set(u.filter(netto).map((r) => r.codice)).size;
    const btSotto = sup.filter((s) => { const rs = bt.filter((r) => r.codice === s.codice); const b = rs.find((r) => r.modello === BASE); return b && b.pos > rs.length / 2; }).length;
    const partite = sup[0] && sup[0].s1_n ? `${sup[0].s1_n} partite dal vivo (${sup[0].giornate_dal_vivo})` : 'le partite dal vivo';
    el.innerHTML = `<b>Dopo ${esc(partite)} BASE è ${bp ? bp.pos + '° su ' + nb.length : '—'} nella classifica generale; nel backtest era nella metà bassa su ${btSotto} tipi di scommessa su ${sup.length}.</b> `
      + `Su ${nettiSup} tipi di scommessa su ${sup.length} almeno un modello fa già nettamente meglio di BASE; sugli altri le differenze sono ancora troppo piccole per dirlo. Il verdetto ufficiale è ${esc((sup[0] && sup[0].decisione) || 'dopo la MD25')}.`;
  });

  dash.draw('mx-rank', (el) => {
    const cl = ok('classifica_dal_vivo'), sup = superfici();
    if (!cl || !sup.length) return vuoto(el, 'Questi dati non si sono caricati.');
    const u = ultima(cl);
    const N = Math.max(...u.map((r) => r.pos));
    let h = '<thead><tr><th class="fir-mx-sticky">Tipo di scommessa</th>' + Array.from({ length: N }, (_, i) => `<th class="c">${i + 1}°</th>`).join('') + '<th>Gara ufficiale</th></tr></thead><tbody>';
    let g0 = null;
    sup.forEach((s) => {
      if (s.gruppo !== g0) { g0 = s.gruppo; h += `<tr class="grp"><td class="fir-mx-sticky" colspan="${N + 2}">${esc(g0)}</td></tr>`; }
      const rs = u.filter((r) => r.codice === s.codice);
      const sf = new Set([s.s1, s.s2]);
      h += `<tr><td class="fir-mx-sticky nome"><b>${esc(s.superficie)}</b></td>`;
      for (let i = 1; i <= N; i++) {
        const r = rs.find((q) => q.pos === i);
        if (!r) { h += '<td></td>'; continue; }
        const base = r.modello === BASE;
        const cls = base ? 'b' : netto(r) ? 'ok' : nettoPeggio(r) ? 'ko' : r.delta < 0 ? 'meglio' : 'peggio';
        const tip = base ? 'FIR-BASE, il modello ufficiale' : `${corto(r.modello)}: ${f3(r.delta)} rispetto a BASE · caso ${casoTxt(caso(r.z))}`;
        h += `<td class="m ${cls}${sf.has(r.modello) && !base ? ' sf' : ''}" title="${esc(tip)}" tabindex="0">${esc(base ? 'BASE' : corto(r.modello).replace(' v0.2', '²'))}</td>`;
      }
      const st = ['s1', 's2'].filter((k) => s[k]).map((k) => {
        const d = s[k + '_delta'], e = s[k + '_es'];
        const v = d == null || e == null ? '<span class="mu">—</span>' : d + 2 * e < 0 ? '<b class="ok">avanti</b>' : d - 2 * e > 0 ? '<b class="ko">indietro</b>' : '<span class="mu">pari</span>';
        return `${esc(corto(s[k]))} ${v}`;
      });
      h += `<td class="gara">${st.join(' · ')}</td></tr>`;
    });
    el.innerHTML = h + '</tbody><caption>² = versione 0.2. «Gara ufficiale»: come stanno i due sfidanti contro BASE (avanti o indietro solo se la differenza è netta).</caption>';
  });

  /* 3 · il migliore e quanto può essere caso */
  dash.draw('mx-best', (el) => {
    const cl = ok('classifica_dal_vivo'), sup = superfici();
    if (!cl || !sup.length) return vuoto(el, 'Questi dati non si sono caricati.');
    const bt = backtest(cl), u = ultima(cl);
    const nBt = bt.find((r) => r.n) ? bt.find((r) => r.n).n : null;
    const primo = (rs) => {
      const p = rs.find((r) => r.pos === 1), s = rs.find((r) => r.pos === 2);
      if (!p) return '<span class="mu">—</span>';
      const cB = p.modello === BASE ? null : caso(p.z), cS = s ? caso(s.gap_z) : null;
      return `<b>${esc(corto(p.modello))}</b><span class="sub">caso su BASE: <span class="${casoCls(cB)}">${p.modello === BASE ? 'è BASE' : casoTxt(cB)}</span><br>caso sul 2° (${esc(s ? corto(s.modello) : '—')}): <span class="${casoCls(cS)}">${casoTxt(cS)}</span></span>`;
    };
    const posB = (rs) => { const b = rs.find((r) => r.modello === BASE); return b ? `<span class="${b.pos > rs.length / 2 ? 'ko' : 'ok'}">${b.pos}° su ${rs.length}</span>` : '—'; };
    let h = '<thead><tr><th class="fir-mx-sticky">Tipo di scommessa</th><th>1° nel backtest</th><th>1° dal vivo</th><th>BASE nel backtest</th><th>BASE dal vivo</th><th>Candidato</th><th>Prova</th></tr></thead><tbody>';
    let g0 = null, conf = 0;
    sup.forEach((s) => {
      if (s.gruppo !== g0) { g0 = s.gruppo; h += `<tr class="grp"><td class="fir-mx-sticky" colspan="7">${esc(g0)}</td></tr>`; }
      const b = bt.filter((r) => r.codice === s.codice), l = u.filter((r) => r.codice === s.codice);
      const both = b.map((r) => { const q = l.find((x) => x.modello === r.modello); return q ? { m: r.modello, v: (r.pos + q.pos) / 2, bp: r.pos, lp: q.pos } : null; }).filter(Boolean).sort((x, y) => x.v - y.v || x.lp - y.lp);
      const pb = b.find((r) => r.pos === 1), pl = l.find((r) => r.pos === 1);
      const stesso = pb && pl && pb.modello === pl.modello; if (stesso) conf++;
      const c = both[0];
      h += `<tr><td class="fir-mx-sticky nome"><b>${esc(s.superficie)}</b></td><td>${primo(b)}</td><td>${primo(l)}</td><td>${posB(b)}</td><td>${posB(l)}</td>`
        + `<td>${c ? `<b>${esc(corto(c.m))}</b><span class="sub">${c.bp}° nel backtest, ${c.lp}° dal vivo</span>` : '—'}</td>`
        + `<td>${stesso ? '<b class="ok">stesso primo nelle due prove</b>' : '<span class="mu">il primo cambia: da confermare</span>'}</td></tr>`;
    });
    el.innerHTML = h + '</tbody>';
    el.dataset.conf = String(conf);
    el.dataset.nbt = nBt == null ? '' : String(nBt);
  });

  dash.draw('mx-best-nota', (el) => {
    const cl = ok('classifica_dal_vivo'), sup = superfici(); if (!cl || !sup.length) return;
    const bt = backtest(cl), u = ultima(cl);
    const conf = sup.filter((s) => { const a = bt.find((r) => r.codice === s.codice && r.pos === 1), b = u.find((r) => r.codice === s.codice && r.pos === 1); return a && b && a.modello === b.modello; }).length;
    const nm = new Set(u.map((r) => r.modello)).size;
    el.innerHTML = `Lo stesso modello è primo in tutte e due le prove su <b>${conf} tipi di scommessa su ${sup.length}</b>. Attenzione al «caso» con tanti modelli: con ${nm} modelli su ${sup.length} tipi di scommessa, anche se fossero tutti uguali circa 5 confronti su 100 sembrerebbero netti per pura fortuna. Per questo conta chi resta in alto giornata dopo giornata, e per il verdetto ufficiale contano solo gli sfidanti dichiarati prima.`;
  });
})();

/* ── FIR sito: gli sfidanti giornata per giornata, tutti i tipi di scommessa insieme ── */
(() => {
  const ok = (n) => { const d = dash.data(n); return d && d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const corto = (m) => String(m || '').replace('FIR-', '').replace(/-v0\.1$|-v1\.0$/, '').replace(/-v(\d)\.(\d)$/, ' v$1.$2');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COL = { s1: '#2f5f9e', s2: '#c07a12' };
  dash.draw('mx-g9', (el) => {
    const d = ok('superfici_dal_vivo'), sup = ok('superfici');
    if (!d || !sup) { el.textContent = 'Questi dati non si sono caricati.'; return; }
    const mds = [...new Set(d.map((r) => r.giornata))].sort((a, b) => a - b);
    const W = 220, H = 110, L = 34, R = 8, T = 8, B = 18;
    const x = (m) => (mds.length < 2 ? (L + W - R) / 2 : L + (mds.indexOf(m) * (W - L - R)) / (mds.length - 1));
    const fmt = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',');
    let out = '';
    sup.forEach((s) => {
      const rs = d.filter((r) => r.codice === s.codice);
      const lo = Math.min(0, ...rs.map((r) => r.delta - 2 * r.es)), hi = Math.max(0, ...rs.map((r) => r.delta + 2 * r.es));
      const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo || 1);
      let g = `<line x1="${L}" x2="${W - R}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="#888" stroke-dasharray="3 3"/>`;
      g += `<text x="${L - 4}" y="${(y(hi) + 4).toFixed(1)}" text-anchor="end">${fmt(hi)}</text><text x="${L - 4}" y="${(y(0) + 4).toFixed(1)}" text-anchor="end">0</text><text x="${L - 4}" y="${(y(lo) + 4).toFixed(1)}" text-anchor="end">${fmt(lo)}</text>`;
      mds.forEach((m, i) => { g += `<text x="${x(m).toFixed(1)}" y="${H - 4}" text-anchor="${mds.length > 1 && i === mds.length - 1 ? 'end' : i === 0 && mds.length > 1 ? 'start' : 'middle'}">MD${m}</text>`; });
      const leg = [];
      ['s1', 's2'].forEach((k) => {
        const se = rs.filter((r) => r.sfidante === k).sort((a, b) => a.giornata - b.giornata);
        if (!se.length) return;
        const c = COL[k];
        if (se.length > 1) {
          const up = se.map((r) => `${x(r.giornata).toFixed(1)},${y(r.delta + 2 * r.es).toFixed(1)}`), dn = se.slice().reverse().map((r) => `${x(r.giornata).toFixed(1)},${y(r.delta - 2 * r.es).toFixed(1)}`);
          g += `<polygon points="${up.concat(dn).join(' ')}" fill="${c}" opacity=".13"/>`;
          g += `<polyline points="${se.map((r) => `${x(r.giornata).toFixed(1)},${y(r.delta).toFixed(1)}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`;
        } else {
          const r = se[0]; g += `<line x1="${x(r.giornata)}" x2="${x(r.giornata)}" y1="${y(r.delta + 2 * r.es)}" y2="${y(r.delta - 2 * r.es)}" stroke="${c}" stroke-width="3" opacity=".35"/>`;
        }
        se.forEach((r) => { g += `<circle cx="${x(r.giornata).toFixed(1)}" cy="${y(r.delta).toFixed(1)}" r="3" fill="${c}"><title>${esc(corto(r.modello))} MD${r.giornata}: ${fmt(r.delta)} ± ${(2 * r.es).toFixed(3).replace('.', ',')}</title></circle>`; });
        const z = se[se.length - 1];
        const st = z.delta + 2 * z.es < 0 ? ' <b class="ok">avanti</b>' : z.delta - 2 * z.es > 0 ? ' <b class="ko">indietro</b>' : ' <span class="mu">pari</span>';
        leg.push(`<span><i style="background:${c}"></i>${esc(corto(z.modello))}${st}</span>`);
      });
      out += `<figure class="fir-mx-mini"><figcaption><b>${esc(s.superficie)}</b></figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(s.superficie)}: sfidanti contro BASE">${g}</svg><div class="fir-mx-leg">${leg.join('') || '<span class="mu">nessuno sfidante</span>'}</div></figure>`;
    });
    el.innerHTML = out;
  });
})();

/* ── FIR sito: niente menu. Le giornate restano sulla più recente; le altre scelte diventano pulsanti tutti in vista ── */
(() => {
  const GIORNATE = ['fc-md', 'vivo-md', 'mov-md'];
  const num = (o) => { const m = String(o.value).match(/\d+/); return m ? Number(m[0]) : -1; };
  const fissa = (sel) => {
    const lab = sel.closest('label') || sel;
    lab.classList.add('fir-mx-via');
    let t = lab.parentElement.querySelector('.fir-mx-fisso[data-per="' + sel.id + '"]');
    if (!t) { t = document.createElement('span'); t.className = 'fir-mx-fisso'; t.dataset.per = sel.id; lab.after(t); }
    const agg = () => {
      const opts = [...sel.options]; if (!opts.length) { t.textContent = ''; return; }
      const ult = opts.reduce((a, b) => (num(b) > num(a) ? b : a));
      if (sel.value !== ult.value) { sel.value = ult.value; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      t.innerHTML = ''; const b = document.createElement('b'); b.textContent = ult.textContent; t.append('Giornata ', b, ', la più recente');
    };
    new MutationObserver(agg).observe(sel, { childList: true, subtree: true });
    agg();
  };
  const pulsanti = (sel) => {
    const lab = sel.closest('label');
    const box = document.createElement('div'); box.className = 'fir-mx-pulsanti';
    if (lab) { const tit = document.createElement('span'); tit.className = 'fir-mx-ptit'; tit.textContent = (lab.childNodes[0] && lab.childNodes[0].nodeType === 3 ? lab.childNodes[0].textContent.trim() : sel.getAttribute('aria-label')) || ''; box.append(tit); }
    const righe = document.createElement('div'); righe.className = 'fir-mx-prighe'; box.append(righe);
    sel.classList.add('fir-mx-via'); (lab || sel).after(box); if (lab) lab.classList.add('fir-mx-via');
    const disegna = () => {
      righe.replaceChildren();
      const gruppi = sel.querySelectorAll('optgroup').length ? [...sel.querySelectorAll('optgroup')] : [sel];
      gruppi.forEach((g) => {
        const r = document.createElement('div'); r.className = 'fir-mx-prow';
        if (g !== sel) { const s = document.createElement('span'); s.className = 'fir-mx-pg'; s.textContent = g.label; r.append(s); }
        [...g.querySelectorAll('option')].forEach((o) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'fir-mx-p'; b.textContent = o.textContent;
          b.setAttribute('aria-pressed', String(o.value === sel.value));
          b.addEventListener('click', () => { if (sel.value === o.value) return; sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); stato(); });
          b.dataset.v = o.value; r.append(b);
        });
        righe.append(r);
      });
    };
    const stato = () => righe.querySelectorAll('.fir-mx-p').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === sel.value)));
    new MutationObserver(disegna).observe(sel, { childList: true, subtree: true });
    sel.addEventListener('change', stato);
    dash.onData(() => requestAnimationFrame(stato));
    disegna();
  };
  const via = () => {
    document.querySelectorAll('.fc-section select.dash-select').forEach((sel) => {
      if (sel.dataset.firMx) return; sel.dataset.firMx = '1';
      if (GIORNATE.includes(sel.id)) fissa(sel); else pulsanti(sel);
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', via); else via();
})();

dash.draw('mov-sopra-n', (el) => {
  const d = dash.data('mov_sintesi');
  const r = d && d.status === 'ok' && d.data ? d.data[0] : null;
  el.textContent = r && r.sopra_giusto != null ? String(r.sopra_giusto) : '—';
});

/* ── FIR sito: giornata per giornata, come un conto contro FIR-BASE (A: per tipo di scommessa, B: per modello) ── */
(() => {
  const BASE = 'FIR-BASE-v1.0';
  const MK = [['1X2', 'Chi vince (1X2)', '#2f5f9e'], ['OU2.5', 'Over/Under 2,5', '#c07a12'], ['BTTS', 'Entrambe segnano', '#7b4fa0']];
  // la superficie scelta nel menu «Le altre superfici» (una alla volta, fra le 15 che non sono in MK)
  const COL_ALTRA = '#138a8a';
  const scelta = () => { const e = document.getElementById('mx-superficie'); const v = e && e.value; return v ? [v, FC.mkLabel(v), COL_ALTRA] : null; };
  const corto = (m) => String(m || '').replace('FIR-', '').replace(/-v0\.1$|-v1\.0$/, '').replace(/-v(\d)\.(\d)$/, ' v$1.$2');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const segno = (v) => (v > 0.5 ? '+' : v < -0.5 ? '−' : '') + Math.abs(Math.round(v));
  // i risultati inseriti nel Laboratorio (stesso browser)
  const tuoi = () => {
    const m = new Map();
    try {
      const st = JSON.parse(localStorage.getItem('fir:laboratorio:store') || '{}');
      Object.values(st['data/shared/risultati'] || {}).forEach((r) => {
        if (r && r.partita != null && r.casa !== '' && r.ospiti !== '' && r.casa != null && r.ospiti != null && !isNaN(+r.casa) && !isNaN(+r.ospiti)) m.set(r.partita, [+r.casa, +r.ospiti]);
      });
    } catch (e) { /* niente */ }
    return m;
  };
// l'esito di una superficie con le etichette del benchmark (fir_benchmark.outcome_of): sono le chiavi di p in andamento.json
  const esito = (m, [h, a]) => {
    if (m === '1X2') return h > a ? '1' : h === a ? 'X' : '2';
    if (m.startsWith('OU')) return (h + a > +m.slice(2) ? 'O' : 'U') + m.slice(2);
    if (m.startsWith('TG-')) return (m[3] === 'H' ? h : a) > +m.slice(4) ? 'SI' : 'NO';
    return { BTTS: h > 0 && a > 0 ? 'YES' : 'NO', DC1X: h >= a ? '1X' : '2', DCX2: a >= h ? 'X2' : '1', DC12: h !== a ? '12' : 'X',
      'AH-H1.5': h - a >= 2 ? 'H-1.5' : 'A+1.5', 'AH-A1.5': a - h >= 2 ? 'A-1.5' : 'H+1.5', 'CS-H': a === 0 ? 'SI' : 'NO', 'CS-A': h === 0 ? 'SI' : 'NO' }[m];
  };
  const calcola = () => {
    const d = dash.data('andamento');
    if (!d || d.status !== 'ok' || !Array.isArray(d.data)) return null;
    const T = tuoi();
    const alt = scelta(), LISTA = alt ? [...MK, alt] : MK;
    const serve = new Set(LISTA.map(([m]) => m));
    const rows = new Map(); // superficie|modello|giornata → righe
    const metti = (r) => { const k = r.m + '|' + r.mod + '|' + r.g; if (!rows.has(k)) rows.set(k, []); rows.get(k).push(r); };
    const inCorso = new Set();
    d.data.forEach((r) => {
      if (!serve.has(r.m)) return;
      if (r.ll != null) { metti(r); return; }
      inCorso.add(r.g);
      const s = T.get(r.partita); if (!s || !r.p) return;
      const q = r.p[esito(r.m, s)]; if (q) metti({ g: r.g, partita: r.partita, m: r.m, mod: r.mod, ll: -Math.log(q), oggi: true });
    });
    const mds = [...new Set(d.data.map((r) => r.g))].sort((a, b) => a - b);
    const oggi = inCorso.size ? Math.max(...inCorso) : null;
    const inseriti = oggi == null ? 0 : new Set(d.data.filter((r) => r.g === oggi && T.has(r.partita)).map((r) => r.partita)).size;
    const tot = oggi == null ? 0 : new Set(d.data.filter((r) => r.g === oggi).map((r) => r.partita)).size;
    const mods = [...new Set(d.data.map((r) => r.mod))].filter((m) => m !== BASE);
    const S = {};
    LISTA.forEach(([m]) => {
      const base = new Map(mds.flatMap((g) => rows.get(m + '|' + BASE + '|' + g) || []).map((r) => [r.g + '|' + r.partita, r.ll]));
      S[m] = {};
      mods.forEach((mod) => {
        let c = 0, st = false; const s = [];
        mds.forEach((g) => {
          const rs = (rows.get(m + '|' + mod + '|' + g) || []).filter((r) => base.has(g + '|' + r.partita));
          if (rs.length) { st = true; c += rs.reduce((a, r) => a + base.get(g + '|' + r.partita) - r.ll, 0) * 10; }
          if (st && (g !== oggi || inseriti)) s.push({ g, v: c });
        });
        S[m][mod] = s;
      });
    });
    return { S, mds: oggi != null && !inseriti ? mds.filter((g) => g !== oggi) : mds, oggi, inseriti, tot, mods };
  };
  const ultimo = (s) => (s.length ? s[s.length - 1].v : 0);
  let ultimoCalcolo = null;
  const C = () => (ultimoCalcolo = calcola());

  dash.draw('mx-oggi', (el) => {
    const c = C(); if (!c) { el.textContent = '—'; return; }
    el.textContent = c.oggi == null ? 'nessuna giornata in corso.'
      : c.inseriti ? `per la MD${c.oggi} ne hai inseriti ${c.inseriti} su ${c.tot}.`
      : `per la MD${c.oggi} non ne hai ancora inseriti, quindi il grafico si ferma alla MD${c.oggi - 1}.`;
  });

  const assi = (mds, oggi, w, h, m, y0) => {
    const x = (g) => m.l + (mds.length < 2 ? 0 : (mds.indexOf(g) * (w - m.l - m.r)) / (mds.length - 1));
    const y = (v) => m.t + ((y0[1] - v) * (h - m.t - m.b)) / (y0[1] - y0[0] || 1);
    return { x, y };
  };
  const tacche = (lo, hi, n) => { const st = Math.pow(10, Math.floor(Math.log10((hi - lo) / n || 1))); const k = [1, 2, 5, 10].find((f) => (hi - lo) / (st * f) <= n) * st; const out = []; for (let v = Math.ceil(lo / k) * k; v <= hi + 1e-9; v += k) out.push(Math.round(v * 100) / 100); return out; };
  const linea = (pts, x, y) => pts.map((p) => `${x(p.g).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');

  const grafici = (el, quali) => {
    const c = C(); if (!c) { el.textContent = 'Questi dati non si sono caricati.'; return; }
    const { S, mds, oggi, inseriti } = c;
    const fine = inseriti ? oggi : mds[mds.length - 1];
    let html = '';
    quali().forEach(([m, titolo]) => {
      const ks = Object.keys(S[m]).filter((k) => S[m][k].length);
      const ord = ks.slice().sort((a, b) => ultimo(S[m][b]) - ultimo(S[m][a]));
      const top = ord.slice(0, 3), bot = ord.slice(-3), mid = ord.slice(3, -3);
      const all = ks.flatMap((k) => S[m][k].map((p) => p.v)).concat(0);
      const ext = [Math.min(...all), Math.max(...all)]; const pad = (ext[1] - ext[0]) * 0.06 || 1; const y0 = [ext[0] - pad, ext[1] + pad];
      const w = 1000, h = 300, M = { l: 40, r: 150, t: 10, b: 24 };
      const { x, y } = assi(mds, oggi, w, h, M, y0);
      let g = '';
      if (inseriti) { const xa = (x(oggi) + x(mds[mds.length - 2])) / 2; g += `<rect x="${xa.toFixed(1)}" y="${M.t}" width="${(w - M.r - xa + 6).toFixed(1)}" height="${h - M.t - M.b}" fill="#f3efe6"/><text x="${x(oggi).toFixed(1)}" y="${h - M.b - 5}" text-anchor="middle" class="mu">oggi</text>`; }
      tacche(y0[0], y0[1], 5).forEach((v) => { g += `<line x1="${M.l}" x2="${w - M.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="#ece8df"/><text x="${M.l - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="mu">${segno(v)}</text>`; });
      const passo = mds.length > 16 ? Math.ceil(mds.length / 12) : 1;
      mds.forEach((gg, i) => { if (i % passo === 0 || gg === fine) g += `<text x="${x(gg).toFixed(1)}" y="${h - 6}" text-anchor="middle" class="mu">MD${gg}</text>`; });
      // fascia del mezzo
      const band = mds.map((gg) => { const v = mid.map((k) => S[m][k].find((p) => p.g === gg)).filter(Boolean).map((p) => p.v).sort((a, b) => a - b); return v.length ? { g: gg, lo: v[0], hi: v[v.length - 1], me: v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2 } : null; }).filter(Boolean);
      if (band.length > 1) {
        g += `<polygon points="${band.map((b) => `${x(b.g).toFixed(1)},${y(b.hi).toFixed(1)}`).concat(band.slice().reverse().map((b) => `${x(b.g).toFixed(1)},${y(b.lo).toFixed(1)}`)).join(' ')}" fill="#bdb7ab" opacity=".35"/>`;
        g += `<polyline points="${band.map((b) => `${x(b.g).toFixed(1)},${y(b.me).toFixed(1)}`).join(' ')}" fill="none" stroke="#8a8478" stroke-dasharray="4 3"/>`;
      }
      g += `<line x1="${M.l}" x2="${w - M.r}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="#1f1e1b" stroke-width="1.5"/>`;
      const GC = ['#1d6b42', '#2e7d4f', '#5fa47a'], RC = ['#e08b7c', '#c65a48', '#9c2f20'];
      const lab = [{ k: BASE, c: '#1f1e1b', y: y(0), v: 0 }];
      const traccia = (k, col) => {
        const s = S[m][k]; const a = s.filter((p) => !inseriti || p.g < oggi), b = inseriti ? s.filter((p) => p.g >= mds[mds.length - 2]) : [];
        if (a.length > 1) g += `<polyline points="${linea(a, x, y)}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
        if (b.length > 1) g += `<polyline points="${linea(b, x, y)}" fill="none" stroke="${col}" stroke-width="2.2" stroke-dasharray="4 3"/>`;
        const l = s[s.length - 1]; g += `<circle cx="${x(l.g).toFixed(1)}" cy="${y(l.v).toFixed(1)}" r="3.5" fill="${col}"><title>${esc(corto(k))}: ${segno(l.v)} punti su BASE alla MD${l.g}</title></circle>`;
        lab.push({ k, c: col, y: y(l.v), v: l.v });
      };
      top.forEach((k, i) => traccia(k, GC[i])); bot.forEach((k, i) => traccia(k, RC[i]));
      lab.sort((a, b) => a.y - b.y); for (let i = 1; i < lab.length; i++) if (lab[i].y - lab[i - 1].y < 13) lab[i].y = lab[i - 1].y + 13;
      lab.forEach((l) => { g += `<text x="${w - M.r + 8}" y="${(l.y + 4).toFixed(1)}" style="fill:${l.c};font-weight:${l.k === BASE ? 700 : 600}">${esc(l.k === BASE ? 'BASE' : corto(l.k) + ' ' + segno(l.v))}</text>`; });
      const midV = mid.map((k) => ultimo(S[m][k]));
      if (midV.length) g += `<text x="${w - M.r + 8}" y="${(Math.max(...lab.map((l) => l.y)) + 17).toFixed(1)}" class="mu">altri ${mid.length}: ${segno(Math.min(...midV))} / ${segno(Math.max(...midV))}</text>`;
      const sopra = ks.filter((k) => ultimo(S[m][k]) > 0).length;
      html += `<figure class="fir-mx-andc"><figcaption><b>${esc(titolo)}</b></figcaption><div class="fir-mx-andsvg"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(titolo)}: andamento dei modelli contro BASE">${g}</svg></div>`
        + `<p class="fir-mx-andsum">Alla MD${fine} in testa <b class="ok">${esc(corto(top[0]))}</b> (${segno(ultimo(S[m][top[0]]))} punti su BASE), ultimo <b class="ko">${esc(corto(bot[bot.length - 1]))}</b> (${segno(ultimo(S[m][bot[bot.length - 1]]))}). `
        + `${midV.length ? `Gli altri ${mid.length} stanno fra ${segno(Math.min(...midV))} e ${segno(Math.max(...midV))}. ` : ''}BASE è ${sopra + 1}° su ${ks.length + 1}: ${sopra} modelli su ${ks.length} sono avanti.</p></figure>`;
    });
    el.innerHTML = html;
  };
  dash.draw('mx-andamento', (el) => grafici(el, () => MK));
  dash.draw('mx-altra', (el) => grafici(el, () => [scelta()].filter(Boolean)));

  dash.draw('mx-schede', (el) => {
    const c = C(); if (!c) { el.textContent = 'Questi dati non si sono caricati.'; return; }
    const { S, mds, oggi, inseriti, mods } = c;
    const alt = scelta(), LISTA = alt ? [...MK, alt] : MK;
    const fin = (mod) => LISTA.map(([m]) => ultimo(S[m][mod] || []));
    const somma = (f) => f.slice(0, MK.length).reduce((p, q) => p + q, 0); // il totale resta sui tre tipi in vista
    const ord = mods.slice().sort((a, b) => somma(fin(b)) - somma(fin(a)));
    const all = LISTA.flatMap(([m]) => Object.values(S[m]).flatMap((s) => s.map((p) => p.v))).concat(0);
    const y0 = [Math.min(...all), Math.max(...all)];
    const w = 360, h = 150, M = { l: 30, r: 8, t: 8, b: 20 };
    const { x, y } = assi(mds, oggi, w, h, M, y0);
    const tv = tacche(y0[0], y0[1], 4);
    const xs = mds.filter((g, i) => i === 0 || i === mds.length - 1 || (g % 4 === 2 && i < mds.length - 2 && i > 1));
    let html = '';
    ord.forEach((mod, i) => {
      const f = fin(mod), tot = somma(f);
      let g = '';
      if (inseriti) { const xa = (x(oggi) + x(mds[mds.length - 2])) / 2; g += `<rect x="${xa.toFixed(1)}" y="${M.t}" width="${(w - M.r - xa).toFixed(1)}" height="${h - M.t - M.b}" fill="#f3efe6"/>`; }
      tv.forEach((v) => { g += `<text x="${M.l - 4}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end" class="mu">${segno(v)}</text>`; });
      xs.forEach((gg) => { g += `<text x="${x(gg).toFixed(1)}" y="${h - 5}" text-anchor="${gg === mds[0] ? 'start' : gg === mds[mds.length - 1] ? 'end' : 'middle'}" class="mu">MD${gg}</text>`; });
      g += `<line x1="${M.l}" x2="${w - M.r}" y1="${y(0).toFixed(1)}" y2="${y(0).toFixed(1)}" stroke="#1f1e1b"/>`;
      LISTA.forEach(([m, , col]) => {
        const s = S[m][mod] || []; const a = s.filter((p) => !inseriti || p.g < oggi), b = inseriti ? s.filter((p) => p.g >= mds[mds.length - 2]) : [];
        if (a.length > 1) g += `<polyline points="${linea(a, x, y)}" fill="none" stroke="${col}" stroke-width="2"/>`;
        else if (a.length === 1) g += `<circle cx="${x(a[0].g).toFixed(1)}" cy="${y(a[0].v).toFixed(1)}" r="2.5" fill="${col}"/>`;
        if (b.length > 1) g += `<polyline points="${linea(b, x, y)}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 3"/>`;
      });
      const ordT = LISTA.map(([, t], j) => [t, f[j]]).sort((a, b) => b[1] - a[1]);
      html += `<article class="fir-mx-scheda"><header><b>${i + 1}. ${esc(corto(mod))}</b> <span class="mu">totale ${segno(tot)} punti su BASE</span></header>`
        + `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(corto(mod))}: andamento per tipo di scommessa">${g}</svg>`
        + `<p>${LISTA.map(([, t, col], j) => `<span class="fir-mx-k"><i style="background:${col}"></i>${esc(t.replace(' (1X2)', ''))} <b class="${f[j] >= 0 ? 'ok' : 'ko'}">${segno(f[j])}</b></span>`).join('')}</p>`
        + `<p class="mu">meglio su <b>${esc(ordT[0][0])}</b>, peggio su <b>${esc(ordT[ordT.length - 1][0])}</b></p></article>`;
    });
    el.innerHTML = html;
  });

  const sceltaSup = document.getElementById('mx-superficie');
  if (sceltaSup) sceltaSup.addEventListener('change', () => ['mx-altra', 'mx-schede'].forEach((n) => dash.draw(n)));
  // se i risultati cambiano nel Laboratorio (un'altra scheda), si ridisegna
  window.addEventListener('storage', (e) => { if (e.key === 'fir:laboratorio:store') ['mx-oggi', 'mx-andamento', 'mx-altra', 'mx-schede'].forEach((n) => dash.draw(n)); });
})();

/* ── FIR sito: Benchmark senza menu (contro il mercato, misura per misura, schede) ── */
(() => {
  const BASE = 'FIR-BASE-v1.0', PIN = 'MKT-pinnacle';
  const NOMI = { '1X2': '1X2', DC1X: 'Doppia chance 1X', DCX2: 'Doppia chance X2', DC12: 'Doppia chance 12', 'AH-H1.5': 'Casa vince di 2+', 'AH-A1.5': 'Ospite vince di 2+', 'OU0.5': 'Over/Under 0,5', 'OU1.5': 'Over/Under 1,5', 'OU2.5': 'Over/Under 2,5', 'OU3.5': 'Over/Under 3,5', 'OU4.5': 'Over/Under 4,5', BTTS: 'Entrambe segnano', 'CS-H': 'Porta inviolata casa', 'CS-A': 'Porta inviolata ospite', 'TG-H1.5': 'Casa segna 2+', 'TG-H2.5': 'Casa segna 3+', 'TG-A1.5': 'Ospite segna 2+', 'TG-A2.5': 'Ospite segna 3+' };
  const GR = [['chi vince', ['1X2', 'DC1X', 'DCX2', 'DC12', 'AH-H1.5', 'AH-A1.5']], ['quanti gol', ['OU0.5', 'OU1.5', 'OU2.5', 'OU3.5', 'OU4.5']], ['per squadra', ['BTTS', 'CS-H', 'CS-A', 'TG-H1.5', 'TG-H2.5', 'TG-A1.5', 'TG-A2.5']]];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sh = (m) => String(m || '').replace('FIR-', '').replace('MKT-', '').replace(/-v0\.1$|-v1\.0$/, '').replace(/-v(\d)\.(\d)$/, ' v$1.$2').replace('_ex_eu', ' exchange').replace(/_(it|nl|eu)$/, '');
  const Phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const caso = (x) => (x && x.es ? Math.round(100 * (1 - Phi(Math.abs(x.d / x.es)))) : null);
  const ct = (c) => (c == null ? '—' : c < 1 ? 'meno di 1 su 100' : c + ' su 100');
  const cc = (c) => (c == null ? 'mu' : c < 5 ? 'ok' : c <= 20 ? 'warn' : 'mu');
  const mill = (v) => Math.round(v * 1000);
  let cache = null, chiave = null;
  const dati = () => {
    const d = dash.data('benchmark');
    if (!d || d.status !== 'ok' || !Array.isArray(d.data)) return null;
    if (chiave === d.data && cache) return cache;
    // una riga per (giornata, partita, fonte, mercato): ufficiale prima, poi fir.db, poi il più recente
    const pr = (r) => [r.scopo === 'OFFICIAL' ? 1 : 0, r.db === 'fir.db' ? 1 : 0, r.eseguito || ''];
    const meglio = (a, b) => { const x = pr(a), y = pr(b); return x[0] !== y[0] ? x[0] > y[0] : x[1] !== y[1] ? x[1] > y[1] : x[2] > y[2]; };
    const idx = new Map();
    d.data.forEach((r) => { const k = r.giornata + '|' + r.partita + '|' + r.fonte + '|' + r.mercato; const o = idx.get(k); if (!o || meglio(r, o)) idx.set(k, r); });
    const per = new Map(); // fonte|mercato → Map(giornata|partita → riga)
    idx.forEach((r) => { const k = r.fonte + '|' + r.mercato; if (!per.has(k)) per.set(k, new Map()); per.get(k).set(r.giornata + '|' + r.partita, r); });
    const coppia = (f, ref, m, met) => {
      const a = per.get(f + '|' + m), b = per.get(ref + '|' + m); if (!a || !b) return null;
      const v = []; a.forEach((r, k) => { const q = b.get(k); if (q && r[met] != null && q[met] != null) v.push(r[met] - q[met]); });
      const n = v.length; if (n < 2) return null;
      const mu = v.reduce((s, x) => s + x, 0) / n, sd = Math.sqrt(v.reduce((s, x) => s + (x - mu) * (x - mu), 0) / (n - 1));
      return { n, d: mu, es: sd > 0 ? sd / Math.sqrt(n) : null };
    };
    const fonti = [...new Set([...per.keys()].map((k) => k.split('|')[0]))];
    const mds = [...new Set(d.data.map((r) => r.giornata))].sort((a, b) => a - b);
    cache = { per, coppia, fonti, mds }; chiave = d.data;
    return cache;
  };
  const intervallo = (mds) => { if (!mds.length) return '—'; const out = []; let a = mds[0], b = mds[0]; for (let i = 1; i <= mds.length; i++) { if (mds[i] === b + 1) { b = mds[i]; continue; } out.push(a === b ? 'MD' + a : `MD${a}–${b}`); a = b = mds[i]; } return out.join(', '); };

  dash.draw('bmx-giornate', (el) => { const D = dati(); el.textContent = D ? intervallo(D.mds) : '—'; });

  /* 1 · contro il mercato */
  const mercato = () => {
    const D = dati(); if (!D) return null;
    const MK = Object.keys(NOMI).filter((m) => D.per.has(PIN + '|' + m));
    const fs = D.fonti.filter((f) => f !== PIN && MK.some((m) => D.coppia(f, PIN, m, 'log_loss')));
    const tab = {}; fs.forEach((f) => { tab[f] = {}; MK.forEach((m) => { tab[f][m] = D.coppia(f, PIN, m, 'log_loss'); }); });
    const media = (f) => { const v = MK.map((m) => tab[f][m]).filter(Boolean); return v.reduce((s, x) => s + x.d, 0) / (v.length || 1); };
    fs.sort((a, b) => media(a) - media(b));
    return { MK, fs, tab, media };
  };
  dash.draw('bmx-mercato-frase', (el) => {
    const M = mercato(); if (!M || !M.MK.length) { el.textContent = 'Le quote di Pinnacle non sono ancora salvate per nessuna partita valutata.'; return; }
    const netti = []; M.fs.filter((f) => f.startsWith('FIR')).forEach((f) => M.MK.forEach((m) => { const x = M.tab[f][m]; if (x && x.es && x.d + 2 * x.es < 0) netti.push(sh(f) + ' su ' + NOMI[m]); }));
    const best = M.MK.map((m) => { const f = M.fs.filter((g) => g.startsWith('FIR') && M.tab[g][m]).sort((a, b) => M.tab[a][m].d - M.tab[b][m].d)[0]; return f ? `${NOMI[m]} <b>${esc(sh(f))}</b>` : null; }).filter(Boolean);
    const nMax = Math.max(...M.fs.flatMap((f) => M.MK.map((m) => (M.tab[f][m] ? M.tab[f][m].n : 0))));
    el.innerHTML = (netti.length ? `<b>Fanno già nettamente meglio di Pinnacle: ${esc(netti.join(', '))}.</b> ` : `<b>Su ${M.MK.length} tipi di scommessa nessun modello fa ancora nettamente meglio di Pinnacle.</b> `)
      + `Le partite con le quote salvate sono ancora poche (al massimo ${nMax}). I modelli migliori per ora: ${best.join(', ')}.`;
  });
  dash.draw('bmx-mercato', (el) => {
    const M = mercato(); if (!M || !M.MK.length) { el.innerHTML = ''; return; }
    let h = '<thead><tr><th class="fir-mx-sticky">Chi</th>' + M.MK.map((m) => `<th class="c">${esc(NOMI[m])}</th>`).join('') + '<th>Media</th></tr></thead><tbody>';
    M.fs.forEach((f) => {
      const bk = !f.startsWith('FIR');
      h += `<tr${f === BASE ? ' class="base"' : ''}><td class="fir-mx-sticky nome"><b>${esc(sh(f))}</b>${bk ? ' <span class="mu" style="font-size:11px">bookmaker</span>' : ''}</td>`;
      M.MK.forEach((m) => {
        const x = M.tab[f][m]; if (!x) { h += '<td class="v mu">·</td>'; return; }
        const z = x.es ? Math.abs(x.d / x.es) : 0, a = Math.min(55, Math.round(8 + z * 16));
        h += `<td class="v" style="background:color-mix(in srgb, ${x.d < 0 ? 'var(--fir-mx-ok)' : 'var(--fir-mx-ko)'} ${a}%, #fff)" title="${esc(sh(f))} contro Pinnacle su ${esc(NOMI[m])}: ${mill(x.d)} millesimi, ${x.n} partite, caso ${ct(caso(x))}">${mill(x.d)}<span class="sub">${x.n} p · caso ${ct(caso(x))}</span></td>`;
      });
      h += `<td class="n"><b>${mill(M.media(f))}</b></td></tr>`;
    });
    el.innerHTML = h + '</tbody>';
  });

  /* 2 · il migliore, misura per misura, sulle stesse partite */
  const misure = () => {
    const D = dati(); if (!D) return null;
    const out = [];
    Object.keys(NOMI).forEach((m) => {
      const mods = D.fonti.filter((f) => f.startsWith('FIR') && D.per.has(f + '|' + m));
      if (!mods.length) return;
      const max = Math.max(...mods.map((f) => D.per.get(f + '|' + m).size));
      const qui = mods.filter((f) => D.per.get(f + '|' + m).size >= max * 0.8);
      let com = null; qui.forEach((f) => { const ks = new Set(D.per.get(f + '|' + m).keys()); com = com ? new Set([...com].filter((k) => ks.has(k))) : ks; });
      const primo = (met) => {
        let best = null, bv = Infinity;
        qui.forEach((f) => { const a = D.per.get(f + '|' + m); let s = 0, n = 0, ok = true; com.forEach((k) => { const r = a.get(k); if (!r || r[met] == null) { ok = false; return; } s += r[met]; n++; }); if (ok && n && s / n < bv) { bv = s / n; best = f; } });
        return best;
      };
      const l = primo('log_loss'), br = primo('brier'), rp = m === '1X2' ? primo('rps') : null;
      out.push({ m, n: com ? com.size : 0, l, br, rp, dB: l === BASE ? null : D.coppia(l, BASE, m, 'log_loss'), dP: D.coppia(l, PIN, m, 'log_loss'), same: br === l && (!rp || rp === l) });
    });
    return out;
  };
  dash.draw('bmx-misure-frase', (el) => {
    const X = misure(); if (!X) { el.textContent = '—'; return; }
    const acc = X.filter((x) => x.same).length;
    el.innerHTML = `<b>Su ${acc} tipi di scommessa su ${X.length} le misure sono d'accordo sul primo.</b> Dove non lo sono il primo è fragile: basta cambiare il modo di contare l'errore perché cambi.`;
  });
  dash.draw('bmx-misure', (el) => {
    const X = misure(); if (!X) { el.innerHTML = ''; return; }
    const by = new Map(X.map((x) => [x.m, x]));
    let h = '<thead><tr><th class="fir-mx-sticky">Tipo di scommessa</th><th>1° (log-loss)</th><th>Rispetto a BASE</th><th>Caso</th><th>1° con Brier</th><th>1° con RPS</th><th>Misure d\'accordo?</th><th>Contro Pinnacle</th></tr></thead><tbody>';
    GR.forEach(([g, ms]) => {
      h += `<tr class="grp"><td class="fir-mx-sticky" colspan="8">${esc(g)}</td></tr>`;
      ms.forEach((m) => {
        const x = by.get(m); if (!x) return;
        h += `<tr><td class="fir-mx-sticky nome"><b>${esc(NOMI[m])}</b></td><td><b>${esc(sh(x.l))}</b><span class="sub">sulle stesse ${x.n} partite</span></td>`
          + `<td class="${x.dB && x.dB.d < 0 ? 'ok' : 'mu'}">${x.dB ? (x.dB.d < 0 ? 'meglio' : 'peggio') + ' di ' + Math.abs(mill(x.dB.d)) + ' millesimi' : 'è BASE'}<span class="sub">${x.dB ? x.dB.n + ' partite' : ''}</span></td>`
          + `<td class="${cc(caso(x.dB))}">${x.dB ? ct(caso(x.dB)) : '—'}</td><td>${esc(sh(x.br) || '—')}</td><td>${x.rp ? esc(sh(x.rp)) : '<span class="mu">solo 1X2</span>'}</td>`
          + `<td>${x.same ? '<b class="ok">sì</b>' : '<span class="mu">no</span>'}</td>`
          + `<td>${x.dP ? `<span class="${x.dP.d < 0 ? 'ok' : 'ko'}">${x.dP.d < 0 ? 'meglio' : 'peggio'}</span> di ${Math.abs(mill(x.dP.d))}<span class="sub">${x.dP.n} partite · caso ${ct(caso(x.dP))}</span>` : '<span class="mu">quote non salvate</span>'}</td></tr>`;
      });
    });
    el.innerHTML = h + '</tbody>';
  });

  /* 3 · una scheda per modello */
  dash.draw('bmx-schede', (el) => {
    const D = dati(); if (!D) { el.textContent = 'Questi dati non si sono caricati.'; return; }
    const MK = Object.keys(NOMI);
    const fs = D.fonti.filter((f) => f.startsWith('FIR') && f !== BASE);
    const sc = (f) => {
      const ll = MK.map((m) => D.coppia(f, BASE, m, 'log_loss')).filter(Boolean), bb = MK.map((m) => D.coppia(f, BASE, m, 'brier')).filter(Boolean);
      return { n: ll.length, ll: ll.filter((x) => x.d < 0).length, nb: bb.length, br: bb.filter((x) => x.d < 0).length, net: ll.filter((x) => x.es && x.d + 2 * x.es < 0).length,
        med: ll.reduce((s, x) => s + x.d, 0) / (ll.length || 1), rps: D.coppia(f, BASE, '1X2', 'rps') };
    };
    const S = new Map(fs.map((f) => [f, sc(f)]));
    const ord = fs.filter((f) => S.get(f).n).sort((a, b) => S.get(a).med - S.get(b).med);
    const barra = (k, n, t) => `<div class="fir-bmx-b"><span class="mu">${t}</span><span class="fir-bmx-t"><i style="width:${n ? (100 * k) / n : 0}%"></i></span> <b>${k}</b><span class="mu"> su ${n}</span></div>`;
    el.innerHTML = ord.map((f, i) => {
      const s = S.get(f), r = s.rps;
      return `<article class="fir-mx-scheda"><header><b>${i + 1}. ${esc(sh(f))}</b> <span class="mu">errore medio <span class="${s.med < 0 ? 'ok' : 'ko'}">${s.med < 0 ? '−' : '+'}${Math.abs(mill(s.med))}</span> millesimi rispetto a BASE</span></header>`
        + barra(s.ll, s.n, 'log-loss') + barra(s.br, s.nb, 'Brier')
        + `<p class="mu">RPS sull'1X2: ${r ? `<span class="${r.d < 0 ? 'ok' : 'ko'}">${r.d < 0 ? 'meglio' : 'peggio'}</span> di BASE, caso ${ct(caso(r))}` : '—'} · netto su ${s.net} ${s.net === 1 ? 'tipo' : 'tipi'}</p></article>`;
    }).join('');
  });
})();

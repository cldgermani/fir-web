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

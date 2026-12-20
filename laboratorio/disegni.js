  // ── disegni ──

  dash.draw('lede', (el) => {
    const F = window.FIR;
    const c = dash.data('conti_live'), d = dash.data('dettaglio'), p = dash.data('partite');
    if (c.status !== 'ok' || !c.data || !c.data.length || d.status !== 'ok' || !d.data || p.status !== 'ok') { el.textContent = '—'; return; }
    const open = d3.sum(c.data, (r) => r.aperti_live);
    const done = d3.sum(c.data, (r) => r.vinti_live + r.persi_live);
    const man = F.manual();
    const decise = p.data.filter((r) => r.stato === 'FINITA' || man.has(r.partita)).length;
    el.replaceChildren();
    if (done === 0) { el.textContent = `${open} ticket aperti sui conti. Nessun risultato ancora: inserisci i risultati qui sotto man mano che le partite finiscono.`; return; }
    const rows = F.ordine(d.data), best = rows[0], worst = rows[rows.length - 1];
    const t = (s) => el.appendChild(document.createTextNode(s));
    const n = (s, cls, src, field, where) => F.mark(F.el(el, 'b', cls, s), src, field, where);
    t(`${decise} partite su ${p.data.length} con un risultato. Netto sui ticket decisi: meglio `);
    t(F.short(best.strategia) + ' ');
    n(F.eurS(best.netto), best.netto >= 0 ? 'ok' : 'bad', 'dettaglio', 'netto', 'strategia=' + encodeURIComponent(best.strategia));
    t(', peggio ' + F.short(worst.strategia) + ' ');
    n(F.eurS(worst.netto), worst.netto >= 0 ? 'ok' : 'bad', 'dettaglio', 'netto', 'strategia=' + encodeURIComponent(worst.strategia));
    t(`. ${done} ticket decisi, ${open} ancora aperti (provvisorio).`);
  });

  dash.draw('grafico-netto', (el) => {
    const F = window.FIR, d = dash.data('dettaglio');
    if (d.status === 'loading' || (d.status === 'ok' && !d.data)) return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (d.status !== 'ok' || !d.data.length) { el.textContent = d.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const rows = F.ordine(d.data);
    const W = Math.max(260, el.clientWidth), rowH = 36, H = rows.length * rowH;
    const nameW = 58, valW = 84;
    const ext = d3.extent([0, ...rows.map((r) => r.netto)]);
    if (ext[0] === ext[1]) ext[1] = 1;
    const x = d3.scaleLinear().domain(ext).range([nameW + 8, W - valW - 8]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Netto sui ticket decisi per strategia: ' + rows.map((r) => F.short(r.strategia) + ' ' + F.eurS(r.netto)).join(', '));
    svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 2).attr('y2', H - 2).style('stroke', 'var(--cds-chart-reference)');
    const tip = F.tip(el);
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (r, i) => `translate(0,${i * rowH})`);
    g.append('text').attr('x', 0).attr('y', rowH / 2).attr('dy', '0.35em').text((r) => F.short(r.strategia));
    g.append('rect').attr('x', (r) => Math.min(x(0), x(r.netto))).attr('y', 9).attr('height', rowH - 18).attr('rx', 3)
      .attr('width', (r) => Math.max(2, Math.abs(x(r.netto) - x(0))))
      .style('fill', (r) => (r.netto > 0 ? 'var(--color-ok)' : r.netto < 0 ? 'var(--color-bad)' : 'var(--cds-chart-muted)'));
    g.append('text').attr('x', W).attr('y', rowH / 2).attr('dy', '0.35em').attr('text-anchor', 'end')
      .attr('class', (r) => (r.netto > 0 ? 'ok' : r.netto < 0 ? 'bad' : 'muted'))
      .attr('data-source', 'dettaglio').attr('data-field', 'netto').attr('data-where', (r) => 'strategia=' + encodeURIComponent(r.strategia))
      .text((r) => F.eurS(r.netto));
    g.append('rect').attr('x', 0).attr('y', 0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('pointermove', (ev, r) => tip.show(ev, [
        [r.strategia], [`${r.vinti} ticket vinti, ${r.persi} persi`, 'muted'],
        [`Incassato lordo ${F.eur(r.incassato)}`], [`− poste dei vinti ${F.eur(r.posta_vinti)}`], [`− poste dei persi ${F.eur(r.perso)}`],
        [`= netto ${F.eurS(r.netto)}`]]))
      .on('pointerleave', () => tip.hide());
  });

  dash.draw('grafico-scenari', (el) => {
    const F = window.FIR, d = dash.data('dettaglio');
    if (d.status === 'loading' || (d.status === 'ok' && !d.data)) return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (d.status !== 'ok' || !d.data.length) { el.textContent = d.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const rows = F.ordine(d.data);
    const START = 10000;
    const W = Math.max(260, el.clientWidth), rowH = 36, axisH = 22, H = rows.length * rowH + axisH;
    const nameW = 58, valW = 72;
    const lo = d3.min(rows, (r) => Math.min(r.patr_min, START)), hi = d3.max(rows, (r) => Math.max(r.patr_max, START));
    const x = d3.scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).nice().range([nameW + 8, W - valW - 8]);
    const c0 = dash.colors[0];
    document.querySelectorAll('#blocco-scenari').forEach((b) => b.style.setProperty('--fir-c0', c0));
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Patrimonio possibile per strategia: ' + rows.map((r) => `${F.short(r.strategia)} da ${F.eur0(r.patr_min)} a ${F.eur0(r.patr_max)}, alle quote ${F.eur0(r.patr_quote)}`).join('; '));
    const ticks = Math.max(2, Math.floor((W - nameW - valW) / 80));
    const ax = svg.append('g').attr('class', 'fir-axis').attr('transform', `translate(0,${rows.length * rowH + 2})`)
      .call(d3.axisBottom(x).ticks(ticks).tickSize(4).tickFormat((v) => (v / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + 'k'));
    ax.select('.domain').remove();
    svg.append('line').attr('x1', x(START)).attr('x2', x(START)).attr('y1', 0).attr('y2', rows.length * rowH)
      .style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '3 3');
    const tip = F.tip(el);
    const g = svg.selectAll('g.r').data(rows).join('g').attr('class', 'r').attr('transform', (r, i) => `translate(0,${i * rowH})`);
    const cy = rowH / 2;
    g.append('text').attr('x', 0).attr('y', cy).attr('dy', '0.35em').text((r) => F.short(r.strategia));
    g.append('line').attr('x1', (r) => x(r.patr_min)).attr('x2', (r) => x(r.patr_max)).attr('y1', cy).attr('y2', cy)
      .style('stroke', 'var(--cds-chart-muted)').style('stroke-width', 6).style('stroke-linecap', 'round');
    g.append('circle').attr('cx', (r) => x(r.patr_fir)).attr('cy', cy).attr('r', 6)
      .style('fill', 'none').style('stroke', 'var(--color-fg-muted)').style('stroke-width', 2);
    g.append('circle').attr('cx', (r) => x(r.patr_quote)).attr('cy', cy).attr('r', 5).style('fill', c0);
    g.append('text').attr('x', W).attr('y', cy).attr('dy', '0.35em').attr('text-anchor', 'end')
      .attr('data-source', 'dettaglio').attr('data-field', 'patr_quote').attr('data-where', (r) => 'strategia=' + encodeURIComponent(r.strategia))
      .text((r) => F.eur0(r.patr_quote));
    g.append('rect').attr('x', 0).attr('y', 0).attr('width', W).attr('height', rowH).style('fill', 'transparent')
      .on('pointermove', (ev, r) => tip.show(ev, [
        [r.strategia],
        [`Se vincono tutti gli aperti: ${F.eur(r.patr_max)}`],
        [`Secondo FIR: ${F.eur(r.patr_fir)}`],
        [`Alle quote del bookmaker: ${F.eur(r.patr_quote)}`],
        [`Se perdono tutti: ${F.eur(r.patr_min)}`],
        [r.in_gioco ? `${F.eur(r.in_gioco)} ancora in gioco` : 'Nessun ticket aperto', 'muted']]))
      .on('pointerleave', () => tip.hide());
  });

  // ── nel tempo: report del turno, patrimonio giornata per giornata, classifica con le frecce ──

  window.FIR.freccia = (r) => {
    const F = window.FIR;
    if (r.nuovo) return F.el(null, 'span', 'fir-new', 'nuovo');
    if (r.var == null) return F.el(null, 'span', 'muted', '—');
    if (r.var > 0) return F.el(null, 'span', 'ok', '▲ ' + r.var);
    if (r.var < 0) return F.el(null, 'span', 'bad', '▼ ' + Math.abs(r.var));
    return F.el(null, 'span', 'muted', '=');
  };

  dash.draw('md-scelta', (sel) => {
    const F = window.FIR, t = dash.data('turni');
    const mds = t.status === 'ok' && t.data ? t.data.map((r) => r.giornata) : [];
    if (F.md == null || !mds.includes(F.md)) F.md = mds.length ? mds[mds.length - 1] : null;
    sel.replaceChildren(...mds.slice().reverse().map((m) => new Option('Giornata ' + m, String(m))));
    sel.value = F.md == null ? '' : String(F.md);
    sel.onchange = () => { F.md = Number(sel.value); dash.draw('md-report'); dash.draw('md-barre'); };
  });

  dash.draw('md-report', (el) => {
    const F = window.FIR, t = dash.data('turni');
    if (t.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (t.status !== 'ok' || !t.data || !t.data.length) { el.textContent = t.status === 'error' ? 'Report non caricato.' : '—'; return; }
    const R = t.data.find((r) => r.giornata === F.md) || t.data[t.data.length - 1];
    const w = 'giornata=' + R.giornata;
    const tile = (label, build) => { const c = F.el(el, 'div', 'fir-tile'); F.el(c, 'div', 'fir-tile-l', label); const v = F.el(c, 'div', 'fir-tile-v'); build(v, c); return c; };
    const m = (parent, text, field, cls) => F.mark(F.el(parent, 'span', cls || '', text), 'turni', field, w);
    tile('Partite con un risultato', (v) => { m(v, String(R.partite_decise), 'partite_decise'); F.el(v, 'span', 'muted', ' su '); m(v, String(R.partite), 'partite'); });
    tile('Netto della giornata', (v, c) => { m(v, F.eurS(R.netto), 'netto', R.netto > 0 ? 'ok' : R.netto < 0 ? 'bad' : ''); const s = F.el(c, 'div', 'fir-sub'); F.el(s, 'span', '', 'su '); F.mark(F.el(s, 'span', '', F.eur0(R.giocato)), 'turni', 'giocato', w); F.el(s, 'span', '', ' giocati · ROI '); F.mark(F.el(s, 'span', '', F.pct(R.roi)), 'turni', 'roi', w); });
    tile('Ticket vinti · persi · aperti', (v) => { m(v, String(R.vinti), 'vinti', 'ok'); F.el(v, 'span', 'muted', ' · '); m(v, String(R.persi), 'persi', 'bad'); F.el(v, 'span', 'muted', ' · '); m(v, String(R.aperti), 'aperti', 'muted'); });
    tile('Gambe sbagliate', (v, c) => { m(v, F.pct0(R.pct_sbagliate), 'pct_sbagliate', R.pct_sbagliate == null ? 'muted' : R.pct_sbagliate > R.pct_sbagliate_fir ? 'bad' : 'ok'); const s = F.el(c, 'div', 'fir-sub'); F.el(s, 'span', '', 'FIR se ne aspettava '); F.mark(F.el(s, 'span', '', F.pct0(R.pct_sbagliate_fir)), 'turni', 'pct_sbagliate_fir', w); });
    tile('Meglio e peggio della giornata', (v, c) => {
      if (!R.migliore) { F.el(v, 'span', 'muted', 'nessun ticket deciso'); return; }
      m(v, F.short(R.migliore), 'migliore'); F.el(v, 'span', '', ' '); m(v, F.eurS(R.migliore_netto), 'migliore_netto', R.migliore_netto >= 0 ? 'ok' : 'bad');
      const s = F.el(c, 'div', 'fir-sub'); F.el(s, 'span', '', 'ultima '); F.mark(F.el(s, 'span', '', F.short(R.peggiore)), 'turni', 'peggiore', w); F.el(s, 'span', '', ' '); F.mark(F.el(s, 'span', R.peggiore_netto >= 0 ? 'ok' : 'bad', F.eurS(R.peggiore_netto)), 'turni', 'peggiore_netto', w);
    });
    tile('La partita che è costata di più', (v, c) => {
      if (!R.partita_cara) { F.el(v, 'span', 'muted', 'nessuna gamba persa'); return; }
      m(v, R.partita_cara, 'partita_cara');
      const s = F.el(c, 'div', 'fir-sub'); F.mark(F.el(s, 'span', 'bad', F.eur(R.partita_cara_poste)), 'turni', 'partita_cara_poste', w); F.el(s, 'span', '', ' di ticket bocciati');
    });
  });

  dash.draw('md-barre', (el) => {
    const F = window.FIR, p = dash.data('per_giornata');
    el.replaceChildren();
    if (p.status !== 'ok' || !p.data) return;
    const md = F.md ?? d3.max(p.data, (r) => r.giornata);
    const rows = p.data.filter((r) => r.giornata === md).sort((a, b) => b.netto - a.netto || a.strategia.localeCompare(b.strategia));
    const mx = d3.max(rows, (r) => Math.abs(r.netto)) || 1;
    rows.forEach((r) => {
      const w = 'chiave=' + encodeURIComponent(r.chiave);
      const row = F.el(el, 'div', 'fir-brow');
      F.el(row, 'span', '', F.short(r.strategia));
      const tr = F.el(row, 'div', 'fir-div');
      if (r.netto) { const half = Math.abs(r.netto) / mx * 50; const i = F.el(tr, 'i', r.netto > 0 ? 'ok' : 'bad'); i.style.width = Math.max(1, half) + '%'; i.style.left = r.netto > 0 ? '50%' : (50 - half) + '%'; }
      F.mark(F.el(row, 'span', 'num ' + (r.netto > 0 ? 'ok' : r.netto < 0 ? 'bad' : 'muted'), F.eurS(r.netto)), 'per_giornata', 'netto', w);
      const a = F.el(row, 'span', 'muted num');
      a.textContent = r.aperti ? `${r.aperti} aperti` : '';
    });
  });

  dash.draw('andamento-grafico', (el) => {
    const F = window.FIR, p = dash.data('per_giornata');
    if (p.status === 'loading' || (p.status === 'ok' && !p.data)) return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (p.status !== 'ok' || !p.data.length) { el.textContent = p.status === 'error' ? 'Andamento non caricato.' : '—'; return; }
    const START = 10000;
    const mds = [...new Set(p.data.map((r) => r.giornata))].sort((a, b) => a - b);
    const x0 = mds[0] - 1;
    const series = d3.groups(p.data, (r) => r.strategia).map(([s, rows]) => {
      rows = rows.slice().sort((a, b) => a.giornata - b.giornata);
      return { s, pts: [{ giornata: rows[0].giornata - 1, patrimonio: START, start: true }, ...rows], last: rows[rows.length - 1] };
    }).sort((a, b) => b.last.patrimonio - a.last.patrimonio || a.s.localeCompare(b.s));
    const W = Math.max(280, el.clientWidth), H = 280, m = { t: 12, r: 150, b: 26, l: 52 };
    const x = d3.scaleLinear().domain([x0, Math.max(mds[mds.length - 1], x0 + 1)]).range([m.l, W - m.r]);
    const ext = d3.extent([START, ...p.data.map((r) => r.patrimonio)]);
    const pad = Math.max(20, (ext[1] - ext[0]) * 0.1);
    const y = d3.scaleLinear().domain([ext[0] - pad, ext[1] + pad]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', 'Patrimonio di ogni conto a fine giornata: ' + series.map((d) => `${F.short(d.s)} ${F.eur0(d.last.patrimonio)}`).join(', '));
    const yt = Math.max(3, Math.floor((H - m.t - m.b) / 50));
    const gy = svg.append('g').attr('class', 'fir-axis').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(yt).tickSize(-(W - m.l - m.r)).tickFormat((v) => F.eur0(v)));
    gy.select('.domain').remove(); gy.selectAll('line').style('stroke', 'var(--cds-chart-grid)');
    const gx = svg.append('g').attr('class', 'fir-axis').attr('transform', `translate(0,${H - m.b})`)
      .call(d3.axisBottom(x).tickValues([x0, ...mds]).tickFormat((v) => (v === x0 ? 'inizio' : 'MD' + v)).tickSize(4));
    gx.select('.domain').remove();
    svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(START)).attr('y2', y(START)).style('stroke', 'var(--cds-chart-reference)').style('stroke-dasharray', '3 3');
    const col = (i) => dash.colors[i % dash.colors.length];
    const line = d3.line().x((d) => x(d.giornata)).y((d) => y(d.patrimonio));
    series.forEach((d, i) => {
      svg.append('path').attr('d', line(d.pts)).style('fill', 'none').style('stroke', col(i)).style('stroke-width', 2);
      svg.selectAll(null).data(d.pts.filter((q) => !q.start)).join('circle').attr('cx', (q) => x(q.giornata)).attr('cy', (q) => y(q.patrimonio)).attr('r', 3).style('fill', col(i));
    });
    // etichette a fine linea, distanziate per non sovrapporsi
    const lab = series.map((d, i) => ({ d, i, y: y(d.last.patrimonio) }));
    const gap = 15;
    for (let k = 1; k < lab.length; k++) if (lab[k].y - lab[k - 1].y < gap) lab[k].y = lab[k - 1].y + gap;
    const over = lab.length ? lab[lab.length - 1].y - (H - m.b) : 0;
    if (over > 0) lab.forEach((l) => { l.y -= over; });
    lab.forEach(({ d, i, y: ly }) => {
      const xe = x(d.last.giornata);
      svg.append('line').attr('x1', xe + 4).attr('x2', W - m.r + 6).attr('y1', y(d.last.patrimonio)).attr('y2', ly).style('stroke', col(i)).style('stroke-width', 1).style('opacity', 0.5);
      const t = svg.append('text').attr('x', W - m.r + 10).attr('y', ly).attr('dy', '0.35em');
      t.append('tspan').text(F.short(d.s) + ' ').style('fill', col(i)).style('font-weight', 600);
      t.append('tspan').text(F.eur0(d.last.patrimonio))
        .attr('data-source', 'per_giornata').attr('data-field', 'patrimonio').attr('data-where', 'chiave=' + encodeURIComponent(d.last.chiave));
    });
    const tip = F.tip(el);
    const all = p.data;
    svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
      .on('pointermove', (ev) => {
        const [px] = d3.pointer(ev);
        const md = mds.reduce((a, b) => (Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a), mds[0]);
        const rows = all.filter((r) => r.giornata === md).sort((a, b) => a.pos - b.pos);
        tip.show(ev, [['Fine giornata ' + md], ...rows.map((r) => [`${r.pos}. ${F.short(r.strategia)} ${F.eur0(r.patrimonio)} (${F.eurS(r.netto)} nella giornata)`])]);
      })
      .on('pointerleave', () => tip.hide());
  });

  dash.draw('classifica-testa', (tr) => {
    const F = window.FIR, p = dash.data('per_giornata');
    tr.replaceChildren();
    const mds = p.status === 'ok' && p.data ? [...new Set(p.data.map((r) => r.giornata))].sort((a, b) => a - b) : [];
    F.el(tr, 'th', '', 'Strategia');
    mds.forEach((m) => F.el(tr, 'th', 'num', 'MD' + m));
    F.el(tr, 'th', 'num', 'Patrimonio');
  });

  dash.draw('classifica-tempo', (tb) => {
    const F = window.FIR, p = dash.data('per_giornata');
    tb.replaceChildren();
    if (p.status !== 'ok' || !p.data) { if (p.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 3; td.textContent = 'Classifica non caricata.'; } return; }
    const mds = [...new Set(p.data.map((r) => r.giornata))].sort((a, b) => a - b);
    const last = mds[mds.length - 1];
    const by = d3.group(p.data, (r) => r.strategia);
    const order = p.data.filter((r) => r.giornata === last).sort((a, b) => a.pos - b.pos).map((r) => r.strategia);
    order.forEach((s) => {
      const tr = tb.insertRow();
      const name = tr.insertCell();
      F.el(name, 'strong', '', F.short(s));
      F.el(name, 'div', 'fir-sub', F.desc[s] || '');
      const rows = by.get(s);
      mds.forEach((md) => {
        const r = rows.find((q) => q.giornata === md);
        const td = tr.insertCell(); td.className = 'num';
        if (!r) { F.el(td, 'span', 'muted', '—'); return; }
        const w = 'chiave=' + encodeURIComponent(r.chiave);
        const top = F.el(td, 'div', 'fir-pos');
        F.mark(F.el(top, 'b', '', r.pos + '°'), 'per_giornata', 'pos', w);
        top.append(' ', F.freccia(r));
        F.mark(F.el(td, 'div', 'fir-sub ' + (r.netto > 0 ? 'ok' : r.netto < 0 ? 'bad' : ''), F.eurS(r.netto)), 'per_giornata', 'netto', w);
      });
      const L = rows.find((q) => q.giornata === last) || rows[rows.length - 1];
      const td = tr.insertCell(); td.className = 'num';
      F.mark(F.el(td, 'div', 'fir-mid', F.eur0(L.patrimonio)), 'per_giornata', 'patrimonio', 'chiave=' + encodeURIComponent(L.chiave));
    });
  });

  dash.draw('conf-giornata', (sel) => {
    const F = window.FIR, t = dash.data('ticket');
    const mds = t.status === 'ok' ? [...new Set(t.data.map((r) => r.giornata))].sort((a, b) => b - a) : [];
    sel.replaceChildren(new Option('Tutte le giornate', ''), ...mds.map((m) => new Option('Solo giornata ' + m, String(m))));
    sel.value = F.confMd || '';
    sel.onchange = () => { F.confMd = sel.value; dash.draw('schede'); };
  });

  dash.draw('schede', (el) => {
    const F = window.FIR;
    const c = dash.data('conti'), cl = dash.data('conti_live'), dd = dash.data('dettaglio'), pg = dash.data('per_giornata');
    if (c.status === 'loading' || cl.status === 'loading' || dd.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (c.status !== 'ok' || cl.status !== 'ok' || dd.status !== 'ok' || !cl.data || !dd.data) { el.textContent = c.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const md = F.confMd ? Number(F.confMd) : null;
    const pgRows = md != null && pg.status === 'ok' && pg.data ? new Map(pg.data.filter((r) => r.giornata === md).map((r) => [r.strategia, r])) : null;
    const live = new Map(cl.data.map((x) => [x.strategia, x]));
    const base = new Map(c.data.map((x) => [x.strategia, x]));
    F.ordine(dd.data).forEach((D0) => {
      const L0 = live.get(D0.strategia), C = base.get(D0.strategia);
      if (!L0 || !C) return;
      let L = L0, D = D0, sL = 'conti_live', sD = 'dettaglio', w = 'strategia=' + encodeURIComponent(D0.strategia), wD = w;
      let fP = 'patrimonio_live', fV = 'vinti_live', fX = 'persi_live', fA = 'aperti_live', fR = 'roi_live';
      if (pgRows) {
        const P = pgRows.get(D0.strategia);
        if (!P) return;
        sL = sD = 'per_giornata'; w = wD = 'chiave=' + encodeURIComponent(P.chiave);
        fP = 'patrimonio'; fV = 'vinti'; fX = 'persi'; fA = 'aperti'; fR = 'roi';
        L = { patrimonio_live: P.patrimonio, variazione_live: P.patrimonio / 10000 - 1, vinti_live: P.vinti, persi_live: P.persi, aperti_live: P.aperti, roi_live: P.roi };
        D = { strategia: P.strategia, pct_sbagliate: P.pct_sbagliate, pct_sbagliate_fir: P.pct_sbagliate_fir, in_gioco: Math.round((P.giocato - P.posta_decisi) * 100) / 100 };
      }
      const row = F.el(el, 'div', 'fir-srow' + (F.aperto === D0.strategia ? ' sel' : ''));
      row.id = 'riga-' + D0.strategia;
      row.tabIndex = 0;
      row.setAttribute('role', 'button');
      row.setAttribute('aria-expanded', String(F.aperto === D0.strategia));
      const toggle = () => { F.aperto = F.aperto === D0.strategia ? '' : D0.strategia; dash.draw('schede'); dash.draw('pannello'); };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(); } });

      const nm = F.el(row, 'div');
      F.mark(F.el(nm, 'div', 'fir-sname', F.short(D0.strategia)), sL, 'strategia', w);
      F.el(nm, 'div', 'fir-sdesc', F.desc[D0.strategia] || '');

      const pa = F.el(row, 'div', 'num');
      F.mark(F.el(pa, 'div', 'fir-mid', F.eur0(L.patrimonio_live)), sL, fP, w);
      const v = L.variazione_live;
      F.el(pa, 'div', v > 0 ? 'ok' : v < 0 ? 'bad' : 'muted', F.pct(v) + (pgRows ? ' · a fine MD' + md : (Math.abs(L.patrimonio_live - C.patrimonio) > 0.004 ? ' · provv.' : '')));

      const tk = F.el(row, 'div');
      const tot = L.vinti_live + L.persi_live + L.aperti_live || 1;
      const st = F.el(tk, 'div', 'fir-stack');
      [['ok', L.vinti_live], ['bad', L.persi_live], ['pend', L.aperti_live]].forEach(([k, n]) => { if (n) F.el(st, 'i', k).style.width = (n / tot * 100) + '%'; });
      const tx = F.el(tk, 'div');
      F.mark(F.el(tx, 'span', 'ok', String(L.vinti_live)), sL, fV, w);
      F.el(tx, 'span', 'muted', ' · ');
      F.mark(F.el(tx, 'span', 'bad', String(L.persi_live)), sL, fX, w);
      F.el(tx, 'span', 'muted', ' · ');
      F.mark(F.el(tx, 'span', 'muted', String(L.aperti_live)), sL, fA, w);

      const gs = F.el(row, 'div');
      const bl = F.el(gs, 'div', 'fir-bullet');
      if (D.pct_sbagliate != null) {
        F.el(bl, 'i', D.pct_sbagliate > D.pct_sbagliate_fir ? 'bad' : 'ok').style.width = (D.pct_sbagliate * 100) + '%';
        F.el(bl, 'b').style.left = `calc(${D.pct_sbagliate_fir * 100}% - 1px)`;
      }
      const gx = F.el(gs, 'div');
      F.mark(F.el(gx, 'span', D.pct_sbagliate == null ? 'muted' : D.pct_sbagliate > D.pct_sbagliate_fir ? 'bad' : 'ok', F.pct0(D.pct_sbagliate)), sD, 'pct_sbagliate', wD);
      F.el(gx, 'span', 'muted', ' sbagliate, attese ');
      F.mark(F.el(gx, 'span', 'muted', F.pct0(D.pct_sbagliate_fir)), sD, 'pct_sbagliate_fir', wD);

      const ig = F.el(row, 'div', 'num', F.eur0(D.in_gioco));
      if (!pgRows) F.mark(ig, 'dettaglio', 'in_gioco', w);
      F.mark(F.el(row, 'div', 'num ' + (L.roi_live == null ? 'muted' : L.roi_live >= 0 ? 'ok' : 'bad'), F.pct(L.roi_live)), sL, fR, w);
    });
  });

  dash.draw('pannello', (el) => {
    const F = window.FIR, E = window.FIR.eur;
    const dd = dash.data('dettaglio'), c = dash.data('conti');
    el.replaceChildren();
    if (!F.aperto || dd.status !== 'ok' || !dd.data || c.status !== 'ok') return;
    const D = dd.data.find((r) => r.strategia === F.aperto), C = c.data.find((r) => r.strategia === F.aperto);
    if (!D || !C) return;
    const dw = 'strategia=' + encodeURIComponent(D.strategia), cw = 'conto=' + encodeURIComponent(C.conto);
    const head = F.el(el, 'div');
    F.el(head, 'h3', '', D.strategia + ' — ' + (F.desc[D.strategia] || ''));
    const grid = F.el(el, 'div', 'fir-pgrid');
    const sign = (v) => (v > 0 ? 'ok' : v < 0 ? 'bad' : 'muted');
    let box;
    const grp = (title) => { box = F.el(grid, 'div'); F.el(box, 'h3', '', title); };
    const dk = (label, text, field, cls, src = 'dettaglio', where = dw) => {
      const r = F.el(box, 'div', 'fir-kv');
      F.el(r, 'span', '', label);
      return F.mark(F.el(r, 'span', cls || '', text), src, field, where);
    };
    grp('Budget');
    dk('Giocato in totale', E(D.giocato), 'giocato');
    dk('· su ticket già decisi', E(D.posta_decisi), 'posta_decisi', 'muted');
    dk('· ancora in gioco', E(D.in_gioco), 'in_gioco', 'muted');
    dk('Vinti: poste giocate', E(D.posta_vinti), 'posta_vinti', 'muted');
    dk('Vinti: incassato lordo', E(D.incassato), 'incassato', D.incassato > 0 ? 'ok' : 'muted');
    dk('Vinti: guadagno', E(D.utile_vinti), 'utile_vinti', sign(D.utile_vinti));
    dk('Persi: poste perse', E(D.perso), 'perso', D.perso > 0 ? 'bad' : 'muted');
    dk('Netto sui ticket decisi', E(D.netto), 'netto', sign(D.netto));
    grp('Ticket aperti: cosa può succedere');
    dk('Se vincono tutti, incassi', E(D.pot_vinto), 'pot_vinto', 'ok');
    dk('Se perdono tutti, perdi', E(D.pot_perso), 'pot_perso', 'bad');
    dk('Patrimonio minimo possibile', E(D.patr_min), 'patr_min');
    dk('Patrimonio massimo possibile', E(D.patr_max), 'patr_max');
    dk('Guadagno atteso secondo FIR', E(D.ev_fir), 'ev_fir', sign(D.ev_fir));
    dk('Valore alle quote del bookmaker', E(D.valore_mercato), 'valore_mercato');
    dk('Aperti con gambe già vinte', String(D.aperti_vivi), 'aperti_vivi');
    dk('Gambe ancora da giocare', String(D.gambe_attesa), 'gambe_attesa');
    grp('Precisione');
    dk('Gambe vinte', String(D.gambe_vinte), 'gambe_vinte', D.gambe_vinte ? 'ok' : 'muted');
    dk('Gambe perse', String(D.gambe_perse), 'gambe_perse', D.gambe_perse ? 'bad' : 'muted');
    dk('Gambe sbagliate', F.pct0(D.pct_sbagliate), 'pct_sbagliate', D.pct_sbagliate == null ? 'muted' : D.pct_sbagliate > D.pct_sbagliate_fir ? 'bad' : 'ok');
    dk('Sbagliate attese da FIR', F.pct0(D.pct_sbagliate_fir), 'pct_sbagliate_fir', 'muted');
    dk('Ticket vinti', String(D.vinti), 'vinti');
    dk('Vinti attesi da FIR', F.num(D.vinti_attesi, 1), 'vinti_attesi', 'muted');
    dk('Persi per una sola gamba', String(D.persi_una_gamba), 'persi_una_gamba');
    grp('Struttura');
    dk('Singole', String(D.singole), 'singole');
    dk('Doppie', String(D.doppie), 'doppie');
    dk('Da 3 gambe in su', String(D.multiple), 'multiple');
    dk('Quota media dei ticket', F.num(D.quota_media, 2), 'quota_media');
    dk('Esposizione massima su una partita', E(D.esp_max), 'esp_max');
    F.mark(F.el(box, 'div', 'fir-sub', D.esp_max > 0 ? D.esp_partita : 'nessun ticket aperto'), 'dettaglio', 'esp_partita', dw);
    grp('Registro ufficiale FIR');
    dk('Patrimonio', E(C.patrimonio), 'patrimonio', '', 'conti', cw);
    dk('Saldo disponibile', E(C.saldo), 'saldo', '', 'conti', cw);
    dk('Regolati vinti', String(C.vinti), 'vinti', '', 'conti', cw);
    dk('Regolati persi', String(C.persi), 'persi', '', 'conti', cw);
  });

  dash.draw('scelta-partita', (sel) => {
    const p = dash.data('partite');
    const keep = sel.value;
    const rows = p.status === 'ok' ? p.data.filter((r) => r.stato !== 'FINITA') : [];
    sel.replaceChildren(new Option('Scegli la partita', ''), ...rows.map((r) => new Option(`${r.partita} (${window.FIR.when(r.calcio_inizio)})`, r.partita)));
    sel.value = rows.some((r) => r.partita === keep) ? keep : '';
  });

  window.FIR.mxMds = () => {
    const g = dash.data('gambe');
    return g.status === 'ok' ? [...new Set(g.data.map((l) => l.giornata))].sort((a, b) => b - a) : [];
  };
  window.FIR.mxSel = () => {
    const F = window.FIR;
    if (F.mxMd === undefined) { const m = F.mxMds(); if (m.length) F.mxMd = String(m[0]); }
    return F.mxMd || '';
  };
  window.FIR.mxStrat = () => {
    const F = window.FIR, g = dash.data('gambe'), md = F.mxSel();
    if (g.status !== 'ok' || !md) return F.strategie();
    const have = new Set(g.data.filter((l) => String(l.giornata) === md).map((l) => l.strategia));
    return F.strategie().filter((s) => have.has(s));
  };
  window.FIR.tag = (g) => {
    const [sur, sel] = g.split(' ');
    if (sur === 'OU') return sel[0] + sel.slice(1).replace('.', ',');
    if (sur === 'BTTS') return sel === 'YES' ? 'GG' : 'NG';
    return sel;
  };

  dash.draw('mx-giornata', (sel) => {
    const F = window.FIR, mds = F.mxMds();
    const cur = F.mxSel();
    sel.replaceChildren(...mds.map((m) => new Option('Giornata ' + m, String(m))), new Option('Tutte le giornate', ''));
    sel.value = cur;
    sel.onchange = () => { F.mxMd = sel.value; F.cella = null; F.tkEvid = null; ['matrice-testa', 'matrice', 'matrice-dettaglio', 'tk-giornata', 'tk-conti', 'tk-tipo', 'tk-pp'].forEach((n) => dash.draw(n)); };
  });

  dash.draw('matrice-testa', (th) => {
    const F = window.FIR, strat = F.mxStrat();
    th.replaceChildren();
    const grid = F.el(th, 'div', 'fir-mx-grid');
    grid.style.setProperty('--n', strat.length || 1);
    strat.forEach((s) => F.el(grid, 'span', '', F.short(s)));
  });

  dash.draw('matrice', (tb) => {
    const F = window.FIR;
    const p = dash.data('partite'), g = dash.data('gambe'), pp = dash.data('per_partita');
    tb.replaceChildren();
    if (p.status !== 'ok' || g.status !== 'ok') {
      if (p.status === 'error' || g.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 3; td.textContent = 'Partite non caricate.'; }
      return;
    }
    const strat = F.mxStrat(), legSt = F.legStates(), man = F.manual(), md = F.mxSel();
    const cells = d3.group(g.data, (l) => l.partita, (l) => l.strategia);
    const boc = new Map((pp.status === 'ok' && pp.data ? pp.data : []).map((r) => [r.partita, r]));
    const maxBoc = d3.max([...boc.values()], (r) => r.poste_bocciate) || 1;
    const pick = (partita, strategia) => {
      const c = F.cella;
      F.cella = c && c.partita === partita && c.strategia === strategia ? null : { partita, strategia };
      dash.draw('matrice'); dash.draw('matrice-dettaglio');
    };
    p.data.filter((r) => !md || String(r.giornata) === md).forEach((r) => {
      const tr = tb.insertRow();
      tr.dataset.key = encodeURIComponent(r.partita);
      const nameTd = tr.insertCell();
      nameTd.className = 'fir-mx-name' + (F.cella && F.cella.partita === r.partita && !F.cella.strategia ? ' sel' : '');
      nameTd.addEventListener('click', () => pick(r.partita, null));
      F.el(nameTd, 'strong', '', r.partita);
      const m = man.get(r.partita);
      if (r.stato === 'FINITA') F.el(nameTd, 'span', '', r.risultato + ' · finita');
      else if (m) F.el(nameTd, 'span', 'warn', `${m.casa}–${m.ospiti} · inserito a mano`);
      else F.el(nameTd, 'span', 'muted', F.when(r.calcio_inizio));
      const mid = tr.insertCell();
      const grid = F.el(mid, 'div', 'fir-mx-grid');
      grid.style.setProperty('--n', strat.length || 1);
      const byS = cells.get(r.partita) || new Map();
      strat.forEach((s) => {
        const ls = byS.get(s) || [];
        const b = F.el(grid, 'button', 'fir-mx-cell' + (ls.length ? '' : ' empty') + (F.cella && F.cella.partita === r.partita && F.cella.strategia === s ? ' sel' : ''));
        b.type = 'button';
        b.setAttribute('aria-label', `${F.short(s)} su ${r.partita}: ${ls.length} gambe`);
        if (!ls.length) { b.disabled = true; return; }
        const byG = d3.group(ls, (l) => l.giocata);
        [...byG.keys()].sort((a, b) => F.ordineGiocata(a) - F.ordineGiocata(b)).forEach((gk) => {
          const arr = byG.get(gk);
          const st = legSt.get(arr[0].ticket + '#' + arr[0].gamba) || arr[0].stato;
          const tg = F.el(b, 'span', 'fir-mx-tag ' + F.cls(st), F.tag(gk) + (arr.length > 1 ? ' ×' + arr.length : ''));
          tg.title = F.nomeGiocata(gk) + ' @' + arr[0].quota.toLocaleString('it-IT') + (arr.length > 1 ? ` (in ${arr.length} ticket)` : '');
        });
        b.addEventListener('click', () => pick(r.partita, s));
      });
      const bt = tr.insertCell();
      bt.className = 'num';
      const B = boc.get(r.partita);
      const v = B ? B.poste_bocciate : 0;
      if (v > 0) F.el(bt, 'div', 'fir-hbar').style.width = Math.max(4, v / maxBoc * 100) + '%';
      F.el(bt, 'span', v > 0 ? 'bad' : 'muted', F.eur(v));
    });
  });

  dash.draw('matrice-dettaglio', (el) => {
    const F = window.FIR, g = dash.data('gambe'), t = dash.data('ticket');
    el.replaceChildren();
    if (!F.cella || g.status !== 'ok' || t.status !== 'ok') return;
    const { partita, strategia } = F.cella;
    const legSt = F.legStates();
    const tk = new Map(t.data.map((x) => [x.ticket, x]));
    const ls = g.data.filter((l) => l.partita === partita && (!strategia || l.strategia === strategia));
    F.el(el, 'h3', '', partita + (strategia ? ' · ' + strategia : ' · tutte le strategie') + ` · ${ls.length} gambe`);
    const by = d3.group(ls, (l) => l.strategia);
    for (const [s, arr] of by) {
      if (!strategia) F.el(el, 'div', 'muted', s);
      const ul = F.el(el, 'ul', 'fir-legs');
      arr.forEach((l) => {
        const st = legSt.get(l.ticket + '#' + l.gamba) || l.stato;
        const T = tk.get(l.ticket);
        const li = F.el(ul, 'li');
        F.el(li, 'i', 'fir-dot ' + F.cls(st));
        F.el(li, 'span', '', `${F.nomeGiocata(l.giocata)} @${l.quota.toLocaleString('it-IT')} · FIR ${F.pct0(l.prob_fir)}`);
        if (T) F.el(li, 'span', 'muted', `· ticket a ${T.gambe} ${T.gambe === 1 ? 'gamba' : 'gambe'}, ${F.eur(T.posta)} @${T.quota.toLocaleString('it-IT')}`);
      });
    }
  });

  dash.draw('sup-giornata', (sel) => {
    const F = window.FIR, p = dash.data('per_superficie');
    const mds = [...new Set((p.status === 'ok' && p.data ? p.data : []).map((r) => r.giornata).filter((g) => g !== 'tutte'))].sort((a, b) => b - a);
    if (F.supGiornata !== 'tutte' && !mds.includes(F.supGiornata)) F.supGiornata = 'tutte';
    sel.replaceChildren(new Option('Tutte le giornate', 'tutte'), ...mds.map((m) => new Option('Giornata ' + m, m)));
    sel.value = F.supGiornata;
    sel.onchange = () => { F.supGiornata = sel.value; F.supSel = null; ['sup-testa', 'sup-matrice', 'sup-dettaglio'].forEach((n) => dash.draw(n)); };
  });

  window.FIR.supColonne = () => {
    const p = dash.data('per_superficie');
    const have = new Set((p.status === 'ok' && p.data ? p.data : []).map((r) => r.strategia));
    return ['Tutti i conti', ...window.FIR.strategie().filter((s) => have.has(s))];
  };

  dash.draw('sup-testa', (tr) => {
    const F = window.FIR;
    tr.replaceChildren();
    F.el(tr, 'th', 'fir-sticky', 'Giocata');
    F.supColonne().forEach((s) => F.el(tr, 'th', 'fir-mxs-h' + (s === 'Tutti i conti' ? ' fir-all' : ''), s === 'Tutti i conti' ? 'Tutti' : F.short(s)));
  });

  dash.draw('sup-matrice', (tb) => {
    const F = window.FIR, p = dash.data('per_superficie');
    tb.replaceChildren();
    if (p.status !== 'ok' || !p.data) {
      if (p.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 2; td.textContent = 'Gambe non caricate.'; }
      return;
    }
    const rows = p.data.filter((r) => r.giornata === F.supGiornata);
    if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = 2; td.className = 'muted'; td.textContent = 'Nessuna gamba in questa giornata.'; return; }
    const cols = F.supColonne();
    const cell = new Map(rows.map((r) => [r.giocata + '|' + r.strategia, r]));
    const giocate = [...new Set(rows.map((r) => r.giocata))].sort((a, b) => F.ordineGiocata(a) - F.ordineGiocata(b));
    const maxN = d3.max(rows.filter((r) => r.strategia !== 'Tutti i conti'), (r) => Math.max(r.vinte, r.perse, r.attesa)) || 1;
    const maxAll = d3.max(rows.filter((r) => r.strategia === 'Tutti i conti'), (r) => Math.max(r.vinte, r.perse, r.attesa)) || 1;
    giocate.forEach((g) => {
      const tr = tb.insertRow();
      const th = F.el(tr, 'th', 'fir-sticky fir-mxs-row', F.nomeGiocata(g));
      th.scope = 'row';
      cols.forEach((s) => {
        const td = tr.insertCell();
        td.className = 'fir-mxs-c' + (s === 'Tutti i conti' ? ' fir-all' : '');
        const r = cell.get(g + '|' + s);
        if (!r) { F.el(td, 'span', 'fir-mxs-empty', '·'); return; }
        const w = 'chiave=' + encodeURIComponent(r.chiave);
        const sel = F.supSel && F.supSel.giocata === g && F.supSel.strategia === s;
        const b = F.el(td, 'button', 'fir-mxs-btn' + (sel ? ' sel' : '') + (r.rendimento == null ? '' : r.rendimento >= 0 ? ' pos' : ' neg'));
        b.type = 'button';
        b.setAttribute('aria-label', `${F.nomeGiocata(g)}, ${s}: ${r.vinte} vinte, ${r.perse} perse, ${r.attesa} in attesa`);
        b.addEventListener('click', () => { F.supSel = sel ? null : { giocata: g, strategia: s }; dash.draw('sup-matrice'); dash.draw('sup-dettaglio'); });
        const top = F.el(b, 'div', 'fir-mxs-top');
        F.mark(F.el(top, 'b', r.precisione == null ? 'muted' : r.precisione >= r.precisione_fir ? 'ok' : 'bad', F.pct0(r.precisione)), 'per_superficie', 'precisione', w);
        if (r.precisione_fir != null) { F.el(top, 'span', 'muted', ' FIR '); F.mark(F.el(top, 'span', 'muted', F.pct0(r.precisione_fir)), 'per_superficie', 'precisione_fir', w); }
        const mx = s === 'Tutti i conti' ? maxAll : maxN;
        const hist = F.el(b, 'div', 'fir-hist');
        [['ok', r.vinte, 'vinte'], ['bad', r.perse, 'perse'], ['pend', r.attesa, 'attesa']].forEach(([k, n, field]) => {
          const c = F.el(hist, 'div', 'fir-hcol');
          const bar = F.el(c, 'i', k); bar.style.height = (n ? Math.max(2, n / mx * 100) : 0) + '%';
          F.mark(F.el(c, 'span', n ? '' : 'muted', String(n)), 'per_superficie', field, w);
        });
        const bot = F.el(b, 'div', 'fir-mxs-bot');
        F.mark(F.el(bot, 'span', r.rendimento == null ? 'muted' : r.rendimento >= 0 ? 'ok' : 'bad', r.rendimento == null ? 'rend. —' : 'rend. ' + F.pct(r.rendimento)), 'per_superficie', 'rendimento', w);
        F.el(bot, 'span', 'muted', ' @');
        F.mark(F.el(bot, 'span', 'muted', F.num(r.quota_media, 2)), 'per_superficie', 'quota_media', w);
      });
    });
  });

  dash.draw('sup-dettaglio', (el) => {
    const F = window.FIR, g = dash.data('gambe'), t = dash.data('ticket');
    el.replaceChildren();
    if (!F.supSel || g.status !== 'ok' || t.status !== 'ok') return;
    const { giocata, strategia } = F.supSel;
    const legSt = F.legStates();
    const tk = new Map(t.data.map((x) => [x.ticket, x]));
    const ls = g.data.filter((l) => l.giocata === giocata && (strategia === 'Tutti i conti' || l.strategia === strategia)
      && (F.supGiornata === 'tutte' || String(l.giornata) === F.supGiornata));
    F.el(el, 'h3', '', `${F.nomeGiocata(giocata)} · ${strategia === 'Tutti i conti' ? 'tutti i conti' : strategia} · ${F.supGiornata === 'tutte' ? 'tutte le giornate' : 'giornata ' + F.supGiornata} · ${ls.length} gambe`);
    const ul = F.el(el, 'ul', 'fir-legs');
    ls.slice().sort((a, b) => a.giornata - b.giornata || a.partita.localeCompare(b.partita)).forEach((l) => {
      const T = tk.get(l.ticket);
      const li = F.el(ul, 'li');
      F.el(li, 'i', 'fir-dot ' + F.cls(legSt.get(l.ticket + '#' + l.gamba) || l.stato));
      F.el(li, 'span', '', `MD${l.giornata} · ${l.partita} @${l.quota.toLocaleString('it-IT')} · FIR ${F.pct0(l.prob_fir)}`);
      F.el(li, 'span', 'muted', `· ${F.short(l.strategia)}` + (T ? `, ticket a ${T.gambe} ${T.gambe === 1 ? 'gamba' : 'gambe'}` : ''));
    });
  });

  dash.draw('filtro-giornata', (sel) => {
    const F = window.FIR, t = dash.data('ticket');
    const mds = t.status === 'ok' ? [...new Set(t.data.map((r) => r.giornata))].sort((a, b) => b - a) : [];
    sel.replaceChildren(...mds.map((m) => new Option('Giornata ' + m, String(m))), new Option('Tutte le giornate', ''));
    if (F.mdT === undefined && mds.length) { F.mdT = String(mds[0]); ['ticket', 'conteggio', 'muro'].forEach((n) => dash.draw(n)); }
    sel.value = F.mdT ?? '';
    sel.onchange = () => { F.mdT = sel.value; F.ticketScelto = ''; ['ticket', 'conteggio', 'muro', 'muro-dettaglio'].forEach((n) => dash.draw(n)); };
  });

  dash.draw('filtro-strategia', (sel) => {
    const c = dash.data('conti');
    const rows = c.status === 'ok' ? c.data : [];
    sel.replaceChildren(new Option('Tutte le strategie', ''), ...rows.map((r) => new Option(r.strategia, r.strategia)));
    sel.value = window.FIR.strategia;
    sel.onchange = () => { window.FIR.strategia = sel.value; ['ticket', 'conteggio', 'muro'].forEach((n) => dash.draw(n)); };
  });

  dash.draw('conteggio', (el) => {
    const rows = window.FIR.filtered();
    if (!rows) { el.textContent = '—'; return; }
    el.textContent = `${rows.length} ticket · ${window.FIR.eur(d3.sum(rows, (r) => r.posta))} giocati`;
  });

  dash.draw('muro', (el) => {
    const F = window.FIR, rows = F.filtered(), g = dash.data('gambe');
    el.replaceChildren();
    if (!rows) { if (dash.data('ticket').status === 'error') el.textContent = 'Giocate non caricate.'; return; }
    if (!rows.length) { F.el(el, 'div', 'muted', 'Nessun ticket con questi filtri.'); return; }
    const legs = d3.group(g.status === 'ok' ? g.data : [], (l) => l.ticket);
    const legSt = F.legStates();
    const rank = { VINTO: 0, APERTO: 1, PERSO: 2 };
    const by = d3.group(rows, (r) => r.strategia);
    F.strategie().filter((s) => by.has(s)).forEach((s) => {
      const wr = F.el(el, 'div', 'fir-wrow');
      F.el(wr, 'span', '', F.short(s));
      const chips = F.el(wr, 'div', 'fir-chips');
      by.get(s).slice().sort((a, b) => rank[a.live.stato_live] - rank[b.live.stato_live] || a.quota - b.quota).forEach((t) => {
        const st = t.live.stato_live;
        const b = F.el(chips, 'button', 'fir-chip ' + F.cls(st) + (F.ticketScelto === t.ticket ? ' sel' : ''));
        b.type = 'button';
        b.setAttribute('aria-label', `${F.short(s)}, ticket a ${t.gambe} gambe, quota ${t.quota}, ${st.toLowerCase()}`);
        (legs.get(t.ticket) || []).forEach((l) => F.el(b, 'i', 'fir-dot ' + F.cls(legSt.get(l.ticket + '#' + l.gamba) || l.stato)));
        b.addEventListener('click', () => { F.ticketScelto = F.ticketScelto === t.ticket ? '' : t.ticket; dash.draw('muro'); dash.draw('muro-dettaglio'); });
      });
    });
  });

  dash.draw('muro-dettaglio', (el) => {
    const F = window.FIR, t = dash.data('ticket'), g = dash.data('gambe'), tl = dash.data('ticket_live');
    el.replaceChildren();
    if (!F.ticketScelto || t.status !== 'ok' || g.status !== 'ok') return;
    const T = t.data.find((x) => x.ticket === F.ticketScelto);
    if (!T) return;
    const L = (tl.status === 'ok' && tl.data ? tl.data : []).find((x) => x.ticket === T.ticket) || { stato_live: 'APERTO', provvisorio: false };
    const legSt = F.legStates();
    const w = 'ticket=' + encodeURIComponent(T.ticket);
    const head = F.el(el, 'div');
    F.el(head, 'h3', '', `${T.strategia} · ${T.gambe} ${T.gambe === 1 ? 'gamba' : 'gambe'}`);
    const kv = F.el(el, 'div', 'fir-sub');
    F.el(kv, 'span', '', 'Posta ');
    F.mark(F.el(kv, 'b', '', F.eur(T.posta)), 'ticket', 'posta', w);
    F.el(kv, 'span', '', ' · quota ');
    F.mark(F.el(kv, 'b', '', T.quota.toLocaleString('it-IT', { minimumFractionDigits: 2 })), 'ticket', 'quota', w);
    F.el(kv, 'span', '', ' · vincita potenziale ');
    F.mark(F.el(kv, 'b', '', F.eur(T.vincita_potenziale)), 'ticket', 'vincita_potenziale', w);
    if (T.bookmaker && T.bookmaker !== 'onexbet') F.el(kv, 'span', '', ' · ' + (F.book[T.bookmaker] || T.bookmaker));
    F.el(kv, 'span', '', ' · ');
    const s = L.stato_live;
    F.el(kv, 'span', 'fir-pill ' + F.cls(s), (s === 'VINTO' ? 'Vinto' : s === 'PERSO' ? 'Perso' : 'Aperto') + (L.provvisorio ? ' (provv.)' : ''));
    const ul = F.el(el, 'ul', 'fir-legs');
    g.data.filter((l) => l.ticket === T.ticket).forEach((l) => {
      const li = F.el(ul, 'li');
      F.el(li, 'i', 'fir-dot ' + F.cls(legSt.get(l.ticket + '#' + l.gamba) || l.stato));
      F.el(li, 'span', '', `${l.partita} · ${F.nomeGiocata(l.giocata)} @${l.quota.toLocaleString('it-IT')}`);
      F.el(li, 'span', 'muted', `· FIR ${F.pct0(l.prob_fir)}`);
    });
  });

  dash.draw('ticket', (tb) => {
    const rows = window.FIR.filtered();
    const g = dash.data('gambe');
    tb.replaceChildren();
    if (!rows) {
      if (dash.data('ticket').status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'Giocate non caricate.'; }
      return;
    }
    const legs = d3.group(g.status === 'ok' ? g.data : [], (l) => l.ticket);
    const legLive = window.FIR.legStates();
    if (!rows.length) { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.className = 'muted'; td.textContent = 'Nessun ticket con questi filtri.'; return; }
    rows.forEach((r) => {
      const tr = tb.insertRow();
      tr.dataset.key = encodeURIComponent(r.ticket);
      tr.insertCell().textContent = r.strategia.replace('PORT-', '');
      const cell = tr.insertCell();
      const ul = document.createElement('ul'); ul.className = 'fir-legs';
      (legs.get(r.ticket) || []).forEach((l) => {
        const st = legLive.get(l.ticket + '#' + l.gamba) || l.stato;
        const li = document.createElement('li');
        const dot = document.createElement('span');
        dot.className = 'fir-dot ' + window.FIR.cls(st);
        const t = document.createElement('span');
        const bk = r.bookmaker && r.bookmaker !== 'onexbet' ? ` (${window.FIR.book[r.bookmaker] || r.bookmaker})` : '';
        t.textContent = `${l.partita} · ${l.giocata} @${l.quota}${bk}`;
        li.append(dot, t); ul.appendChild(li);
      });
      cell.appendChild(ul);
      const n = (v) => { const td = tr.insertCell(); td.className = 'num'; td.textContent = v; };
      n(window.FIR.eur(r.posta));
      n(r.quota.toLocaleString('it-IT', { minimumFractionDigits: 2 }));
      n(window.FIR.eur(r.vincita_potenziale));
      const stc = tr.insertCell();
      const pill = document.createElement('span');
      const s = r.live.stato_live;
      pill.className = 'fir-pill ' + window.FIR.cls(s);
      pill.textContent = (s === 'VINTO' ? 'Vinto' : s === 'PERSO' ? 'Perso' : 'Aperto') + (r.live.provvisorio ? ' (provv.)' : '');
      stc.appendChild(pill);
    });
  });

  // ── sito, 19/12/2026 (richiesta dell'utente): «Dove può finire la giornata» rifatto ──
  // Base la proposta 1 (una riga per conto, barre di differenza dalla partenza), con l'andamento giornata per giornata
  // e il ventaglio della giornata in corso (proposta 2) e i numeri scritti in chiaro, col patrimonio fra parentesi (proposta 3).
  // Tutto in differenza dai 10.000 € di partenza; segue i risultati inseriti (dettaglio, conti_live e per_giornata li usano).
  dash.draw('grafico-scenari', (el) => {
    const F = window.FIR, d = dash.data('dettaglio'), cl = dash.data('conti_live'), pg = dash.data('per_giornata');
    if ([d, cl, pg].some((x) => x.status === 'loading' || (x.status === 'ok' && !x.data))) return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (d.status !== 'ok' || !d.data.length) { el.textContent = d.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const START = 10000, live = new Map((cl.data || []).map((r) => [r.strategia, r.patrimonio_live]));
    const cls = (v) => (Math.round(v) > 0 ? 'ok' : Math.round(v) < 0 ? 'bad' : 'muted');
    // la giornata in corso è l'ultima con ticket; «inizio giornata» è il conto alla fine di quella prima (0 se il conto parte qui)
    const mdOra = d3.max(pg.data || [], (x) => x.giornata);
    const rows = d.data.map((r) => {
      const ora = (live.has(r.strategia) ? live.get(r.strategia) : r.patr_quote) - START;
      const mie = (pg.data || []).filter((x) => x.strategia === r.strategia);
      const serie = [{ md: 'inizio', v: 0 }].concat(mie.map((x) => ({ md: 'MD' + x.giornata, v: x.patrimonio - START })));
      const prec = mie.filter((x) => x.giornata < mdOra).pop();
      return { s: r.strategia, ora, prima: prec ? prec.patrimonio - START : 0, lo: r.patr_min - START, hi: r.patr_max - START, fir: r.patr_fir - START, ing: r.in_gioco, serie };
    }).sort((a, b) => b.ora - a.ora || a.s.localeCompare(b.s));
    const lo = d3.min(rows, (r) => Math.min(r.lo, r.ora, 0)), hi = d3.max(rows, (r) => Math.max(r.hi, r.ora, 0));
    const tip = F.tip(el);
    const lista = F.el(el, 'div', 'fir-dv');
    const testa = F.el(lista, 'div', 'fir-dv-row fir-dv-testa');
    const etInizio = mdOra ? `Pre MD${mdOra}` : 'Pre';
    ['Conto', 'Andamento e giornata in corso', 'Da tutto perso a tutto vinto', etInizio, mdOra ? `Durante MD${mdOra}` : 'Durante', 'Peggio', 'Atteso FIR', 'Meglio'].forEach((t, i) => F.el(testa, 'div', 'fir-dv-c' + i, t));
    const righe = rows.map((r) => {
      const row = F.el(lista, 'div', 'fir-dv-row');
      const n = F.el(row, 'div', 'fir-dv-c0');
      F.el(n, 'b', '', F.short(r.s));
      F.el(n, 'span', 'muted', r.ing ? `${F.eur0(r.ing)} in gioco` : 'niente in gioco');
      const sp = F.el(row, 'div', 'fir-dv-c1');
      const br = F.el(row, 'div', 'fir-dv-c2');
      const num = (k, v, lab) => {
        const c = F.el(row, 'div', 'fir-dv-c' + k + ' fir-dv-n');
        F.el(c, 'span', 'fir-dv-lab', lab);
        F.el(c, 'b', cls(v), F.eurS0(v));
        F.el(c, 'span', 'muted', `(${F.eur0(START + v)})`);
        return c;
      };
      num(3, r.prima, 'pre');
      // durante: in grande quanto sta facendo la giornata (dal pre), sotto il totale dalla partenza
      const og = Math.round(r.ora - r.prima);
      const cOra = F.el(row, 'div', 'fir-dv-c4 fir-dv-n');
      F.el(cOra, 'span', 'fir-dv-lab', 'durante');
      F.el(cOra, 'b', cls(og), og ? `${F.eurS0(og)} oggi` : '0 oggi');
      F.el(cOra, 'span', 'fir-dv-oggi ' + cls(r.ora), `${F.eurS0(r.ora)} in totale`);
      F.el(cOra, 'span', 'muted', `(${F.eur0(START + r.ora)})`);
      num(5, r.lo, 'peggio'); num(6, r.fir, 'atteso FIR'); num(7, r.hi, 'meglio');
      const righeTip = [[F.short(r.s) + ' · dalla partenza'], [`${etInizio} ${F.eurS(r.prima)} (${F.eur(START + r.prima)})`, cls(r.prima)], [`Durante ${F.eurS(r.ora)} (${F.eur(START + r.ora)})`, cls(r.ora)],
        [`Se perdono tutti gli aperti ${F.eurS(r.lo)}`, cls(r.lo)], [`Atteso secondo FIR ${F.eurS(r.fir)}`, cls(r.fir)],
        [`Se vincono tutti ${F.eurS(r.hi)}`, cls(r.hi)], [r.ing ? `${F.eur(r.ing)} ancora in gioco` : 'Nessun ticket aperto', 'muted']];
      row.addEventListener('pointermove', (ev) => tip.show(ev, righeTip));
      row.addEventListener('pointerleave', () => tip.hide());
      return { r, sp, br };
    });
    // i grafici si disegnano dopo, quando le colonne hanno la loro larghezza
    const gid = 'fir-dv-' + Math.random().toString(36).slice(2, 8);
    righe.forEach(({ r, sp, br }, i) => {
      // andamento + ventaglio
      {
        const w = Math.max(120, sp.clientWidth), h = 46, m = { l: 3, r: 6, t: 4, b: 4 };
        const pts = r.serie.concat([{ md: 'fine', v: r.fir }]);
        const x = d3.scalePoint().domain(pts.map((p) => p.md)).range([m.l, w - m.r]);
        const ys = r.serie.map((p) => p.v).concat([r.lo, r.hi, 0]);
        const y = d3.scaleLinear().domain(d3.extent(ys)).nice().range([h - m.b, m.t]);
        const s = d3.select(sp).append('svg').attr('width', w).attr('height', h).attr('role', 'img')
          .attr('aria-label', `${F.short(r.s)}: andamento ` + r.serie.map((p) => `${p.md} ${F.eurS0(p.v)}`).join(', ') + `; a fine giornata fra ${F.eurS0(r.lo)} e ${F.eurS0(r.hi)}, atteso ${F.eurS0(r.fir)}`);
        const gr = s.append('defs').append('linearGradient').attr('id', gid + 'v' + i).attr('x1', 0).attr('x2', 1);
        gr.append('stop').attr('offset', 0).attr('stop-color', 'var(--fir-dv-ombra)').attr('stop-opacity', 0.45);
        gr.append('stop').attr('offset', 1).attr('stop-color', 'var(--fir-dv-ombra)').attr('stop-opacity', 0.08);
        s.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(0)).attr('y2', y(0)).attr('class', 'fir-dv-zero');
        const last = r.serie[r.serie.length - 1], xl = x(last.md), xf = x('fine');
        s.append('path').attr('d', `M${xl},${y(last.v)}L${xf},${y(r.hi)}L${xf},${y(r.lo)}Z`).attr('fill', `url(#${gid}v${i})`);
        s.append('line').attr('x1', xl).attr('x2', xf).attr('y1', y(last.v)).attr('y2', y(r.fir)).attr('class', 'fir-dv-proj');
        s.append('path').datum(r.serie).attr('d', d3.line().x((p) => x(p.md)).y((p) => y(p.v))).attr('class', 'fir-dv-linea ' + cls(r.ora));
        s.append('circle').attr('cx', xl).attr('cy', y(last.v)).attr('r', 3).attr('class', 'fir-dv-pt ' + cls(r.ora));
        // il pre: il punto della giornata prima, col rombo
        const pre = r.serie.length > 1 ? r.serie[r.serie.length - 2] : null;
        if (pre) s.append('path').attr('d', `M${x(pre.md)},${y(pre.v) - 5}l4,5l-4,5l-4,-5z`).attr('class', 'fir-dv-inizio');
        s.append('circle').attr('cx', xf).attr('cy', y(r.fir)).attr('r', 4).attr('class', 'fir-dv-fir');
      }
      // barra di adesso con l'ombra da tutto perso a tutto vinto
      {
        const w = Math.max(140, br.clientWidth), h = 46, cy = h / 2;
        const x = d3.scaleLinear().domain([lo, hi]).nice().range([6, w - 8]);
        const s = d3.select(br).append('svg').attr('width', w).attr('height', h).attr('role', 'img')
          .attr('aria-label', `${F.short(r.s)}: adesso ${F.eurS0(r.ora)}, da ${F.eurS0(r.lo)} a ${F.eurS0(r.hi)}, atteso ${F.eurS0(r.fir)}`);
        const gr = s.append('defs').append('linearGradient').attr('id', gid + 'b' + i).attr('gradientUnits', 'userSpaceOnUse').attr('x1', x(r.lo)).attr('x2', x(r.hi));
        const f = r.hi === r.lo ? 0.5 : (r.fir - r.lo) / (r.hi - r.lo);
        gr.append('stop').attr('offset', 0).attr('stop-color', 'var(--fir-dv-ombra)').attr('stop-opacity', 0.12);
        gr.append('stop').attr('offset', Math.max(0, Math.min(1, f))).attr('stop-color', 'var(--fir-dv-ombra)').attr('stop-opacity', 0.45);
        gr.append('stop').attr('offset', 1).attr('stop-color', 'var(--fir-dv-ombra)').attr('stop-opacity', 0.06);
        s.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 0).attr('y2', h).attr('class', 'fir-dv-zero');
        s.append('rect').attr('x', x(r.lo)).attr('width', Math.max(1, x(r.hi) - x(r.lo))).attr('y', cy - 9).attr('height', 18).attr('rx', 9).attr('fill', `url(#${gid}b${i})`);
        [r.lo, r.hi].forEach((v) => s.append('line').attr('x1', x(v)).attr('x2', x(v)).attr('y1', cy - 9).attr('y2', cy + 9).attr('class', 'fir-dv-baffo'));
        s.append('rect').attr('x', Math.min(x(0), x(r.ora))).attr('width', Math.max(2, Math.abs(x(r.ora) - x(0)))).attr('y', cy - 5).attr('height', 10).attr('rx', 2).attr('class', 'fir-dv-ora ' + cls(r.ora));
        // da dove partiva la giornata (pre): il rombo
        s.append('path').attr('d', `M${x(r.prima)},${cy - 7}l5,7l-5,7l-5,-7z`).attr('class', 'fir-dv-inizio');
        s.append('circle').attr('cx', x(r.fir)).attr('cy', cy).attr('r', 6).attr('class', 'fir-dv-fir');
        if (i === righe.length - 1) {
          const ax = F.el(br.parentElement.parentElement, 'div', 'fir-dv-row fir-dv-asse');
          F.el(ax, 'div', 'fir-dv-c0'); F.el(ax, 'div', 'fir-dv-c1');
          const c = F.el(ax, 'div', 'fir-dv-c2');
          const a = d3.select(c).append('svg').attr('width', w).attr('height', 22);
          const tk = Math.max(2, Math.floor(w / 90));
          a.append('g').attr('class', 'fir-axis').call(d3.axisBottom(x).ticks(tk).tickSize(4).tickFormat((v) => (v > 0 ? '+' : v < 0 ? '−' : '') + F.n(Math.abs(v), 0, 0))).select('.domain').remove();
        }
      }
    });
  });

  // ── sito, 19/12/2026 (richiesta dell'utente: «non mi va di cliccare le giornate»): il report di tutte le giornate in una tabella ──
  dash.draw('md-tutte', (tb) => {
    const F = window.FIR, t = dash.data('turni');
    tb.replaceChildren();
    if (t.status !== 'ok' || !t.data) { if (t.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 8; td.textContent = 'Report non caricato.'; } return; }
    const rows = t.data.slice().sort((a, b) => b.giornata - a.giornata);
    const ultima = rows.length ? rows[0].giornata : null;
    rows.forEach((R) => {
      const w = 'giornata=' + R.giornata, tr = tb.insertRow();
      if (R.giornata === ultima) tr.className = 'fir-md-corso';
      const m = (td, text, field, cls) => F.mark(F.el(td, 'span', cls || '', text), 'turni', field, w);
      const c0 = F.el(tr, 'td'); F.el(c0, 'b', '', 'MD' + R.giornata); if (R.giornata === ultima && R.partite_decise < R.partite) F.el(c0, 'span', 'fir-md-tag', 'in corso');
      const c1 = F.el(tr, 'td', 'num'); m(c1, String(R.partite_decise), 'partite_decise'); F.el(c1, 'span', 'muted', ' su ' + R.partite);
      const c2 = F.el(tr, 'td', 'num'); m(c2, F.eurS(R.netto), 'netto', R.netto > 0 ? 'ok' : R.netto < 0 ? 'bad' : 'muted');
      const s2 = F.el(c2, 'div', 'fir-sub muted'); s2.textContent = `su ${F.eur0(R.giocato)} · ROI ${F.pct(R.roi)}`;
      const c3 = F.el(tr, 'td', 'num'); m(c3, String(R.vinti), 'vinti', 'ok'); F.el(c3, 'span', 'muted', ' · '); m(c3, String(R.persi), 'persi', 'bad'); F.el(c3, 'span', 'muted', ' · '); m(c3, String(R.aperti), 'aperti', 'muted');
      const c4 = F.el(tr, 'td', 'num'); m(c4, F.pct0(R.pct_sbagliate), 'pct_sbagliate', R.pct_sbagliate == null ? 'muted' : R.pct_sbagliate > R.pct_sbagliate_fir ? 'bad' : 'ok'); F.el(c4, 'span', 'muted', ' / ' + F.pct0(R.pct_sbagliate_fir));
      const c5 = F.el(tr, 'td');
      if (!R.migliore) F.el(c5, 'span', 'muted', 'nessun ticket deciso');
      else { m(c5, F.short(R.migliore) + ' ', 'migliore'); m(c5, F.eurS(R.migliore_netto), 'migliore_netto', R.migliore_netto >= 0 ? 'ok' : 'bad'); F.el(c5, 'span', 'muted', ' · ultima '); m(c5, F.short(R.peggiore) + ' ', 'peggiore'); m(c5, F.eurS(R.peggiore_netto), 'peggiore_netto', R.peggiore_netto >= 0 ? 'ok' : 'bad'); }
      const c6 = F.el(tr, 'td');
      if (!R.partita_cara) F.el(c6, 'span', 'muted', 'nessuna gamba persa');
      else { m(c6, R.partita_cara, 'partita_cara'); F.el(c6, 'span', 'muted', ' · '); m(c6, F.eur(R.partita_cara_poste), 'partita_cara_poste', 'bad'); }
    });
  });

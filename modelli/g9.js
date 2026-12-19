/* FIR — G9: il modello migliore per ogni superficie, e perché «respinto» non vuol dire fuori.
   Tutto ciò che dipende dai dati è disegnato qui. */
(() => {
  const FC = window.FC;
  const E = (...a) => FC.el(...a);
  const short = (m) => (m ? String(m).replace(/^FIR-/, '').replace(/-v[\d.]+$/, '') : '—');
  const zcls = (z) => (z == null ? '' : z <= -2 ? 'fc-good' : z >= 2 ? 'fc-bad' : '');
  const zt = (z) => (z == null ? '' : `z ${FC.signed(z, 1)}`);
  const badge = (ruolo, m) => (ruolo ? E('span', {
    cls: 'fc-badge fc-r-' + ruolo.replace(/ /g, '_'), 'data-source': 'modelli', 'data-field': 'ruolo',
    'data-where': FC.where('modello', m), text: ruolo,
  }) : null);

  FC.g9Sup = (rows) => {
    const codes = rows.map((r) => r.codice);
    const want = FC.p().g9_sup;
    return codes.includes(want) ? want : codes[0];
  };

  /* ── valori derivati ─────────────────────────────────────────── */

  dash.calc('g9_sintesi', {
    title: 'Superfici: partite dal vivo valutate',
    description: 'Il numero più alto di partite dal vivo su cui uno sfidante è stato confrontato con il campione, e l’ultima giornata valutata.',
    inputs: ['superfici_dal_vivo'],
    fn: (serie) => [{
      partite: serie.reduce((m, r) => Math.max(m, Number(r.partite) || 0), 0),
      ultima_giornata: serie.length ? serie.reduce((m, r) => Math.max(m, Number(r.giornata) || 0), 0) : null,
    }],
  });

  /* ── frasi ───────────────────────────────────────────────────── */

  ['g9-n', 'g9-n2'].forEach((name) => dash.draw(name, (el) => {
    const d = dash.data('g9_sintesi');
    const r = d.status === 'ok' && d.data ? d.data[0] : null;
    el.textContent = r ? String(r.partite) : '—';
  }));
  ['g9-dec', 'lead-g9'].forEach((name) => dash.draw(name, (el) => {
    const d = dash.data('superfici');
    const r = d.status === 'ok' && d.data && d.data[0];
    el.textContent = r && r.decisione ? r.decisione : '—';
  }));

  /* ── la matrice delle superfici ──────────────────────────────── */

  dash.draw('g9-table', (tb) => {
    const d = dash.data('superfici');
    const m = dash.data('modelli');
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '9', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok') return;
    if (!d.data.length) return msg('Gli sfidanti non sono ancora stati dichiarati.');
    const role = {};
    if (m.status === 'ok') m.data.forEach((r) => { role[r.modello] = r.ruolo; });
    const pick = FC.g9Sup(d.data);
    let group = null;
    for (const r of d.data) {
      if (r.gruppo !== group) {
        group = r.gruppo;
        tb.append(E('tr', { cls: 'fc-sep' }, E('td', { colspan: '9', cls: 'fc-rk-d' }, E('b', { text: String(group || '').toUpperCase() }))));
      }
      const cells = [];
      for (const k of [1, 2]) {
        const mod = r[`s${k}`];
        const n = r[`s${k}_n`];
        cells.push(
          E('td', {}, mod ? [E('b', { title: mod, text: short(mod) }), ' ', badge(role[mod], mod)] : '—'),
          E('td', { cls: 'fc-r' }, r[`s${k}_bt_delta`] == null ? '—'
            : [FC.signed(r[`s${k}_bt_delta`], 4), E('div', { cls: 'fc-rk-d', text: zt(r[`s${k}_bt_z`]) })]),
          E('td', { cls: 'fc-r ' + zcls(r[`s${k}_z`]) }, n
            ? [FC.signed(r[`s${k}_delta`], 4), E('div', { cls: 'fc-rk-d', text: `${zt(r[`s${k}_z`])} · ${n} partite` })]
            : E('span', { cls: 'fc-muted', text: 'dalla MD14' })),
        );
      }
      const tr = E('tr', { 'data-key': r.codice, cls: r.codice === pick ? 'fc-picked' : '', title: 'Mostra la serie dal vivo di questa superficie' }, [
        E('td', {}, [E('b', { text: r.superficie }), E('div', { cls: 'fc-rk-d', text: r.codice })]),
        E('td', { title: r.campione, text: short(r.campione) }),
        ...cells,
        E('td', { cls: 'fc-wrap', text: r.esito }),
      ]);
      tr.addEventListener('click', () => dash.setParams({ g9_sup: r.codice }));
      tb.append(tr);
    }
  });

  /* ── la serie dal vivo, giornata per giornata ────────────────── */

  dash.draw('g9-pick', (sel) => {
    const d = dash.data('superfici');
    const rows = d.status === 'ok' ? d.data : [];
    sel.replaceChildren(...rows.map((r) => new Option(r.superficie, r.codice)));
    if (rows.length) sel.value = FC.g9Sup(rows);
    sel.onchange = () => dash.setParams({ g9_sup: sel.value });
  });

  dash.draw('g9-chart', (el) => {
    const d = dash.data('superfici_dal_vivo');
    const s = dash.data('superfici');
    if (d.status === 'loading' || s.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (d.status !== 'ok' || s.status !== 'ok') { el.append(E('p', { cls: 'fc-empty', text: 'Questi dati non si sono caricati.' })); return; }
    const code = FC.g9Sup(s.data);
    const sup = s.data.find((r) => r.codice === code) || {};
    const rows = d.data.filter((r) => r.codice === code && r.delta != null);
    if (!rows.length) {
      el.append(E('p', { cls: 'fc-empty', text: `${sup.superficie || code}: ancora nessuna partita dal vivo valutata. Il primo punto arriva con i risultati della MD14, poi uno per giornata fino al verdetto (${sup.decisione || '—'}).` }));
      return;
    }
    const series = [...d3.group(rows, (r) => r.sfidante).entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const color = (k) => dash.colors[k === 's1' ? 0 : 1];
    el.append(E('div', { cls: 'fc-legend' }, series.map(([k, rs]) => E('span', { cls: 'fc-key' }, [
      E('span', { cls: 'fc-sw', style: `background:${color(k)}` }), `${short(rs[0].modello)} contro ${short(sup.campione)}`]))));
    const mds = [...new Set(rows.map((r) => r.giornata))].sort((a, b) => a - b);
    const W = Math.max(280, el.clientWidth), H = 240, mt = 12, mr = 16, mb = 28;
    const lo = d3.min(rows, (r) => r.delta - 2 * (r.es || 0));
    const hi = d3.max(rows, (r) => r.delta + 2 * (r.es || 0));
    const y = d3.scaleLinear().domain([Math.min(lo, 0), Math.max(hi, 0)]).nice().range([H - mb, mt]);
    const fmt = (v) => FC.signed(v, 3);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', `${sup.superficie || code}: differenza di log-loss dal campione cumulata per giornata, con ±2 errori standard`);
    const ml = 10 + FC.measure(svg, y.ticks(5).map(fmt));
    const x = d3.scalePoint().domain(mds).range([ml, W - mr]).padding(0.5);
    const axisStyle = (g) => {
      g.selectAll('text').style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)');
      g.selectAll('line,path').style('stroke', 'var(--cds-chart-axis)');
    };
    svg.append('g').attr('transform', `translate(0,${H - mb})`).call(d3.axisBottom(x).tickFormat((m) => 'MD' + m)).call(axisStyle);
    svg.append('g').attr('transform', `translate(${ml},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(fmt)).call(axisStyle);
    svg.append('line').attr('class', 'fc-ref').attr('x1', ml).attr('x2', W - mr).attr('y1', y(0)).attr('y2', y(0));
    series.forEach(([k, rs], i) => {
      const off = (i - (series.length - 1) / 2) * 8;
      const g = svg.append('g').style('color', color(k));
      const pts = rs.slice().sort((a, b) => a.giornata - b.giornata);
      g.append('path').attr('fill', 'none').style('stroke', 'currentColor').attr('stroke-width', 2)
        .attr('d', d3.line().x((r) => x(r.giornata) + off).y((r) => y(r.delta))(pts));
      g.selectAll('line.fc-eb').data(pts).join('line').attr('class', 'fc-eb').style('stroke', 'currentColor').attr('stroke-width', 1.5)
        .attr('x1', (r) => x(r.giornata) + off).attr('x2', (r) => x(r.giornata) + off)
        .attr('y1', (r) => y(r.delta - 2 * (r.es || 0))).attr('y2', (r) => y(r.delta + 2 * (r.es || 0)));
      g.selectAll('circle').data(pts).join('circle').attr('r', 4).style('fill', 'currentColor')
        .attr('cx', (r) => x(r.giornata) + off).attr('cy', (r) => y(r.delta));
    });
    const tip = FC.tip(el);
    const hover = svg.append('line').attr('class', 'fc-ref').attr('y1', mt).attr('y2', H - mb).style('opacity', 0);
    svg.append('rect').attr('x', ml).attr('y', mt).attr('width', Math.max(0, W - mr - ml)).attr('height', H - mt - mb).style('fill', 'transparent')
      .on('mousemove click', (ev) => {
        const [px] = d3.pointer(ev);
        const md = mds.reduce((b, m) => (Math.abs(x(m) - px) < Math.abs(x(b) - px) ? m : b), mds[0]);
        hover.attr('x1', x(md)).attr('x2', x(md)).style('opacity', 1);
        const at = rows.filter((r) => r.giornata === md).sort((a, b) => (a.sfidante < b.sfidante ? -1 : 1));
        tip.show(ev, [`MD14–${md}: ${d3.max(at, (r) => r.partite)} partite`,
          ...at.map((r) => `${short(r.modello)}: Δ ${FC.signed(r.delta, 4)} ± ${FC.num(2 * (r.es || 0), 4)} (${zt(r.z)}) su ${r.partite}`)]);
      })
      .on('mouseleave', () => { tip.hide(); hover.style('opacity', 0); });
  });

  /* ── i respinti: contro chi, su cosa, e dove restano in gara ─── */

  dash.draw('respinti-table', (tb) => {
    const d = dash.data('modelli');
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '4', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok') return;
    const rows = d.data.filter((r) => r.ruolo === 'RESPINTO')
      .sort((a, b) => (Number(b.sfidante_g9_n) || 0) - (Number(a.sfidante_g9_n) || 0) || (a.modello < b.modello ? -1 : 1));
    if (!rows.length) return msg('Nessun modello respinto.');
    tb.append(...rows.map((r) => {
      const n = Number(r.sfidante_g9_n) || 0;
      return E('tr', { 'data-key': r.modello }, [
        E('td', {}, [E('b', { text: short(r.modello) }), E('div', { cls: 'fc-rk-d', text: r.modello })]),
        E('td', { cls: 'fc-wrap', text: r.respinto_perche || '—' }),
        E('td', { cls: 'fc-r ' + zcls(r.contro_base_1x2_z) }, r.contro_base_1x2_delta == null ? '—'
          : [FC.signed(r.contro_base_1x2_delta, 4), E('div', { cls: 'fc-rk-d', text: zt(r.contro_base_1x2_z) })]),
        E('td', { cls: 'fc-wrap' }, n
          ? [E('b', { text: `${n} ${n === 1 ? 'superficie' : 'superfici'}` }), E('div', { cls: 'fc-rk-d', text: r.sfidante_g9 })]
          : E('span', { cls: 'fc-muted', text: 'nessuna; le previsioni dal vivo restano registrate' })),
      ]);
    }));
  });
})();

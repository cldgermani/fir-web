/* FIR — prova dal vivo dei modelli G8 e raccolta automatica. Tutto ciò che dipende dai dati è disegnato qui. */
(() => {
  const FC = window.FC;
  const SUP = ['Angoli totali', 'Gialli totali', 'Chi vince'];
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

  FC.vivoMds = (rows) => [...new Set(rows.map((r) => r.giornata))].sort((a, b) => a - b);
  FC.vivoMd = (rows) => {
    const mds = FC.vivoMds(rows);
    const want = Number(FC.p().vivo_md);
    return mds.includes(want) ? want : mds[mds.length - 1];
  };
  FC.vivoSup = () => (SUP.includes(FC.p().vivo_sup) ? FC.p().vivo_sup : SUP[0]);
  FC.vivoAll = () => FC.p().vivo_linee === 'tutte';
  FC.vivoColor = (k) => (k === 'm' ? dash.colors[0] : k === 'r' ? 'var(--cds-chart-muted)' : dash.colors[2]);
  FC.before = (m) => (m == null ? '' : m < 120 ? `${m}′ prima` : m < 2880 ? `${FC.num(m / 60, 0)} h prima` : `${FC.num(m / 1440, 0)} giorni prima`);

  /* ── valori derivati ─────────────────────────────────────────── */

  dash.calc('vivo_sintesi', {
    title: 'Prova dal vivo: sintesi',
    description: 'Per superficie, nella giornata scelta, sulla linea principale di ogni partita (l’Over più vicino al 50% per Pinnacle; per chi vince la favorita di Pinnacle): differenza media modello − Pinnacle in punti percentuali e in quante partite il modello sta sotto il mercato.',
    inputs: ['dal_vivo'],
    fn: (rows) => {
      const md = FC.vivoMd(rows);
      return SUP.map((s) => {
        const all = rows.filter((r) => r.giornata === md && r.superficie === s);
        const rs = all.filter((r) => r.principale && r.p_pinnacle != null);
        const d = rs.map((r) => (r.p_modello - r.p_pinnacle) * 100);
        const dr = rs.filter((r) => r.p_riferimento != null).map((r) => (r.p_riferimento - r.p_pinnacle) * 100);
        return {
          superficie: s, giornata: md, modello: all[0] ? all[0].modello : '', riferimento: all[0] ? all[0].riferimento : '',
          partite: rs.length, partite_totali: new Set(all.map((r) => r.partita)).size,
          diff_media_pp: mean(d), sotto: d.filter((x) => x < 0).length, diff_rif_media_pp: mean(dr),
        };
      });
    },
  });

  dash.calc('raccolta_sintesi', {
    title: 'Raccolta: sintesi',
    description: 'Catture salvate da GitHub Actions e l’ultima; crediti di The Odds API rimasti dopo l’ultima cattura che li riporta.',
    inputs: ['catture'],
    fn: (rows) => {
      const auto = rows.filter((r) => r.raccolta === 'automatica (GitHub Actions)');
      const cred = rows.filter((r) => r.crediti_rimasti != null).sort((a, b) => (a.cattura < b.cattura ? 1 : -1))[0];
      return [{
        automatiche: auto.length,
        ultima_automatica: auto.length ? auto.map((r) => r.cattura).sort().pop() : null,
        crediti_rimasti: cred ? cred.crediti_rimasti : null,
        crediti_al: cred ? cred.cattura : null,
      }];
    },
  });

  /* ── controlli ───────────────────────────────────────────────── */

  document.querySelectorAll('#vivo-sup').forEach((s) => s.addEventListener('change', () => dash.setParams({ vivo_sup: s.value })));
  document.querySelectorAll('#vivo-linee').forEach((s) => s.addEventListener('change', () => dash.setParams({ vivo_linee: s.value })));
  dash.onData(() => {
    document.querySelectorAll('#vivo-sup').forEach((s) => { if (document.activeElement !== s) s.value = FC.vivoSup(); });
    document.querySelectorAll('#vivo-linee').forEach((s) => { if (document.activeElement !== s) s.value = FC.vivoAll() ? 'tutte' : 'principale'; });
    document.querySelectorAll('.fc-vlegend [data-mk]').forEach((e) => { e.style.color = FC.vivoColor(e.dataset.mk); });
  });

  dash.draw('vivo-md', (sel) => {
    const d = dash.data('dal_vivo');
    const mds = d.status === 'ok' ? FC.vivoMds(d.data) : [];
    sel.replaceChildren(...mds.map((m) => new Option('MD' + m, String(m))));
    if (mds.length) sel.value = String(FC.vivoMd(d.data));
    sel.onchange = () => dash.setParams({ vivo_md: sel.value });
  });

  /* ── prova dal vivo ──────────────────────────────────────────── */

  const lead = [['vv-md', 0, 'giornata', (v) => String(v)]];
  [0, 1, 2].forEach((i) => {
    lead.push([`vv-${i}-diff`, i, 'diff_media_pp', (v) => FC.signed(v, 1)]);
    lead.push([`vv-${i}-sotto`, i, 'sotto', (v) => String(v)]);
    lead.push([`vv-${i}-n`, i, 'partite', (v) => String(v)]);
  });
  lead.forEach(([name, i, field, fmt]) => dash.draw(name, (el) => {
    const d = dash.data('vivo_sintesi');
    const r = d.status === 'ok' && d.data ? d.data[i] : null;
    el.textContent = r && r[field] != null ? fmt(r[field]) : '—';
  }));

  dash.draw('vivo-table', (tb) => {
    const d = dash.data('dal_vivo');
    const E = FC.el;
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '8', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok') return;
    const md = FC.vivoMd(d.data), sup = FC.vivoSup(), all = FC.vivoAll();
    const rows = d.data.filter((r) => r.giornata === md && r.superficie === sup && (all || r.principale));
    if (!rows.length) return msg('Nessun forecast dal vivo per questa scelta.');
    const pct = (x) => (x == null ? '—' : FC.pct(x));
    const unit = sup === 'Angoli totali' ? ' angoli' : sup === 'Gialli totali' ? ' gialli' : '';
    let last = '';
    for (const r of rows) {
      const first = r.partita !== last;
      last = r.partita;
      const diff = r.p_pinnacle != null ? (r.p_modello - r.p_pinnacle) * 100 : null;
      const track = E('div', { cls: 'fc-track', role: 'img', 'aria-label': `Modello ${pct(r.p_modello)}, riferimento ${pct(r.p_riferimento)}, Pinnacle ${pct(r.p_pinnacle)}` }, [
        E('span', { cls: 'fc-mid' }),
        r.p_riferimento != null ? E('span', { cls: 'fc-mk fc-mk-r', style: `left:${(r.p_riferimento * 100).toFixed(1)}%;color:${FC.vivoColor('r')}` }) : null,
        r.p_pinnacle != null ? E('span', { cls: 'fc-mk fc-mk-p', style: `left:${(r.p_pinnacle * 100).toFixed(1)}%;color:${FC.vivoColor('p')}` }) : null,
        E('span', { cls: 'fc-mk fc-mk-m', style: `left:${(r.p_modello * 100).toFixed(1)}%;color:${FC.vivoColor('m')}` }),
      ]);
      const esito = r.esito == null ? E('span', { cls: 'fc-muted', text: 'da giocare' })
        : E('span', {}, [String(r.esito) + unit + ' · ', E('b', { cls: r.avvenuto ? 'fc-good' : '', text: r.avvenuto ? 'sì' : 'no' })]);
      tb.append(E('tr', { 'data-key': r.chiave, cls: first ? 'fc-sep' : '' }, [
        E('td', {}, first ? [E('b', { text: r.partita }), E('div', { cls: 'fc-rk-d', text: FC.rome(r.calcio_inizio) })] : ''),
        E('td', { text: r.selezione + (all && r.principale ? ' (principale)' : '') }),
        E('td', { cls: 'fc-r', title: r.modello }, [pct(r.p_modello),
          r.media_modello != null ? E('div', { cls: 'fc-rk-d', text: 'media ' + FC.num(r.media_modello, 1) }) : null]),
        E('td', { cls: 'fc-r', title: r.riferimento || '' }, [pct(r.p_riferimento),
          r.media_riferimento != null ? E('div', { cls: 'fc-rk-d', text: 'media ' + FC.num(r.media_riferimento, 1) }) : null]),
        E('td', { cls: 'fc-r',
          title: r.pinnacle_salvata ? `Pinnacle salvata il ${FC.utc(r.pinnacle_salvata)} UTC (${r.pinnacle_cartella})` : 'nessuna quota Pinnacle salvata' }, [pct(r.p_pinnacle),
          r.quota_pinnacle != null ? E('div', { cls: 'fc-rk-d', text: `quota ${FC.num(r.quota_pinnacle, 2)} · ${FC.before(r.pinnacle_minuti_prima)}` }) : null]),
        E('td', { cls: 'fc-r', text: diff == null ? '—' : FC.signed(diff, 1) }),
        E('td', {}, track),
        E('td', {}, esito),
      ]));
    }
  });

  /* ── raccolta ────────────────────────────────────────────────── */

  [['rac-n', 'automatiche', (v) => String(v)],
    ['rac-ultima', 'ultima_automatica', (v) => FC.rome(v) + ' (ora italiana)'],
    ['rac-crediti', 'crediti_rimasti', (v) => String(v)],
    ['rac-crediti2', 'crediti_rimasti', (v) => String(v)],
    ['rac-crediti-al', 'crediti_al', (v) => FC.rome(v) + ' (ora italiana)']].forEach(([name, field, fmt]) => dash.draw(name, (el) => {
    const d = dash.data('raccolta_sintesi');
    const r = d.status === 'ok' && d.data ? d.data[0] : null;
    el.textContent = !r ? '—' : r[field] != null ? fmt(r[field]) : (field === 'ultima_automatica' ? 'nessuna ancora' : '—');
  }));

  dash.draw('rac-ramo', (el) => {
    const d = dash.data('raccolta');
    const r = d.status === 'ok' && d.data && d.data[0];
    el.textContent = !r ? '—' : r.ramo_dati === 'non scaricato' ? 'non scaricato al momento dell’esportazione'
      : `${r.ramo_dati}, ultimo commit ${FC.utc(r.ramo_ultimo_commit)} UTC`;
  });

  dash.draw('rac-lavori', (tb) => {
    const d = dash.data('raccolta');
    const E = FC.el;
    tb.replaceChildren();
    if (d.status === 'error' || d.status === 'missing') { tb.append(E('tr', {}, E('td', { colspan: '8', cls: 'fc-empty', text: 'Questi dati non si sono caricati.' }))); return; }
    if (d.status !== 'ok') return;
    tb.append(...d.data.map((r) => E('tr', { 'data-key': r.lavoro }, [
      E('td', {}, [E('b', { text: r.codice }), E('div', { cls: 'fc-rk-d', text: r.come })]),
      E('td', {}, E('code', { text: r.lavoro })),
      E('td', { cls: 'fc-wrap', text: r.cosa }),
      E('td', { cls: 'fc-wrap' }, [r.quando, r.cron_utc ? E('div', { cls: 'fc-rk-d' }, E('code', { text: 'cron ' + r.cron_utc })) : null]),
      E('td', { cls: 'fc-wrap', text: r.costo }),
      E('td', { cls: 'fc-wrap', text: r.dove }),
      E('td', { cls: 'fc-r', text: String(r.catture) }),
      E('td', { text: r.ultima_cattura ? FC.utc(r.ultima_cattura) : '—' }),
    ])));
  });

  dash.draw('rac-catture', (tb) => {
    const d = dash.data('catture');
    const E = FC.el;
    tb.replaceChildren();
    if (d.status === 'error' || d.status === 'missing') { tb.append(E('tr', {}, E('td', { colspan: '9', cls: 'fc-empty', text: 'Questi dati non si sono caricati.' }))); return; }
    if (d.status !== 'ok') return;
    tb.append(...d.data.map((r) => E('tr', { 'data-key': r.cartella }, [
      E('td', { text: FC.utc(r.cattura) }),
      E('td', {}, [r.raccolta, E('div', { cls: 'fc-rk-d', text: r.origine })]),
      E('td', { cls: 'fc-wrap', text: r.tipo }),
      E('td', { cls: 'fc-r', text: r.partite == null ? '—' : String(r.partite) }),
      E('td', { cls: 'fc-r', text: r.minuti_prima || '—' }),
      E('td', { cls: 'fc-r', text: r.crediti_spesi == null ? '—' : String(r.crediti_spesi) }),
      E('td', { cls: 'fc-r', text: r.crediti_rimasti == null ? '—' : String(r.crediti_rimasti) }),
      E('td', { cls: 'fc-wrap', text: [r.bookmaker, r.mercati].filter(Boolean).join(' · ') }),
      E('td', {}, E('code', { text: r.cartella })),
    ])));
  });
})();

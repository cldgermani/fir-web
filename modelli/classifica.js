/* FIR — Classifica dal vivo: come si muovono i modelli giornata per giornata (solo descrittiva:
   non cambia sfidanti né verdetto di G9). Tutto ciò che dipende dai dati è disegnato qui. */
(() => {
  const FC = window.FC;
  const E = (...a) => FC.el(...a);
  const short = (m) => (m ? String(m).replace(/^FIR-/, '').replace(/-v[\d.]+$/, '') : '—');
  const latestCol = (rows) => rows.find((r) => r.ultima) || rows[rows.length - 1];

  // posizioni guadagnate (▲, verde), perse (▼, rosso), invariate (=)
  const arrow = (r, what) => {
    if (r.nuovo) return E('span', { cls: 'fc-cl-new', title: 'Entra in classifica in questa colonna', text: 'nuovo' });
    if (r.var == null) return E('span', { cls: 'fc-muted', text: '—' });
    const v = Number(r.var);
    const abs = Math.abs(v);
    const n = Number.isInteger(abs) ? String(abs) : FC.num(abs, 1);
    if (v > 0) return E('span', { cls: 'fc-cl-up', title: `Guadagna ${n} ${abs === 1 ? 'posizione' : 'posizioni'} ${what}`, text: `▲ ${n}` });
    if (v < 0) return E('span', { cls: 'fc-cl-down', title: `Perde ${n} ${abs === 1 ? 'posizione' : 'posizioni'} ${what}`, text: `▼ ${n}` });
    return E('span', { cls: 'fc-cl-eq', title: `Stessa posizione ${what}`, text: '=' });
  };
  // differenza da FIR-BASE in %: sotto zero = sbaglia meno di FIR-BASE
  const vsBase = (pct, isBase) => {
    if (isBase) return E('span', { cls: 'fc-muted', text: 'il metro' });
    if (pct == null) return E('span', { cls: 'fc-muted', text: '—' });
    const a = FC.num(Math.abs(pct), 1);
    return Math.abs(pct) < 0.05 ? 'uguale' : `${a}% ${pct < 0 ? 'meglio' : 'peggio'}`;
  };
  const trend = (v) => {
    if (v == null) return E('span', { cls: 'fc-muted', text: '—' });
    if (Math.abs(v) < 0.05) return E('span', { cls: 'fc-cl-eq', text: 'stabile' });
    const a = FC.num(Math.abs(v), 1);
    return v < 0 ? E('span', { cls: 'fc-cl-up', text: `${a} punti meglio` }) : E('span', { cls: 'fc-cl-down', text: `${a} punti peggio` });
  };
  const roleTag = (r) => (r.ruolo_g9 === 'campione' ? 'campione' : r.ruolo_g9 ? 'sfidante' : null);
  const prevWhat = (col) => (col && col.fase === 'dal vivo' && col.giornata === 14 ? 'rispetto al backtest' : 'rispetto alla giornata prima');

  /* ── frase in testa ──────────────────────────────────────────── */

  dash.draw('cl-stato', (el) => {
    const d = dash.data('classifica_media');
    if (d.status !== 'ok') { el.textContent = '—'; return; }
    const last = latestCol(d.data);
    if (!last || last.fase === 'backtest') {
      el.textContent = 'Per ora c’è solo il punto di partenza: le posizioni del backtest MD2–13. La prima colonna dal vivo arriva con i risultati della MD14, e da lì una per giornata; la freccia della MD14 dice se il backtest regge dal vivo.';
      return;
    }
    const n = d.data.filter((r) => r.colonna === last.colonna).reduce((m, r) => Math.max(m, r.partite || 0), 0);
    el.textContent = `Ultima colonna: ${last.colonna}, ${n} partite dal vivo dalla MD14. Le frecce confrontano con la colonna prima${last.giornata === 14 ? ', cioè con il backtest' : ''}.`;
  });

  /* ── per modello, su tutte le superfici dei gol ──────────────── */

  dash.draw('cl-media', (tb) => {
    const d = dash.data('classifica_media');
    const m = dash.data('modelli');
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '7', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok') return;
    if (!d.data.length) return msg('La classifica non è ancora stata calcolata.');
    const role = {};
    if (m.status === 'ok') m.data.forEach((r) => { role[r.modello] = r.ruolo; });
    const last = latestCol(d.data);
    const bt = {};
    d.data.filter((r) => r.fase === 'backtest').forEach((r) => { bt[r.modello] = r; });
    const rows = d.data.filter((r) => r.colonna === last.colonna).sort((a, b) => a.pos - b.pos);
    const what = prevWhat(last);
    tb.append(...rows.map((r) => E('tr', { 'data-key': r.modello }, [
      E('td', { cls: 'fc-r' }, E('b', { text: String(r.pos) })),
      E('td', {}, arrow(r, what)),
      E('td', {}, [E('b', { title: r.modello, text: short(r.modello) }), ' ',
        role[r.modello] ? E('span', { cls: 'fc-badge fc-r-' + role[r.modello].replace(/ /g, '_'), text: role[r.modello] }) : null]),
      E('td', { cls: 'fc-r' }, [FC.num(r.pos_media, 1),
        r.var_pos_media != null ? E('div', { cls: 'fc-rk-d', text: Math.abs(r.var_pos_media) < 0.05 ? 'stabile'
          : `${r.var_pos_media > 0 ? 'sale' : 'scende'} di ${FC.num(Math.abs(r.var_pos_media), 1)}` }) : null]),
      E('td', { cls: 'fc-r' }, r.modello === 'FIR-BASE-v1.0' ? E('span', { cls: 'fc-muted', text: '—' }) : `${r.meglio_di_base} su ${r.superfici}`),
      E('td', { cls: 'fc-r' }, vsBase(r.pct_media, r.modello === 'FIR-BASE-v1.0')),
      E('td', { cls: 'fc-r' }, bt[r.modello] ? `${bt[r.modello].pos}°` : E('span', { cls: 'fc-muted', text: 'senza backtest' })),
    ])));
  });

  /* ── una superficie: la classifica dell'ultima colonna ───────── */

  dash.draw('cl-pick', (sel) => {
    const d = dash.data('superfici');
    const rows = d.status === 'ok' ? d.data : [];
    sel.replaceChildren(...rows.map((r) => new Option(r.superficie, r.codice)));
    if (rows.length) sel.value = FC.g9Sup(rows);
    sel.onchange = () => dash.setParams({ g9_sup: sel.value });
  });

  dash.draw('cl-table', (tb) => {
    const d = dash.data('classifica_dal_vivo');
    const s = dash.data('superfici');
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '8', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing' || s.status === 'error') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok' || s.status !== 'ok') return;
    const code = FC.g9Sup(s.data);
    const all = d.data.filter((r) => r.codice === code);
    if (!all.length) return msg('Su questa superficie la classifica comincia con i risultati della MD14.');
    const last = latestCol(all);
    const rows = all.filter((r) => r.colonna === last.colonna).sort((a, b) => a.pos - b.pos);
    const what = prevWhat(last);
    tb.append(...rows.map((r) => {
      const tag = roleTag(r);
      return E('tr', { 'data-key': r.modello, cls: r.distinto ? 'fc-cl-far' : '',
        title: r.distinto ? 'Peggio del primo oltre 2 errori standard' : null }, [
        E('td', { cls: 'fc-r' }, E('b', { text: String(r.pos) })),
        E('td', {}, arrow(r, what)),
        E('td', {}, [E('b', { title: r.modello, text: short(r.modello) }), tag ? E('span', { cls: 'fc-cl-tag', text: tag }) : null]),
        E('td', { cls: 'fc-r' }, [vsBase(r.pct, r.ruolo_g9 === 'campione'),
          r.delta != null && r.ruolo_g9 !== 'campione' ? E('div', { cls: 'fc-rk-d', text: `Δ ${FC.signed(r.delta, 4)}${r.z != null ? ` · z ${FC.signed(r.z, 1)}` : ''}` }) : null]),
        E('td', { cls: 'fc-r' }, trend(r.var_pct)),
        E('td', { cls: 'fc-r' }, r.pos === 1 ? E('span', { cls: 'fc-muted', text: 'primo' })
          : r.gap_primo == null ? E('span', { cls: 'fc-muted', text: '—' })
            : [FC.signed(r.gap_primo, 4), E('div', { cls: 'fc-rk-d', text: r.gap_z != null ? `z ${FC.signed(r.gap_z, 1)}` : '' })]),
        E('td', { cls: 'fc-r' }, r.pos_backtest ? `${r.pos_backtest}°` : E('span', { cls: 'fc-muted', text: '—' })),
        E('td', { cls: 'fc-r' }, r.n ? String(r.n) : E('span', { cls: 'fc-muted', text: '—' })),
      ]);
    }));
  });

  /* ── una superficie: le posizioni colonna per colonna ────────── */

  dash.draw('cl-grid', (tbl) => {
    const d = dash.data('classifica_dal_vivo');
    const s = dash.data('superfici');
    tbl.classList.remove('dash-skeleton');
    tbl.replaceChildren();
    if (d.status !== 'ok' || s.status !== 'ok') return;
    const code = FC.g9Sup(s.data);
    const all = d.data.filter((r) => r.codice === code);
    if (!all.length) return;
    const cols = [];
    all.forEach((r) => { if (!cols.find((c) => c.colonna === r.colonna)) cols.push({ colonna: r.colonna, fase: r.fase, giornata: r.giornata }); });
    cols.sort((a, b) => (a.fase === 'backtest' ? -1 : b.fase === 'backtest' ? 1 : a.giornata - b.giornata));
    const at = {};
    all.forEach((r) => { at[`${r.modello}|${r.colonna}`] = r; });
    const lastCol = cols[cols.length - 1].colonna;
    const models = [...new Set(all.map((r) => r.modello))].sort((a, b) => {
      const ra = at[`${a}|${lastCol}`], rb = at[`${b}|${lastCol}`];
      return (ra ? ra.pos : 99) - (rb ? rb.pos : 99) || (a < b ? -1 : 1);
    });
    tbl.append(E('thead', {}, E('tr', {}, [E('th', { text: 'Modello' }),
      ...cols.map((c) => E('th', { cls: 'fc-r', text: c.fase === 'backtest' ? 'Backtest' : c.colonna }))])));
    tbl.append(E('tbody', {}, models.map((mod) => {
      const any = all.find((r) => r.modello === mod);
      return E('tr', { 'data-key': mod }, [
        E('td', {}, any.ruolo_g9 ? E('b', { title: mod, text: short(mod) }) : E('span', { title: mod, text: short(mod) })),
        ...cols.map((c) => {
          const r = at[`${mod}|${c.colonna}`];
          if (!r) return E('td', { cls: 'fc-r fc-muted', text: '·' });
          const v = r.var == null ? 0 : Number(r.var);
          return E('td', { cls: 'fc-r ' + (v > 0 ? 'fc-cl-up' : v < 0 ? 'fc-cl-down' : ''),
            title: `${short(mod)}, ${c.fase === 'backtest' ? 'backtest MD2–13' : c.colonna}: ${r.pos}° su ${r.n_modelli}${r.var ? ` (${r.var > 0 ? '+' : ''}${r.var})` : ''}`,
            text: String(r.pos) });
        }),
      ]);
    })));
  });
  /* ── la matrice: stessa grafica della classifica del backtest, con le frecce ── */

  const GOAL_ONLY = (r) => r.codice !== 'CORNERS' && r.codice !== 'CARDS';
  const colsOf = (rows) => {
    const cols = [];
    rows.forEach((r) => { if (!cols.find((c) => c.colonna === r.colonna)) cols.push({ colonna: r.colonna, fase: r.fase, giornata: r.giornata }); });
    return cols.sort((a, b) => (a.fase === 'backtest' ? -1 : b.fase === 'backtest' ? 1 : a.giornata - b.giornata));
  };
  const pickCol = (cols) => {
    const want = FC.p().cl_col;
    return (cols.find((c) => c.colonna === want) || cols[cols.length - 1] || {}).colonna;
  };
  const miniArrow = (r) => {
    if (r.nuovo) return E('span', { cls: 'fc-cl-mini fc-muted', text: 'nuovo' });
    if (r.var == null) return null;
    const v = Number(r.var);
    if (v > 0) return E('span', { cls: 'fc-cl-mini fc-cl-up', text: `▲${v}` });
    if (v < 0) return E('span', { cls: 'fc-cl-mini fc-cl-down', text: `▼${-v}` });
    return E('span', { cls: 'fc-cl-mini fc-cl-eq', text: '=' });
  };

  dash.draw('cl-col', (sel) => {
    const d = dash.data('classifica_dal_vivo');
    const cols = d.status === 'ok' ? colsOf(d.data.filter(GOAL_ONLY)) : [];
    sel.replaceChildren(...cols.map((c) => new Option(c.fase === 'backtest' ? 'Backtest MD2–13 (punto di partenza)'
      : `Dal vivo MD14–${c.giornata}`, c.colonna)));
    if (cols.length) sel.value = pickCol(cols);
    sel.onchange = () => dash.setParams({ cl_col: sel.value });
  });

  dash.draw('cl-matrice', (tbl) => {
    const st = FC.state('classifica_dal_vivo');
    if (st !== 'ok') return FC.placeholder(tbl, st);
    tbl.classList.remove('dash-skeleton');
    const all = dash.data('classifica_dal_vivo').data.filter(GOAL_ONLY);
    const cols = colsOf(all);
    const col = pickCol(cols);
    const c = cols.find((x) => x.colonna === col) || {};
    const rows = all.filter((r) => r.colonna === col);
    const by = new Map();
    for (const r of rows) { if (!by.has(r.codice)) by.set(r.codice, []); by.get(r.codice).push(r); }
    const nPos = rows.length ? Math.max(...rows.map((r) => r.pos)) : 0;
    const what = c.fase === 'backtest' ? '' : c.giornata === 14 ? ' rispetto al backtest' : ' rispetto alla giornata prima';
    const head = E('tr', {}, [E('th', { text: 'Superficie' }),
      ...Array.from({ length: nPos }, (_, i) => E('th', { cls: 'fc-c', text: (i + 1) + '°' })),
      E('th', { cls: 'fc-r', text: 'Il primo contro FIR-BASE' })]);
    const tb = E('tbody', {});
    let group = '';
    for (const [code, rs] of [...by.entries()].sort((a, b) => a[1][0].ordine - b[1][0].ordine)) {
      rs.sort((a, b) => a.pos - b.pos);
      const r0 = rs[0];
      const cells = rs.map((r) => {
        const mv = r.nuovo ? ' · nuovo in classifica' : r.var ? ` · ${r.var > 0 ? 'guadagna' : 'perde'} ${Math.abs(r.var)}${what}` : r.var === 0 ? ` · stessa posizione${what}` : '';
        return E('td', {
          cls: 'fc-rk' + (r.distinto ? ' fc-out' : '') + (r.pos === 1 ? ' fc-first' : ''),
          'data-source': 'classifica_dal_vivo', 'data-field': 'modello', 'data-where': JSON.stringify({ codice: r.codice, colonna: r.colonna, modello: r.modello }),
          title: `${r.pos}° ${r.modello}` + (r.log_loss != null ? ` · log-loss ${FC.num(r.log_loss, 4)}` : '')
            + (r.pos > 1 && r.gap_primo != null ? ` · dal primo ${FC.signed(r.gap_primo, 4)}${r.gap_z != null ? ` (z ${FC.signed(r.gap_z, 1)})` : ''}` : '')
            + (r.pct != null && r.ruolo_g9 !== 'campione' ? ` · ${FC.num(Math.abs(r.pct), 1)}% ${r.pct < 0 ? 'meglio' : 'peggio'} di FIR-BASE` : '')
            + (r.pos_backtest && c.fase !== 'backtest' ? ` · nel backtest ${r.pos_backtest}°` : '') + mv,
        }, [E('span', { cls: 'fc-sw', style: 'background:' + FC.color(r.modello) }), ' ', E('b', { text: FC.short(r.modello) }), miniArrow(r),
          E('div', { cls: 'fc-rk-d', text: r.pos === 1 ? (r.log_loss != null ? FC.num(r.log_loss, 3) : '—') : (r.gap_primo != null ? FC.signed(r.gap_primo, 3) : '—') })]);
      });
      const base = rs.find((r) => r.ruolo_g9 === 'campione');
      const last = r0.ruolo_g9 === 'campione'
        ? E('td', { cls: 'fc-r' }, [E('span', { text: 'primo è FIR-BASE' }), E('div', { cls: 'fc-rk-d', text: base && base.n ? `${base.n} partite` : '' })])
        : E('td', { cls: 'fc-r ' + (r0.z != null && r0.z <= -2 ? 'fc-good' : '') }, [
          r0.pct != null ? `${FC.num(Math.abs(r0.pct), 1)}% ${r0.pct < 0 ? 'meglio' : 'peggio'}` : (r0.delta != null ? `Δ ${FC.signed(r0.delta, 3)}` : '—'),
          E('div', { cls: 'fc-rk-d', text: [r0.z != null ? `z ${FC.signed(r0.z, 1)}` : '', base && base.n ? `${base.n} partite` : (c.fase === 'backtest' ? '120 partite' : '')].filter(Boolean).join(' · ') })]);
      tb.append(E('tr', { 'data-key': code, cls: r0.gruppo !== group ? 'fc-sep' : '' }, [
        E('td', {}, [E('b', { text: r0.superficie }), E('div', { cls: 'fc-rk-d', text: r0.gruppo })]), ...cells, last]));
      group = r0.gruppo;
    }
    tbl.replaceChildren(E('thead', {}, head), tb);
  });
})();

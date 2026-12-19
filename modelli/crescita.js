/* FIR — cosa usa ogni modello, cosa entra giornata per giornata, quanto può crescere. */
(() => {
  const FC = window.FC;
  const E = (...a) => FC.el(...a);
  const short = (m) => (m ? String(m).replace(/^FIR-/, '').replace(/-v[\d.]+$/, '') : '—');
  const pc = (v) => (v == null ? '—' : Math.round(v * 100) + '%');

  dash.draw('crescita-table', (tb) => {
    const d = dash.data('crescita');
    tb.replaceChildren();
    const msg = (text) => tb.append(E('tr', {}, E('td', { colspan: '8', cls: 'fc-empty', text })));
    if (d.status === 'error' || d.status === 'missing') return msg('Questi dati non si sono caricati.');
    if (d.status !== 'ok') return;
    tb.append(...d.data.map((r) => {
      const pair = (a, b) => (a == null ? E('span', { cls: 'fc-muted', text: 'n.d.' }) : [E('b', { text: pc(a) }), E('div', { cls: 'fc-rk-d', text: 'difesa ' + pc(b) })]);
      const grow = r.crescita_att_punti == null ? E('span', { cls: 'fc-muted', text: 'n.d.' })
        : [E('b', { text: `+${r.crescita_att_punti} punti` }), E('div', { cls: 'fc-rk-d', text: `difesa +${r.crescita_dif_punti}` })];
      return E('tr', { 'data-key': r.modello }, [
        E('td', {}, [E('b', { text: short(r.modello) }), E('div', { cls: 'fc-rk-d', text: r.ruolo })]),
        E('td', { cls: 'fc-wrap' }, [r.usa_ora, E('div', { cls: 'fc-rk-d', text: 'forza da: ' + r.statistica_forza })]),
        E('td', { cls: 'fc-wrap' }, [r.entra_ogni_giornata, E('div', { cls: 'fc-rk-d', text: 'da: ' + r.fonte_aggiornamento })]),
        E('td', { cls: 'fc-wrap', text: r.parti_ferme }),
        E('td', { cls: 'fc-r' }, pair(r.affid_att_MD15, r.affid_dif_MD15)),
        E('td', { cls: 'fc-r' }, pair(r.affid_att_MD38, r.affid_dif_MD38)),
        E('td', { cls: 'fc-r' }, grow),
        E('td', { cls: 'fc-wrap' }, [r.margine_crescita, E('div', { cls: 'fc-rk-d', text: `peso della stagione in corso: ${pc(r.peso_stagione_att_MD15)} → ${pc(r.peso_stagione_att_MD38)} (attacco) · attende dati: ${r.attende_dati}` })]),
      ]);
    }));
  });
})();

  // ── gioco «Tu contro i modelli» (6/12/2026) ──
  // Il pronostico dell'utente è un risultato esatto; da quello si ricavano segno, Over/Under 1,5–2,5–3,5 ed
  // entrambe segnano. Avversari sulle stesse partite: FIR-BASE, il primo per superficie (FIR-LEADER) e il
  // mercato (Pinnacle senza margine). Vale solo un pronostico salvato prima del calcio d'inizio.
  // I pronostici non entrano in nessun modello o strategia: si misurano solo qui.
  window.FIR.PRONOSTICI = 'data/shared/pronostici';
  window.FIR.giocoMd = null;
  window.FIR.SUP_GIOCO = [['1X2', 'Segno (1X2)'], ['OU1.5', 'Over/Under 1,5'], ['OU2.5', 'Over/Under 2,5'], ['OU3.5', 'Over/Under 3,5'], ['BTTS', 'Entrambe segnano'], ['ESATTO', 'Risultato esatto'], ['PUNTI', 'Punti (3 esatto, 1 segno)']];
  window.FIR.FONTI_GIOCO = [['TU', 'Tu'], ['CLAUDE', 'Claude'], ['CLAUDEO', 'Claudeo'], ['FIR-BASE', 'FIR-BASE'], ['PRIMO', 'Primo per superficie'], ['MERCATO', 'Mercato']];
  window.FIR.MOTIVI = [['sopra', 'chi sta sopra il rendimento calerà'], ['sotto', 'chi sta sotto il rendimento si riprenderà'], ['motivazioni', 'motivazioni'], ['rosa', 'rosa più forte'], ['forma', 'forma recente'], ['altro', 'altro']];
  window.FIR.esiti = (h, a) => ({
    '1X2': h > a ? '1' : h < a ? '2' : 'X',
    'OU1.5': (h + a > 1.5 ? 'O' : 'U') + '1.5',
    'OU2.5': (h + a > 2.5 ? 'O' : 'U') + '2.5',
    'OU3.5': (h + a > 3.5 ? 'O' : 'U') + '3.5',
    'BTTS': h > 0 && a > 0 ? 'YES' : 'NO',
    'ESATTO': h + '-' + a
  });

  dash.calc('gioco_partite', {
    title: 'Tu contro i modelli, partita per partita',
    description: 'Il tuo pronostico e le scelte dei modelli e del mercato, con il risultato del feed o quello inserito a mano.',
    inputs: ['calendario', 'pronostici', 'avversari', 'risultati'],
    fn: (calendario, pronostici, avversari, risultati) => {
      const man = new Map(risultati.filter((r) => r.partita != null && r.casa != null && r.ospiti != null).map((r) => [r.partita, [Number(r.casa), Number(r.ospiti)]]));
      const tuoi = new Map(pronostici.filter((p) => p.partita != null && p.casa != null && p.ospiti != null).map((p) => [p.giornata + '|' + p.partita, p]));
      const av = new Map();
      for (const r of avversari) av.set(r.giornata + '|' + r.partita + '|' + r.fonte + '|' + r.superficie, r.scelta);
      return calendario.map((c) => {
        let ris = null, provvisorio = false;
        if (c.risultato) { const m = String(c.risultato).split(/[–-]/).map(Number); ris = m; }
        else if (man.has(c.partita)) { ris = man.get(c.partita); provvisorio = true; }
        const p = tuoi.get(c.giornata + '|' + c.partita);
        const valido = !!p && (p.asterisco === true || (p.at != null && p.at < c.calcio_inizio));
        const row = { chiave: c.giornata + '|' + c.partita, giornata: c.giornata, partita: c.partita, calcio_inizio: c.calcio_inizio,
          risultato: ris ? ris[0] + '–' + ris[1] : '', provvisorio,
          tuo: p ? p.casa + '–' + p.ospiti : '', sicurezza: p && p.sicurezza ? p.sicurezza : '', perche: p && p.perche ? String(p.perche) : '', valido, asterisco: !!(p && p.asterisco) };
        const vero = ris ? window.FIR.esiti(ris[0], ris[1]) : null;
        const tu = p ? window.FIR.esiti(Number(p.casa), Number(p.ospiti)) : null;
        for (const [sup] of window.FIR.SUP_GIOCO) {
          if (sup === 'PUNTI') continue;
          for (const [f] of window.FIR.FONTI_GIOCO) {
            // Claudeo (6/12): la crasi di Claudio e Claude, gioca solo dove i due sono d'accordo
            const scelta = f === 'TU' ? (tu ? tu[sup] : null)
              : f === 'CLAUDEO' ? (row['TU ' + sup] != null && row['TU ' + sup] === row['CLAUDE ' + sup] ? row['TU ' + sup] : null)
              : (av.get(c.giornata + '|' + c.partita + '|' + f + '|' + sup) || null);
            row[f + ' ' + sup] = scelta;
            row[f + ' ' + sup + ' ok'] = scelta != null && vero ? scelta === vero[sup] : null;
          }
        }
        return row;
      });
    }
  });

  dash.calc('gioco_classifica', {
    title: 'Tu contro i modelli, quante ne prendi',
    description: 'Solo le partite con un tuo pronostico valido e il risultato: per ogni giocata, scelte giuste su scelte decise. Punti: 3 al risultato esatto, 1 al segno; chi non dà il risultato esatto prende solo quelli del segno.',
    inputs: ['gioco_partite'],
    fn: (partite) => {
      const out = [];
      const mds = [...new Set(partite.map((r) => r.giornata))];
      for (const md of [...mds.map(String), 'tutte']) {
        const rows = partite.filter((r) => r.valido && r.risultato && (md === 'tutte' || String(r.giornata) === md));
        for (const [sup] of window.FIR.SUP_GIOCO) {
          for (const [f] of window.FIR.FONTI_GIOCO) {
            let giuste = 0, decise = 0;
            for (const r of rows) {
              if (sup === 'PUNTI') {
                const s = r[f + ' 1X2 ok'], e = r[f + ' ESATTO ok'];
                if (s == null) continue;
                decise += 1; giuste += e ? 3 : s ? 1 : 0;
              } else {
                const ok = r[f + ' ' + sup + ' ok'];
                if (ok == null) continue;
                decise += 1; giuste += ok ? 1 : 0;
              }
            }
            out.push({ chiave: md + '|' + sup + '|' + f, giornata: md, superficie: sup, fonte: f, giuste, decise,
              quota: decise && sup !== 'PUNTI' ? giuste / decise : null });
          }
        }
      }
      return out;
    }
  });

  window.FIR.salvaPronostico = async (c, h, a, sic, perche, msg) => {
    const F = window.FIR;
    if (Date.now() >= Date.parse(c.calcio_inizio)) { msg.textContent = 'Partita iniziata: pronostico chiuso.'; msg.className = 'fir-msg bad'; return; }
    try {
      const db = await claude.use('db');
      const d = db.doc(`${F.PRONOSTICI}/MD${c.giornata}_${F.key(c.partita)}`);
      await d.set({ giornata: c.giornata, partita: c.partita, casa: Number(h), ospiti: Number(a), sicurezza: sic || '', perche: perche || '', at: new Date().toISOString() });
      msg.textContent = 'Salvato.'; msg.className = 'fir-msg ok';
    } catch { msg.textContent = 'Non salvato: serve essere editor della pagina.'; msg.className = 'fir-msg bad'; }
  };

  dash.draw('gioco-giornata', (sel) => {
    const F = window.FIR, c = dash.data('calendario');
    const rows = c.status === 'ok' && c.data ? c.data : [];
    const mds = [...new Set(rows.map((r) => r.giornata))].sort((x, y) => y - x);
    if (F.giocoMd == null || !mds.includes(F.giocoMd)) {
      const now = Date.now();
      const open = mds.filter((m) => rows.some((r) => r.giornata === m && Date.parse(r.calcio_inizio) > now));
      F.giocoMd = open.length ? Math.min(...open) : (mds[0] ?? null);
    }
    sel.replaceChildren(...mds.map((m) => new Option('Giornata ' + m, m)));
    if (F.giocoMd != null) sel.value = String(F.giocoMd);
    sel.onchange = () => { F.giocoMd = Number(sel.value); ['gioco-form', 'gioco-tabella', 'gioco-dettaglio', 'gioco-titolo', 'gioco-motivi', 'sovra-verifica', 'sovra-tabella', 'sovra-titolo'].forEach((n) => dash.draw(n)); };
  });

  dash.draw('gioco-titolo', (el) => {
    const F = window.FIR;
    el.textContent = F.giocoMd == null ? 'Quante ne prendi' : `Quante ne prendi: giornata ${F.giocoMd} e da inizio gioco`;
  });

  dash.draw('gioco-form', (box) => {
    const F = window.FIR, gp = dash.data('gioco_partite');
    box.replaceChildren();
    if (gp.status !== 'ok' || !gp.data) { F.el(box, 'p', 'muted', '—'); return; }
    const rows = gp.data.filter((r) => r.giornata === F.giocoMd).sort((x, y) => x.calcio_inizio.localeCompare(y.calcio_inizio));
    if (!rows.length) { F.el(box, 'p', 'muted', 'Nessuna partita in calendario per questa giornata.'); return; }
    const now = Date.now();
    for (const r of rows) {
      const line = F.el(box, 'div', 'fir-pr');
      const name = F.el(line, 'div', 'fir-pr-n');
      F.el(name, 'span', '', r.partita);
      F.el(name, 'span', 'muted', F.when(r.calcio_inizio));
      F.sovraEtichette(name, r);
      if (Date.parse(r.calcio_inizio) <= now) {
        const v = F.el(line, 'div', 'fir-pr-v');
        if (r.tuo) {
          F.mark(F.el(v, 'b', '', r.tuo), 'gioco_partite', 'tuo', 'chiave=' + encodeURIComponent(r.chiave));
          if (r.sicurezza) F.el(v, 'span', 'muted', ' · sicurezza ' + r.sicurezza);
          if (r.perche) F.el(v, 'span', 'muted', ' · perché: ' + F.motiviTesto(r.perche));
          if (r.asterisco) F.el(v, 'span', 'warn', ' · dato dopo il via, ammesso con asterisco');
          else if (!r.valido) F.el(v, 'span', 'bad', ' · dato dopo il via, fuori classifica');
        } else F.el(v, 'span', 'muted', 'nessun pronostico');
        F.el(v, 'span', 'muted', r.risultato ? ` · finita ${r.risultato}${r.provvisorio ? ' (a mano)' : ''}` : ' · chiuso, risultato non ancora inserito');
        continue;
      }
      const form = F.el(line, 'form', 'fir-pr-f');
      const [h0, a0] = r.tuo ? r.tuo.split('–') : ['', ''];
      const h = F.el(form, 'input'); h.type = 'number'; h.min = '0'; h.max = '20'; h.step = '1'; h.required = true; h.value = h0; h.setAttribute('aria-label', 'Gol casa, ' + r.partita);
      F.el(form, 'span', '', '–');
      const a = F.el(form, 'input'); a.type = 'number'; a.min = '0'; a.max = '20'; a.step = '1'; a.required = true; a.value = a0; a.setAttribute('aria-label', 'Gol ospiti, ' + r.partita);
      const s = F.el(form, 'select', 'dash-select'); s.setAttribute('aria-label', 'Sicurezza, ' + r.partita);
      s.replaceChildren(new Option('sicurezza…', ''), new Option('alta', 'alta'), new Option('media', 'media'), new Option('bassa', 'bassa'));
      s.value = r.sicurezza || '';
      const scelti = new Set(r.perche ? r.perche.split('|') : []);
      const chips = F.el(form, 'div', 'fir-mots');
      F.el(chips, 'span', 'muted', 'perché:');
      for (const [k, lab] of F.MOTIVI) {
        const c = F.el(chips, 'button', 'fir-mot' + (scelti.has(k) ? ' on' : ''), lab); c.type = 'button';
        c.setAttribute('aria-pressed', scelti.has(k) ? 'true' : 'false');
        c.addEventListener('click', () => { if (scelti.has(k)) scelti.delete(k); else scelti.add(k); c.classList.toggle('on'); c.setAttribute('aria-pressed', scelti.has(k) ? 'true' : 'false'); });
      }
      const b = F.el(form, 'button', '', r.tuo ? 'Aggiorna' : 'Salva'); b.type = 'submit';
      const msg = F.el(form, 'span', 'fir-msg muted', r.tuo ? 'salvato' : '');
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        if (h.value === '' || a.value === '') return;
        const c = (dash.data('calendario').data || []).find((x) => x.giornata === r.giornata && x.partita === r.partita);
        if (c) F.salvaPronostico(c, h.value, a.value, s.value, F.MOTIVI.map(([k]) => k).filter((k) => scelti.has(k)).join('|'), msg);
      });
    }
  });

  window.FIR.giocoTag = (sel) => sel == null ? '—' : String(sel).replace(/^O/, 'Over ').replace(/^U(?=\d)/, 'Under ').replace('YES', 'Sì').replace('NO', 'No').replace(/(\d)\.5/, '$1,5');

  dash.draw('gioco-tabella', (tb) => {
    const F = window.FIR, gc = dash.data('gioco_classifica');
    tb.replaceChildren();
    if (gc.status !== 'ok' || !gc.data) return;
    const by = new Map(gc.data.map((r) => [r.chiave, r]));
    for (const [sup, label] of F.SUP_GIOCO) {
      const tr = F.el(tb, 'tr', sup === 'PUNTI' ? 'fir-pt' : '');
      F.el(tr, 'th', '', label);
      for (const md of [String(F.giocoMd), 'tutte']) {
        const cells = F.FONTI_GIOCO.map(([f]) => by.get(md + '|' + sup + '|' + f));
        const best = Math.max(...cells.map((c) => (c && c.decise ? (sup === 'PUNTI' ? c.giuste / c.decise : c.quota) : -1)));
        cells.forEach((c, i) => {
          const td = F.el(tr, 'td', 'num' + (i === 0 ? ' fir-gsep' : ''));
          if (!c || !c.decise) { F.el(td, 'span', 'muted', '—'); return; }
          const v = sup === 'PUNTI' ? c.giuste / c.decise : c.quota;
          const strong = F.el(td, 'span', v === best && best > 0 ? 'fir-best' : '');
          F.mark(F.el(strong, 'span', '', String(c.giuste)), 'gioco_classifica', 'giuste', 'chiave=' + encodeURIComponent(c.chiave));
          F.el(strong, 'span', 'muted', sup === 'PUNTI' ? ' pt' : '/');
          if (sup !== 'PUNTI') F.mark(F.el(strong, 'span', 'muted', String(c.decise)), 'gioco_classifica', 'decise', 'chiave=' + encodeURIComponent(c.chiave));
          else F.el(strong, 'span', 'muted', ` in ${c.decise}`);
        });
      }
    }
  });

  dash.draw('gioco-dettaglio', (tb) => {
    const F = window.FIR, gp = dash.data('gioco_partite');
    tb.replaceChildren();
    if (gp.status !== 'ok' || !gp.data) return;
    const rows = gp.data.filter((r) => r.giornata === F.giocoMd && (r.tuo || r.risultato)).sort((x, y) => x.calcio_inizio.localeCompare(y.calcio_inizio));
    if (!rows.length) { const tr = F.el(tb, 'tr'); const td = F.el(tr, 'td', 'muted', 'Ancora nessun pronostico per questa giornata.'); td.colSpan = 9; return; }
    const cell = (tr, r, f, sup) => {
      const td = F.el(tr, 'td');
      const v = r[f + ' ' + sup], ok = r[f + ' ' + sup + ' ok'];
      td.className = ok === true ? 'ok' : ok === false ? 'bad' : '';
      td.textContent = sup === 'ESATTO' ? (v ? v.replace('-', '–') : '—') : F.giocoTag(v);
      return td;
    };
    for (const r of rows) {
      const tr = F.el(tb, 'tr');
      F.el(tr, 'td', '', r.partita + (r.asterisco ? ' *' : !r.valido && r.tuo ? ' (fuori classifica)' : ''));
      const tu = F.el(tr, 'td');
      const t1 = r['TU ESATTO ok'], t2 = r['TU 1X2 ok'];
      tu.className = t1 ? 'ok' : t2 === true ? 'warn' : t2 === false ? 'bad' : '';
      tu.textContent = r.tuo ? r.tuo + (r.sicurezza ? ' (' + r.sicurezza + ')' : '') : '—';
      const cl = F.el(tr, 'td');
      const c1 = r['CLAUDE ESATTO ok'], c2 = r['CLAUDE 1X2 ok'];
      cl.className = c1 ? 'ok' : c2 === true ? 'warn' : c2 === false ? 'bad' : '';
      cl.textContent = r['CLAUDE ESATTO'] ? r['CLAUDE ESATTO'].replace('-', '–') : '—';
      const cd = F.el(tr, 'td');
      const ce = r['CLAUDEO ESATTO'], cs = r['CLAUDEO 1X2'], d1 = r['CLAUDEO ESATTO ok'], d2 = r['CLAUDEO 1X2 ok'];
      cd.className = d1 ? 'ok' : d2 === true ? 'warn' : d2 === false ? 'bad' : '';
      cd.textContent = !(r.tuo && r['CLAUDE ESATTO']) ? '—' : ce ? ce.replace('-', '–') : cs ? 'segno ' + F.giocoTag(cs) : 'non d\'accordo';
      cell(tr, r, 'FIR-BASE', 'ESATTO');
      cell(tr, r, 'PRIMO', '1X2');
      cell(tr, r, 'MERCATO', '1X2');
      F.el(tr, 'td', '', r.risultato ? r.risultato + (r.provvisorio ? ' (a mano)' : '') : 'da giocare');
      const pt = F.el(tr, 'td', 'num');
      pt.textContent = r.valido && r.risultato ? String(t1 ? 3 : t2 ? 1 : 0) : '—';
    }
  });

  // ── le intuizioni di Claude (forecast/intuizioni/claude.json, scritte prima dei fatti) ──
  dash.draw('intuizioni', (box) => {
    const F = window.FIR, d = dash.data('intuizioni');
    box.replaceChildren();
    if (d.status !== 'ok' || !d.data || !d.data.length) { F.el(box, 'p', 'muted', 'Ancora nessuna intuizione.'); return; }
    for (const r of d.data.slice().reverse()) {
      const card = F.el(box, 'div', 'fir-int');
      const head = F.el(card, 'div', 'fir-int-h');
      F.el(head, 'b', '', r.id + ' · ' + r.ambito);
      const es = String(r.esito || 'aperta');
      F.el(head, 'span', es === 'vera' ? 'ok' : es === 'falsa' ? 'bad' : 'muted', es);
      F.el(card, 'p', '', r.intuizione);
      F.el(card, 'p', 'muted', 'Come si verifica: ' + r.verifica);
      F.el(card, 'p', 'muted', 'Registrata ' + F.when(r.registrata) + (r.nota ? ' · ' + r.nota : ''));
    }
  });

  // ── le piste (forecast/piste.json): idee aperte e scartate, con stato e misura ──
  dash.draw('piste', (box) => {
    const F = window.FIR, d = dash.data('piste');
    box.replaceChildren();
    if (d.status !== 'ok' || !d.data || !d.data.length) { F.el(box, 'p', 'muted', 'Ancora nessuna pista.'); return; }
    const cls = { 'in osservazione': 'ok', 'in monitoraggio': 'ok', 'indizio': 'warn', 'da cominciare': '', 'scartata': 'muted' };
    // 15/12/2026: tre gruppi (bussola del 12/12: al massimo 3 piste aperte che chiedono lavoro) e la riga «dati»
    // del checkpoint per la MD23 (tools/fir_dati_check.py): ok = ci sono, manca = da recuperare, buco = nessuna fonte
    const GRUPPI = [['aperta', 'Le piste aperte (al massimo 3)', 'Quelle su cui lavoriamo: ognuna con il prossimo passo.'],
      ['misura', 'Misure che raccolgono dati', 'Non chiedono lavoro a mano a ogni giornata: raccolgono i dati per l\'analisi dopo la MD23.'],
      ['chiusa', 'Chiuse', 'Restano qui per non ricascarci.']];
    const dcls = { ok: 'ok', manca: 'bad', buco: 'warn' };
    for (const [g, titolo, sotto] of GRUPPI) {
      const rows = d.data.filter((r) => (r.gruppo || (r.stato === 'scartata' ? 'chiusa' : 'misura')) === g);
      if (!rows.length) continue;
      F.el(box, 'h4', 'fir-h3gap', titolo);
      F.el(box, 'p', 'muted', sotto);
      for (const r of rows) {
        const card = F.el(box, 'div', 'fir-int' + (g === 'chiusa' ? ' fir-int-off' : ''));
        const head = F.el(card, 'div', 'fir-int-h');
        F.el(head, 'b', '', r.id + ' · ' + r.pista);
        F.el(head, 'span', cls[r.stato] || '', r.stato);
        F.el(card, 'p', 'muted', 'Idea di ' + r.da + ' · ' + r.quando);
        F.el(card, 'p', '', r.a_che_punto);
        F.el(card, 'p', 'muted', 'Come si misura: ' + r.come);
        if (r.prossimo) F.el(card, 'p', '', 'Prossimo passo: ' + r.prossimo);
        if (r.dati) F.el(card, 'p', dcls[r.dati_stato] || 'muted', 'Dati per la MD23: ' + r.dati);
      }
    }
  });

  // ── indice di sovra-rendimento (fir_sovra.py, fotografia presa prima del via di ogni giornata) ──
  window.FIR.CLASSI = [['sopra', 'Sopra il rendimento'], ['in linea', 'In linea'], ['sotto', 'Sotto il rendimento']];
  window.FIR.motiviTesto = (s) => String(s).split('|').map((k) => (window.FIR.MOTIVI.find(([x]) => x === k) || [k, k])[1]).join(', ');
  window.FIR.gol = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  window.FIR.sovraEtichette = (host, r) => {
    const F = window.FIR, sp = dash.data('sovra_partite');
    if (sp.status !== 'ok' || !sp.data) return;
    const mine = sp.data.filter((x) => x.giornata === r.giornata && x.partita === r.partita);
    if (!mine.length) return;
    const line = F.el(host, 'span', 'fir-sv');
    mine.forEach((x, i) => {
      if (i) F.el(line, 'span', 'muted', ' · ');
      const cls = x.classe === 'sopra' ? 'bad' : x.classe === 'sotto' ? 'ok' : 'muted';
      F.el(line, 'span', '', x.squadra + ' ');
      const v = F.el(line, 'span', cls, F.gol(x.indice_xg));
      F.mark(v, 'sovra_partite', 'indice_xg', F.enc([['giornata', x.giornata], ['partita', x.partita], ['squadra', x.squadra]]));
      F.el(line, 'span', cls, x.classe === 'sopra' ? ' sopra' : x.classe === 'sotto' ? ' sotto' : '');
    });
  };

  dash.calc('gioco_motivi', {
    title: 'I tuoi motivi, quanto ci prendi',
    description: 'Per ogni motivo che hai indicato: pronostici validi già decisi, segni giusti e risultati esatti.',
    inputs: ['gioco_partite'],
    fn: (partite) => {
      const out = [];
      for (const md of [...new Set(partite.map((r) => String(r.giornata))), 'tutte']) {
        const rows = partite.filter((r) => r.valido && r.risultato && (md === 'tutte' || String(r.giornata) === md));
        for (const [k] of window.FIR.MOTIVI.concat([['nessuno', '']])) {
          const mine = rows.filter((r) => (k === 'nessuno' ? !r.perche : r.perche.split('|').includes(k)));
          out.push({ chiave: md + '|' + k, giornata: md, motivo: k, pronostici: mine.length,
            segni_giusti: mine.filter((r) => r['TU 1X2 ok']).length, esatti: mine.filter((r) => r['TU ESATTO ok']).length });
        }
      }
      return out;
    }
  });

  dash.calc('sovra_verifica', {
    title: 'Radar del sovra-rendimento',
    description: 'Partite giocate dalle squadre di ogni classe (indice preso prima del via): punti fatti contro punti attesi da FIR-BASE e dal mercato.',
    inputs: ['sovra_partite', 'gioco_partite'],
    fn: (sovra, partite) => {
      const ris = new Map(partite.filter((r) => r.risultato).map((r) => [r.giornata + '|' + r.partita, r.risultato.split('–').map(Number)]));
      const out = [];
      for (const md of [...new Set(sovra.map((r) => String(r.giornata))), 'tutte']) {
        for (const [c] of window.FIR.CLASSI) {
          let n = 0, fatti = 0, base = 0, merc = 0, nm = 0;
          for (const r of sovra) {
            if (r.classe !== c || (md !== 'tutte' && String(r.giornata) !== md)) continue;
            const g = ris.get(r.giornata + '|' + r.partita);
            if (!g || r.punti_attesi_base == null) continue;
            const [h, a] = r.lato === 'casa' ? g : [g[1], g[0]];
            n += 1; fatti += h > a ? 3 : h === a ? 1 : 0; base += r.punti_attesi_base;
            if (r.punti_attesi_mercato != null) { merc += r.punti_attesi_mercato; nm += 1; }
          }
          out.push({ chiave: md + '|' + c, giornata: md, classe: c, partite: n, punti_fatti: n ? fatti : null,
            attesi_base: n ? Math.round(base * 10) / 10 : null, attesi_mercato: nm ? Math.round(merc * 10) / 10 : null,
            scarto_base: n ? Math.round((fatti - base) * 10) / 10 : null });
        }
      }
      return out;
    }
  });

  dash.draw('gioco-motivi', (tb) => {
    const F = window.FIR, gm = dash.data('gioco_motivi');
    tb.replaceChildren();
    if (gm.status !== 'ok' || !gm.data) return;
    const by = new Map(gm.data.map((r) => [r.chiave, r]));
    for (const [k, lab] of F.MOTIVI.concat([['nessuno', 'nessun motivo indicato']])) {
      const tr = F.el(tb, 'tr');
      F.el(tr, 'th', '', lab);
      for (const md of [String(F.giocoMd), 'tutte']) {
        const r = by.get(md + '|' + k);
        const cells = [['pronostici', 'pronostici'], ['segni_giusti', 'segni_giusti'], ['esatti', 'esatti']];
        cells.forEach(([f], i) => {
          const td = F.el(tr, 'td', 'num' + (i === 0 ? ' fir-gsep' : ''));
          if (!r || !r.pronostici) { F.el(td, 'span', 'muted', '—'); return; }
          F.mark(F.el(td, 'span', '', String(r[f])), 'gioco_motivi', f, 'chiave=' + encodeURIComponent(r.chiave));
        });
      }
    }
  });

  dash.draw('sovra-titolo', (el) => {
    const F = window.FIR;
    el.textContent = F.giocoMd == null ? 'Tutte le squadre' : `Tutte le squadre, indice preso prima della giornata ${F.giocoMd}`;
  });

  dash.draw('sovra-verifica', (tb) => {
    const F = window.FIR, sv = dash.data('sovra_verifica');
    tb.replaceChildren();
    if (sv.status !== 'ok' || !sv.data) return;
    const by = new Map(sv.data.map((r) => [r.chiave, r]));
    for (const [c, lab] of F.CLASSI) {
      const tr = F.el(tb, 'tr');
      F.el(tr, 'th', '', lab);
      for (const md of [String(F.giocoMd), 'tutte']) {
        const r = by.get(md + '|' + c);
        ['partite', 'punti_fatti', 'attesi_base', 'attesi_mercato'].forEach((f, i) => {
          const td = F.el(tr, 'td', 'num' + (i === 0 ? ' fir-gsep' : ''));
          if (!r || !r.partite) { F.el(td, 'span', 'muted', '—'); return; }
          if (r[f] == null) { F.el(td, 'span', 'muted', '—'); return; }
          const txt = f.startsWith('attesi') ? r[f].toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : String(r[f]);
          F.mark(F.el(td, 'span', '', txt), 'sovra_verifica', f, 'chiave=' + encodeURIComponent(r.chiave));
        });
      }
    }
  });

  dash.draw('sovra-tabella', (tb) => {
    const F = window.FIR, s = dash.data('sovra');
    tb.replaceChildren();
    if (s.status !== 'ok' || !s.data || !s.data.length) return;
    const mds = [...new Set(s.data.map((r) => r.giornata))].filter((m) => F.giocoMd == null || m <= F.giocoMd);
    const md = mds.length ? Math.max(...mds) : Math.max(...s.data.map((r) => r.giornata));
    const rows = s.data.filter((r) => r.giornata === md).sort((x, y) => (y.indice_xg ?? 0) - (x.indice_xg ?? 0));
    const pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
    for (const r of rows) {
      const tr = F.el(tb, 'tr');
      const w = F.enc([['giornata', r.giornata], ['squadra', r.squadra]]);
      F.el(tr, 'td', '', r.squadra);
      const cell = (f, txt, cls) => F.mark(F.el(F.el(tr, 'td', 'num'), 'span', cls || '', txt), 'sovra', f, w);
      cell('punti', String(r.punti));
      cell('gol_fatti', `${r.gol_fatti}`); cell('xg_fatti', F.n(r.xg_fatti, 1, 1));
      cell('gol_subiti', `${r.gol_subiti}`); cell('xg_subiti', F.n(r.xg_subiti, 1, 1));
      cell('resa_tiri', pct(r.resa_tiri)); cell('resa_tiri_subiti', pct(r.resa_tiri_subiti));
      cell('indice_xg', F.gol(r.indice_xg), r.classe === 'sopra' ? 'bad' : r.classe === 'sotto' ? 'ok' : '');
      F.el(tr, 'td', r.classe === 'sopra' ? 'bad' : r.classe === 'sotto' ? 'ok' : 'muted', r.classe || '—');
    }
  });

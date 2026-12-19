  // ── la giornata: risultati veri e prove, la partita scelta e il tabellone dei risultati ──
  // 12/12/2026 (richiesta dell'utente): quali giocate dipendono da una partita, il tabellone 0–4 e il simulatore.
  // 15/12/2026 (richiesta dell'utente: «sennò devo mettere i risultati in 2 punti»): un solo elenco di partite.
  // Ogni partita senza risultato del feed ha «Salva» e «Prova».
  //  · Salva scrive il risultato vero in data/shared/risultati/<chiave>: stesso documento e stesso formato del vecchio
  //    modulo di base.js ({partita, casa, ospiti, inserito}); set sostituisce tutto, quindi toglie il «verificato»
  //    (regola dell'utente del 6/12). Se il risultato è identico a quello già salvato non si riscrive niente.
  //  · Prova NON salva niente: le prove stanno solo in window.FIR.sim, nella pagina aperta, e spariscono quando la chiudi.
  // Il tabellone parte dalla partita non giocata: il risultato salvato per quella partita lì non conta, così ogni
  // casella dice cosa fa quel risultato, e la casella del risultato salvato è quello che ha già fatto ai conti.
  // I conti «adesso» (conti_live in base.js) non cambiano: qui si calcolano solo le differenze.
  // Regola di esito: la stessa di gambe_live in base.js (90 minuti); se cambia lì, va cambiata anche qui.
  window.FIR.sim = new Map();
  window.FIR.simP = null;
  window.FIR.GOL = [0, 1, 2, 3, 4];
  window.FIR.pgBozza = new Map();

  window.FIR.esitoGamba = (giocata, h, a) => {
    const [sur, sel] = giocata.split(' ');
    const r = h > a ? '1' : a > h ? '2' : 'X';
    if (sur === '1X2') return sel === r;
    if (sur === 'DC') return sel.includes(r);
    if (sur === 'BTTS') return (h > 0 && a > 0) === (sel === 'YES');
    const line = Number(sel.slice(1));
    return sel[0] === 'O' ? h + a > line : h + a < line;
  };

  window.FIR.squadre = (P) => { const s = String(P).split(' – '); return [s[0] || 'casa', s[1] || 'ospiti']; };

  window.FIR.spiega = (giocata, P) => {
    const [c, o] = window.FIR.squadre(P);
    const [sur, sel] = giocata.split(' ');
    if (sur === '1X2') return sel === '1' ? `vince ${c}` : sel === '2' ? `vince ${o}` : 'finisce pari';
    if (sur === 'DC') return sel === '1X' ? `${c} vince o pareggia` : sel === 'X2' ? `${o} vince o pareggia` : 'non finisce pari';
    if (sur === 'BTTS') return sel === 'YES' ? 'segnano tutte e due' : 'almeno una resta a zero';
    if (sur === 'OU') { const n = Number(sel.slice(1)); return sel[0] === 'O' ? `almeno ${Math.ceil(n)} gol in tutto` : `al massimo ${Math.floor(n)} gol in tutto`; }
    return giocata;
  };

  // etichetta corta della giocata (1, X2, O2,5, GG…): quella di disegni.js se c'è
  window.FIR.simTag = (g) => {
    if (window.FIR.tag) return window.FIR.tag(g);
    const [sur, sel] = g.split(' ');
    if (sur === 'OU') return sel[0] + sel.slice(1).replace('.', ',');
    if (sur === 'BTTS') return sel === 'YES' ? 'GG' : 'NG';
    return sel;
  };

  window.FIR.eurS0 = (v) => (v == null ? '—' : (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + window.FIR.n(Math.abs(Math.round(v)), 0, 0) + ' €');

  dash.calc('esposizione_partita', {
    inputs: ['gambe', 'gambe_live', 'ticket', 'partite'],
    title: 'Cosa dipende da ogni partita ancora da giocare (provvisorio)',
    description: 'Per partita non ancora finita nel feed, per conto e per tutti i conti insieme: ticket non ancora regolati con una gamba su quella partita e nessuna gamba persa sulle altre partite, quante singole e quante multiple, gambe, poste, vincita potenziale e giocate. Le altre partite contano con i risultati del feed e quelli salvati; il risultato salvato della partita stessa qui non conta, così la riga resta anche dopo averlo salvato. Non usa i risultati provati.',
    fn: (gambe, gambeLive, ticket, partite) => {
      const st = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const finite = new Set(partite.filter((p) => p.stato === 'FINITA').map((p) => p.partita));
      const tk = new Map(ticket.map((t) => [t.ticket, t]));
      const legs = d3.group(gambe, (l) => l.ticket);
      const acc = new Map();
      for (const l of gambe) {
        if (finite.has(l.partita)) continue;
        const T = tk.get(l.ticket);
        if (!T || T.stato === 'VINTO' || T.stato === 'PERSO') continue;
        if ((legs.get(l.ticket) || []).some((o) => o.partita !== l.partita && (st.get(o.ticket + '#' + o.gamba) || o.stato) === 'PERSA')) continue;
        for (const strat of [l.strategia, 'Tutti i conti']) {
          const k = l.partita + '|' + strat;
          const o = acc.get(k) || { partita: l.partita, strategia: strat, ticket: new Set(), singole: 0, multiple: 0, gambe: 0, posta: 0, vincita: 0, giocate: new Set() };
          o.gambe++;
          o.giocate.add(l.giocata);
          if (!o.ticket.has(l.ticket)) {
            o.ticket.add(l.ticket);
            if (T.gambe === 1) o.singole++; else o.multiple++;
            o.posta += T.posta; o.vincita += T.vincita_potenziale;
          }
          acc.set(k, o);
        }
      }
      return [...acc.values()].map((o) => ({
        chiave: o.partita + '|' + o.strategia, partita: o.partita, strategia: o.strategia,
        ticket: o.ticket.size, singole: o.singole, multiple: o.multiple, gambe: o.gambe,
        posta: Math.round(o.posta * 100) / 100, vincita_potenziale: Math.round(o.vincita * 100) / 100,
        giocate: [...o.giocate].sort((a, b) => window.FIR.ordineGiocata(a) - window.FIR.ordineGiocata(b)).join(', ')
      }));
    }
  });

  // dati per il simulatore; null finché non sono tutti caricati
  window.FIR.simBase = () => {
    const t = dash.data('ticket'), g = dash.data('gambe'), gl = dash.data('gambe_live'), c = dash.data('conti'), p = dash.data('partite');
    if ([t, g, gl, c, p].some((d) => d.status !== 'ok' || !d.data)) return null;
    return {
      ticket: t.data, gambe: g.data, conti: c.data, partite: p.data,
      legSt: new Map(gl.data.map((l) => [l.ticket + '#' + l.gamba, l.stato_live])),
      legs: d3.group(g.data, (l) => l.ticket),
      finite: new Set(p.data.filter((r) => r.stato === 'FINITA').map((r) => r.partita))
    };
  };

  window.FIR.simDaGiocare = (B) => B.partite.filter((r) => r.stato !== 'FINITA').slice().sort((x, y) => x.calcio_inizio.localeCompare(y.calcio_inizio));

  window.FIR.simSel = (B) => {
    const F = window.FIR, rows = F.simDaGiocare(B);
    if (F.simP && rows.some((r) => r.partita === F.simP)) return F.simP;
    const now = Date.now();
    const next = rows.find((r) => Date.parse(r.calcio_inizio) > now) || rows[0];
    F.simP = next ? next.partita : null;
    return F.simP;
  };

  // i risultati provati che valgono: solo partite non ancora finite nel feed
  window.FIR.simAttivi = (B) => new Map([...window.FIR.sim].filter(([p]) => !B.finite.has(p)));

  // stato di ogni ticket e patrimonio di ogni conto con i risultati provati in `sim`
  // (stessa formula di conti_live: saldo + poste dei ticket aperti + vincite dei vinti non ancora regolati)
  // `senza`: partita il cui risultato salvato non conta (torna da giocare), se non è finita nel feed
  window.FIR.simScenario = (B, sim, senza) => {
    const via = senza && !B.finite.has(senza) ? senza : null;
    const stato = new Map(), patr = new Map(B.conti.map((c) => [c.strategia, c.saldo]));
    for (const t of B.ticket) {
      if (t.stato === 'VINTO' || t.stato === 'PERSO') { stato.set(t.ticket, t.stato); continue; }
      const ls = B.legs.get(t.ticket) || [];
      let lost = false, all = ls.length > 0;
      for (const l of ls) {
        const sc = sim.get(l.partita);
        const st = sc ? (window.FIR.esitoGamba(l.giocata, sc[0], sc[1]) ? 'VINTA' : 'PERSA') : l.partita === via ? 'IN ATTESA' : (B.legSt.get(l.ticket + '#' + l.gamba) || l.stato);
        if (st === 'PERSA') lost = true;
        if (st !== 'VINTA') all = false;
      }
      const s = lost ? 'PERSO' : all ? 'VINTO' : 'APERTO';
      stato.set(t.ticket, s);
      if (patr.has(t.strategia)) patr.set(t.strategia, patr.get(t.strategia) + (s === 'APERTO' ? t.posta : s === 'VINTO' ? Math.round(t.vincita_potenziale * 100) / 100 : 0));
    }
    return { stato, patr };
  };

  // il tabellone: per ogni risultato di P (0–4 gol per parte), quanto cambia ogni conto rispetto a P non giocata
  // (anche se ha già un risultato salvato), tenendo fermi gli altri risultati provati
  window.FIR.simGriglia = (B, P) => {
    const F = window.FIR;
    const others = new Map([...F.simAttivi(B)].filter(([k]) => k !== P));
    const base = F.simScenario(B, others, P);
    const dep = B.ticket.filter((t) => base.stato.get(t.ticket) === 'APERTO' && (B.legs.get(t.ticket) || []).some((l) => l.partita === P));
    const cells = [];
    for (const h of F.GOL) for (const a of F.GOL) {
      const sc = F.simScenario(B, new Map([...others, [P, [h, a]]]), P);
      const per = new Map();
      let tot = 0;
      for (const [s, v] of sc.patr) { const d = Math.round((v - base.patr.get(s)) * 100) / 100; per.set(s, d); tot += d; }
      let vinti = 0, persi = 0, vivi = 0, potVivi = 0;
      for (const t of dep) { const s = sc.stato.get(t.ticket); if (s === 'VINTO') vinti++; else if (s === 'PERSO') persi++; else { vivi++; potVivi += t.vincita_potenziale; } }
      cells.push({ h, a, tot: Math.round(tot * 100) / 100, per, vinti, persi, vivi, potVivi: Math.round(potVivi * 100) / 100 });
    }
    return { dep, cells };
  };

  window.FIR.simRidisegna = () => ['pg-elenco', 'sim-testa', 'sim-cosa', 'sim-griglia', 'sim-conti', 'sim-lista', 'sim-esito', 'sim-ticket'].forEach((n) => dash.draw(n));
  window.FIR.simProva = (P, h, a) => {
    const F = window.FIR;
    if (!P || !Number.isInteger(h) || !Number.isInteger(a) || h < 0 || a < 0 || h > 20 || a > 20) return;
    F.sim.set(P, [h, a]);
    F.simP = P;
    F.simRidisegna();
  };

  // avvisi dell'elenco: frasi fisse nella pagina, qui si mostra solo quella giusta
  window.FIR.pgAvviso = (id) => {
    const F = window.FIR, ids = ['msg-ok', 'msg-uguale', 'msg-cancellato', 'msg-numeri', 'msg-errore'];
    ids.forEach((k) => document.querySelectorAll('#' + k).forEach((p) => { p.hidden = k !== id; }));
    clearTimeout(F.pgT);
    F.pgT = setTimeout(() => ids.forEach((k) => document.querySelectorAll('#' + k).forEach((p) => { p.hidden = true; })), 6000);
  };

  // le partite: una riga per partita senza risultato del feed, con il risultato vero (Salva) e la prova (Prova)
  dash.draw('pg-elenco', (el) => {
    const F = window.FIR, B = F.simBase(), ep = dash.data('esposizione_partita');
    el.replaceChildren();
    if (!B) { el.textContent = '—'; return; }
    const rows = F.simDaGiocare(B);
    if (!rows.length) { F.el(el, 'p', 'muted', 'Tutte le partite delle giornate in gioco hanno già il risultato del feed: non c\'è niente da inserire.'); return; }
    const P = F.simSel(B), man = F.manual(), att = F.simAttivi(B), now = Date.now();
    const nt = new Map((ep.status === 'ok' && ep.data ? ep.data : []).filter((r) => r.strategia === 'Tutti i conti').map((r) => [r.partita, r.ticket]));
    rows.forEach((r) => {
      const p = r.partita, m = man.get(p), s = att.get(p), bz = F.pgBozza.get(p);
      const [casa, osp] = F.squadre(p);
      const row = F.el(el, 'div', 'fir-pg-row' + (p === P ? ' sel' : ''));
      row.dataset.partita = p;
      const nb = F.el(row, 'button', 'fir-pg-tab');
      nb.type = 'button';
      nb.setAttribute('aria-pressed', String(p === P));
      nb.setAttribute('aria-label', `${p}: mostra sotto cosa ne dipende`);
      F.el(nb, 'span', 'fir-pg-name', p);
      const n = nt.get(p) || 0;
      F.el(nb, 'span', 'muted', `MD${r.giornata} · ${F.when(r.calcio_inizio)}` + (n ? ` · ${n} ticket ne dipendono` : ' · nessun ticket in gioco'));
      nb.addEventListener('click', () => { F.simP = p; F.simRidisegna(); });
      const st = F.el(row, 'div', 'fir-pg-st');
      if (m) F.el(st, 'span', m.verificato ? 'ok' : 'warn', `Salvato ${m.casa}–${m.ospiti} · ${m.verificato ? 'verificato da Claude' : 'da verificare'}`);
      else F.el(st, 'span', 'muted', Date.parse(r.calcio_inizio) < now ? 'Nessun risultato salvato' : 'Da giocare');
      if (s) F.el(st, 'span', 'fir-pg-prova-on', `In prova ${s[0]}–${s[1]}, non salvato`);
      const f = F.el(row, 'div', 'fir-pg-f');
      const inp = (cls, v, lab) => {
        const i = F.el(f, 'input', cls);
        i.type = 'number'; i.min = '0'; i.max = '20'; i.step = '1'; i.inputMode = 'numeric';
        i.setAttribute('aria-label', lab);
        i.value = v;
        return i;
      };
      const ih = inp('fir-pg-h', bz ? bz[0] : s ? String(s[0]) : m ? String(m.casa) : '', `Gol ${casa}`);
      F.el(f, 'span', 'muted', '–');
      const ia = inp('fir-pg-a', bz ? bz[1] : s ? String(s[1]) : m ? String(m.ospiti) : '', `Gol ${osp}`);
      const keep = () => F.pgBozza.set(p, [ih.value, ia.value]);
      ih.addEventListener('input', keep); ia.addEventListener('input', keep);
      const val = () => {
        const x = Number(ih.value), y = Number(ia.value);
        if (ih.value.trim() === '' || ia.value.trim() === '') return null;
        return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= 20 && y <= 20 ? [x, y] : null;
      };
      const btn = (cls, txt, lab, fn) => { const b = F.el(f, 'button', cls, txt); b.type = 'button'; b.setAttribute('aria-label', lab); b.addEventListener('click', fn); return b; };
      btn('fir-pg-salva', 'Salva', `Salva il risultato vero di ${p}`, async () => {
        const v = val();
        if (!v) { F.pgAvviso('msg-numeri'); return; }
        if (m && Number(m.casa) === v[0] && Number(m.ospiti) === v[1]) { F.pgBozza.delete(p); F.sim.delete(p); F.pgAvviso('msg-uguale'); F.simRidisegna(); return; }
        try {
          const d = await F.doc(p);
          await d.set({ partita: p, casa: v[0], ospiti: v[1], inserito: new Date().toISOString() });
          F.pgBozza.delete(p); F.sim.delete(p); F.simP = p;
          F.pgAvviso('msg-ok');
          F.simRidisegna();
        } catch { F.pgAvviso('msg-errore'); }
      });
      btn('fir-pg-prova', 'Prova', `Prova ${p} senza salvare`, () => {
        const v = val();
        if (!v) { F.pgAvviso('msg-numeri'); return; }
        F.pgBozza.delete(p);
        F.simProva(p, v[0], v[1]);
      });
      if (s) btn('fir-pg-piccolo fir-pg-togli', 'Togli la prova', `Togli la prova di ${p}`, () => { F.sim.delete(p); F.pgBozza.delete(p); F.simRidisegna(); });
      if (m) btn('fir-pg-piccolo fir-pg-cancella', 'Cancella il salvato', `Cancella il risultato salvato di ${p}`, async () => {
        try { const d = await F.doc(p); await d.delete(); F.pgBozza.delete(p); F.pgAvviso('msg-cancellato'); }
        catch { F.pgAvviso('msg-errore'); }
      });
    });
  });

  // i ticket che dipendono da P prima del suo risultato (come esposizione_partita, senza prove)
  window.FIR.simDipende = (B, P) => {
    const base = window.FIR.simScenario(B, new Map(), P);
    return B.ticket.filter((t) => base.stato.get(t.ticket) === 'APERTO' && (B.legs.get(t.ticket) || []).some((l) => l.partita === P));
  };

  dash.draw('sim-testa', (el) => {
    const F = window.FIR, B = F.simBase(), ep = dash.data('esposizione_partita');
    el.replaceChildren();
    if (!B) { el.textContent = '—'; return; }
    const P = F.simSel(B);
    if (!P) { el.textContent = 'Nessuna partita da giocare nelle giornate del laboratorio.'; return; }
    const r = B.partite.find((x) => x.partita === P);
    const all = ep.status === 'ok' && ep.data ? ep.data.find((x) => x.chiave === P + '|Tutti i conti') : null;
    const m = F.manual().get(P), s = F.sim.get(P);
    F.el(el, 'b', '', P);
    F.el(el, 'span', 'muted', ' · ' + (r ? F.when(r.calcio_inizio) : ''));
    if (!all) F.el(el, 'span', '', ' · nessun ticket ancora in gioco dipende da questa partita.');
    else {
      const w = 'chiave=' + encodeURIComponent(all.chiave);
      F.el(el, 'span', '', ' · ');
      F.mark(F.el(el, 'b', '', String(all.ticket)), 'esposizione_partita', 'ticket', w);
      F.el(el, 'span', '', ` ticket ne dipendono (${all.singole} singole, ${all.multiple} multiple), con `);
      F.mark(F.el(el, 'b', '', F.eur(all.posta)), 'esposizione_partita', 'posta', w);
      F.el(el, 'span', '', ' di poste.');
    }
    if (m) {
      const ora = F.simScenario(B, new Map()).stato, dep = F.simDipende(B, P);
      const v = dep.filter((t) => ora.get(t.ticket) === 'VINTO').length, p = dep.filter((t) => ora.get(t.ticket) === 'PERSO').length;
      const vivi = dep.length - v - p;
      F.el(el, 'span', m.verificato ? '' : 'warn', ` Il risultato salvato è ${m.casa}–${m.ospiti} (${m.verificato ? 'verificato da Claude' : 'da verificare'}) e conta già nei conti «adesso»` +
        (dep.length ? `: di questi ticket ${v} ${v === 1 ? 'è vinto' : 'sono vinti'}, ${p} ${p === 1 ? 'perso' : 'persi'}${vivi ? `, ${vivi} ancora ${vivi === 1 ? 'vivo' : 'vivi'} per le altre partite` : ''}.` : '.') +
        ` Il tabellone parte dalla partita non giocata: la casella ${m.casa}–${m.ospiti}, col bordo colorato, è quello che il risultato salvato ha fatto ai conti.`);
    }
    if (s) F.el(el, 'span', 'ok', ` Stai provando ${s[0]}–${s[1]}: è solo una prova, non è salvato.`);
  });

  dash.draw('sim-cosa', (el) => {
    const F = window.FIR, B = F.simBase();
    el.replaceChildren();
    if (!B) { el.textContent = '—'; return; }
    const P = F.simSel(B);
    if (!P) return;
    const dip = new Set(F.simDipende(B, P).map((t) => t.ticket)), m = F.manual().get(P);
    const tk = new Map(B.ticket.map((t) => [t.ticket, t]));
    const ls = B.gambe.filter((l) => l.partita === P && dip.has(l.ticket));
    if (!ls.length) { F.el(el, 'p', 'muted', 'Nessuna giocata in gioco su questa partita.'); return; }
    const by = d3.group(ls, (l) => l.giocata);
    [...by.keys()].sort((a, b) => F.ordineGiocata(a) - F.ordineGiocata(b)).forEach((g) => {
      const arr = by.get(g);
      const box = F.el(el, 'div', 'fir-sim-g');
      const h = F.el(box, 'div');
      F.el(h, 'b', '', F.nomeGiocata(g));
      F.el(h, 'span', 'muted', ' — ' + F.spiega(g, P));
      if (m) { const ok = F.esitoGamba(g, Number(m.casa), Number(m.ospiti)); F.el(h, 'span', ok ? 'ok' : 'bad', ` · col ${m.casa}–${m.ospiti} salvato: ${ok ? 'vinta' : 'persa'}`); }
      const q = d3.extent(arr, (l) => l.quota), p = d3.extent(arr, (l) => l.prob_fir);
      const fq = (v) => v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const l2 = F.el(box, 'div');
      if (q[0] === q[1] && arr.length === 1) F.mark(F.el(l2, 'span', '', '@' + fq(q[0])), 'gambe', 'quota', F.enc([['ticket', arr[0].ticket], ['gamba', arr[0].gamba]]));
      else F.el(l2, 'span', '', '@' + fq(q[0]) + (q[0] === q[1] ? '' : '–' + fq(q[1])));
      F.el(l2, 'span', 'muted', ` · la quota dice ${F.pct0(1 / q[1])}${q[0] === q[1] ? '' : '–' + F.pct0(1 / q[0])} (margine compreso) · FIR ${F.pct0(p[0])}${Math.round(p[0] * 100) === Math.round(p[1] * 100) ? '' : '–' + F.pct0(p[1])}`);
      const ts = [...new Set(arr.map((l) => l.ticket))].map((id) => tk.get(id)).filter(Boolean);
      const sing = ts.filter((t) => t.gambe === 1).length;
      const conti = d3.rollups(arr, (v) => v.length, (l) => l.strategia).map(([s, n]) => F.short(s) + (n > 1 ? ' ×' + n : '')).join(', ');
      F.el(box, 'div', 'muted', `${ts.length} ticket (${sing} ${sing === 1 ? 'singola' : 'singole'}, ${ts.length - sing} ${ts.length - sing === 1 ? 'multipla' : 'multiple'}) · poste ${F.eur(d3.sum(ts, (t) => t.posta))} · ${conti}`);
    });
  });

  dash.draw('sim-griglia', (el) => {
    const F = window.FIR, B = F.simBase();
    el.replaceChildren();
    if (!B) { el.textContent = '—'; return; }
    const P = F.simSel(B);
    if (!P) return;
    const G = F.simGriglia(B, P);
    if (!G.dep.length) { F.el(el, 'p', 'muted', 'Nessun ticket ancora in gioco dipende da questa partita: qualunque risultato non cambia i conti.'); return; }
    const man = F.manual().get(P), mh = man ? Number(man.casa) : null, ma = man ? Number(man.ospiti) : null;
    const [casa, osp] = F.squadre(P);
    const mx = d3.max(G.cells, (c) => Math.abs(c.tot)) || 1;
    const cur = F.sim.get(P);
    const tip = F.tip(el);
    const tb = F.el(el, 'table', 'fir-sc');
    const hr = tb.createTHead().insertRow();
    F.el(hr, 'th', 'fir-sc-corner', `${casa} ↓  ${osp} →`);
    F.GOL.forEach((a) => F.el(hr, 'th', '', String(a)));
    const body = tb.createTBody();
    const strat = F.strategie();
    F.GOL.forEach((h) => {
      const tr = body.insertRow();
      F.el(tr, 'th', '', String(h));
      F.GOL.forEach((a) => {
        const c = G.cells.find((x) => x.h === h && x.a === a);
        const td = tr.insertCell();
        const salv = man && mh === h && ma === a;
        const b = F.el(td, 'button', 'fir-sc-c' + (cur && cur[0] === h && cur[1] === a ? ' sel' : '') + (salv ? ' man' : ''));
        b.type = 'button';
        if (Math.round(c.tot)) b.style.background = `color-mix(in srgb, var(${c.tot > 0 ? '--color-ok' : '--color-bad'}) ${Math.round(10 + 45 * Math.abs(c.tot) / mx)}%, var(--color-panel))`;
        F.el(b, 'span', '', `${h}–${a}`);
        F.el(b, 'b', '', F.eurS0(c.tot));
        b.setAttribute('aria-label', `${casa} ${h}, ${osp} ${a}: tutti i conti ${F.eurS(c.tot)}; ${c.vinti} ticket vinti, ${c.persi} persi, ${c.vivi} restano vivi.${salv ? ' È il risultato salvato.' : ''} Tocca per provarlo.`);
        const lines = [[`${casa} ${h}–${a} ${osp}` + (salv ? ' · il risultato salvato' : '')], [`Tutti i conti ${F.eurS(c.tot)}`]];
        strat.forEach((s) => { const d = c.per.get(s); if (d) lines.push([`${F.short(s)} ${F.eurS(d)}`, d > 0 ? 'ok' : 'bad']); });
        lines.push([`${c.vinti} ticket vinti, ${c.persi} persi, ${c.vivi} restano vivi`, 'muted']);
        if (c.vivi) lines.push([`i vivi, se vincono anche le altre gambe, incassano ${F.eur(c.potVivi)}`, 'muted']);
        b.addEventListener('pointermove', (ev) => tip.show(ev, lines));
        b.addEventListener('pointerleave', () => tip.hide());
        b.addEventListener('click', () => F.simProva(P, h, a));
      });
    });
    const altri = F.simAttivi(B);
    altri.delete(P);
    if (altri.size) F.el(el, 'p', 'fir-hint', 'Il tabellone tiene fermi gli altri risultati che stai provando: ' + [...altri].map(([p, s]) => `${p} ${s[0]}–${s[1]}`).join(', ') + '.');
  });

  dash.draw('sim-conti', (tb) => {
    const F = window.FIR, B = F.simBase(), ep = dash.data('esposizione_partita');
    tb.replaceChildren();
    if (!B || ep.status !== 'ok' || !ep.data) {
      if (ep.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'Giocate non caricate.'; }
      return;
    }
    const P = F.simSel(B);
    const rows = new Map(ep.data.filter((r) => r.partita === P).map((r) => [r.strategia, r]));
    if (!rows.size) { const td = tb.insertRow().insertCell(); td.colSpan = 6; td.className = 'muted'; td.textContent = 'Nessun conto ha ticket in gioco su questa partita.'; return; }
    const G = F.simGriglia(B, P);
    for (const s of [...F.strategie(), 'Tutti i conti']) {
      const r = rows.get(s);
      if (!r) continue;
      const w = 'chiave=' + encodeURIComponent(r.chiave);
      const tr = tb.insertRow();
      if (s === 'Tutti i conti') tr.className = 'fir-sim-tot';
      F.el(tr, 'td', '', s === 'Tutti i conti' ? 'Tutti i conti' : F.short(s));
      const gi = F.el(tr, 'td');
      r.giocate.split(', ').forEach((g, i) => { if (i) gi.append(' '); F.el(gi, 'span', 'fir-mx-tag', F.simTag(g)).title = F.nomeGiocata(g); });
      const tk = F.el(tr, 'td', 'num');
      F.mark(F.el(tk, 'span', '', String(r.ticket)), 'esposizione_partita', 'ticket', w);
      F.el(tk, 'span', 'muted', ` (${r.singole} sing.)`);
      F.mark(F.el(F.el(tr, 'td', 'num'), 'span', '', F.eur(r.posta)), 'esposizione_partita', 'posta', w);
      const val = (c) => (s === 'Tutti i conti' ? c.tot : c.per.get(s) || 0);
      const sorted = G.cells.slice().sort((x, y) => val(y) - val(x) || x.h + x.a - (y.h + y.a));
      const best = sorted[0], worst = sorted[sorted.length - 1];
      const cell = (c) => {
        const td = F.el(tr, 'td');
        const v = val(c);
        if (!Math.round(v * 100)) { F.el(td, 'span', 'muted', 'nessun ticket deciso'); return; }
        F.el(td, 'span', '', `${c.h}–${c.a} `);
        F.el(td, 'span', v > 0 ? 'ok' : 'bad', F.eurS(v));
      };
      cell(best); cell(worst);
    }
  });

  dash.draw('sim-lista', (el) => {
    const F = window.FIR, B = F.simBase();
    el.replaceChildren();
    if (!B) { el.textContent = '—'; return; }
    const att = F.simAttivi(B);
    if (!att.size) { F.el(el, 'span', 'muted', 'Nessuna prova in corso. Scrivi un risultato in una riga qui sopra e premi «Prova», o tocca una casella del tabellone. Puoi provarne uno per ogni partita; non si salva niente.'); return; }
    F.el(el, 'span', 'muted', 'Prove in corso, non salvate:');
    for (const [p, s] of att) {
      const b = F.el(el, 'button', 'fir-sim-chip', `${p} ${s[0]}–${s[1]} ✕`);
      b.type = 'button';
      b.setAttribute('aria-label', `Togli ${p} ${s[0]}–${s[1]}`);
      b.addEventListener('click', () => { F.sim.delete(p); F.simRidisegna(); });
    }
    const z = F.el(el, 'button', 'fir-sim-chip fir-sim-zero', 'Azzera tutto');
    z.type = 'button';
    z.addEventListener('click', () => { F.sim.clear(); F.simRidisegna(); });
  });

  // ticket che cambiano stato con i risultati provati, rispetto ai risultati del feed e a quelli salvati
  // (anche quelli già decisi da un risultato salvato che la prova sostituisce)
  window.FIR.simCambi = (B) => {
    const F = window.FIR, att = F.simAttivi(B);
    const prima = F.simScenario(B, new Map()), dopo = F.simScenario(B, att);
    return { att, prima, dopo, cambi: B.ticket.filter((t) => prima.stato.get(t.ticket) !== dopo.stato.get(t.ticket)) };
  };

  dash.draw('sim-esito', (tb) => {
    const F = window.FIR, B = F.simBase(), cl = dash.data('conti_live');
    tb.replaceChildren();
    if (!B || cl.status !== 'ok' || !cl.data) {
      if (cl.status === 'error') { const td = tb.insertRow().insertCell(); td.colSpan = 5; td.textContent = 'Conti non caricati.'; }
      return;
    }
    const X = F.simCambi(B), live = new Map(cl.data.map((r) => [r.strategia, r]));
    let tA = 0, tD = 0, tv = 0, tp = 0, to = 0;
    const cnt = (v, p, o) => `${v} vinti · ${p} persi` + (o ? ` · ${o} di nuovo aperti` : '');
    for (const s of F.strategie()) {
      const L = live.get(s);
      if (!L) continue;
      const d = Math.round((X.dopo.patr.get(s) - X.prima.patr.get(s)) * 100) / 100;
      const mine = X.cambi.filter((t) => t.strategia === s);
      const v = mine.filter((t) => X.dopo.stato.get(t.ticket) === 'VINTO').length, p = mine.filter((t) => X.dopo.stato.get(t.ticket) === 'PERSO').length, o = mine.length - v - p;
      tA += L.patrimonio_live; tD += d; tv += v; tp += p; to += o;
      const tr = tb.insertRow();
      F.el(tr, 'td', '', F.short(s));
      F.mark(F.el(F.el(tr, 'td', 'num'), 'span', '', F.eur(L.patrimonio_live)), 'conti_live', 'patrimonio_live', 'strategia=' + encodeURIComponent(s));
      F.el(tr, 'td', 'num', X.att.size ? F.eur(Math.round((L.patrimonio_live + d) * 100) / 100) : '—');
      F.el(tr, 'td', 'num ' + (d > 0 ? 'ok' : d < 0 ? 'bad' : 'muted'), X.att.size ? F.eurS(d) : '—');
      F.el(tr, 'td', mine.length ? '' : 'muted', X.att.size ? (mine.length ? cnt(v, p, o) : 'nessuno') : '—');
    }
    const tr = tb.insertRow();
    tr.className = 'fir-sim-tot';
    F.el(tr, 'td', '', 'Tutti i conti');
    F.el(tr, 'td', 'num', F.eur(Math.round(tA * 100) / 100));
    F.el(tr, 'td', 'num', X.att.size ? F.eur(Math.round((tA + tD) * 100) / 100) : '—');
    F.el(tr, 'td', 'num ' + (tD > 0 ? 'ok' : tD < 0 ? 'bad' : 'muted'), X.att.size ? F.eurS(Math.round(tD * 100) / 100) : '—');
    F.el(tr, 'td', '', X.att.size ? cnt(tv, tp, to) : '—');
  });

  dash.draw('sim-ticket', (el) => {
    const F = window.FIR, B = F.simBase();
    el.replaceChildren();
    if (!B) return;
    const X = F.simCambi(B);
    if (!X.cambi.length) return;
    const det = F.el(el, 'details');
    F.el(det, 'summary', '', `I ${X.cambi.length} ticket che cambiano con i risultati provati`);
    const legs = B.legs;
    for (const s of F.strategie()) {
      const mine = X.cambi.filter((t) => t.strategia === s);
      if (!mine.length) continue;
      F.el(det, 'div', 'fir-sim-s', F.short(s));
      const ul = F.el(det, 'ul', 'fir-legs');
      mine.forEach((t) => {
        const sd = X.dopo.stato.get(t.ticket), won = sd === 'VINTO', lost = sd === 'PERSO';
        const li = F.el(ul, 'li');
        F.el(li, 'i', 'fir-dot ' + (won ? 'ok' : lost ? 'bad' : ''));
        F.el(li, 'span', '', `${t.gambe === 1 ? 'singola' : t.gambe + ' gambe'}, ${F.eur(t.posta)} @${t.quota.toLocaleString('it-IT')} → `);
        F.el(li, 'span', won ? 'ok' : lost ? 'bad' : 'muted', won ? F.eurS(Math.round((t.vincita_potenziale - t.posta) * 100) / 100) : lost ? F.eurS(-t.posta) : 'di nuovo aperto');
        const gs = (legs.get(t.ticket) || []).map((l) => {
          const sc = X.att.get(l.partita);
          const st = sc ? (F.esitoGamba(l.giocata, sc[0], sc[1]) ? 'sì' : 'no') : ({ VINTA: 'sì', PERSA: 'no' }[B.legSt.get(l.ticket + '#' + l.gamba) || l.stato] || 'da giocare');
          return `${l.partita} ${F.simTag(l.giocata)} (${st}${sc ? ', provato' : ''})`;
        });
        F.el(li, 'span', 'muted', ' · ' + gs.join(' + '));
      });
    }
  });

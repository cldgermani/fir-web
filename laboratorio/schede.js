  // ── il tabellone dei conti e le schede della pagina (15/12/2026, richiesta dell'utente) ──
  // In cima, sempre visibile: per ogni conto il netto della giornata scelta (sopra) e il totale da inizio laboratorio
  // fino a quella giornata compresa (sotto), dal calcolo per_giornata di base.js (nessun calcolo nuovo dei conti).
  // Sotto, cinque schede: si vede una sola scheda, le sezioni delle altre sono hidden (i loro dati si caricano quando
  // si aprono). Il link copiato riapre la scheda (#giornata, #conti, #ticket, #gioco, #strada); un # che nomina una
  // parte della pagina apre la sua scheda. In stampa escono tutte, ognuna da una pagina nuova.

  window.FIR.tcMd = null;

  window.FIR.tcMds = () => {
    const p = dash.data('per_giornata');
    return p.status === 'ok' && p.data ? [...new Set(p.data.map((r) => r.giornata))].sort((a, b) => a - b) : [];
  };
  window.FIR.tcSel = () => {
    const F = window.FIR, mds = F.tcMds();
    if (F.tcMd == null || !mds.includes(F.tcMd)) F.tcMd = mds.length ? mds[mds.length - 1] : null;
    return F.tcMd;
  };
  window.FIR.tcRidisegna = () => ['tc-giornata', 'tc-md', 'tc-stato', 'tc-righe', 'tc-g17-md', 'tc-g17-tot', 'tc-g11-md', 'tc-g11-tot', 'tc-chiusura'].forEach((n) => dash.draw(n));

  dash.draw('tc-giornata', (sel) => {
    const F = window.FIR, mds = F.tcMds(), md = F.tcSel();
    sel.replaceChildren(...mds.slice().reverse().map((m) => new Option('Giornata ' + m, String(m))));
    sel.value = md == null ? '' : String(md);
    sel.onchange = () => { F.tcMd = Number(sel.value); F.tcRidisegna(); };
  });

  dash.draw('tc-md', (el) => { const md = window.FIR.tcSel(); el.textContent = md == null ? '—' : 'MD' + md; });

  // provvisorio finché una partita della giornata non ha il risultato del feed o uno salvato e verificato da Claude
  dash.draw('tc-stato', (el) => {
    const F = window.FIR, p = dash.data('partite'), md = F.tcSel();
    if (p.status !== 'ok' || !p.data || md == null) { el.textContent = '—'; return; }
    const ps = p.data.filter((r) => r.giornata === md), man = F.manual();
    if (!ps.length) { el.textContent = 'giornata regolata in FIR'; return; }
    let senza = 0, daVer = 0;
    for (const r of ps) {
      if (r.stato === 'FINITA') continue;
      const m = man.get(r.partita);
      if (!m) senza++; else if (!m.verificato) daVer++;
    }
    if (!senza && !daVer) { el.textContent = 'tutti i risultati sono del feed o verificati da Claude'; return; }
    const parti = [];
    if (senza) parti.push(`${senza} ${senza === 1 ? 'partita' : 'partite'} senza risultato`);
    if (daVer) parti.push(`${daVer} ${daVer === 1 ? 'risultato salvato' : 'risultati salvati'} da verificare`);
    el.textContent = 'provvisorio, ' + parti.join(' e ');
  });

  dash.draw('tc-righe', (el) => {
    const F = window.FIR, p = dash.data('per_giornata');
    if (p.status === 'loading') return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (p.status !== 'ok' || !p.data || !p.data.length) { el.textContent = p.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const md = F.tcSel();
    const qui = new Map(p.data.filter((r) => r.giornata === md).map((r) => [r.strategia, r]));
    const tutte = [...new Set(p.data.map((r) => r.strategia))];
    const ord = tutte.slice().sort((a, b) => ((qui.get(b) || { netto_cum: -Infinity }).netto_cum - (qui.get(a) || { netto_cum: -Infinity }).netto_cum) || a.localeCompare(b));
    const rows = [...qui.values()];
    const totG = Math.round(d3.sum(rows, (r) => r.netto) * 100) / 100, totT = Math.round(d3.sum(rows, (r) => r.netto_cum) * 100) / 100;
    const mxG = d3.max(rows, (r) => Math.abs(r.netto)) || 1, mxT = d3.max(rows, (r) => Math.abs(r.netto_cum)) || 1;
    const barra = (box, v, mx, kind, src, field, where, etich) => {
      const l = F.el(box, 'div', 'fir-tc-l ' + kind);
      F.el(l, 'span', 'fir-tc-k', etich);
      const tr = F.el(l, 'div', 'fir-div');
      if (v) { const half = Math.min(50, Math.abs(v) / mx * 50); const i = F.el(tr, 'i', v > 0 ? 'ok' : 'bad'); i.style.width = Math.max(1, half) + '%'; i.style.left = v > 0 ? '50%' : (50 - half) + '%'; }
      const t = F.el(l, 'span', 'num ' + (v > 0 ? 'ok' : v < 0 ? 'bad' : 'muted'), F.eurS(v));
      if (src) F.mark(t, src, field, where);
    };
    ord.forEach((s) => {
      const r = qui.get(s);
      const row = F.el(el, 'div', 'fir-tc-row');
      const nm = F.el(row, 'div', 'fir-tc-n');
      F.el(nm, 'b', '', F.short(s));
      const b = F.el(row, 'div', 'fir-tc-b');
      if (!r) { F.el(b, 'span', 'muted', `non giocava ancora nella MD${md}`); return; }
      const w = 'chiave=' + encodeURIComponent(r.chiave);
      barra(b, r.netto, mxG, 'g', 'per_giornata', 'netto', w, 'MD' + md);
      barra(b, r.netto_cum, mxT, 't', 'per_giornata', 'netto_cum', w, 'totale');
      if (r.aperti) F.el(nm, 'span', 'muted', `${r.aperti} aperti`);
    });
    const row = F.el(el, 'div', 'fir-tc-row fir-tc-tot');
    const nm = F.el(row, 'div', 'fir-tc-n');
    F.el(nm, 'b', '', 'Tutti i conti');
    const b = F.el(row, 'div', 'fir-tc-b');
    const mx = Math.max(Math.abs(totG), Math.abs(totT)) || 1;
    barra(b, totG, mx, 'g', null, null, null, 'MD' + md);
    barra(b, totT, mx, 't', null, null, null, 'totale');
  });

  // LEADER − SINGLE (quanto vale scegliere il modello, G17) e BEST − SINGLE (quanto vale scegliere il bookmaker, G11):
  // nella giornata scelta e in totale sulle giornate in cui giocavano tutti e due, fino a quella compresa
  window.FIR.tcDiff = (a, b) => {
    const F = window.FIR, p = dash.data('per_giornata'), md = F.tcSel();
    if (p.status !== 'ok' || !p.data || md == null) return null;
    const by = d3.group(p.data, (r) => r.giornata);
    let tot = null, gio = null;
    for (const [m, rows] of by) {
      if (m > md) continue;
      const A = rows.find((r) => r.strategia === a), B = rows.find((r) => r.strategia === b);
      if (!A || !B) continue;
      const d = A.netto - B.netto;
      tot = (tot || 0) + d;
      if (m === md) gio = d;
    }
    const r2 = (v) => (v == null ? null : Math.round(v * 100) / 100);
    return { gio: r2(gio), tot: r2(tot) };
  };
  const tcScrivi = (el, v) => { el.className = v == null ? 'muted' : v > 0 ? 'ok' : v < 0 ? 'bad' : ''; el.textContent = v == null ? 'non giocavano ancora' : window.FIR.eurS(v); };
  dash.draw('tc-g17-md', (el) => { const d = window.FIR.tcDiff('PORT-LEADER', 'PORT-SINGLE'); tcScrivi(el, d && d.gio); });
  dash.draw('tc-g17-tot', (el) => { const d = window.FIR.tcDiff('PORT-LEADER', 'PORT-SINGLE'); tcScrivi(el, d && d.tot); });
  dash.draw('tc-g11-md', (el) => { const d = window.FIR.tcDiff('PORT-BEST', 'PORT-SINGLE'); tcScrivi(el, d && d.gio); });
  dash.draw('tc-g11-tot', (el) => { const d = window.FIR.tcDiff('PORT-BEST', 'PORT-SINGLE'); tcScrivi(el, d && d.tot); });

  // Posto per la chiusura (CLV), da preparare: quando ci sarà il dataset con la probabilità alla chiusura di ogni
  // gamba (righe {ticket, gamba, p_chiusura}), scrivere qui il suo id, per esempio 'chiusura'. Finché è null la pagina
  // non lo legge e non mostra niente. CLV di una gamba = quota presa × p_chiusura − 1; per conto, la media sulle
  // gambe della giornata scelta che hanno la chiusura.
  window.FIR.CHIUSURA = null;
  window.FIR.tcClv = () => {
    const F = window.FIR;
    if (!F.CHIUSURA) return null;
    const ch = dash.data(F.CHIUSURA), g = dash.data('gambe'), md = F.tcSel();
    if (ch.status !== 'ok' || g.status !== 'ok' || !ch.data || !g.data) return null;
    const pc = new Map(ch.data.filter((r) => r.p_chiusura != null).map((r) => [r.ticket + '#' + r.gamba, Number(r.p_chiusura)]));
    const acc = new Map();
    for (const l of g.data) {
      if (l.giornata !== md) continue;
      const p = pc.get(l.ticket + '#' + l.gamba);
      if (p == null) continue;
      const o = acc.get(l.strategia) || { n: 0, s: 0 };
      o.n++; o.s += l.quota * p - 1;
      acc.set(l.strategia, o);
    }
    return new Map([...acc].map(([s, o]) => [s, { gambe: o.n, clv: o.s / o.n }]));
  };
  dash.draw('tc-chiusura', (el) => {
    const F = window.FIR, C = F.tcClv();
    el.replaceChildren();
    if (!C || !C.size) return;
    F.el(el, 'span', '', `CLV medio per gamba nella MD${F.tcSel()} (quota presa × probabilità alla chiusura − 1): `);
    F.strategie().filter((s) => C.has(s)).forEach((s, i) => {
      const c = C.get(s);
      if (i) F.el(el, 'span', 'muted', ' · ');
      F.el(el, 'span', '', F.short(s) + ' ');
      F.el(el, 'b', c.clv > 0 ? 'ok' : c.clv < 0 ? 'bad' : '', F.pct(c.clv));
      F.el(el, 'span', 'muted', ` (${c.gambe})`);
    });
  });

  // ── le schede ──
  window.FIR.SCHEDE = ['giornata', 'conti', 'ticket', 'gioco', 'strada'];
  window.FIR.schedaAperta = 'giornata';
  window.FIR.scheda = (k, link) => {
    const F = window.FIR;
    if (!F.SCHEDE.includes(k)) k = F.SCHEDE[0];
    F.schedaAperta = k;
    document.querySelectorAll('section[data-scheda]').forEach((s) => { s.hidden = s.dataset.scheda !== k; });
    document.querySelectorAll('[role="tab"][data-tab]').forEach((b) => {
      const on = b.dataset.tab === k;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if (link && typeof dash.setLink === 'function') dash.setLink(k);
  };
  window.FIR.schedaDi = (h) => {
    const F = window.FIR;
    if (!h) return null;
    if (F.SCHEDE.includes(h)) return h;
    const el = document.getElementById(h);
    const s = el && el.closest('section[data-scheda]');
    return s ? s.dataset.scheda : null;
  };
  {
    const F = window.FIR;
    const dalHash = () => { try { return F.schedaDi(decodeURIComponent((window.FIR_LINK ? window.FIR_LINK.scheda() : (location.hash || '').slice(1)))); } catch { return null; } };
    F.scheda(dalHash() || F.SCHEDE[0], false);
    window.addEventListener('hashchange', () => { const k = dalHash(); if (k && k !== F.schedaAperta) F.scheda(k, false); });
    const tabs = () => [...document.querySelectorAll('[role="tab"][data-tab]')];
    tabs().forEach((b) => {
      b.addEventListener('click', () => {
        F.scheda(b.dataset.tab, true);
        const nav = b.closest('[role="tablist"]');
        if (nav && nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: 'start' });
      });
      b.addEventListener('keydown', (ev) => {
        const all = tabs(), i = all.indexOf(b);
        const j = ev.key === 'ArrowRight' ? (i + 1) % all.length : ev.key === 'ArrowLeft' ? (i - 1 + all.length) % all.length : ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : null;
        if (j == null) return;
        ev.preventDefault();
        F.scheda(all[j].dataset.tab, true);
        all[j].focus();
      });
    });
    // stampa: tutte le schede, ognuna da una pagina nuova (vedi @media print); dopo si torna alla scheda aperta
    window.addEventListener('beforeprint', () => document.querySelectorAll('section[data-scheda]').forEach((s) => { s.hidden = false; }));
    window.addEventListener('afterprint', () => F.scheda(F.schedaAperta, false));
  }

  // ── sito, 19/12/2026 (richiesta dell'utente, proposta 1): il tabellone dei conti con tutte le giornate, senza menu ──
  // Una casella per giornata col netto colorato, il totale, la linea dell'andamento e il posto. Oltre 10 giornate,
  // le prime finiscono in una colonna sola («MDa–b») e le ultime 10 restano una per una.
  dash.draw('tc-tabella', (el) => {
    const F = window.FIR, pg = dash.data('per_giornata');
    if (pg.status === 'loading' || (pg.status === 'ok' && !pg.data)) return;
    el.classList.remove('dash-skeleton');
    el.replaceChildren();
    if (pg.status !== 'ok' || !pg.data.length) { el.textContent = pg.status === 'error' ? 'Conti non caricati.' : '—'; return; }
    const START = 10000, MAXCOL = 10;
    const cls = (v) => (Math.round(v * 100) > 0 ? 'ok' : Math.round(v * 100) < 0 ? 'bad' : 'muted');
    const mds = [...new Set(pg.data.map((r) => r.giornata))].sort((a, b) => a - b), ora = mds[mds.length - 1];
    const vecchie = mds.length > MAXCOL ? mds.slice(0, mds.length - MAXCOL) : [], recenti = mds.slice(vecchie.length);
    const colonne = (vecchie.length ? [{ k: 'v', et: `MD${vecchie[0]}–${vecchie[vecchie.length - 1]}`, mds: vecchie }] : []).concat(recenti.map((m) => ({ k: m, et: 'MD' + m, mds: [m] })));
    const strat = [...new Set(pg.data.map((r) => r.strategia))];
    const riga = (rr) => {
      const per = colonne.map((c) => { const x = rr.filter((r) => c.mds.includes(r.giornata)); return x.length ? { netto: d3.sum(x, (r) => r.netto), aperti: d3.sum(x.filter((r) => r.giornata === ora), (r) => r.aperti) } : null; });
      return per;
    };
    const rows = strat.map((s) => {
      const rr = pg.data.filter((r) => r.strategia === s).sort((a, b) => a.giornata - b.giornata), last = rr[rr.length - 1];
      return { s, per: riga(rr), tot: last.netto_cum, pos: last.pos, v: last.var, nuovo: last.nuovo, serie: [{ md: 0, v: 0 }].concat(rr.map((r) => ({ md: r.giornata, v: r.netto_cum }))), last };
    }).sort((a, b) => b.tot - a.tot || a.s.localeCompare(b.s));
    // 20/12: le prove («Prova», non salvate) spostano la giornata in corso e il totale, segnate a parte
    const PB = F.simBase ? F.simBase() : null, PA = PB && F.simAttivi ? F.simAttivi(PB) : new Map();
    const prova = new Map();
    if (PA.size) {
      const con = F.simScenario(PB, PA), senza = F.simScenario(PB, new Map());
      for (const [k, v] of con.patr) { const d = Math.round((v - (senza.patr.get(k) || 0)) * 100) / 100; if (Math.abs(d) >= 0.5) prova.set(k, d); }
      const iO = colonne.findIndex((c) => c.k === ora);
      rows.forEach((r) => { const d = prova.get(r.s); if (!d) return; r.prova = d; r.tot += d; if (iO >= 0 && r.per[iO]) r.per[iO] = { ...r.per[iO], netto: r.per[iO].netto + d, prova: d }; });
    }
    const tutti = { s: 'Tutti i conti', per: riga(pg.data), tot: d3.sum(rows, (r) => r.tot) };
    if (prova.size) { const d = d3.sum([...prova.values()]), iO = colonne.findIndex((c) => c.k === ora); tutti.prova = d; if (iO >= 0 && tutti.per[iO]) tutti.per[iO] = { ...tutti.per[iO], netto: tutti.per[iO].netto + d, prova: d }; }
    // 20/12 sera: per conto e giornata: ticket, vinti, persi, aperti, giocato, vincita se vincessero tutti,
    // scoperto (poste aperte) e vincita possibile degli aperti, prove comprese. La cornice della barra è fissa:
    // da «tutto perso» (−giocato) a «tutto vinto» (vincite potenziali − giocato); dentro, la forbice e il pallino.
    const quadro = new Map();
    const nuovoQ = () => ({ n: 0, v: 0, p: 0, a: 0, gioc: 0, pot: 0, scop: 0, potA: 0 });
    const somma = (o, t, st) => { o.n++; o.gioc += t.posta; o.pot += t.vincita_potenziale; if (st === 'VINTO') o.v++; else if (st === 'PERSO') o.p++; else { o.a++; o.scop += t.posta; o.potA += t.vincita_potenziale; } };
    if (PB) {
      const sc = F.simScenario(PB, PA);
      for (const t of PB.ticket) {
        const st = sc.stato.get(t.ticket);
        for (const k of [t.strategia + '|' + t.giornata, 'Tutti i conti|' + t.giornata, t.strategia + '|*', 'Tutti i conti|*']) {
          if (!quadro.has(k)) quadro.set(k, nuovoQ());
          somma(quadro.get(k), t, st);
        }
      }
    }
    const q = (s, mdsC) => { const o = nuovoQ(); let c = 0; for (const m of mdsC) { const x = quadro.get(s + '|' + m); if (x) { c++; for (const k in o) o[k] += x[k]; } } return c ? o : null; };
    const oggi = new Map([...rows, { s: 'Tutti i conti' }].map((r) => [r.s, q(r.s, [ora])]).filter(([, v]) => v));
    tutti.serie = [{ md: 0, v: 0 }].concat(mds.map((m) => ({ md: m, v: d3.sum(rows, (r) => { const p = r.serie.filter((x) => x.md <= m).pop(); return p ? p.v : 0; }) })));
    const mx = d3.max(rows.flatMap((r) => r.per.filter(Boolean).map((p) => Math.abs(p.netto)))) || 1;
    const mxT = d3.max(tutti.per.filter(Boolean), (p) => Math.abs(p.netto)) || 1;
    const fondo = (v, m) => (Math.round(v) ? `color-mix(in srgb, var(${v > 0 ? '--color-ok' : '--color-bad'}) ${Math.min(48, Math.round(8 + 40 * Math.abs(v) / m))}%, var(--color-panel))` : 'var(--color-panel)');
    if (PA.size) {
      const av = F.el(el, 'p', 'fir-tcx-avviso');
      F.el(av, 'b', '', 'Con le tue prove, non salvate: ');
      av.append([...PA].map(([k, v]) => `${k} ${v[0]}–${v[1]}`).join(', ') + '. ');
      F.el(av, 'span', 'fir-tcx-avviso-lungo', 'Le caselle col bordo tratteggiato le contano; posto e andamento restano quelli dei risultati salvati. ');
      const tg = F.el(av, 'button', 'fir-pg-piccolo', 'Togli le prove');
      tg.type = 'button';
      tg.addEventListener('click', () => { F.sim.clear(); if (F.pgBozza) F.pgBozza.clear(); F.simRidisegna(); });
    }
    const barra = (box, g, netto, w, etichetta) => {
      const h3 = 22, min = -g.gioc, max = g.pot - g.gioc, lo = netto - g.scop, hi = netto - g.scop + g.potA;
      const x = d3.scaleLinear().domain([Math.min(min, lo, netto, 0), Math.max(max, hi, netto, 0)]).range([4, w - 4]).clamp(true);
      const sv = d3.select(box).append('svg').attr('class', 'fir-tcx-barra').attr('width', w).attr('height', h3).attr('role', 'img')
        .attr('aria-label', `${etichetta}: da ${F.eurS0(min)} se tutto perso a ${F.eurS0(max)} se tutto vinto` + (g.a ? `; ora fra ${F.eurS0(lo)} e ${F.eurS0(hi)}` : '') + `, netto ${F.eurS0(netto)}`);
      sv.append('rect').attr('x', x(min)).attr('width', Math.max(1, x(max) - x(min))).attr('y', 9).attr('height', 4).attr('rx', 2).attr('class', 'fir-tcx-cornice');
      sv.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', 3).attr('y2', h3 - 3).attr('class', 'fir-tcx-zero');
      if (g.a) {
        if (lo < 0) sv.append('rect').attr('x', x(lo)).attr('width', Math.max(1, x(Math.min(hi, 0)) - x(lo))).attr('y', 7).attr('height', 8).attr('rx', 2).attr('class', 'fir-tcx-fr bad');
        if (hi > 0) sv.append('rect').attr('x', x(Math.max(lo, 0))).attr('width', Math.max(1, x(hi) - x(Math.max(lo, 0)))).attr('y', 7).attr('height', 8).attr('rx', 2).attr('class', 'fir-tcx-fr ok');
      }
      sv.append('circle').attr('cx', x(netto)).attr('cy', 11).attr('r', 4.5).attr('class', 'fir-tcx-pt ' + cls(netto));
      return sv;
    };
    const wrap = F.el(el, 'div', 'fir-wrap');
    const tb = F.el(wrap, 'table', 'fir-tcx');
    const h = tb.createTHead().insertRow();
    F.el(h, 'th', '', 'Conto');
    colonne.forEach((c) => { const th = F.el(h, 'th', 'num' + (c.k === ora ? '' : ' fir-tcx-vecchia'), c.et); if (c.k === ora) F.el(th, 'span', 'fir-md-tag', 'in corso'); });
    F.el(h, 'th', 'fir-tcx-fork', `MD${ora}: dove può finire`);
    F.el(h, 'th', 'num', 'Totale');
    F.el(h, 'th', 'fir-tcx-sp', 'Andamento');
    F.el(h, 'th', '', 'Posto');
    const body = tb.createTBody();
    const tip = F.tip(el);
    rows.concat([tutti]).forEach((r) => {
      const tutto = r === tutti, tr = body.insertRow();
      if (tutto) tr.className = 'fir-tcx-tot';
      const c0 = F.el(tr, 'td', 'fir-tcx-n'); F.el(c0, 'b', '', tutto ? r.s : F.short(r.s));
      r.per.forEach((p, i) => {
        const td = F.el(tr, 'td', 'num fir-tcx-c' + (colonne[i].k === ora ? '' : ' fir-tcx-vecchia'));
        if (!p) { F.el(td, 'span', 'muted', '—'); return; }
        td.style.background = fondo(p.netto, tutto ? mxT : mx);
        F.el(td, 'b', cls(p.netto), Math.round(p.netto) ? F.eurS0(p.netto) : '0 €');
        if (colonne[i].k === ora) F.el(td, 'span', 'fir-tcx-sub', p.prova ? `prova ${F.eurS0(p.prova)}` : `${p.aperti} aperti`);
        else { const gq = q(r.s, colonne[i].mds); if (gq) { const cc = F.el(td, 'span', 'fir-tcx-sub fir-tcx-conta'); const vp = (t2, st) => { const a = F.el(cc, 'button', 'fir-tcx-vai', t2); a.type = 'button'; a.title = 'Vedi i ticket'; a.addEventListener('click', (ev) => { ev.stopPropagation(); F.vaiTicket(tutto ? '' : r.s, colonne[i].mds.length === 1 ? colonne[i].k : '', st); }); }; vp(`${gq.n} tk`, ''); cc.append(' · '); vp(`${gq.v} V`, 'VINTO'); cc.append(' · '); vp(`${gq.p} P`, 'PERSO'); if (gq.a) { cc.append(' · '); vp(`${gq.a} A`, 'APERTO'); } barra(td, gq, p.netto, 104, colonne[i].et); } }
        if (p.prova) td.classList.add('fir-tcx-prova');
        td.addEventListener('pointermove', (ev) => tip.show(ev, [[`${tutto ? r.s : F.short(r.s)} · ${colonne[i].et}`], [`Netto ${F.eurS(p.netto)}`, cls(p.netto)], colonne[i].k === ora ? [`${p.aperti} ticket ancora aperti`, 'muted'] : ['incassato meno le poste dei ticket decisi', 'muted']]));
        td.addEventListener('pointerleave', () => tip.hide());
      });
      const iO2 = colonne.findIndex((c) => c.k === ora), g2 = oggi.get(r.s), n2 = iO2 >= 0 && r.per[iO2] ? r.per[iO2].netto : 0;
      {
        const c3 = F.el(tr, 'td', 'fir-tcx-fork');
        if (g2) {
          const lo = n2 - g2.scop, hi = n2 - g2.scop + g2.potA;
          barra(c3, g2, n2, 190, `MD${ora}`);
          const ai = F.el(c3, 'span', 'fir-tcx-sub fir-tcx-forbici');
          if (g2.a) { F.el(ai, 'span', 'fir-tcx-lungo', 'se gli aperti: '); ai.append('tutti persi '); F.el(ai, 'span', cls(lo), F.eurS0(lo)); ai.append(' · tutti vinti '); F.el(ai, 'span', cls(hi), F.eurS0(hi)); } else ai.textContent = 'giornata chiusa';
          const cr = F.el(c3, 'span', 'fir-tcx-sub fir-tcx-cr'); cr.textContent = `a inizio giornata: da ${F.eurS0(-g2.gioc)} a ${F.eurS0(g2.pot - g2.gioc)}`;
          // vinti, persi, aperti e scoperto: ognuno porta ai ticket del conto in questa giornata
          const nn = F.el(c3, 'span', 'fir-tcx-sub fir-tcx-conta');
          const vai = (testo, stato, c) => { const a = F.el(nn, 'button', 'fir-tcx-vai' + (c ? ' ' + c : ''), testo); a.type = 'button'; a.title = 'Vedi i ticket'; a.addEventListener('click', () => F.vaiTicket(tutto ? '' : r.s, ora, stato)); return a; };
          vai(`${g2.v} ${g2.v === 1 ? 'vinto' : 'vinti'}`, 'VINTO'); nn.append(' · ');
          vai(`${g2.p} ${g2.p === 1 ? 'perso' : 'persi'}`, 'PERSO'); nn.append(' · ');
          vai(`${g2.a} ${g2.a === 1 ? 'aperto' : 'aperti'}`, 'APERTO');
          if (g2.a) { nn.append(' · '); vai(`${F.eur0(g2.scop)} scoperti`, 'APERTO', 'fir-tcx-scop'); }
        }
      }
      const ct = F.el(tr, 'td', 'num fir-tcx-t');
      F.el(ct, 'b', cls(r.tot), F.eurS0(r.tot));
      if (r.prova) ct.classList.add('fir-tcx-prova');
      F.el(ct, 'span', 'fir-tcx-sub', `(${F.eur0(tutto ? START * rows.length + r.tot : START + r.tot)})`);
      { const gq = quadro.get(r.s + '|*'); if (gq) { const cc = F.el(ct, 'span', 'fir-tcx-sub fir-tcx-conta'); const vp = (t2, st) => { const a = F.el(cc, 'button', 'fir-tcx-vai', t2); a.type = 'button'; a.title = 'Vedi i ticket'; a.addEventListener('click', () => F.vaiTicket(tutto ? '' : r.s, '', st)); }; vp(`${gq.n} tk`, ''); cc.append(' · '); vp(`${gq.v} V`, 'VINTO'); cc.append(' · '); vp(`${gq.p} P`, 'PERSO'); if (gq.a) { cc.append(' · '); vp(`${gq.a} A`, 'APERTO'); } barra(ct, gq, r.tot, 116, 'Totale'); } }
      const cs = F.el(tr, 'td', 'fir-tcx-sp');
      const w = 130, hh = 32, x = d3.scalePoint().domain(r.serie.map((p) => p.md)).range([3, w - 3]);
      const y = d3.scaleLinear().domain(d3.extent(r.serie.map((p) => p.v).concat(0))).range([hh - 3, 3]);
      const s = d3.select(cs).append('svg').attr('width', w).attr('height', hh).attr('role', 'img').attr('aria-label', 'Andamento: ' + r.serie.slice(1).map((p) => `MD${p.md} ${F.eurS0(p.v)}`).join(', '));
      s.append('line').attr('x1', 0).attr('x2', w).attr('y1', y(0)).attr('y2', y(0)).attr('class', 'fir-tcx-zero');
      s.append('path').datum(r.serie).attr('d', d3.line().x((p) => x(p.md)).y((p) => y(p.v))).attr('class', 'fir-tcx-linea ' + cls(r.tot));
      const lp = r.serie[r.serie.length - 1];
      s.append('circle').attr('cx', x(lp.md)).attr('cy', y(lp.v)).attr('r', 3).attr('class', 'fir-tcx-pt ' + cls(r.tot));
      const cp = F.el(tr, 'td', 'fir-tcx-pos');
      if (!tutto) { F.el(cp, 'span', '', r.pos + '° '); cp.append(F.freccia(r.last)); }
    });
    if (vecchie.length) F.el(el, 'p', 'fir-hint', `Le giornate ${colonne[0].et} sono insieme nella prima colonna; le ultime ${MAXCOL} una per una.`);
  });
  // sul sito i risultati inseriti sono presi per buoni: si contano, senza «da verificare»
  dash.draw('tc-stato', (el) => {
    const F = window.FIR, p = dash.data('partite'), md = F.tcSel();
    if (p.status !== 'ok' || !p.data || md == null) { el.textContent = '—'; return; }
    const ps = p.data.filter((r) => r.giornata === md), man = F.manual();
    if (!ps.length) { el.textContent = 'giornata regolata'; return; }
    let senza = 0, tuoi = 0;
    for (const r of ps) { if (r.stato === 'FINITA') continue; if (man.get(r.partita)) tuoi++; else senza++; }
    const parti = [];
    if (senza) parti.push(`${senza} ${senza === 1 ? 'partita' : 'partite'} ancora senza risultato`);
    if (tuoi) parti.push(`${tuoi} ${tuoi === 1 ? 'risultato inserito' : 'risultati inseriti'} da te`);
    el.textContent = parti.length ? parti.join(', ') : 'tutti i risultati sono ufficiali';
  });

// 20/12: «Tienilo in vista»: il tabellone dei conti resta fisso in alto mentre si scorre (scelta ricordata in questo browser)
(function () {
  const K = 'fir:tc-fisso';
  const box = () => document.getElementById('tc-fissa');
  const metti = (on) => {
    const b = box(); if (!b) return;
    const barra = document.querySelector('.sito-barra');
    document.documentElement.style.setProperty('--fir-barra-h', (barra ? Math.round(barra.getBoundingClientRect().height) : 52) + 'px');
    b.classList.toggle('fissa', on);
    const pin = document.getElementById('tc-pin');
    if (pin) { pin.setAttribute('aria-pressed', on ? 'true' : 'false'); pin.textContent = on ? 'In vista: sgancia' : 'Tienilo in vista mentre scorri'; }
    const seg = document.getElementById('tc-segnaposto'); if (seg) seg.hidden = !on;
    try { localStorage.setItem(K, on ? '1' : '0'); } catch (e) { /* niente */ }
  };
  const avvia = () => {
    const pin = document.getElementById('tc-pin');
    if (!pin) return;
    pin.addEventListener('click', () => metti(!box().classList.contains('fissa')));
    ['tc-sgancia', 'tc-sgancia2'].forEach((id) => { const x = document.getElementById(id); if (x) x.addEventListener('click', () => metti(false)); });
    let on = false; try { on = localStorage.getItem(K) === '1'; } catch (e) { /* niente */ }
    if (on) metti(true);
    window.addEventListener('resize', () => { if (box().classList.contains('fissa')) metti(true); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();

// 20/12: Laboratorio dal telefono (Claudio ha scelto la 3). Sezioni lunghe chiuse e i conti
// in una barra in basso: un tocco apre il tabellone fissato in alto.
(function () {
  const tel = () => window.matchMedia('(max-width: 599px)').matches;
  const avvia = () => {
    document.documentElement.dataset.tel = '3';
    if (tel()) document.querySelectorAll('details.fir-mob').forEach((d) => { d.open = false; });
    else {
      // sul PC la pagina resta com'era: le sezioni tornano fuori dalle tendine del telefono
      document.querySelectorAll('details.fir-mob').forEach((d) => {
        d.querySelector(':scope > summary').remove();
        if (d.id) { const div = document.createElement('div'); div.id = d.id; div.append(...d.childNodes); d.replaceWith(div); } else d.replaceWith(...d.childNodes);
      });
    }
    if (tel()) {
      const bar = document.createElement('button');
      bar.type = 'button'; bar.className = 'fir-tc-barra'; bar.id = 'tc-barra';
      document.body.appendChild(bar);
      const leggi = () => {
        const righe = [...document.querySelectorAll('#tabellone-righe tbody tr')];
        if (!righe.length) return;
        const cella = (tr) => { const c = tr.querySelector('td.fir-tcx-c:not(.fir-tcx-vecchia)') || [...tr.querySelectorAll('td.fir-tcx-c')].pop(); return c ? c.querySelector('b').textContent : '—'; };
        const tot = righe.find((tr) => tr.classList.contains('fir-tcx-tot'));
        const conti = righe.filter((tr) => !tr.classList.contains('fir-tcx-tot')).map((tr) => ({ n: tr.querySelector('.fir-tcx-n b').textContent, v: cella(tr) }));
        const num = (t) => Number(t.replace(/[^0-9,−-]/g, '').replace('−', '-').replace(',', '.')) || 0;
        conti.sort((a, b) => num(b.v) - num(a.v));
        const prova = !!document.querySelector('#tabellone-righe .fir-tcx-prova');
        bar.innerHTML = `<span><b>Oggi tutti i conti ${tot ? cella(tot) : '—'}</b>${prova ? ' <i>con la prova</i>' : ''}</span><span class="muted">meglio ${conti[0].n} ${conti[0].v} · peggio ${conti[conti.length - 1].n} ${conti[conti.length - 1].v}</span><span class="fir-tc-barra-apri">Tabellone ›</span>`;
      };
      new MutationObserver(leggi).observe(document.getElementById('tabellone-righe'), { childList: true, subtree: true });
      leggi();
      bar.addEventListener('click', () => { const pin = document.getElementById('tc-pin'); if (pin) pin.click(); });
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', avvia); else avvia();
})();

// 20/12 sera: dal tabellone ai ticket di un conto in una giornata, già filtrati per stato (risultati salvati, non le prove)
window.FIR.vaiTicket = (strategia, md, stato) => {
  const F = window.FIR;
  F.mdT = md === '' || md == null ? '' : String(md); F.strategia = strategia || ''; F.stato = stato || ''; F.ticketScelto = '';
  document.querySelectorAll('#filtro-stato').forEach((s) => { s.value = F.stato; });
  // anche la matrice delle partite e «Per tipo di giocata» passano alla stessa giornata (o a tutte, dal totale)
  F.mxMd = F.mdT; F.cella = null; F.supGiornata = F.mdT || 'tutte'; F.supSel = null;
  F.scheda('ticket', true);
  ['filtro-giornata', 'filtro-strategia', 'ticket', 'conteggio', 'muro', 'muro-dettaglio', 'mx-giornata', 'matrice-testa', 'matrice', 'matrice-dettaglio', 'sup-giornata', 'sup-testa', 'sup-matrice', 'sup-dettaglio'].forEach((n) => dash.draw(n));
  const g = document.getElementById('giocate');
  // la scheda Ticket finisce di disegnarsi dopo: si riallinea per un attimo finché l'elenco resta fermo
  if (g) { let n = 0; const vai = () => { const fisso = document.querySelector('.fir-tc-fissa.fissa'); const su = fisso ? fisso.getBoundingClientRect().bottom + 8 : 70; const d = g.getBoundingClientRect().top - su; if (Math.abs(d) > 4) window.scrollTo(0, window.scrollY + d); if (++n < 12) setTimeout(vai, 100); }; requestAnimationFrame(vai); }
};

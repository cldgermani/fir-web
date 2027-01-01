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

  // 21/12: una giornata è chiusa quando ogni sua partita ha un risultato (del feed o inserito)
  window.FIR.mdChiusa = (md) => { const p = dash.data('partite'), man = window.FIR.manual(); if (p.status !== 'ok' || !p.data) return false; const ps = p.data.filter((r) => String(r.giornata) === String(md)); return ps.length > 0 && ps.every((r) => r.stato === 'FINITA' || man.get(r.partita)); };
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
    const barra = (box, g, netto, w0, etichetta) => {
      const w = Math.round(w0 * F.scalaBarre());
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
    colonne.forEach((c) => { const th = F.el(h, 'th', 'num' + (c.k === ora ? '' : ' fir-tcx-vecchia'), c.et); if (c.k === ora) F.el(th, 'span', 'fir-md-tag', F.mdChiusa(ora) ? 'chiusa' : 'in corso'); });
    F.el(h, 'th', 'fir-tcx-fork', F.mdChiusa(ora) ? `MD${ora}: com'è finita` : `MD${ora}: dove può finire`);
    F.el(h, 'th', 'num', 'Totale');
    F.el(h, 'th', 'fir-tcx-sp', 'Andamento');
    F.el(h, 'th', '', 'Posto');
    const body = tb.createTBody();
    const tip = F.tip(el);
    rows.concat([tutti]).forEach((r) => {
      const tutto = r === tutti, tr = body.insertRow();
      if (tutto) tr.className = 'fir-tcx-tot';
      const c0 = F.el(tr, 'td', 'fir-tcx-n'); F.el(c0, 'b', '', tutto ? r.s : F.short(r.s)); if (!tutto) F.fermo(c0, r.s);
      r.per.forEach((p, i) => {
        const td = F.el(tr, 'td', 'num fir-tcx-c' + (colonne[i].k === ora ? '' : ' fir-tcx-vecchia'));
        if (!p || (!tutto && colonne[i].mds[0] > (F.FERMI[r.s] ?? Infinity))) { F.el(td, 'span', 'muted', p ? 'fermo' : '—'); return; }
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
    // i conti che partono alla prossima giornata: in fondo, fuori dal totale finché non giocano
    const nuovi = F.inArrivo();
    if (nuovi.length) {
      const b2 = tb.createTBody();
      nuovi.forEach((s) => {
        const tr = b2.insertRow(); tr.className = 'fir-tcx-nuovo';
        F.el(F.el(tr, 'td', 'fir-tcx-n'), 'b', '', F.short(s));
        const c = F.el(tr, 'td', 'muted'); c.colSpan = colonne.length + 4;
        F.el(c, 'span', 'fir-new', `dalla MD${F.DALLA[s]}`); c.append(` con ${F.eur0(START)}`); F.el(c, 'span', 'fir-tcx-nuovo-d', ` · ${F.desc[s]}`);
      });
    }
    if (vecchie.length) F.el(el, 'p', 'fir-hint', `Le giornate ${colonne[0].et} sono insieme nella prima colonna; le ultime ${MAXCOL} una per una.`);
  });
  // sul sito i risultati inseriti sono presi per buoni: si contano, senza «da verificare»
  dash.draw('tc-stato', (el) => {
    const F = window.FIR, p = dash.data('partite'), md = F.tcSel();
    if (p.status !== 'ok' || !p.data || md == null) { el.textContent = '—'; return; }
    const ps = p.data.filter((r) => r.giornata === md), man = F.manual();
    if (!ps.length) { el.textContent = ', giornata regolata'; return; }
    let senza = 0, tuoi = 0;
    for (const r of ps) { if (r.stato === 'FINITA') continue; if (man.get(r.partita)) tuoi++; else senza++; }
    const parti = [];
    if (senza) parti.push(`${senza} ${senza === 1 ? 'partita' : 'partite'} ancora senza risultato`);
    if (tuoi) parti.push(`${tuoi} ${tuoi === 1 ? 'risultato inserito' : 'risultati inseriti'} da te`);
    // 21/12: con tutti i risultati la giornata è chiusa, anche se alcuni sono inseriti a mano
    el.textContent = senza ? ', in corso: ' + parti.join(', ') : ', chiusa: ' + (tuoi ? `tutti i risultati ci sono (${tuoi} ${tuoi === 1 ? 'inserito' : 'inseriti'} a mano)` : 'tutti i risultati sono ufficiali');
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
        const righe = [...document.querySelectorAll('#tabellone-righe tbody tr:not(.fir-tcx-nuovo)')];
        if (!righe.length) return;
        const cella = (tr) => { const c = tr.querySelector('td.fir-tcx-c:not(.fir-tcx-vecchia)') || [...tr.querySelectorAll('td.fir-tcx-c')].pop(); const b = c && c.querySelector('b'); return b ? b.textContent : '—'; };
        const tot = righe.find((tr) => tr.classList.contains('fir-tcx-tot'));
        const conti = righe.filter((tr) => !tr.classList.contains('fir-tcx-tot')).map((tr) => ({ n: tr.querySelector('.fir-tcx-n b').textContent, v: cella(tr) })).filter((x) => x.v !== '—');
        if (!conti.length) return;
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

// monitor grande: le barre del tabellone si allungano; si ridisegnano se la finestra cambia fascia
window.FIR.scalaBarre = () => (window.matchMedia('(min-width: 2200px)').matches ? 1.8 : window.matchMedia('(min-width: 1600px)').matches ? 1.45 : 1);
['(min-width: 1600px)', '(min-width: 2200px)'].forEach((q) => window.matchMedia(q).addEventListener('change', () => dash.draw('tc-tabella')));

// 20/12 sera: dal tabellone ai ticket di un conto in una giornata, già filtrati per stato (risultati salvati, non le prove)
window.FIR.vaiTicket = (strategia, md, stato) => {
  const F = window.FIR;
  F.mdT = md === '' || md == null ? '' : String(md); F.strategia = strategia || ''; F.stato = stato || ''; F.ticketScelto = '';
  document.querySelectorAll('#filtro-stato').forEach((s) => { s.value = F.stato; });
  // anche la matrice delle partite e «Per tipo di giocata» passano alla stessa giornata (o a tutte, dal totale)
  F.mxMd = F.mdT; F.cella = null; F.supGiornata = F.mdT || 'tutte'; F.supSel = null; F.tkConto = strategia || 'Tutti i conti'; F.tkEvid = null;
  F.scheda('ticket', true);
  ['filtro-giornata', 'filtro-strategia', 'ticket', 'conteggio', 'muro', 'muro-dettaglio', 'mx-giornata', 'matrice-testa', 'matrice', 'matrice-dettaglio', 'sup-giornata', 'sup-testa', 'sup-matrice', 'sup-dettaglio', 'tk-giornata', 'tk-conti', 'tk-tipo', 'tk-pp'].forEach((n) => dash.draw(n));
  const g = document.getElementById('giocate');
  // la scheda Ticket finisce di disegnarsi dopo: si riallinea per un attimo finché l'elenco resta fermo
  if (g) { let n = 0; const vai = () => { const fisso = document.querySelector('.fir-tc-fissa.fissa'); const su = fisso ? fisso.getBoundingClientRect().bottom + 8 : 70; const d = g.getBoundingClientRect().top - su; if (Math.abs(d) > 4) window.scrollTo(0, window.scrollY + d); if (++n < 12) setTimeout(vai, 100); }; requestAnimationFrame(vai); }
};

// 20/12 sera: «Un conto alla volta» in cima alla scheda Ticket, e il riquadro «Questa partita nei conti» nella scheda Giornata
(() => {
  const F = window.FIR, TUTTI = 'Tutti i conti';
  F.tkConto = TUTTI;
  F.tkEvid = null;
  const TK = ['tk-giornata', 'tk-conti', 'tk-tipo', 'tk-pp'];
  F.tkRidisegna = () => TK.forEach((n) => dash.draw(n));

  // bilancio di ogni partita per un conto (o tutti) in una giornata (o tutte).
  // Un ticket vinto va alla partita della sua ultima gamba (in ordine di calcio d'inizio); uno perso va a ogni partita
  // dove ha una gamba persa; uno aperto è «vivo» dove ha già vinto la gamba e «aspetta» dove la gamba è in attesa.
  // `prove`: conta anche i risultati provati (scheda Giornata); altrimenti solo quelli salvati, come la matrice.
  F.bilancio = (md, conto, prove) => {
    const B = F.simBase();
    if (!B) return null;
    const sim = prove ? F.simAttivi(B) : new Map();
    const stTk = F.simScenario(B, sim).stato;
    const ora = new Map(B.partite.map((r) => [r.partita, r.calcio_inizio || '']));
    const gamba = (l) => { const sc = sim.get(l.partita); return sc ? (F.esitoGamba(l.giocata, sc[0], sc[1]) ? 'VINTA' : 'PERSA') : (B.legSt.get(l.ticket + '#' + l.gamba) || l.stato); };
    const sel = (t) => (!md || String(t.giornata) === md) && (conto === TUTTI || t.strategia === conto);
    const per = new Map(), nuovo = () => ({ inc: 0, nInc: 0, boc: 0, nBoc: 0, vivi: 0, posVivi: 0, asp: 0, posAsp: 0, v: 0, p: 0, a: 0, giocate: [], conti: new Map() });
    const di = (p) => { let b = per.get(p); if (!b) { b = nuovo(); per.set(p, b); } return b; };
    const tot = { inc: 0, nInc: 0, boc: 0, nBoc: 0, vivi: 0, posVivi: 0, aperti: 0, posAperti: 0, giocato: 0 };
    for (const t of B.ticket) {
      if (!sel(t)) continue;
      const ls = (B.legs.get(t.ticket) || []).map((l) => ({ ...l, st: gamba(l) }));
      const s = stTk.get(t.ticket);
      tot.giocato += t.posta;
      for (const l of ls) { const b = di(l.partita); b.giocate.push(l); if (l.st === 'VINTA') b.v++; else if (l.st === 'PERSA') b.p++; else b.a++; }
      const netto = (p, v) => { const b = di(p); b.conti.set(t.strategia, (b.conti.get(t.strategia) || 0) + v); };
      if (s === 'VINTO') {
        const vinc = t.stato === 'VINTO' && t.vincita != null ? t.vincita : Math.round(t.vincita_potenziale * 100) / 100;
        const ult = ls.slice().sort((x, y) => (ora.get(y.partita) || '').localeCompare(ora.get(x.partita) || ''))[0];
        tot.inc += vinc; tot.nInc++;
        if (ult) { const b = di(ult.partita); b.inc += vinc; b.nInc++; }
        for (const [p, v] of F.dividiTicket(ls, s, vinc - t.posta)) netto(p, v);
      } else if (s === 'PERSO') {
        tot.boc += t.posta; tot.nBoc++;
        for (const p of new Set(ls.filter((l) => l.st === 'PERSA').map((l) => l.partita))) { const b = di(p); b.boc += t.posta; b.nBoc++; }
        for (const [p, v] of F.dividiTicket(ls, s, -t.posta)) netto(p, v);
      } else {
        tot.aperti++; tot.posAperti += t.posta;
        if (ls.some((l) => l.st === 'VINTA')) { tot.vivi++; tot.posVivi += t.posta; }
        for (const p of new Set(ls.filter((l) => l.st === 'VINTA').map((l) => l.partita))) { const b = di(p); b.vivi++; b.posVivi += t.posta; }
        for (const p of new Set(ls.filter((l) => l.st !== 'VINTA' && l.st !== 'PERSA').map((l) => l.partita))) { const b = di(p); b.asp++; b.posAsp += t.posta; }
      }
    }
    const partite = new Map(B.partite.map((r) => [r.partita, r]));
    const righe = [...per.keys()].map((p) => ({ partita: p, info: partite.get(p) || { partita: p }, ...per.get(p) }))
      .sort((x, y) => (Number(y.info.giornata) || 0) - (Number(x.info.giornata) || 0) || (ora.get(x.partita) || '').localeCompare(ora.get(y.partita) || '') || x.partita.localeCompare(y.partita));
    return { righe, tot };
  };

  const md = () => F.mxSel();
  const nomeConto = (s) => (s === TUTTI ? 'tutti i conti' : F.short(s));
  const contoOk = () => { const ok = F.mxStrat(); if (F.tkConto !== TUTTI && !ok.includes(F.tkConto)) F.tkConto = TUTTI; return F.tkConto; };
  const sotto = (id) => { const el = document.getElementById(id); if (!el) return; let n = 0; const vai = () => { const fisso = document.querySelector('.fir-tc-fissa.fissa'); const su = fisso ? fisso.getBoundingClientRect().bottom + 8 : 70; const d = el.getBoundingClientRect().top - su; if (Math.abs(d) > 4) window.scrollTo(0, window.scrollY + d); if (++n < 8) setTimeout(vai, 100); }; requestAnimationFrame(vai); };
  F.tkSotto = sotto;

  // la giornata di tutta la scheda: matrice, «Per tipo di giocata» e ticket insieme
  dash.draw('tk-giornata', (sel) => {
    const mds = F.mxMds();
    sel.replaceChildren(...mds.map((m) => new Option('Giornata ' + m, String(m))), new Option('Tutte le giornate', ''));
    sel.value = md();
    sel.onchange = () => {
      F.mxMd = sel.value; F.cella = null; F.supGiornata = sel.value || 'tutte'; F.supSel = null; F.mdT = sel.value; F.ticketScelto = ''; F.tkEvid = null;
      ['mx-giornata', 'matrice-testa', 'matrice', 'matrice-dettaglio', 'sup-giornata', 'sup-testa', 'sup-matrice', 'sup-dettaglio', 'filtro-giornata', 'ticket', 'conteggio', 'muro', 'muro-dettaglio', ...TK].forEach((n) => dash.draw(n));
    };
  });

  dash.draw('tk-conti', (el) => {
    el.replaceChildren();
    const cur = contoOk();
    [TUTTI, ...F.mxStrat()].forEach((s) => {
      const b = F.el(el, 'button', 'fir-tk-chip' + (s === cur ? ' on' : ''), s === TUTTI ? 'Tutti' : F.short(s));
      b.type = 'button';
      b.setAttribute('aria-pressed', s === cur ? 'true' : 'false');
      b.addEventListener('click', () => {
        F.tkConto = s; F.tkEvid = null; F.strategia = s === TUTTI ? '' : s; F.ticketScelto = '';
        ['filtro-strategia', 'ticket', 'conteggio', 'muro', 'muro-dettaglio', ...TK].forEach((n) => dash.draw(n));
      });
    });
  });

  const barra = (td, v) => {
    const w = F.el(td, 'span', 'fir-tk-bar');
    F.el(w, 'b');
    if (v == null) return;
    const i = F.el(w, 'i', v >= 0 ? 'ok' : 'bad');
    i.style.width = Math.min(50, Math.abs(v) * 50) + '%';
    i.style[v >= 0 ? 'left' : 'right'] = '50%';
  };
  const vp = (td, r) => {
    if (!r) { F.el(td, 'span', 'muted', 'non giocata'); return; }
    F.el(td, 'span', 'ok', String(r.vinte)); F.el(td, 'span', 'muted', ' / '); F.el(td, 'span', 'bad', String(r.perse));
    if (r.attesa) F.el(td, 'span', 'muted', ` · ${r.attesa} in attesa`);
  };
  const rend = (td, r) => F.el(td, 'span', !r || r.rendimento == null ? 'muted' : r.rendimento >= 0 ? 'ok' : 'bad', !r || r.rendimento == null ? '—' : F.pct(r.rendimento));

  dash.draw('tk-tipo', (el) => {
    el.replaceChildren();
    const p = dash.data('per_superficie');
    if (p.status !== 'ok' || !p.data) return;
    const conto = contoOk(), g = md() || 'tutte', tutti = conto === TUTTI;
    const rows = p.data.filter((r) => r.giornata === g);
    const mio = new Map(rows.filter((r) => r.strategia === conto).map((r) => [r.giocata, r]));
    const all = new Map(rows.filter((r) => r.strategia === TUTTI).map((r) => [r.giocata, r]));
    const giocate = [...all.keys()].sort((a, b) => (mio.has(b) - mio.has(a)) || F.ordineGiocata(a) - F.ordineGiocata(b));
    F.el(el, 'h3', '', `Per tipo di giocata · ${g === 'tutte' ? 'tutte le giornate' : 'giornata ' + g} · ${tutti ? 'tutti i conti' : F.short(conto) + ' accanto a tutti'}`);
    if (!giocate.length) { F.el(el, 'p', 'muted', 'Nessuna gamba in questa giornata.'); return; }
    const wrap = F.el(el, 'div', 'fir-wrap');
    const t = F.el(wrap, 'table', 'fir-tk-t');
    const h = t.createTHead().insertRow();
    [['Giocata'], [`${tutti ? 'Tutti' : F.short(conto)}: vinte / perse`], ['Rendimento'], ['', 'fir-tk-barra']].forEach(([x, c]) => F.el(h, 'th', c || '', x));
    F.el(h, 'th', 'fir-tk-sep', tutti ? 'Il conto che rende di più' : 'Tutti i conti');
    const tb = t.createTBody();
    giocate.forEach((gk) => {
      const r = mio.get(gk), A = all.get(gk);
      const tr = tb.insertRow();
      tr.className = 'fir-tk-riga' + (r ? '' : ' fir-tk-vuota');
      tr.tabIndex = 0;
      F.el(tr.insertCell(), 'b', '', F.nomeGiocata(gk));
      vp(tr.insertCell(), r);
      rend(tr.insertCell(), r);
      const cb = tr.insertCell(); cb.className = 'fir-tk-barra'; barra(cb, r ? r.rendimento : null);
      const c = tr.insertCell(); c.className = 'fir-tk-sep';
      if (tutti) {
        const best = rows.filter((x) => x.giocata === gk && x.strategia !== TUTTI && x.rendimento != null).sort((x, y) => y.rendimento - x.rendimento)[0];
        if (best) { F.el(c, 'span', '', F.short(best.strategia) + ' '); rend(c, best); } else F.el(c, 'span', 'muted', '—');
      } else { vp(c, A); F.el(c, 'span', 'muted', ' · '); rend(c, A); }
      const apri = () => {
        F.supGiornata = g; F.supSel = { giocata: gk, strategia: r ? conto : TUTTI };
        ['sup-giornata', 'sup-testa', 'sup-matrice', 'sup-dettaglio'].forEach((n) => dash.draw(n));
        sotto('giocate-scelte');
      };
      tr.addEventListener('click', apri);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } });
    });
    F.el(el, 'p', 'fir-hint', 'Rendimento: quanto renderebbe 1 € su ogni gamba decisa di quel tipo. Tocca una riga per vedere le gambe, più giù in «Per tipo di giocata».');
  });

  const eur = (cell, v, n, segno, cls) => {
    if (!n) { F.el(cell, 'span', 'muted', '—'); return; }
    F.el(cell, 'span', cls, segno + F.eur0(v));
    F.el(cell, 'span', 'muted', ` · ${n} tk`);
  };

  dash.draw('tk-pp', (el) => {
    el.replaceChildren();
    const conto = contoOk(), g = md(), tutti = conto === TUTTI;
    const bil = F.bilancio(g, conto, false);
    if (!bil) return;
    F.el(el, 'h3', '', `Partita per partita · ${g ? 'giornata ' + g : 'tutte le giornate'} · ${nomeConto(conto)}`);
    if (!bil.righe.length) { F.el(el, 'p', 'muted', 'Nessun ticket in questa giornata.'); return; }
    const wrap = F.el(el, 'div', 'fir-wrap');
    const t = F.el(wrap, 'table', 'fir-tk-t fir-tk-pp');
    const h = t.createTHead().insertRow();
    [['Partita'], ['Giocate', 'fir-tk-lungo'], ['Gambe vinte / perse'], ['Incassato'], ['Bocciato'], ['Ancora vivi'], [tutti ? 'Chi ci guadagna · chi ci perde' : 'Netto', 'fir-tk-sep']].forEach(([x, c]) => F.el(h, 'th', c || '', x));
    const tb = t.createTBody();
    const man = F.manual();
    bil.righe.forEach((b) => {
      const tr = tb.insertRow();
      tr.className = 'fir-tk-riga' + (F.tkEvid === b.partita ? ' fir-tk-evid' : '');
      tr.dataset.partita = b.partita;
      tr.tabIndex = 0;
      const c0 = tr.insertCell(); c0.className = 'fir-tk-nome';
      F.el(c0, 'b', '', b.partita);
      const m = man.get(b.partita), r = b.info;
      F.el(c0, 'span', 'muted', r.stato === 'FINITA' ? `${r.risultato} · finita` : m ? `${m.casa}–${m.ospiti} · inserito a mano` : r.calcio_inizio ? F.when(r.calcio_inizio) : '');
      const c1 = tr.insertCell(); c1.className = 'fir-tk-lungo';
      const byG = d3.group(b.giocate, (l) => l.giocata + '|' + l.st);
      [...byG.keys()].sort((x, y) => F.ordineGiocata(x.split('|')[0]) - F.ordineGiocata(y.split('|')[0])).forEach((k) => {
        const arr = byG.get(k), l = arr[0];
        F.el(c1, 'span', 'fir-mx-tag ' + F.cls(l.st), F.tag(l.giocata) + (arr.length > 1 ? ' ×' + arr.length : '')).title = F.nomeGiocata(l.giocata);
        c1.append(' ');
      });
      const c2 = tr.insertCell();
      F.el(c2, 'span', 'ok', String(b.v)); F.el(c2, 'span', 'muted', ' / '); F.el(c2, 'span', 'bad', String(b.p));
      if (b.a) F.el(c2, 'span', 'muted', ` · ${b.a} in attesa`);
      eur(tr.insertCell(), b.inc, b.nInc, '+', 'ok');
      eur(tr.insertCell(), b.boc, b.nBoc, '−', 'bad');
      const c5 = tr.insertCell();
      if (b.vivi) { F.el(c5, 'span', '', `${b.vivi} tk`); F.el(c5, 'span', 'muted', ` · ${F.eur0(b.posVivi)} di poste`); }
      else if (b.asp) F.el(c5, 'span', 'muted', `la aspettano ${b.asp} tk · ${F.eur0(b.posAsp)}`);
      else F.el(c5, 'span', 'muted', '—');
      const c6 = tr.insertCell(); c6.className = 'fir-tk-sep';
      const cc = [...b.conti].filter(([, v]) => Math.round(v)).sort((x, y) => y[1] - x[1]);
      if (!cc.length) F.el(c6, 'span', 'muted', '—');
      else if (!tutti) F.el(c6, 'span', cc[0][1] > 0 ? 'ok' : 'bad', F.eurS0(cc[0][1]));
      else {
        const best = cc[0], worst = cc[cc.length - 1];
        if (best[1] > 0) F.el(c6, 'span', 'ok', `${F.short(best[0])} ${F.eurS0(best[1])}`);
        if (best[1] > 0 && worst[1] < 0) F.el(c6, 'span', 'muted', ' · ');
        if (worst[1] < 0) F.el(c6, 'span', 'bad', `${F.short(worst[0])} ${F.eurS0(worst[1])}`);
      }
      const apri = () => {
        const ha = b.giocate.some((l) => tutti || l.strategia === conto);
        F.cella = { partita: b.partita, strategia: tutti || !ha ? null : conto };
        F.tkEvid = b.partita;
        tb.querySelectorAll('.fir-tk-evid').forEach((x) => x.classList.remove('fir-tk-evid')); tr.classList.add('fir-tk-evid');
        ['matrice', 'matrice-dettaglio'].forEach((n) => dash.draw(n));
        sotto('gambe-scelte');
      };
      tr.addEventListener('click', apri);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } });
    });
    const T = bil.tot, f = t.createTFoot().insertRow();
    F.el(f, 'th', '', 'In tutto');
    F.el(f, 'td', 'fir-tk-lungo muted', `${F.eur0(T.giocato)} giocati`);
    F.el(f, 'td');
    eur(F.el(f, 'td'), T.inc, T.nInc, '+', 'ok');
    eur(F.el(f, 'td'), T.boc, T.nBoc, '−', 'bad');
    const cv = F.el(f, 'td');
    if (T.aperti) { F.el(cv, 'span', '', `${T.aperti} tk aperti`); F.el(cv, 'span', 'muted', ` · ${F.eur0(T.posAperti)}`); } else F.el(cv, 'span', 'muted', 'nessun aperto');
    const cn = F.el(f, 'td', 'fir-tk-sep'), n = T.inc - T.giocato + T.posAperti;
    F.el(cn, 'span', Math.round(n) > 0 ? 'ok' : Math.round(n) < 0 ? 'bad' : 'muted', F.eurS0(n) + ' sui decisi');
    F.el(el, 'p', 'fir-hint', 'Incassato: le vincite dei ticket che questa partita ha chiuso vinti (la loro ultima partita). Bocciato: le poste dei ticket persi per una gamba su questa partita; un ticket bocciato da due partite conta in tutte e due, ma una volta sola in fondo. Chi ci guadagna, chi ci perde e il netto seguono invece la cifra per partita della scheda Giornata: le multiple vinte si dividono fra le loro partite, le perse fra quelle che le hanno bocciate. Ancora vivi: i ticket aperti che qui hanno già vinto la gamba. Solo i risultati salvati, non le prove. Tocca una riga per vedere le gambe nella matrice più giù.');
  });

  // dalla scheda Giornata: la partita nella tabella «Partita per partita», con la riga evidenziata
  F.vaiPartita = (p) => {
    const B = F.simBase(), r = B && B.partite.find((x) => x.partita === p);
    const g = r ? String(r.giornata) : F.mxSel();
    F.mxMd = g; F.cella = null; F.supGiornata = g || 'tutte'; F.supSel = null; F.mdT = g; F.ticketScelto = ''; F.tkEvid = p;
    F.scheda('ticket', true);
    ['filtro-giornata', 'ticket', 'conteggio', 'muro', 'muro-dettaglio', 'mx-giornata', 'matrice-testa', 'matrice', 'matrice-dettaglio', 'sup-giornata', 'sup-testa', 'sup-matrice', 'sup-dettaglio', ...TK].forEach((n) => dash.draw(n));
    let n = 0;
    const vai = () => { const tr = [...document.querySelectorAll('.fir-tk-pp tr[data-partita]')].find((x) => x.dataset.partita === p); if (tr) { const fisso = document.querySelector('.fir-tc-fissa.fissa'); const su = (fisso ? fisso.getBoundingClientRect().bottom : 60) + 40; const d = tr.getBoundingClientRect().top - su; if (Math.abs(d) > 4) window.scrollTo(0, window.scrollY + d); } if (++n < 12) setTimeout(vai, 100); };
    requestAnimationFrame(vai);
  };

  // il riquadro nella scheda partita: cosa fa questa partita ai ticket, con i risultati salvati e le prove
  dash.draw('pg-conti', (el) => {
    el.replaceChildren();
    const B = F.simBase(), P = B && F.simSel(B);
    if (!P) return;
    const r = B.partite.find((x) => x.partita === P);
    const bil = F.bilancio(r ? String(r.giornata) : '', TUTTI, true);
    const b = bil && bil.righe.find((x) => x.partita === P);
    const testa = F.el(el, 'div', 'fir-pgc-testa');
    F.el(testa, 'b', '', 'Questa partita nei conti');
    const prova = F.sim.has(P), salvato = F.manual().has(P);
    F.el(testa, 'span', 'muted', prova ? ' · con la prova' : salvato ? ' · col risultato salvato' : ' · non ancora giocata');
    const corpo = F.el(el, 'p', 'fir-pgc-corpo');
    if (!b) corpo.textContent = 'Nessun ticket su questa partita.';
    else {
      const pezzo = (cls, txt) => { if (corpo.childNodes.length) F.el(corpo, 'span', 'muted', ' · '); F.el(corpo, 'span', cls, txt); };
      if (!b.v && !b.p) pezzo('', `${b.giocate.length} gambe in attesa`);
      else {
        pezzo('', `${b.giocate.length} gambe: `); F.el(corpo, 'span', 'ok', `${b.v} vinte`); F.el(corpo, 'span', 'muted', ', '); F.el(corpo, 'span', 'bad', `${b.p} perse`);
        if (b.a) F.el(corpo, 'span', 'muted', `, ${b.a} in attesa`);
      }
      if (b.nInc) pezzo('ok', `chiude vinti ${b.nInc} ticket (+${F.eur0(b.inc)})`);
      if (b.nBoc) pezzo('bad', `ne boccia ${b.nBoc} (−${F.eur0(b.boc)} di poste)`);
      if (b.vivi) pezzo('', `ne lascia vivi ${b.vivi} (${F.eur0(b.posVivi)} di poste)`);
      if (b.asp) pezzo('muted', `la aspettano ${b.asp} ticket aperti (${F.eur0(b.posAsp)} di poste)`);
      const cc = [...b.conti].filter(([, v]) => Math.round(v)).sort((x, y) => y[1] - x[1]);
      if (cc.length) {
        const q = F.el(el, 'p', 'fir-pgc-corpo');
        const best = cc[0], worst = cc[cc.length - 1];
        if (best[1] > 0) { F.el(q, 'span', 'muted', 'Ci guadagna di più '); F.el(q, 'span', 'ok', `${F.short(best[0])} ${F.eurS0(best[1])}`); }
        if (best[1] > 0 && worst[1] < 0) F.el(q, 'span', 'muted', ' · ');
        if (worst[1] < 0) { F.el(q, 'span', 'muted', 'ci perde di più '); F.el(q, 'span', 'bad', `${F.short(worst[0])} ${F.eurS0(worst[1])}`); }
      }
    }
    const a = F.el(el, 'button', 'fir-pgc-vai', 'Vedi le giocate conto per conto ›');
    a.type = 'button';
    a.addEventListener('click', () => F.vaiPartita(P));
  });
  const ridisegna = F.simRidisegna;
  F.simRidisegna = () => { ridisegna(); dash.draw('pg-conti'); };
})();

// 20/12 sera: le gambe scelte nella matrice o in «Per tipo di giocata» come tabella: una riga per gamba,
// raggruppate per conto, con il ticket a cui appartengono (singola o multipla e le sue altre gambe). Tocca una riga: il ticket.
window.FIR.tabGambe = (el, ls, conPartita) => {
  const F = window.FIR, t = dash.data('ticket'), g = dash.data('gambe'), tl = dash.data('ticket_live');
  const legSt = F.legStates();
  const tk = new Map((t.status === 'ok' ? t.data : []).map((x) => [x.ticket, x]));
  const live = new Map((tl.status === 'ok' && tl.data ? tl.data : []).map((x) => [x.ticket, x]));
  const perTk = d3.group(g.status === 'ok' ? g.data : [], (l) => l.ticket);
  const st = (l) => legSt.get(l.ticket + '#' + l.gamba) || l.stato;
  const q = (v, d) => (v == null ? '—' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }));
  const wrap = F.el(el, 'div', 'fir-wrap');
  const tab = F.el(wrap, 'table', 'fir-tk-t fir-gt-g');
  const h = tab.createTHead().insertRow();
  [...(conPartita ? [['Partita']] : []), ['Giocata'], ['Quota', 'num'], ['FIR', 'num'], ['Gamba'], ['Ticket', 'fir-tk-sep'], ['Le altre gambe del ticket', 'fir-tk-lungo'], ['Posta', 'num'], ['Quota ticket', 'num'], ['Se vince', 'num'], ['Ticket']].forEach(([x, c]) => F.el(h, 'th', c || '', x));
  const ordS = F.strategie();
  const gruppi = d3.group(ls, (l) => l.strategia);
  const conti = [...gruppi.keys()].sort((a, b) => (ordS.indexOf(a) + 1 || 99) - (ordS.indexOf(b) + 1 || 99));
  const esito = (td, s, gamba) => F.el(td, 'span', 'fir-pill ' + F.cls(s), gamba ? (s === 'VINTA' ? 'vinta' : s === 'PERSA' ? 'persa' : 'in attesa') : (s === 'VINTO' ? 'vinto' : s === 'PERSO' ? 'perso' : 'aperto'));
  conti.forEach((s) => {
    const arr = gruppi.get(s).slice().sort((a, b) => (conPartita ? a.giornata - b.giornata || a.partita.localeCompare(b.partita) : 0) || F.ordineGiocata(a.giocata) - F.ordineGiocata(b.giocata) || (tk.get(a.ticket)?.gambe || 0) - (tk.get(b.ticket)?.gambe || 0));
    const tb = tab.createTBody();
    const poste = d3.sum([...new Set(arr.map((l) => l.ticket))], (k) => tk.get(k)?.posta || 0);
    const hr = tb.insertRow(); hr.className = 'fir-gt-gruppo';
    const hc = F.el(hr, 'th'); hc.colSpan = conPartita ? 11 : 10;
    F.el(hc, 'b', '', F.short(s)); F.el(hc, 'span', 'muted', ` · ${arr.length} ${arr.length === 1 ? 'gamba' : 'gambe'} in ${new Set(arr.map((l) => l.ticket)).size} ticket · ${F.eur0(poste)} di poste`);
    arr.forEach((l) => {
      const T = tk.get(l.ticket), L = live.get(l.ticket) || { stato_live: T ? T.stato : 'APERTO' };
      const tr = tb.insertRow(); tr.className = 'fir-tk-riga'; tr.tabIndex = 0;
      if (conPartita) F.el(tr, 'td', '', `MD${l.giornata} · ${l.partita}`);
      F.el(F.el(tr, 'td'), 'b', '', F.nomeGiocata(l.giocata));
      F.el(tr, 'td', 'num', q(l.quota, 2));
      F.el(tr, 'td', 'num muted', l.prob_fir == null ? '—' : F.pct0(l.prob_fir));
      esito(F.el(tr, 'td'), st(l), true);
      F.el(tr, 'td', 'fir-tk-sep', !T ? '—' : T.gambe === 1 ? 'singola' : `multipla a ${T.gambe}`);
      const ca = F.el(tr, 'td', 'fir-tk-lungo');
      const altre = (perTk.get(l.ticket) || []).filter((o) => o.gamba !== l.gamba);
      if (!altre.length) F.el(ca, 'span', 'muted', '—');
      altre.forEach((o) => { const x = F.el(ca, 'span', 'fir-mx-tag ' + F.cls(st(o)), `${o.partita.split(' – ').map((n) => n.slice(0, 3)).join('–')} ${F.tag(o.giocata)}`); x.title = `${o.partita} · ${F.nomeGiocata(o.giocata)} @${q(o.quota, 2)}`; ca.append(' '); });
      F.el(tr, 'td', 'num', T ? F.eur0(T.posta) : '—');
      F.el(tr, 'td', 'num', T ? q(T.quota, 2) : '—');
      F.el(tr, 'td', 'num', T ? F.eur0(T.vincita_potenziale) : '—');
      esito(F.el(tr, 'td'), L.stato_live, false);
      const apri = () => {
        if (!T) return;
        F.mdT = String(T.giornata); F.strategia = T.strategia; F.stato = ''; F.ticketScelto = T.ticket;
        document.querySelectorAll('#filtro-stato').forEach((x) => { x.value = ''; });
        ['filtro-giornata', 'filtro-strategia', 'ticket', 'conteggio', 'muro', 'muro-dettaglio'].forEach((n) => dash.draw(n));
        F.tkSotto && F.tkSotto('ticket-scelto');
      };
      tr.title = 'Apri questo ticket';
      tr.addEventListener('click', apri);
      tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); apri(); } });
    });
  });
  F.el(el, 'p', 'fir-hint', 'Una riga per gamba. «Le altre gambe del ticket» sono le altre partite della stessa multipla, con il colore del loro esito. Tocca una riga per aprire il ticket più giù.');
};

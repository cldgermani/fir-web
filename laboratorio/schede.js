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

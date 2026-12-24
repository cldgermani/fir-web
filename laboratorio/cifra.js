  // ── la cifra per partita (variante C, approvata da Claudio il 21/12/2026; anche per le giornate passate) ──
  // Ogni ticket deciso si divide fra le sue partite, e la somma delle partite è il netto della giornata:
  //  · singola: tutto il netto alla sua partita;
  //  · multipla vinta: il netto si divide in proporzione a ln(quota della gamba) / ln(quota di tutte le gambe);
  //  · multipla persa: la posta va, in parti uguali, alle partite che l'hanno bocciata;
  //  · ticket aperto: ancora niente.
  // Il tabellone dei risultati (simGriglia, pgImpatto) risponde a un'altra domanda: quanto cambia tutto se la partita
  // finisce così. Per questo la casella e la cifra della partita possono essere diverse.
(() => {
  const F = window.FIR;
  const r2 = (v) => Math.round(v * 100) / 100;

  // ls: le gambe del ticket con `st` (VINTA, PERSA, altro); stato: VINTO, PERSO, APERTO → Map partita → euro
  F.dividiTicket = (ls, stato, netto) => {
    const out = new Map(), add = (p, v) => out.set(p, (out.get(p) || 0) + v);
    if (stato === 'VINTO') {
      const lq = ls.map((l) => Math.log(l.quota)), L = d3.sum(lq);
      ls.forEach((l, i) => add(l.partita, L > 0 ? netto * lq[i] / L : netto / ls.length));
    } else if (stato === 'PERSO') {
      const ko = [...new Set(ls.filter((l) => l.st === 'PERSA').map((l) => l.partita))];
      const su = ko.length ? ko : [...new Set(ls.map((l) => l.partita))];
      su.forEach((p) => add(p, netto / su.length));
    }
    return out;
  };

  // le cifre di una giornata, tutti i conti insieme, coi risultati salvati (le prove non contano)
  F.cifre = (md) => {
    const B = F.simBase();
    if (!B) return null;
    const stato = F.simScenario(B, new Map()).stato, per = new Map();
    const di = (p) => { if (!per.has(p)) per.set(p, { sv: 0, sp: 0, mv: 0, mp: 0, mt: 0, tot: 0, aperte: 0, posAperte: 0, tk: new Map() }); return per.get(p); };
    const ps = B.partite.filter((r) => r.giornata === md);
    ps.forEach((r) => di(r.partita));
    let tot = 0;
    for (const t of B.ticket) {
      if (t.giornata !== md) continue;
      const ls = (B.legs.get(t.ticket) || []).map((l) => ({ partita: l.partita, quota: l.quota, st: B.legSt.get(l.ticket + '#' + l.gamba) || l.stato }));
      const s = stato.get(t.ticket), partite = new Set(ls.map((l) => l.partita));
      if (s === 'APERTO') {
        if (t.gambe > 1) for (const p of partite) { const o = di(p); o.aperte++; o.posAperte += t.posta; }
        continue;
      }
      const inc = s === 'PERSO' ? 0 : t.stato === 'VINTO' && t.vincita != null ? t.vincita : r2(t.vincita_potenziale);
      const netto = inc - t.posta;
      tot += netto;
      for (const [p, v] of F.dividiTicket(ls, s, netto)) {
        const o = di(p);
        o.tot += v;
        if (t.gambe === 1) o[s === 'VINTO' ? 'sv' : 'sp'] += v;
        else { o[s === 'VINTO' ? 'mv' : 'mp'] += v; if (s === 'VINTO') o.mt += netto; o.tk.set(t.ticket, v); }
      }
    }
    return { md, per, tot: r2(tot), partite: ps };
  };

  const segno = (v) => (Math.round(v) > 0 ? 'ok' : Math.round(v) < 0 ? 'bad' : 'muted');
  const cifra = (parent, tag, v, cls) => F.el(parent, tag, (cls ? cls + ' ' : '') + segno(v), Math.round(v) ? F.eurS0(v) : '0 €');
  const giocata = (r) => r.stato === 'FINITA' || F.manual().has(r.partita);

  // ── nella riga di ogni partita: il totale e da dove viene ──
  F.cifraRiga = (st, C, p) => {
    const o = C && C.per.get(p);
    if (!o) return;
    const box = F.el(st, 'div', 'fir-cf');
    cifra(box, 'b', o.tot);
    const voce = (nome, v, coda) => { const e = F.el(box, 'em', '', nome + ' '); cifra(e, 'span', v); if (coda) e.append(coda); };
    if (Math.round(o.sv) || Math.round(o.sp)) voce('singole', o.sv + o.sp);
    if (Math.round(o.mv)) voce('multiple', o.mv, ` (su ${F.eurS0(o.mt)} vinti)`);
    if (Math.round(o.mp)) voce('bocciate', o.mp);
    if (o.aperte) F.el(box, 'span', 'fir-cf-corso', `può ancora cambiare: in corso ${F.eur0(o.posAperte)} su ${o.aperte} ${o.aperte === 1 ? 'multipla legata' : 'multiple legate'} ad altre partite`);
  };

  // ── cosa cambia sulle altre partite quando salvi o togli un risultato ──
  F.cambi = null;
  F.cifraPrima = (p) => {
    const B = F.simBase(), r = B && B.partite.find((x) => x.partita === p);
    F.cambi = r ? { p, prima: F.cifre(r.giornata) } : null;
  };
  // partita → quante multiple in comune con quella salvata hanno spostato la sua cifra
  F.cambiate = (C) => {
    const out = new Map(), X = F.cambi;
    if (!X || !X.prima || !C || C.md !== X.prima.md) return out;
    for (const [p, o] of C.per) {
      if (p === X.p) continue;
      const a = X.prima.per.get(p) || { tk: new Map() };
      let n = 0;
      for (const k of new Set([...a.tk.keys(), ...o.tk.keys()])) if (Math.abs((a.tk.get(k) || 0) - (o.tk.get(k) || 0)) > 0.004) n++;
      if (n) out.set(p, n);
    }
    return out;
  };
  F.vaiCard = (p) => requestAnimationFrame(() => {
    const c = [...document.querySelectorAll('.fir-pg-card')].find((x) => x.dataset.partita === p);
    if (c) c.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  dash.draw('cifra-avviso', (el) => {
    el.replaceChildren();
    const C = F.cambi && F.cambi.prima && F.cifre(F.cambi.prima.md), ch = F.cambiate(C);
    if (!ch.size) return;
    const n = ch.size, prima = [...document.querySelectorAll('.fir-pg-card')].map((c) => c.dataset.partita).find((p) => ch.has(p)) || [...ch.keys()][0];
    F.el(el, 'span', '', `Con ${F.cambi.p} ${n === 1 ? 'sono cambiati i conti di un\'altra partita' : `sono cambiati i conti di altre ${n} partite`}, per le multiple in comune.`);
    const v = F.el(el, 'button', '', n === 1 ? 'Vai alla partita ›' : 'Vai alla prima ›');
    v.type = 'button'; v.addEventListener('click', () => F.vaiCard(prima));
    const x = F.el(el, 'button', '', 'Ho visto');
    x.type = 'button'; x.addEventListener('click', () => { F.cambi = null; F.simRidisegna(); });
  });

  // ── il riepilogo: una riga per partita, dalla migliore alla peggiore ──
  const COL = [['sv', 'singole vinte'], ['sp', 'singole perse'], ['mv', 'multiple vinte'], ['mp', 'multiple bocciate']];
  const pannello = (el, C, apribile) => {
    const box = F.el(el, 'div', 'fir-cfr');
    const h = F.el(box, 'p', 'fir-cfr-testa');
    F.el(h, 'b', '', `MD${C.md} · tutti i conti `); cifra(h, 'b', C.tot);
    const fatte = C.partite.filter(giocata), altre = C.partite.filter((r) => !giocata(r));
    F.el(h, 'span', 'muted', altre.length ? ' finora = somma delle partite' : ' = somma delle partite');
    const righe = fatte.map((r) => ({ p: r.partita, ...C.per.get(r.partita) })).sort((a, b) => b.tot - a.tot || a.p.localeCompare(b.p));
    const mx = d3.max(righe, (o) => Math.max(o.sv + o.mv, -(o.sp + o.mp))) || 1;
    righe.forEach((o) => {
      const r = F.el(box, 'div', 'fir-cfr-riga');
      const nm = F.el(r, apribile ? 'button' : 'span', 'fir-cfr-n', o.p);
      if (apribile) { nm.type = 'button'; nm.addEventListener('click', () => { F.simP = o.p; F.pgAperta = true; F.pgApre = true; F.simRidisegna(); F.vaiCard(o.p); }); }
      const b = F.el(r, 'span', 'fir-cfr-b');
      b.setAttribute('aria-hidden', 'true');
      let su = 50, giu = 50;
      COL.forEach(([k]) => {
        const w = Math.abs(o[k]) / mx * 50;
        if (Math.abs(o[k]) < 0.5) return;
        const i = F.el(b, 'i', k);
        if (o[k] > 0) { i.style.left = su + '%'; su += w; } else { giu -= w; i.style.left = giu + '%'; }
        i.style.width = w + '%';
      });
      cifra(r, 'b', o.tot, 'fir-cfr-t');
      const d = F.el(r, 'span', 'fir-cfr-d');
      const parte = (nome, a, c) => {
        const l = F.el(d, 'span', '', nome + ' '); cifra(l, 'span', a + c);
        l.append(` (singole ${Math.round(a) ? F.eurS0(a) : '0 €'}, multiple ${Math.round(c) ? F.eurS0(c) : '0 €'})`);
      };
      parte('vinto', o.sv, o.mv); parte('bocciato', o.sp, o.mp);
    });
    if (altre.length) F.el(box, 'p', 'fir-hint', 'Senza risultato: ' + altre.map((r) => r.partita).join(', ') + '.');
  };

  const giornate = () => { const t = dash.data('ticket'); return t.status === 'ok' ? [...new Set(t.data.map((r) => r.giornata))].sort((a, b) => b - a) : []; };
  dash.draw('cifra-md', (el) => {
    el.replaceChildren();
    const C = giornate().length ? F.cifre(giornate()[0]) : null;
    if (!C) return;
    if (!C.partite.some(giocata)) { F.el(el, 'p', 'muted', `MD${C.md}: ancora nessun risultato.`); return; }
    pannello(el, C, true);
  });
  dash.draw('cifra-passate', (el) => {
    el.replaceChildren();
    giornate().slice(1).forEach((md) => { const C = F.cifre(md); if (C) pannello(el, C, false); });
  });
  const ridisegna = F.simRidisegna;
  F.simRidisegna = () => { ridisegna(); ['cifra-avviso', 'cifra-md', 'cifra-passate'].forEach((n) => dash.draw(n)); };
})();

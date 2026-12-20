/* Il Saggio sul sito (19/12/2026, richiesta dell'utente: «A e B insieme»).
   Laboratorio: la scheda «Il Saggio» (portafoglio, come ragiona, giocate con il perché) e la riga «Il Saggio gioca» in ogni partita.
   Modelli: i giudizi del Saggio per superficie e per partita.
   Dati: FIR/saggio/portafoglio.json (filone del Saggio), copiati in data/saggio*.json a ogni costruzione. */
(function () {
  const F = (window.FIR = window.FIR || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = (x) => Math.round(x).toLocaleString('it-IT') + ' €';
  const eurS = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(Math.round(x)).toLocaleString('it-IT') + ' €';
  const num = (x) => String(x).replace('.', ',');
  const rows = (id) => { const d = dash.data(id); return d.status === 'ok' && Array.isArray(d.data) ? d.data : null; };
  const meta = (id, k) => { const d = dash.data(id); const m = (d.meta || []).find((x) => x.label === k); return m ? m.value : null; };

  // «OU O2.5» → codice breve e parole
  function giocata(g, partita) {
    const [c, o] = String(partita).split('–').map((x) => x.trim());
    const sel = g.sel, sup = g.sup;
    if (sup === '1X2') return { cod: '1X2 ' + sel, txt: sel === '1' ? 'vince ' + c : sel === '2' ? 'vince ' + o : 'pareggio' };
    if (sup === 'DC') return { cod: 'DC ' + sel, txt: sel === '1X' ? c + ' o pareggio' : sel === 'X2' ? o + ' o pareggio' : 'non finisce pari' };
    if (sup === 'OU') { const n = num(sel.slice(1)); return { cod: (sel[0] === 'O' ? 'Over ' : 'Under ') + n, txt: (sel[0] === 'O' ? 'più di ' : 'meno di ') + n + ' gol' }; }
    if (sup === 'BTTS') return { cod: sel === 'YES' ? 'GG' : 'NG', txt: sel === 'YES' ? 'segnano tutte e due' : 'almeno una non segna' };
    return { cod: sup + ' ' + sel, txt: sup + ' ' + sel };
  }
  const quando = (t) => {
    const d = new Date(t);
    return d.toLocaleDateString('it-IT', { weekday: 'short', timeZone: 'Europe/Rome' }) + ' ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
  };

  // stato di ogni giocata, con i risultati salvati o inseriti (le stesse regole dei conti del Laboratorio)
  function stati() {
    const G = rows('gambe');
    const ls = F.legStates ? F.legStates() : new Map();
    const m = new Map();
    (G || []).filter((l) => l.strategia === 'SAGGIO').forEach((l) => m.set(l.partita + '|' + l.giocata, ls.get(l.ticket + '#' + l.gamba) || l.stato));
    return (g) => {
      const s = m.get(g.partita + '|' + g.sup + ' ' + g.sel) || 'IN ATTESA';
      const netto = s === 'VINTA' ? g.posta * (g.quota - 1) : s === 'PERSA' ? -g.posta : 0;
      return { s, netto };
    };
  }
  function conto() {
    const S = rows('saggio');
    if (!S) return null;
    const st = stati(), partenza = Number(meta('saggio', 'partenza')) || 10000;
    let netto = 0, inGioco = 0, aperte = 0, vinte = 0, perse = 0;
    S.forEach((g) => { const x = st(g); if (x.s === 'IN ATTESA') { inGioco += g.posta; aperte++; } else { netto += x.netto; if (x.s === 'VINTA') vinte++; else perse++; } });
    return { partenza, netto, inGioco, aperte, vinte, perse, st, S };
  }
  F.saggioConto = conto;
  const inizio = () => { const S = rows('saggio') || []; return S.reduce((m, g) => (g.calcio_inizio < m ? g.calcio_inizio : m), '9999'); };

  const fiducia = (v) => { const w = Math.round((v.peso_ai_modelli || 0) * 100); return w === 0 ? 'crede solo al mercato' : w < 50 ? `più al mercato · modelli ${w}%` : w === 100 ? 'crede solo ai modelli' : `più ai modelli · modelli ${w}%`; };
  // ── Laboratorio: la testa della scheda ──
  dash.draw('sg-testa', (el) => {
    const c = conto();
    if (!c) { el.textContent = '—'; return; }
    const dal = meta('saggio', 'dal') || '2026-12-19';
    el.innerHTML = `<div class="fir-sg-kpi">`
      + `<div><span>Partenza (${esc(dal.split('-').reverse().slice(0, 2).join('/'))})</span><b>${eur(c.partenza)}</b></div>`
      + `<div><span>Patrimonio</span><b>${eur(c.partenza + c.netto)}</b><i class="${c.netto > 0 ? 'ok' : c.netto < 0 ? 'bad' : 'muted'}">${c.vinte + c.perse ? eurS(c.netto) + ' coi risultati' : 'nessuna giocata decisa'}</i></div>`
      + `<div><span>In gioco</span><b>${eur(c.inGioco)}</b><i class="muted">${c.aperte} giocate aperte</i></div>`
      + `<div><span>Decise</span><b>${c.vinte} vinte · ${c.perse} perse</b><i class="muted">solo singole</i></div></div>`;
  });
  dash.draw('sg-ragiona', (el) => {
    const t = meta('saggio', 'come_ragiona') || meta('saggio_superfici', 'come_ragiona');
    const V = rows('saggio_superfici') || [];
    el.innerHTML = (t ? `<p class="fir-sg-dice"><b>Come ragiona.</b> ${esc(t)}</p>` : '')
      + (V.length ? `<ul class="fir-sg-sup">${V.map((v) => `<li><b>${esc(v.superficie)}</b> <span class="fir-sg-chi">${fiducia(v)}</span><br><span class="muted">${esc(v.frase)}</span></li>`).join('')}</ul>` : '');
  });
  dash.draw('sg-giocate', (el) => {
    const c = conto(), P = rows('saggio_partite') || [];
    if (!c) { el.textContent = '—'; return; }
    const per = new Map();
    c.S.forEach((g) => { if (!per.has(g.partita)) per.set(g.partita, []); per.get(g.partita).push(g); });
    const fr = new Map(P.map((p) => [p.partita, p]));
    const ordine = [...new Set([...c.S.map((g) => g.partita)])];
    const passa = P.filter((p) => !per.has(p.partita) && p.calcio_inizio >= inizio());
    let h = '';
    ordine.forEach((p) => {
      const gs = per.get(p).slice().sort((a, b) => b.posta - a.posta);
      const tot = gs.reduce((s, g) => s + g.posta, 0);
      const net = gs.reduce((s, g) => s + c.st(g).netto, 0), decisa = gs.every((g) => c.st(g).s !== 'IN ATTESA');
      h += `<div class="fir-sg-card"><h3>${esc(p)} <span class="muted">· ${esc(quando(gs[0].calcio_inizio))} · ${eur(tot)}${decisa ? ` · <b class="${net >= 0 ? 'ok' : 'bad'}">${eurS(net)}</b>` : ''}</span></h3>`;
      if (fr.get(p)) h += `<p class="fir-sg-frase">${esc(fr.get(p).frase)}</p>`;
      h += '<ul class="fir-sg-gioc">' + gs.map((g) => {
        const x = c.st(g), n = giocata(g, p);
        return `<li class="${x.s === 'VINTA' ? 'v' : x.s === 'PERSA' ? 'p' : ''}"><span class="fir-sg-cod">${esc(n.cod)}</span> <b>${esc(n.txt)}</b> <span class="muted">@${num(g.quota)}</span><span class="fir-sg-posta">${eur(g.posta)}${x.s !== 'IN ATTESA' ? ` <i class="${x.s === 'VINTA' ? 'ok' : 'bad'}">${x.s === 'VINTA' ? 'vinta ' : 'persa '}${eurS(x.netto)}</i>` : ''}</span><br><span class="muted">${esc(g.perche || '')}</span></li>`;
      }).join('') + '</ul></div>';
    });
    if (passa.length) h += `<h3 class="fir-sg-h">Dove passa</h3>` + passa.map((p) => `<div class="fir-sg-card fir-sg-passa"><b>${esc(p.partita)}</b> <span class="muted">· ${esc(quando(p.calcio_inizio))}</span><p class="fir-sg-frase">${esc(p.frase)}</p></div>`).join('');
    el.innerHTML = h || '<p class="muted">Il Saggio non ha ancora giocate in questa giornata.</p>';
  });


  // ── esito di una giocata con un risultato (stesse regole dei conti: 90 minuti) ──
  const vince = (g, h, a) => {
    const t = h + a, s = g.sel;
    if (g.sup === '1X2') return s === '1' ? h > a : s === '2' ? a > h : h === a;
    if (g.sup === 'DC') return s === '1X' ? h >= a : s === 'X2' ? a >= h : h !== a;
    if (g.sup === 'OU') { const n = Number(s.slice(1)); return s[0] === 'O' ? t > n : t < n; }
    if (g.sup === 'BTTS') return s === 'YES' ? h > 0 && a > 0 : !(h > 0 && a > 0);
    return false;
  };
  const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');

  // ── Come sta andando: il Saggio contro tutti i conti, sulle stesse partite e su tutta la giornata ──
  dash.draw('sg-confronto', (el) => {
    const c = conto(), T = rows('ticket'), G = rows('gambe'), TL = rows('ticket_live'), PA = rows('partite'), PG = rows('per_giornata');
    if (!c || !T || !G || !TL || !PA) { el.textContent = '—'; return; }
    const ko = new Map(PA.map((p) => [p.partita, p.calcio_inizio]));
    const md = c.S.length ? c.S[0].giornata : null;
    const da = c.S.reduce((m, g) => (g.calcio_inizio < m ? g.calcio_inizio : m), '9999');
    const legs = d3.group(G, (l) => l.ticket), live = new Map(TL.map((t) => [t.ticket, t]));
    const acc = new Map();
    T.filter((t) => t.giornata === md).forEach((t) => {
      const ls = legs.get(t.ticket) || [];
      if (!ls.length || !ls.every((l) => (ko.get(l.partita) || '') >= da)) return;
      const a = acc.get(t.strategia) || { netto: 0, gioco: 0, vinti: 0, persi: 0, aperti: 0, posta: 0 };
      const l = live.get(t.ticket) || { stato_live: 'APERTO', vincita_live: 0 };
      a.posta += t.posta;
      if (l.stato_live === 'APERTO') { a.gioco += t.posta; a.aperti++; }
      else if (l.stato_live === 'VINTO') { a.netto += (l.vincita_live || 0) - t.posta; a.vinti++; }
      else { a.netto -= t.posta; a.persi++; }
      acc.set(t.strategia, a);
    });
    const tutta = new Map((PG || []).filter((r) => r.giornata === md).map((r) => [r.strategia, r]));
    const nomi = [...new Set([...(F.strategie ? F.strategie() : []), ...acc.keys()])];
    const R = nomi.map((n) => ({ n, a: acc.get(n) || { netto: 0, gioco: 0, vinti: 0, persi: 0, aperti: 0, posta: 0 }, t: tutta.get(n) })).sort((x, y) => y.a.netto - x.a.netto || x.n.localeCompare(y.n));
    const fine = R.every((r) => r.a.aperti === 0) && R.some((r) => r.a.vinti + r.a.persi > 0);
    const corto = (n) => n.replace('PORT-', '');
    el.innerHTML = `<p class="fir-sg-stato"><b>${fine ? 'A fine giornata' : 'In tempo reale'}</b> · MD${md}, sulle partite giocate dal Saggio (dalle ${esc(quando(da))} in poi), con i risultati salvati e inseriti. ${fine ? 'Tutte le giocate sono decise: è la classifica finale.' : 'Cambia a ogni risultato che salvi nella Giornata.'}</p>`
      + `<div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>Netto*</th><th>In gioco</th><th>V · P · A</th><th>MD${md}</th></tr></thead><tbody>`
      + R.map((r, i) => `<tr class="${r.n === 'SAGGIO' ? 'fir-sg-io' : ''}"><td><b>${i + 1}.</b> <span>${esc(corto(r.n))}</span></td><td class="n ${r.a.netto > 0 ? 'ok' : r.a.netto < 0 ? 'bad' : ''}">${r.a.vinti + r.a.persi ? eurS(r.a.netto) : '0 €'}</td><td class="n">${eur(r.a.gioco)}</td><td class="n">${r.a.vinti} · ${r.a.persi} · ${r.a.aperti}</td><td class="n ${r.t && r.t.netto > 0 ? 'ok' : r.t && r.t.netto < 0 ? 'bad' : ''}">${r.t ? eurS(r.t.netto) : '—'}</td></tr>`).join('')
      + `</tbody></table></div><p class="fir-sg-nota">* Netto sulle stesse partite del Saggio. V · P · A: ticket vinti, persi e aperti. Per gli altri conti contano i ticket con tutte le partite dalle ${esc(quando(da))} in poi, così il confronto è alla pari. La colonna MD${md} è tutta la giornata, che comprende anche le partite di venerdì e sabato pomeriggio, che il Saggio non ha giocato.</p>`;
  });


  // markdown semplice (## titoli, - elenchi, **grassetto**), sempre dopo l'escape
  const md = (t) => {
    const out = []; let ul = false;
    String(t || '').split(/\n/).forEach((r) => {
      const x = r.trim();
      const il = (z) => esc(z).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
      if (/^[-*] /.test(x)) { if (!ul) { out.push('<ul>'); ul = true; } out.push('<li>' + il(x.slice(2)) + '</li>'); return; }
      if (ul) { out.push('</ul>'); ul = false; }
      if (!x) return;
      if (/^#{1,4} /.test(x)) out.push('<h4>' + il(x.replace(/^#+ /, '')) + '</h4>');
      else out.push('<p>' + il(x) + '</p>');
    });
    if (ul) out.push('</ul>');
    return out.join('');
  };
  // quale forecast usa per ogni superficie: dal Saggio se lo scrive per la partita, se no dai suoi giudizi per superficie
  const forecastHtml = (gp) => {
    if (gp && Array.isArray(gp.forecast) && gp.forecast.length) {
      return '<ul class="fir-sg-fc">' + gp.forecast.map((f) => `<li><b>${esc(f.superficie)}</b>: usa <b>${esc(f.usato)}</b>${f.scartati ? ` <span class="muted">(non ${esc(Array.isArray(f.scartati) ? f.scartati.join(', ') : f.scartati)})</span>` : ''}${f.perche ? `<br><span class="muted">${esc(f.perche)}</span>` : ''}</li>`).join('') + '</ul>';
    }
    const V = rows('saggio_superfici') || [];
    if (!V.length) return '';
    return '<ul class="fir-sg-fc">' + V.map((v) => { const w = Math.round((v.peso_ai_modelli || 0) * 100); return `<li><b>${esc(v.superficie)}</b>: usa ${w === 0 ? '<b>il mercato</b> (Pinnacle senza margine)' : `<b>${w}% modelli</b> (${esc((v.primi_3 || []).join(', '))}) e ${100 - w}% mercato`}</li>`; }).join('') + '</ul>';
  };

  const su100 = (x) => (x == null ? '—' : Math.abs(x) < 0.05 ? '0 €' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + ' €');
  const corto = (n) => String(n).replace('PORT-', '');
  dash.draw('sg-matrici', (el) => {
    const C = rows('saggio_matrici_conti'), P = rows('saggio_matrici');
    if (!C || !P) { el.textContent = '—'; return; }
    const testo = meta('saggio_matrici_conti', 'verdetto_testo'), migl = meta('saggio_matrici_conti', 'migliorata'), fin = meta('saggio_matrici_conti', 'finita');
    const cambio = meta('saggio_matrici_conti', 'cosa_cambio'), md = meta('saggio_matrici_conti', 'giornata');
    let h = '';
    if (testo) h += `<div class="fir-sg-verdetto ${migl ? 'si' : 'no'}"><b>Il verdetto del Saggio, MD${esc(md)}${fin ? '' : ' (giornata in corso)'}: ${migl ? 'ha migliorato le matrici' : 'non le ha migliorate abbastanza'}.</b><p>${esc(testo)}</p>${cambio ? `<p><b>Cosa cambia:</b> ${esc(cambio)}</p>` : ''}</div>`;
    h += `<p class="fir-sg-stato">Per ogni conto, sulle partite della MD${esc(md)} dove giocano tutti e due: in quante partite la matrice del Saggio è meglio, quanto spesso finiscono in rosso, quanto rendono in media ogni 100 € (il giudice è lo stesso per tutti: il mercato Pinnacle senza margine sui risultati esatti) e, a risultati noti, quanto hanno fatto davvero.</p>`;
    h += `<div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>Saggio meglio</th><th>Rosso Saggio · conto</th><th>Atteso su 100 Saggio · conto</th><th>Fatto su 100 Saggio · conto</th></tr></thead><tbody>`
      + C.map((r) => `<tr><td><span>${esc(corto(r.conto))}</span></td><td class="n">${r.saggio_meglio} su ${r.partite}</td><td class="n"><b>${pct(r.rosso_medio_saggio)}</b> · ${pct(r.rosso_medio_conto)}</td><td class="n"><b>${su100(r.atteso_su_100_saggio)}</b> · ${su100(r.atteso_su_100_conto)}</td><td class="n">${r.partite_finite ? `<b class="${r.netto_su_100_saggio >= 0 ? 'ok' : 'bad'}">${su100(r.netto_su_100_saggio)}</b> · <span class="${r.netto_su_100_conto >= 0 ? 'ok' : 'bad'}">${su100(r.netto_su_100_conto)}</span> <span class="muted">(${r.partite_finite} finite)</span>` : '—'}</td></tr>`).join('')
      + '</tbody></table></div>';
    // superficie per superficie, sommando le partite
    const S = new Map();
    P.forEach((x) => Object.entries(x.superfici || {}).forEach(([sup, per]) => Object.entries(per).forEach(([conto, m]) => {
      const k = sup + '|' + conto, a = S.get(k) || { sup, conto, posta: 0, rosso: 0, att: 0, netto: 0, n: 0 };
      a.posta += m.posta || 0; a.rosso += (m.prob_rosso || 0) * (m.posta || 0); a.att += (m.atteso_su_100 || 0) * (m.posta || 0); a.netto += m.netto || 0; a.n++;
      S.set(k, a);
    })));
    const sups = [...new Set([...S.values()].map((a) => a.sup))];
    if (sups.length) {
      const conti = [...new Set([...S.values()].map((a) => a.conto))].sort((x, y) => (x === 'SAGGIO' ? -3 : x === 'LO STOLTO' ? -2 : x === 'SAGGIO-PREZZO' ? -1 : 0) - (y === 'SAGGIO' ? -3 : y === 'LO STOLTO' ? -2 : y === 'SAGGIO-PREZZO' ? -1 : 0) || x.localeCompare(y));
      const val = (sup, c) => { const a = S.get(sup + '|' + c); return a && a.posta ? { att: a.att / a.posta, rosso: a.rosso / a.posta } : null; };
      const posto = (sup, c) => { const v = val(sup, c); if (!v) return null; const tutti = conti.map((k) => val(sup, k)).filter(Boolean); return { pos: 1 + tutti.filter((x) => x.att > v.att + 1e-9).length, n: tutti.length }; };
      h += `<h4>Superficie per superficie: dove si collocano il Saggio e lo Stolto</h4><p class="fir-sg-stato">In ogni casella quanto rende in media ogni 100 € quel conto su quella superficie, con lo stesso giudice per tutti, e sotto quanto spesso finisce in rosso. Il bordo è il migliore della superficie.</p>`
        + `<div class="fir-sg-scroll"><table class="fir-sg-cf fir-sg-sxc"><thead><tr><th>Superficie</th>${conti.map((c) => `<th>${esc(corto(c))}</th>`).join('')}<th>Saggio</th><th>Stolto</th></tr></thead><tbody>`
        + sups.map((sup) => {
          const vs = conti.map((c) => val(sup, c)), best = Math.max(...vs.filter(Boolean).map((v) => v.att));
          const ps = posto(sup, 'SAGGIO'), pt = posto(sup, 'LO STOLTO');
          return `<tr><td><b>${esc(sup)}</b></td>` + vs.map((v, k) => v ? `<td class="n${Math.abs(v.att - best) < 1e-9 ? ' fir-sg-top' : ''}${conti[k] === 'SAGGIO' || conti[k] === 'LO STOLTO' ? ' fir-sg-noi' : ''}"><span class="${v.att > 0 ? 'ok' : v.att < 0 ? 'bad' : ''}">${su100(v.att)}</span><i>${pct(v.rosso)}</i></td>` : '<td class="n muted">—</td>').join('')
            + `<td class="n">${ps ? `<b>${ps.pos}°</b> su ${ps.n}` : '—'}</td><td class="n">${pt ? `<b>${pt.pos}°</b> su ${pt.n}` : '—'}</td></tr>`;
        }).join('') + '</tbody></table></div>';
    }
    h += `<p class="fir-sg-nota">Le multiple pesano per la loro parte (posta diviso gambe). Dove il conto SAGGIO non c'era ancora (partite prima di sabato sera) il Saggio è «in ombra»: la stessa regola su quelle partite, senza soldi veri. Partita per partita, sotto in «Cosa prevede».</p>`;
    el.innerHTML = h;
  });
  // ── Cosa prevede: per ogni partita le probabilità, i risultati più probabili e la sua matrice ──
  dash.draw('sg-prevede', (el) => {
    const P = rows('saggio_prevede'), c = conto();
    if (!P || !c) { el.textContent = '—'; return; }
    const fr = new Map((rows('saggio_partite') || []).map((p) => [p.partita, p.frase]));
    const man = F.manual ? F.manual() : new Map();
    const fin = new Map((rows('partite') || []).filter((p) => p.risultato).map((p) => [p.partita, p.risultato]));
    let primaScheda = 0;
    el.innerHTML = P.filter((x) => x.calcio_inizio >= inizio() || c.S.some((g) => g.partita === x.partita)).map((x) => {
      const pr = x.prob || {}, [ca, os] = x.partita.split('–').map((t) => t.trim());
      const gs = c.S.filter((g) => g.partita === x.partita);
      const top = Object.entries(x.griglia || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const m = man.get(x.partita), r = m ? [Number(m.casa), Number(m.ospiti)] : fin.get(x.partita) ? fin.get(x.partita).split(/[–-]/).map(Number) : null;
      let h = `<div class="fir-sg-card"><h3>${esc(x.partita)} <span class="muted">· ${esc(quando(x.calcio_inizio))}${r ? ` · finita <b>${r[0]}–${r[1]}</b>` : ''}</span></h3>`;
      h += `<div class="fir-sg-prob"><span>${esc(ca)} <b>${pct(pr['1X2 1'])}</b></span><span>pari <b>${pct(pr['1X2 X'])}</b></span><span>${esc(os)} <b>${pct(pr['1X2 2'])}</b></span><span>Over 2,5 <b>${pct(pr['OU O2.5'])}</b></span><span>GG <b>${pct(pr['BTTS YES'])}</b></span></div>`;
      const gp = (rows('saggio_partite') || []).find((z) => z.partita === x.partita);
      h += `<details class="fir-sg-perche-fc"><summary>Quale forecast usa e perché</summary>${forecastHtml(gp)}</details>`;
      if (gp && gp.scheda) h += `<details class="fir-sg-scheda"${primaScheda++ === 0 ? ' open' : ''}><summary>La scheda del Saggio</summary><div class="fir-sg-md">${md(gp.scheda)}</div></details>`;
      if (top.length) h += `<p class="fir-sg-frase">Risultati più probabili: ${top.map(([k, v]) => `<b>${esc(k.replace('-', '–'))}</b> ${pct(v)}`).join(', ')}.</p>`;
      if (gs.length) {
        let t = '<table class="fir-sg-mx" aria-label="Quanto vince o perde il Saggio per ogni risultato"><thead><tr><th>' + esc(ca.slice(0, 3)) + ' \\ ' + esc(os.slice(0, 3)) + '</th>' + [0, 1, 2, 3, 4].map((a) => `<th>${a}</th>`).join('') + '</tr></thead><tbody>';
        for (let hh = 0; hh <= 4; hh++) {
          t += `<tr><th>${hh}</th>`;
          for (let aa = 0; aa <= 4; aa++) {
            const v = gs.reduce((s, g) => s + (vince(g, hh, aa) ? g.posta * (g.quota - 1) : -g.posta), 0);
            const p = (x.griglia || {})[hh + '-' + aa];
            const k = v > 0.5 ? 'ok' : v < -0.5 ? 'bad' : 'zero';
            const forte = Math.min(1, Math.abs(v) / Math.max(1, gs.reduce((s, g) => s + g.posta, 0)));
            t += `<td class="${k}${r && r[0] === hh && r[1] === aa ? ' fir-sg-uscito' : ''}" style="--f:${(0.12 + 0.5 * forte).toFixed(2)}"><b>${eurS(v)}</b><i>${p != null ? pct(p) : ''}</i></td>`;
          }
          t += '</tr>';
        }
        h += t + '</tbody></table><p class="fir-sg-nota">In ogni casella quanto vince o perde il Saggio su questa partita se finisce così, e sotto la probabilità che le dà.' + (r ? ' Il bordo è il risultato uscito.' : '') + '</p>';
        const XM = (rows('saggio_matrici') || []).find((z) => z.partita === x.partita);
        if (XM) {
          const R = [['SAGGIO', XM.SAGGIO], ...Object.entries(XM.conti || {})].filter((r) => r[1]).sort((p, q) => (p[1].prob_rosso - q[1].prob_rosso) || (q[1].atteso_su_100 - p[1].atteso_su_100));
          h += `<h4>La sua matrice contro quella degli altri conti</h4><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>In gioco</th><th>Rosso</th><th>Atteso su 100</th><th>Peggiore su 100</th>${XM.risultato ? '<th>Fatto</th>' : ''}</tr></thead><tbody>`
            + R.map(([n, m]) => `<tr class="${n === 'SAGGIO' ? 'fir-sg-io' : ''}"><td><span>${esc(corto(n))}</span></td><td class="n">${eur(m.posta)}</td><td class="n">${pct(m.prob_rosso)}</td><td class="n ${m.atteso_su_100 > 0 ? 'ok' : m.atteso_su_100 < 0 ? 'bad' : ''}">${su100(m.atteso_su_100)}</td><td class="n">${su100(m.peggiore_su_100)}</td>${XM.risultato ? `<td class="n ${m.netto > 0 ? 'ok' : m.netto < 0 ? 'bad' : ''}">${eurS(m.netto)}</td>` : ''}</tr>`).join('')
            + '</tbody></table></div>';
        }
      } else if (fr.get(x.partita)) h += `<p class="fir-sg-frase">${esc(fr.get(x.partita))}</p>`;
      return h + '</div>';
    }).join('');
  });

  // ── Come è andato: le cinque varianti del Saggio, in ombra dalla MD5 ──
  dash.draw('sg-storia', (el) => {
    const V = rows('saggio_varianti'), H = rows('saggio_storia');
    if (!V || !H) { el.textContent = '—'; return; }
    const lg = V.some((v) => v.variante === 'SAGGIO') ? 'SAGGIO' : (meta('saggio_varianti', 'logica') || 'MATRICE');
    const mio = V.find((v) => v.variante === lg);
    const da = meta('saggio_varianti', 'dalla_giornata'), a = meta('saggio_varianti', 'alla_giornata');
    const DESC = { TRIO: 'i primi 3 modelli pesati, la media di quelli in mezzo, gli ultimi 3 fuori', PESI: 'tutti i modelli, pesati da quanto hanno indovinato', MERCATO: 'solo il prezzo giusto del mercato', CONSENSO: 'gioca solo se due terzi dei modelli sono d\'accordo', MATRICE: 'mercato su 1X2, modelli sui gol, poste su tutti i risultati insieme', PREZZO: 'gioca solo quando una quota è sopra il prezzo giusto di Pinnacle', SAGGIO: 'quello del conto vero: crede ai modelli solo dove battono il mercato, posta fissa per partita, meno rosso possibile' };
    const mds = [...new Set(H.map((r) => r.giornata))].sort((x, y) => x - y);
    const by = new Map(H.map((r) => [r.variante + '|' + r.giornata, r]));
    const ord = V.slice().sort((x, y) => y.saldo - x.saldo);
    let h = `<p class="fir-sg-stato">Prima di avere un conto vero, il Saggio ha giocato in ombra cinque modi di ragionare, dalla MD${esc(da)} alla MD${esc(a)}, ognuno con 10.000 €. Il conto vero usa <b>${esc(lg)}</b>${mio ? `, che rigiocato sul passato chiude a ${eur(mio.saldo)}` : ''}. Il CLV dice se la quota presa era migliore di quella di chiusura: positivo vuol dire battere il mercato.</p>`;
    h += `<div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Modo di ragionare</th><th>Saldo</th><th>Netto</th><th>Resa</th><th>Giocate (vinte)</th><th>CLV medio</th></tr></thead><tbody>`
      + ord.map((v) => `<tr class="${v.variante === lg ? 'fir-sg-io' : ''}"><td><b>${esc(v.variante)}</b><br><span class="muted">${esc(DESC[v.variante] || '')}</span></td><td class="n">${eur(v.saldo)}</td><td class="n ${v.netto > 0 ? 'ok' : 'bad'}">${eurS(v.netto)}</td><td class="n">${(v.roi * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%</td><td class="n">${v.giocate} (${v.vinte})</td><td class="n ${v.clv_medio > 0 ? 'ok' : 'bad'}">${(v.clv_medio * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%</td></tr>`).join('')
      + '</tbody></table></div>';
    h += `<h4>Giornata per giornata (netto)</h4><div class="fir-sg-scroll"><table class="fir-sg-cf fir-sg-md"><thead><tr><th></th>${mds.map((m) => `<th>MD${m}</th>`).join('')}</tr></thead><tbody>`
      + ord.map((v) => `<tr class="${v.variante === lg ? 'fir-sg-io' : ''}"><td><b>${esc(v.variante)}</b></td>${mds.map((m) => { const r = by.get(v.variante + '|' + m); const n = r ? r.netto : 0; return `<td class="n ${n > 0 ? 'ok' : n < 0 ? 'bad' : ''}">${r && r.decise ? eurS(n) : '—'}</td>`; }).join('')}</tr>`).join('')
      + '</tbody></table></div><p class="fir-sg-nota">Le giornate passate sono rigiocate con i dati che c\'erano prima di ogni giornata. Dalla MD16 il conto vero è quello sopra, in «Come sta andando».</p>';
    const MS = rows('saggio_matrici_storia') || [];
    if (MS.length) {
      const g = d3.groups(MS, (r) => r.giornata).sort((p, q) => p[0] - q[0]);
      h += `<h4>Le sue matrici contro quelle dei conti, giornata per giornata</h4><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Giornata</th><th>Conti migliorati</th><th>Rosso Saggio · altri</th><th>Atteso su 100 Saggio · altri</th><th>Fatto su 100 Saggio · altri</th></tr></thead><tbody>`
        + g.map(([md, rs]) => { const m = (f) => d3.mean(rs, (r) => r[f]); return `<tr><td>MD${md}</td><td class="n">${rs.filter((r) => r.migliorata).length} su ${rs.length}</td><td class="n"><b>${pct(m('rosso_medio_saggio'))}</b> · ${pct(m('rosso_medio_conto'))}</td><td class="n"><b>${su100(m('atteso_su_100_saggio'))}</b> · ${su100(m('atteso_su_100_conto'))}</td><td class="n"><b class="${m('netto_su_100_saggio') >= 0 ? 'ok' : 'bad'}">${su100(m('netto_su_100_saggio'))}</b> · ${su100(m('netto_su_100_conto'))}</td></tr>`; }).join('')
        + '</tbody></table></div><p class="fir-sg-nota">Per la MD14 e la MD15 il Saggio era in ombra: la sua regola applicata a quelle partite, senza soldi veri.</p>';
    }
    el.innerHTML = h;
  });

  // ── il secondo conto: SAGGIO-PREZZO (solo singole; esito con i risultati salvati o inseriti) ──
  const contoSemplice = (el, fonte, soloTesta) => {
    const R = rows(fonte);
    if (!R) { el.textContent = '—'; return; }
    const man = F.manual ? F.manual() : new Map();
    const fin = new Map((rows('partite') || []).filter((p) => p.risultato).map((p) => [p.partita, p.risultato.split(/[–-]/).map(Number)]));
    const ris = (p) => { const m = man.get(p); return m ? [Number(m.casa), Number(m.ospiti)] : fin.get(p) || null; };
    const ap = Number(meta(fonte, 'apertura')) || 10000;
    let netto = 0, gioco = 0, v = 0, pz = 0;
    const li = R.map((g) => {
      const r = ris(g.partita), n = giocata(g, g.partita);
      let st = '';
      if (r) { const ok = vince(g, r[0], r[1]); const x = ok ? g.posta * (g.quota - 1) : -g.posta; netto += x; ok ? v++ : pz++; st = ` <i class="${ok ? 'ok' : 'bad'}">${ok ? 'vinta' : 'persa'} ${eurS(x)}</i>`; } else gioco += g.posta;
      return `<li><span class="fir-sg-cod">${esc(n.cod)}</span> <b>${esc(g.partita)}</b>: ${esc(n.txt)} <span class="muted">@${num(g.quota)} · ${esc(quando(g.calcio_inizio))}</span><span class="fir-sg-posta">${eur(g.posta)}${st}</span><br><span class="muted">${g.perche ? esc(g.perche) : g.tipo ? `${esc(g.tipo)}${g.compari && g.compari.length ? ' · la giocano ' + esc(g.compari.map(corto).join(', ')) : ''}` : `Il prezzo giusto di Pinnacle la dà al ${Math.round(g.p * 100)}%: alla quota ${num(g.quota)} vale ${g.ev > 0 ? '+' : ''}${(g.ev * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%.`}</span></li>`;
    });
    const n = meta(fonte, 'clv_n') || 0, dopo = meta(fonte, 'giudizio_dopo') || 50;
    el.innerHTML = (soloTesta ? '' : `<p class="fir-sg-dice"><b>${esc(meta(fonte, 'conto') || 'SAGGIO-PREZZO')}.</b> ${esc(meta(fonte, 'come_ragiona') || '')}</p>`)
      + `<div class="fir-sg-kpi"><div><span>Partenza (${meta(fonte, 'dal') && String(meta(fonte, 'dal')) > '2026-12-20' ? (fonte === 'saggio_furbo' || fonte === 'saggio_geppetto' ? 'MD17' : String(meta(fonte, 'dal')).slice(8, 10) + '/' + String(meta(fonte, 'dal')).slice(5, 7)) : '19/12'})</span><b>${eur(ap)}</b></div><div><span>Patrimonio</span><b>${eur(ap + netto)}</b><i class="${netto > 0 ? 'ok' : netto < 0 ? 'bad' : 'muted'}">${v + pz ? eurS(netto) + ' coi risultati' : 'nessuna giocata decisa'}</i></div><div><span>In gioco</span><b>${eur(gioco)}</b><i class="muted">${R.length - v - pz} giocate aperte</i></div>${fonte === 'saggio_prezzo' ? `<div><span>Si giudica sul CLV</span><b>${n} su ${dopo}</b><i class="muted">giocate per il verdetto</i></div>` : `<div><span>Partite giocate</span><b>${new Set(R.map((g) => g.partita)).size}</b><i class="muted">al massimo ${fonte === 'saggio_geppetto' ? 4 : fonte === 'saggio_furbo' ? 3 : 2} giocate a partita</i></div>`}</div>`
      + (soloTesta ? '' : li.length ? `<ul class="fir-sg-gioc">${li.join('')}</ul>` : '<p class="muted">Ancora nessuna giocata.</p>');
  };
  dash.draw('sg-prezzo', (el) => contoSemplice(el, 'saggio_prezzo'));
  dash.draw('sg-stolto', (el) => contoSemplice(el, 'saggio_stolto'));

  // ── ogni conto contro gli altri e contro il migliore, superficie per superficie (dal Saggio, giornate finite) ──
  dash.draw('sg-tabella', (el) => {
    const R = rows('saggio_tabella');
    if (!R || !R.length) { el.textContent = '—'; return; }
    const sups = ['1X2', 'OU1.5', 'OU2.5', 'OU3.5', 'BTTS'].filter((k) => R.some((r) => r.superfici && r.superfici[k]));
    const NOME = { '1X2': '1X2 e DC', 'OU1.5': 'O/U 1,5', 'OU2.5': 'O/U 2,5', 'OU3.5': 'O/U 3,5', BTTS: 'GG/NG' };
    const cols = [...sups, 'totale'];
    const v = (r, k) => (k === 'totale' ? r.totale : r.superfici && r.superfici[k]);
    const best = {}; cols.forEach((k) => { const xs = R.map((r) => v(r, k)).filter((x) => x && x.giocate); best[k] = xs.length ? Math.max(...xs.map((x) => x.netto_su_100)) : null; });
    const noi = (n) => /^(SAGGIO|LO STOLTO)/.test(n);
    const ord = R.slice().sort((a, b) => (b.totale ? b.totale.netto_su_100 : -1e9) - (a.totale ? a.totale.netto_su_100 : -1e9));
    const gs = meta('saggio_tabella', 'giornate') || [];
    const GE = rows('saggio_geppetto_storia');
    const controGe = (nome) => {
      const x = (GE || []).find((g) => g.conto === String(nome).replace(' (in ombra)', ''));
      if (!x || x.scarto_su_100 == null) return '<td class="n muted">—</td>';
      return `<td class="n"><span class="${x.scarto_su_100 > 0 ? 'ok' : x.scarto_su_100 < 0 ? 'bad' : ''}">${su100(x.scarto_su_100)}</span><i>vinte ${x.giornate_vinte_contro_geppetto} giornate su ${x.giornate}</i></td>`;
    };
    el.innerHTML = `<p class="fir-sg-stato">Sulle giornate finite (MD${esc(gs.join(', MD'))}): per ogni conto quanto ha fatto ogni 100 € giocati, superficie per superficie, e sotto il posto fra tutti i conti. Il bordo è il migliore della superficie. Le righe «in ombra» sono la regola del Saggio e dello Stolto rigiocata su quelle giornate; quelle «dal vivo» si aggiungono da sole quando finiscono le partite.</p>`
      + `<div class="fir-sg-scroll"><table class="fir-sg-cf fir-sg-sxc"><thead><tr><th>Conto</th>${cols.map((k) => `<th>${k === 'totale' ? 'Totale' : NOME[k] || esc(k)}</th>`).join('')}${GE ? '<th>Contro Geppetto</th>' : ''}</tr></thead><tbody>`
      + ord.map((r) => `<tr class="${noi(r.conto) ? 'fir-sg-io' : ''}"><td><span>${esc(corto(r.conto))}</span></td>` + cols.map((k) => {
        const x = v(r, k), cm = r.contro_il_migliore && r.contro_il_migliore[k];
        if (!x || !x.giocate) return '<td class="n muted">—</td>';
        return `<td class="n${best[k] != null && Math.abs(x.netto_su_100 - best[k]) < 1e-9 ? ' fir-sg-top' : ''}"><span class="${x.netto_su_100 > 0 ? 'ok' : x.netto_su_100 < 0 ? 'bad' : ''}">${su100(x.netto_su_100)}</span><i>${cm ? `${cm.posto}° su ${cm.su}` : ''} · ${x.giocate} gioc.</i></td>`;
      }).join('') + (GE ? controGe(r.conto) : '') + '</tr>').join('') + '</tbody></table></div>'
      + `<p class="fir-sg-nota">${esc(meta('saggio_tabella', 'nota') || '')}${GE ? ' «Contro Geppetto»: quanto il conto ha fatto meglio (o peggio) del suo gemello di mercato ogni 100 € giocati, nelle giornate in ombra; i dettagli in «Come sarebbe andato Geppetto».' : ''}</p>`;
  });

  // ── la fascia del Saggio in cima alle pagine ──
  dash.draw('sg-banda', (el) => {
    const c = conto();
    if (!c) { el.replaceChildren(); return; } // mai hidden: un disegno nascosto non si ridisegna più
    const ora = Date.now();
    const pross = c.S.filter((g) => Date.parse(g.calcio_inizio) > ora - 2 * 3600e3 && c.st(g).s === 'IN ATTESA');
    const p0 = pross.length ? pross.reduce((m, g) => (g.calcio_inizio < m.calcio_inizio ? g : m)).partita : null;
    const gs = p0 ? c.S.filter((g) => g.partita === p0) : [];
    const V = rows('saggio_superfici') || [];
    const sup = V.length ? V.map((v) => `${v.codice === '1X2' ? '1X2' : v.superficie.replace('Over/Under ', 'O/U ')}: ${fiducia(v)}`).slice(0, 3).join(' · ') : '';
    const link = '../saggio/index.html';
    const lab = !!F.legStates;
    if (!lab) { el.innerHTML = `<div class="fir-sg-banda-in"><b class="fir-sg-banda-t">Il Saggio</b><span>${esc(sup)}</span>${p0 ? `<span>Prossima: <b>${esc(p0)}</b> ${gs.map((g) => esc(giocata(g, p0).cod)).join(', ')}</span>` : ''}<a class="fir-sg-banda-a" href="${esc(link)}">Apri il Saggio ›</a></div>`; return; }
    el.innerHTML = `<div class="fir-sg-banda-in"><b class="fir-sg-banda-t">Il Saggio</b>`
      + `<span><b>${eur(c.partenza + c.netto)}</b> <i class="${c.netto > 0 ? 'ok' : c.netto < 0 ? 'bad' : 'muted'}">${c.vinte + c.perse ? eurS(c.netto) : 'dal 19/12'}</i></span>`
      + `<span>${eur(c.inGioco)} in gioco · ${c.aperte} aperte</span>`
      + (p0 ? `<span>Prossima: <b>${esc(p0)}</b> ${gs.map((g) => esc(giocata(g, p0).cod)).join(', ')}</span>` : '')
      + (sup && !p0 ? `<span>${esc(sup)}</span>` : '')
      + `<a class="fir-sg-banda-a" href="${esc(link)}">Apri il Saggio ›</a></div>`;
  });

  // ── Laboratorio, Giornata: la riga «Il Saggio gioca» in ogni partita (la chiama simula.js) ──
  // sotto ogni partita: una riga per conto del Saggio (gioca / non gioca, e perché)
  const risultatoDi = () => {
    const man = F.manual ? F.manual() : new Map();
    const fin = new Map((rows('partite') || []).filter((x) => x.risultato).map((x) => [x.partita, x.risultato.split(/[–-]/).map(Number)]));
    return (p) => { const m = man.get(p); return m ? [Number(m.casa), Number(m.ospiti)] : fin.get(p) || null; };
  };
  const rigaConto = (nome, gs, quando0, kick, motivo, ancora, stato) => {
    if (!gs.length && !(kick && kick >= quando0)) return null;
    const d = document.createElement('div');
    d.className = 'fir-sg-riga';
    const link = ` <a href="../saggio/index.html#${ancora}" class="fir-sg-link">perché ›</a>`;
    d.innerHTML = gs.length
      ? `<b>${esc(nome)} gioca</b> ` + gs.slice().sort((x, y) => y.posta - x.posta).map((g) => { const s = stato(g); return `<span class="fir-sg-cod${s === 'VINTA' ? ' v' : s === 'PERSA' ? ' p' : ''}">${esc(giocata(g, g.partita).cod)} · ${eur(g.posta)}</span>`; }).join(' ') + link
      : `<b>${esc(nome)} non gioca</b> <span class="muted">${esc(motivo)}</span>` + link;
    return d;
  };
  F.sgRiga = (card, p) => {
    const c = conto();
    const fr = (rows('saggio_partite') || []).find((x) => x.partita === p);
    const kick = (fr && fr.calcio_inizio) || ((rows('partite') || []).find((x) => x.partita === p) || {}).calcio_inizio || '';
    const ris = risultatoDi();
    const statoSemplice = (g) => { const r = ris(g.partita); return r ? (vince(g, r[0], r[1]) ? 'VINTA' : 'PERSA') : 'IN ATTESA'; };
    const righe = [];
    if (c) righe.push(rigaConto('Il Saggio', c.S.filter((g) => g.partita === p), inizio(), fr ? fr.calcio_inizio : '', 'nessun prezzo abbastanza buono', 'sg-partite', (g) => c.st(g).s));
    const PZ = rows('saggio_prezzo');
    if (PZ) righe.push(rigaConto('Saggio-Prezzo', PZ.filter((g) => g.partita === p), String(meta('saggio_prezzo', 'dal') || '9999'), kick, `nessuna quota 1xBet almeno ${meta('saggio_prezzo', 'soglia') ? Math.round(Number(meta('saggio_prezzo', 'soglia')) * 100) : 1}% sopra il prezzo giusto di Pinnacle`, 'sg-partite', statoSemplice));
    const ST = rows('saggio_stolto');
    if (ST) righe.push(rigaConto('Lo Stolto', ST.filter((g) => g.partita === p), String(meta('saggio_stolto', 'dal') || '9999'), kick, 'nessuna selezione abbastanza votata con quota fra 1,40 e 4,00', 'sg-partite', statoSemplice));
    righe.filter(Boolean).forEach((d) => card.appendChild(d));
  };


  // ── Partita per partita (Saggio e Stolto): una riga da aprire per ogni partita ──
  const mxHtml = (gs, griglia, r, ca, os, chi) => {
    let t = '<div class="fir-sg-scroll"><table class="fir-sg-mx" aria-label="Quanto vince o perde ' + esc(chi) + ' per ogni risultato"><thead><tr><th>' + esc(ca.slice(0, 3)) + ' \\ ' + esc(os.slice(0, 3)) + '</th>' + [0, 1, 2, 3, 4].map((a) => `<th>${a}</th>`).join('') + '</tr></thead><tbody>';
    const tot = Math.max(1, gs.reduce((s, g) => s + g.posta, 0));
    for (let hh = 0; hh <= 4; hh++) {
      t += `<tr><th>${hh}</th>`;
      for (let aa = 0; aa <= 4; aa++) {
        const v = gs.reduce((s, g) => s + (vince(g, hh, aa) ? g.posta * (g.quota - 1) : -g.posta), 0);
        const pr = griglia ? griglia[hh + '-' + aa] : null;
        const k = v > 0.5 ? 'ok' : v < -0.5 ? 'bad' : 'zero';
        t += `<td class="${k}${r && r[0] === hh && r[1] === aa ? ' fir-sg-uscito' : ''}" style="--f:${(0.12 + 0.5 * Math.min(1, Math.abs(v) / tot)).toFixed(2)}"><b>${eurS(v)}</b>${pr != null ? `<i>${pct(pr)}</i>` : ''}</td>`;
      }
      t += '</tr>';
    }
    return t + `</tbody></table></div><p class="fir-sg-nota">In ogni casella quanto vince o perde ${esc(chi)} su questa partita se finisce così${griglia ? ', e sotto la probabilità che le dà il Saggio' : ''}.${r ? ' Il bordo è il risultato uscito.' : ''}</p>`;
  };
  const confrontoHtml = (partita, io) => {
    const XM = (rows('saggio_matrici') || []).find((z) => z.partita === partita);
    if (!XM) return '';
    const R = [['SAGGIO', XM.SAGGIO], ...Object.entries(XM.conti || {})].filter((x) => x[1]).sort((p, q) => (p[1].prob_rosso - q[1].prob_rosso) || (q[1].atteso_su_100 - p[1].atteso_su_100));
    return `<details class="fir-sg-perche-fc"><summary>La sua matrice contro quella degli altri conti</summary><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>In gioco</th><th>Rosso</th><th>Atteso su 100</th><th>Peggiore su 100</th>${XM.risultato ? '<th>Fatto</th>' : ''}</tr></thead><tbody>`
      + R.map(([n, m]) => `<tr class="${n === io || n === 'LO STOLTO' || n === 'SAGGIO-PREZZO' ? 'fir-sg-io' : ''}"><td><span>${esc(corto(n))}</span></td><td class="n">${eur(m.posta)}</td><td class="n">${pct(m.prob_rosso)}</td><td class="n ${m.atteso_su_100 > 0 ? 'ok' : m.atteso_su_100 < 0 ? 'bad' : ''}">${su100(m.atteso_su_100)}</td><td class="n">${su100(m.peggiore_su_100)}</td>${XM.risultato ? `<td class="n ${m.netto > 0 ? 'ok' : m.netto < 0 ? 'bad' : ''}">${eurS(m.netto)}</td>` : ''}</tr>`).join('')
      + '</tbody></table></div><p class="fir-sg-nota">Rosso: probabilità di chiudere la partita in perdita. Il giudice è il prezzo di Pinnacle senza margine.</p></details>';
  };
  // i tre conti del Saggio, con le stesse regole di stato
  const conti3 = () => {
    const c = conto(), ris = risultatoDi();
    const semplice = (g) => { const r = ris(g.partita); if (!r) return { s: 'IN ATTESA', netto: 0 }; const ok = vince(g, r[0], r[1]); return { s: ok ? 'VINTA' : 'PERSA', netto: ok ? g.posta * (g.quota - 1) : -g.posta }; };
    return {
      ris,
      saggio: c ? { nome: 'Il Saggio', G: c.S, stato: (g) => c.st(g), dal: inizio(), io: 'SAGGIO', non: 'nessun prezzo abbastanza buono su questa partita' } : null,
      stolto: rows('saggio_stolto') ? { nome: 'Lo Stolto', G: rows('saggio_stolto'), stato: semplice, dal: String(meta('saggio_stolto', 'dal') || '9999'), io: 'LO STOLTO', non: 'nessuna selezione abbastanza votata con quota fra 1,40 e 4,00' } : null,
      furbo: (rows('saggio_furbo') || rows('saggio_furbo_partite')) ? (() => {
        const L = rows('saggio_furbo') || [], vivi = new Set(L.map((g) => g.partita));
        const O = (rows('saggio_furbo_partite') || []).filter((x) => !vivi.has(x.partita)).flatMap((x) => (x.furbo || []).map((b) => ({ ...b, partita: x.partita, calcio_inizio: x.calcio_inizio, ombra: true })));
        return { nome: 'Il Furbo', G: L.concat(O), stato: semplice, dal: '0000', io: 'IL FURBO', non: 'nessuna giocata nel cesto dei conti' };
      })() : null,
      prezzo: rows('saggio_prezzo') ? { nome: 'Saggio-Prezzo', G: rows('saggio_prezzo'), stato: semplice, dal: String(meta('saggio_prezzo', 'dal') || '9999'), io: 'SAGGIO-PREZZO', non: "nessuna quota 1xBet almeno l'1% sopra il prezzo giusto di Pinnacle" } : null,
    };
  };
  // ── il Furbo (20/12): pesca dalle giocate di tutti i conti; prima della MD17 si vede solo in ombra ──
  const furboDi = (P) => {
    const live = (rows('saggio_furbo') || []).filter((g) => g.partita === P);
    if (live.length) return { gs: live, ombra: false };
    const x = (rows('saggio_furbo_partite') || []).find((z) => z.partita === P);
    return x && x.furbo && x.furbo.length ? { gs: x.furbo, ombra: true } : null;
  };
  // i conti fuori dal laboratorio con giocate su P, per il tabellone di ogni conto
  F.sgConti = (P) => {
    const K = conti3(), out = [];
    const add = (k, chiave, corto) => { if (!k) return; const gs = k.G.filter((g) => g.partita === P); if (gs.length) out.push({ nome: k.nome, chiave, corto, gs }); };
    add(K.saggio, 'SAGGIO', 'Saggio'); add(K.prezzo, 'SAGGIO-PREZZO', 'Saggio-Prezzo'); add(K.stolto, 'LO STOLTO', 'Stolto');
    const fu = furboDi(P);
    if (fu) out.push({ nome: 'Il Furbo', chiave: 'IL FURBO', corto: 'Furbo', gs: fu.gs, ombra: fu.ombra });
    return out;
  };
  F.sgVince = (g, h, a) => vince(g, h, a);
  F.sgCod = (g, P) => giocata(g, P).cod;
  F.sgProb = (P, h, a) => { const pv = (rows('saggio_prevede') || []).find((z) => z.partita === P); return pv && pv.griglia ? pv.griglia[h + '-' + a] : null; };
  const furboExtra = (P, X, fu, r) => {
    const [ca, os] = P.split("–").map((t) => t.trim());
    const net = r ? fu.gs.reduce((t, g) => t + (vince(g, r[0], r[1]) ? g.posta * (g.quota - 1) : -g.posta), 0) : null;
    let h = '';
    const C = X.chi_vince_di_piu || {};
    if (Object.keys(C).length) {
      let t = `<details class="fir-sg-perche-fc" open><summary>Chi vince di più se finisce così</summary><div class="fir-sg-scroll"><table class="fir-sg-mx fir-sg-chivince" aria-label="Per ogni risultato il conto che guadagna di più ogni 100 euro giocati"><thead><tr><th>${esc(ca.slice(0, 3))} \\ ${esc(os.slice(0, 3))}</th>` + [0, 1, 2, 3, 4].map((a) => `<th>${a}</th>`).join('') + '</tr></thead><tbody>';
      for (let hh = 0; hh <= 4; hh++) {
        t += `<tr><th>${hh}</th>`;
        for (let aa = 0; aa <= 4; aa++) {
          const c = C[hh + '-' + aa];
          t += c ? `<td class="${c.su_100 > 0 ? 'ok' : c.su_100 < 0 ? 'bad' : 'zero'}${r && r[0] === hh && r[1] === aa ? ' fir-sg-uscito' : ''}" style="--f:${(0.12 + 0.5 * Math.min(1, Math.abs(c.su_100) / 150)).toFixed(2)}"><b>${esc(corto(c.conto).replace('LO STOLTO', 'Stolto').replace('SAGGIO-PREZZO', 'S-Prezzo').replace('SAGGIO', 'Saggio'))}</b><i>${su100(Math.round(c.su_100))}</i></td>` : '<td></td>';
        }
        t += '</tr>';
      }
      t += `</tbody></table></div><p class="fir-sg-nota">In ogni casella il conto che con quel risultato guadagna di più ogni 100 € giocati. Prendere per ogni risultato il conto migliore renderebbe in media ${su100(X.inviluppo_atteso_su_100)} ogni 100 €, ma non si può comprare: la casella verde di un conto costa la sua posta, che si perde nelle caselle dove quel conto perde. Sommare giocate somma anche i loro valori attesi. Il Furbo sceglie la miscela, non il meglio di ogni casella: ${su100(X.stat.atteso_su_100)} ogni 100 €.</p></details>`;
      h += t;
    }
    const AL = X.altri_tetti || [];
    if (AL.length) {
      h += `<details class="fir-sg-perche-fc"><summary>Con un altro tetto al rosso</summary><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Rosso al massimo</th><th>Giocherebbe</th><th>Rosso</th><th>Atteso su 100</th>${r ? '<th>Fatto</th>' : ''}</tr></thead><tbody>`
        + [{ tetto_rosso: X.tetto_rosso, giocate: fu.gs.map((g) => `${g.sup} ${g.sel} @${g.quota} ${g.posta}€`), prob_rosso: X.stat.prob_rosso, atteso_su_100: X.stat.atteso_su_100, netto: net, io: true }, ...AL]
          .sort((p, q) => p.tetto_rosso - q.tetto_rosso)
          .map((a) => `<tr class="${a.io ? 'fir-sg-io' : ''}"><td><span>${pct(a.tetto_rosso)}${a.io ? ' (il suo)' : ''}</span></td><td>${esc(a.giocate.map((x) => { const m = x.match(/^(\S+) (\S+) @(\S+) (\S+)€$/); return m ? `${giocata({ sup: m[1], sel: m[2] }, P).cod} ${eur(Number(m[4]))}` : x; }).join(' + '))}</td><td class="n">${pct(a.prob_rosso)}</td><td class="n ${a.atteso_su_100 > 0 ? 'ok' : a.atteso_su_100 < 0 ? 'bad' : ''}">${su100(a.atteso_su_100)}</td>${r ? `<td class="n ${a.netto > 0 ? 'ok' : a.netto < 0 ? 'bad' : ''}">${a.netto == null ? '—' : eurS(a.netto)}</td>` : ''}</tr>`).join('')
        + '</tbody></table></div><p class="fir-sg-nota">Più rosso permesso di solito vuol dire più atteso: si accetta di perdere più spesso per vincere di più quando va bene.</p></details>';
    }
    h += `<details class="fir-sg-perche-fc"><summary>Il cesto: tutte le giocate dei conti su questa partita</summary><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Giocata</th><th>Quota 1xBet</th><th>Il Saggio la vede</th><th>Valore</th><th>La propongono</th></tr></thead><tbody>`
      + X.cesto.map((c) => { const [sp, sl] = c.giocata.split(' '); const scelta = fu.gs.some((g) => g.sup === sp && g.sel === sl); return `<tr class="${scelta ? 'fir-sg-io' : ''}"><td><span>${esc(giocata({ sup: sp, sel: sl }, P).cod)}</span></td><td class="n">${num(c.quota)}</td><td class="n">${pct(c.p)}</td><td class="n ${c.valore > 0 ? 'ok' : c.valore < 0 ? 'bad' : ''}">${c.valore > 0 ? '+' : ''}${(c.valore * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%</td><td>${esc(c.da.map(corto).join(', '))}</td></tr>`; }).join('')
      + '</tbody></table></div><p class="fir-sg-nota">Evidenziate le giocate che il Furbo ha preso. Valore: quanto rende ogni euro con le probabilità del Saggio alla quota di 1xBet.</p></details>';
    return h;
  };
  const furboHtml = (P, r, pv, ca, os, soloExtra) => {
    const X = (rows('saggio_furbo_partite') || []).find((z) => z.partita === P), fu = furboDi(P);
    if (!X || !fu) return '';
    const S = X.conti || {}, A = S.SAGGIO, B = S['LO STOLTO'];
    const net = r ? fu.gs.reduce((t, g) => t + (vince(g, r[0], r[1]) ? g.posta * (g.quota - 1) : -g.posta), 0) : null;
    if (soloExtra) return furboExtra(P, X, fu, r) ? `<div class="fir-sg-furbo"><h4>Il Furbo da vicino</h4>${furboExtra(P, X, fu, r)}</div>` : '';
    let h = `<div class="fir-sg-furbo"><h4>Il Furbo${net != null ? ` <b class="${net > 0 ? 'ok' : net < 0 ? 'bad' : ''}">${eurS(net)}</b>` : ''}${fu.ombra ? ' <span class="muted">in ombra: il suo conto parte dalla MD17</span>' : ''}</h4>`;
    h += `<p class="fir-sg-frase">Mette nello stesso cesto le giocate di tutti i conti su questa partita (${X.cesto.length} selezioni diverse, tutte le superfici), prova ogni miscela di 1, 2 o 3 e ogni modo di dividere ${eur(X.budget)}, e tiene quella che rende di più con le probabilità del Saggio, con al massimo il ${pct(X.tetto_rosso)} di rischio di chiudere in rosso.</p>`;
    h += '<ul class="fir-sg-gioc">' + fu.gs.map((g) => {
      const n = giocata(g, P), ok = r ? vince(g, r[0], r[1]) : null;
      return `<li class="${ok === true ? 'v' : ok === false ? 'p' : ''}"><span class="fir-sg-cod">${esc(n.cod)}</span> <b>${esc(n.txt)}</b> <span class="muted">@${num(g.quota)}</span><span class="fir-sg-posta">${eur(g.posta)}</span><br><span class="muted">La propongono ${esc((g.da || []).map(corto).join(', '))}. Il Saggio la vede al ${Math.round(g.p * 100)}%: alla quota ${num(g.quota)} vale ${g.ev > 0 ? '+' : ''}${(g.ev * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%.</span></li>`;
    }).join('') + '</ul>';
    if (X.nota) h += `<p class="fir-sg-nota">${esc(X.nota)}.</p>`;
    h += `<p class="fir-sg-dice"><b>Contro gli altri, ogni 100 € giocati.</b> Rischio di chiudere in rosso: Furbo <b>${pct(X.stat.prob_rosso)}</b>${A ? `, Saggio ${pct(A.prob_rosso)}` : ''}${B ? `, Stolto ${pct(B.prob_rosso)}` : ''}. Atteso: Furbo <b>${su100(X.stat.atteso_su_100)}</b>${A ? `, Saggio ${su100(A.atteso_su_100)}` : ''}${B ? `, Stolto ${su100(B.atteso_su_100)}` : ''}. <span class="muted">Giudice: la griglia dei risultati del Saggio.</span></p>`;
    h += mxHtml(fu.gs, pv ? pv.griglia : null, r, ca, os, 'il Furbo');
    h += furboExtra(P, X, fu, r) + '<p class="fir-hint"><a href="../saggio/index.html#sg-furbo">Come sarebbe andato il Furbo nelle giornate passate ›</a></p>';
    return h + '</div>';
  };
  const chipsDi = (k, gs) => gs.length ? gs.map((g) => { const s = k.stato(g).s; return `<span class="fir-sg-cod${s === 'VINTA' ? ' v' : s === 'PERSA' ? ' p' : ''}">${esc(giocata(g, g.partita).cod)} · ${eur(g.posta)}</span>`; }).join(' ') : '<span class="muted">non gioca</span>';
  const colonna = (k, x, r, pv, ca, os, conMx) => {
    const gs = k.G.filter((g) => g.partita === x.partita).sort((a, b) => b.posta - a.posta);
    const net = gs.reduce((s, g) => s + k.stato(g).netto, 0);
    let h = `<div class="fir-sg-col"><h4>${esc(k.nome)}${r && gs.length ? ` <b class="${net > 0 ? 'ok' : net < 0 ? 'bad' : ''}">${eurS(net)}</b>` : ''}${gs.some((g) => g.ombra) ? ' <span class="muted">in ombra</span>' : ''}</h4>`;
    if (gs.some((g) => g.ombra)) h += '<p class="fir-sg-nota">In ombra: cosa avrebbe giocato, senza soldi. Il suo conto parte dalla MD17.</p>';
    const nt = (rows('saggio_note') || []).find((z) => z.conto === k.io && z.partita === x.partita);
    if (nt) h += `<p class="fir-sg-nota"><b>Nota:</b> ${esc(String(nt.nota).replace(/alle (\d{1,2}):(\d{2}) UTC/, (m, hh, mm) => `alle ${(Number(hh) + 1) % 24}:${mm} (ora italiana)`))}</p>`;
    if (gs.length) {
      h += '<ul class="fir-sg-gioc">' + gs.map((g) => {
        const st = k.stato(g), n = giocata(g, x.partita);
        const why = g.perche || (g.p != null ? `Il prezzo giusto di Pinnacle la dà al ${Math.round(g.p * 100)}%: alla quota ${num(g.quota)} vale ${g.ev > 0 ? '+' : ''}${(g.ev * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%.` : '');
        return `<li class="${st.s === 'VINTA' ? 'v' : st.s === 'PERSA' ? 'p' : ''}"><span class="fir-sg-cod">${esc(n.cod)}</span> <b>${esc(n.txt)}</b> <span class="muted">@${num(g.quota)}${g.voti != null ? ` · ${String(g.voti).replace('.', ',')} voti` : ''}</span><span class="fir-sg-posta">${eur(g.posta)}${st.s !== 'IN ATTESA' ? ` <i class="${st.s === 'VINTA' ? 'ok' : 'bad'}">${st.s === 'VINTA' ? 'vinta ' : 'persa '}${eurS(st.netto)}</i>` : ''}</span><br><span class="muted">${esc(why)}</span></li>`;
      }).join('') + '</ul>';
      if (conMx) h += mxHtml(gs, pv ? pv.griglia : null, r, ca, os, k.nome.replace(/^Il /, 'il ').replace(/^Lo /, 'lo '));
    } else h += `<p class="fir-sg-frase">Non gioca: ${esc(k.non)}.</p>`;
    return h + '</div>';
  };
  dash.draw('sg-pp', (el) => {
    const K = conti3(), P = rows('saggio_partite');
    if (!K.saggio || !P) { el.textContent = '—'; return; }
    const PV = new Map((rows('saggio_prevede') || []).map((x) => [x.partita, x]));
    const due = [K.saggio, K.stolto, K.furbo].filter(Boolean);
    const lista = P.filter((x) => due.some((k) => x.calcio_inizio >= k.dal || k.G.some((g) => g.partita === x.partita))).sort((a, b) => (a.calcio_inizio < b.calcio_inizio ? -1 : 1));
    el.innerHTML = lista.map((x) => {
      const [ca, os] = x.partita.split('–').map((t) => t.trim());
      const r = K.ris(x.partita), pv = PV.get(x.partita);
      const riga = (k) => `<span class="fir-sg-pp-r"><b>${k === K.saggio ? 'Saggio' : k === K.stolto ? 'Stolto' : 'Furbo'}</b> ${chipsDi(k, k.G.filter((g) => g.partita === x.partita).sort((a, b) => b.posta - a.posta))}</span>`;
      let h = `<details class="fir-sg-pp"><summary><span class="fir-sg-pp-t"><b>${esc(x.partita)}</b> <span class="muted">${esc(quando(x.calcio_inizio))}${r ? ` · finita <b>${r[0]}–${r[1]}</b>` : ''}</span></span>${due.map(riga).join('')}</summary><div class="fir-sg-pp-b">`;
      if (x.frase) h += `<p class="fir-sg-frase"><b>Il Saggio:</b> ${esc(x.frase)}</p>`;
      const XM = (rows('saggio_matrici') || []).find((z) => z.partita === x.partita);
      const XF = (rows('saggio_furbo_partite') || []).find((z) => z.partita === x.partita);
      if (XM && XM.SAGGIO && XM.conti && XM.conti['LO STOLTO']) {
        const A = XM.SAGGIO, B = XM.conti['LO STOLTO'], C = XF && XF.stat ? { prob_rosso: XF.stat.prob_rosso, atteso_su_100: XF.stat.atteso_su_100, peggiore_su_100: XF.posta ? 100 * XF.stat.peggiore / XF.posta : null } : null;
        const fu = (f) => (C ? `, Furbo <b>${f(C)}</b>` : '');
        h += `<p class="fir-sg-dice"><b>La differenza in breve.</b> Rischio di chiudere in rosso: Saggio <b>${pct(A.prob_rosso)}</b>, Stolto <b>${pct(B.prob_rosso)}</b>${fu((c) => pct(c.prob_rosso))}. Atteso ogni 100 € giocati: Saggio <b>${su100(A.atteso_su_100)}</b>, Stolto <b>${su100(B.atteso_su_100)}</b>${fu((c) => su100(c.atteso_su_100))}. Nel caso peggiore: Saggio ${su100(A.peggiore_su_100)}, Stolto ${su100(B.peggiore_su_100)}${C ? `, Furbo ${su100(C.peggiore_su_100)}` : ''}.${XM.risultato ? ` Com'è finita: Saggio <b>${eurS(A.netto)}</b>, Stolto <b>${eurS(B.netto)}</b>${XF && XF.netto != null ? `, Furbo <b>${eurS(XF.netto)}</b>${XF.furbo && !(rows('saggio_furbo') || []).some((g) => g.partita === x.partita) ? ' (in ombra)' : ''}` : ''}.` : ''} <span class="muted">Giudice: il prezzo di Pinnacle senza margine; per il Furbo la griglia del Saggio.</span></p>`;
      }
      h += `<div class="fir-sg-due fir-sg-tre">${due.map((k) => colonna(k, x, r, pv, ca, os, true)).join('')}</div>`;
      h += furboHtml(x.partita, r, pv, ca, os, true);
      if (K.prezzo) {
        const gp = K.prezzo.G.filter((g) => g.partita === x.partita);
        if (gp.length || x.calcio_inizio >= K.prezzo.dal) h += `<p class="fir-sg-frase"><b>Saggio-Prezzo:</b> ${gp.length ? chipsDi(K.prezzo, gp) + ' ' + esc(gp.map((g) => `${giocata(g, x.partita).txt} @${num(g.quota)}: Pinnacle la dà al ${Math.round(g.p * 100)}%, vale ${g.ev > 0 ? '+' : ''}${(g.ev * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`).join('; ')) : 'non gioca, ' + esc(K.prezzo.non)}.</p>`;
      }
      if (pv) {
        const pr = pv.prob || {};
        const top = Object.entries(pv.griglia || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
        h += `<details class="fir-sg-perche-fc"><summary>Cosa prevede il Saggio e quale forecast usa</summary><div class="fir-sg-prob"><span>${esc(ca)} <b>${pct(pr['1X2 1'])}</b></span><span>pari <b>${pct(pr['1X2 X'])}</b></span><span>${esc(os)} <b>${pct(pr['1X2 2'])}</b></span><span>Over 2,5 <b>${pct(pr['OU O2.5'])}</b></span><span>GG <b>${pct(pr['BTTS YES'])}</b></span></div>`
          + (top.length ? `<p class="fir-sg-frase">Risultati più probabili: ${top.map(([kk, v]) => `<b>${esc(kk.replace('-', '–'))}</b> ${pct(v)}`).join(', ')}.</p>` : '')
          + forecastHtml(x) + '</details>';
      }
      if (x.scheda) h += `<details class="fir-sg-scheda"><summary>La scheda del Saggio</summary><div class="fir-sg-md">${md(x.scheda)}</div></details>`;
      h += confrontoHtml(x.partita, 'SAGGIO');
      return h + '</div></details>';
    }).join('') || '<p class="muted">Nessuna partita.</p>';
  });
  dash.draw('fu-storia', (el) => {
    const ST = rows('saggio_furbo_storia');
    if (!ST || !ST.length) { el.textContent = '—'; return; }
    {
      let h = '';
      const pick = ST.filter((x) => /^(IL FURBO$|SAGGIO$|LO STOLTO$|IL FURBO \(tetto 50%\))/.test(x.conto) || /^PORT-/.test(x.conto));
      h += `<p class="fir-sg-frase">Le giornate ${esc((meta('saggio_furbo_storia', 'giornate') || []).join(', '))}, con le giocate e le quote di allora (in ombra, non è denaro giocato), contro ogni conto sulle stesse partite.</p><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>Partite</th><th>Poste</th><th>Netto</th><th>Netto su 100</th><th>Atteso su 100</th><th>Rosso medio</th></tr></thead><tbody>`
        + pick.map((v) => `<tr class="${/FURBO/.test(v.conto) ? 'fir-sg-io' : ''}"><td><span>${esc(corto(v.conto))}</span></td><td class="n">${v.partite}</td><td class="n">${eur(v.poste)}</td><td class="n ${v.netto > 0 ? 'ok' : v.netto < 0 ? 'bad' : ''}">${eurS(v.netto)}</td><td class="n">${su100(v.netto_su_100)}</td><td class="n">${su100(v.atteso_su_100)}</td><td class="n">${pct(v.rosso_medio)}</td></tr>`).join('')
        + `</tbody></table></div><p class="fir-sg-nota">${esc(meta('saggio_furbo_storia', 'attenzione') || '')}</p>`;
      el.innerHTML = h;
    }
  });

  dash.draw('fu-testa', (el) => contoSemplice(el, 'saggio_furbo', true));
  dash.draw('fu-ragiona', (el) => { const t = meta('saggio_furbo', 'come_ragiona'); el.innerHTML = t ? `<p class="fir-sg-dice"><b>Come ragiona il Furbo.</b> ${esc(t)}</p>` : ''; });
  // ── Geppetto (20/12): il nonno al bar, segue il mercato e sbircia i compari; il conto parte dalla MD17 ──
  dash.draw('ge-testa', (el) => contoSemplice(el, 'saggio_geppetto', true));
  dash.draw('ge-ragiona', (el) => { const t = meta('saggio_geppetto', 'come_ragiona'); el.innerHTML = t ? `<p class="fir-sg-dice"><b>Come ragiona Geppetto.</b> ${esc(t)}</p>` : ''; });
  dash.draw('ge-storia', (el) => {
    const R = rows('saggio_geppetto_storia'), P = rows('saggio_geppetto_bar') || [], B = meta('saggio_geppetto_storia', 'bar');
    if (!R || !B) { el.textContent = '—'; return; }
    const cls = (x) => (Math.round(x) > 0 ? 'ok' : Math.round(x) < 0 ? 'bad' : '');
    const gs = meta('saggio_geppetto_storia', 'giornate') || [];
    let h = `<p class="fir-sg-frase">Le giornate MD${esc(gs.join(', MD'))} rigiocate con la regola di Geppetto e le quote di allora (in ombra, non è denaro giocato).</p>`
      + `<div class="fir-sg-kpi"><div><span>Giocate</span><b>${B.giocate}</b><i class="muted">su ${B.partite} partite, ${B.vinte} vinte</i></div><div><span>Giocato</span><b>${eur(B.poste)}</b><i class="muted">25–30 € a giocata</i></div><div><span>Netto</span><b class="${cls(B.netto)}">${eurS(B.netto)}</b><i class="muted">${su100(B.netto_su_100)} ogni 100 €</i></div><div><span>CLV medio</span><b>${B.clv_medio == null ? '—' : (B.clv_medio * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%'}</b><i class="muted">su ${B.clv_n || 0} giocate con la chiusura</i></div></div>`
      + `<p class="fir-sg-frase">Giornata per giornata: ${Object.entries(B.per_giornata || {}).map(([k, v]) => `MD${esc(k)} <b class="${cls(v)}">${eurS(v)}</b>`).join(' · ')}.</p>`
      + `<div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Perché gioca</th><th>Giocate</th><th>Poste</th><th>Netto</th><th>Netto su 100</th></tr></thead><tbody>`
      + Object.entries(B.per_tipo || {}).map(([k, v]) => `<tr><td><span>${esc(k)}</span></td><td class="n">${v.giocate}</td><td class="n">${eur(v.poste)}</td><td class="n ${cls(v.netto)}">${eurS(v.netto)}</td><td class="n">${su100(v.poste ? v.netto / v.poste * 100 : null)}</td></tr>`).join('')
      + '</tbody></table></div>';
    if (P.length) {
      h += `<h4>Partita per partita</h4><div class="fir-sg-scroll"><table class="fir-sg-cf fir-sg-ge"><thead><tr><th>Partita</th><th>Le giocate di Geppetto</th><th>Netto</th></tr></thead><tbody>`
        + P.slice().sort((a, b) => a.giornata - b.giornata).map((x) => `<tr><td><span>MD${x.giornata} · ${esc(x.partita)}</span> <i class="muted">${esc(x.risultato || '')}</i></td><td>${(x.giocate || []).map((g) => { const n = giocata(g, x.partita); return `<div class="fir-sg-ge-g"><span class="fir-mx-tag ${g.esito === 'VINTA' ? 'ok' : g.esito === 'PERSA' ? 'bad' : ''}">${esc(n.cod)}</span> @${num(g.quota)} · ${eur(g.posta)} · ${esc(g.tipo)}<span class="muted">${g.compari && g.compari.length ? ' · la giocano ' + esc(g.compari.map(corto).join(', ')) : ' · nessun compare'}</span></div>`; }).join('')}</td><td class="n ${cls(x.netto)}">${eurS(x.netto)}</td></tr>`).join('')
        + '</tbody></table></div>';
    }
    h += `<h4>Ogni conto contro il suo Geppetto</h4><p class="fir-sg-frase">${esc(meta('saggio_geppetto_storia', 'gemello') || '')}</p>`
      + `<div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Conto</th><th>Ticket</th><th>Poste</th><th>Netto del conto</th><th>Netto del suo Geppetto</th><th>Scarto su 100</th><th>Giornate vinte</th><th>CLV sulle gambe diverse</th></tr></thead><tbody>`
      + R.slice().sort((a, b) => (b.scarto_su_100 ?? -1e9) - (a.scarto_su_100 ?? -1e9)).map((v) => `<tr class="${/^(SAGGIO|LO STOLTO|IL FURBO)/.test(v.conto) ? 'fir-sg-io' : ''}"><td><span>${esc(corto(v.conto))}</span> <i class="muted">· ${esc(v.tipo || '')}</i></td><td class="n">${v.ticket ?? '—'}</td><td class="n">${v.poste == null ? '—' : eur(v.poste)}</td><td class="n ${cls(v.netto)}">${eurS(v.netto)}</td><td class="n ${cls(v.netto_geppetto)}">${eurS(v.netto_geppetto)}</td><td class="n"><b class="${cls(v.scarto_su_100)}">${su100(v.scarto_su_100)}</b></td><td class="n">${v.giornate_vinte_contro_geppetto} su ${v.giornate}</td><td class="n">${v.clv_n ? `${(v.clv_conto_diverse * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}% contro ${(v.clv_geppetto_diverse * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%` : '—'}</td></tr>`).join('')
      + `</tbody></table></div><p class="fir-sg-nota">Scarto su 100: quanto il conto ha fatto meglio (verde) o peggio (rosso) del suo Geppetto ogni 100 € giocati. ${esc(meta('saggio_geppetto_storia', 'attenzione') || '')}</p>`;
    el.innerHTML = h;
  });
  dash.draw('st-testa', (el) => contoSemplice(el, 'saggio_stolto', true));
  dash.draw('st-ragiona', (el) => { const t = meta('saggio_stolto', 'come_ragiona'); el.innerHTML = t ? `<p class="fir-sg-dice"><b>Come ragiona lo Stolto.</b> ${esc(t)}</p>` : ''; });
  dash.draw('st-storia', (el) => {
    const R = rows('saggio_stolto_storia');
    if (!R) { el.textContent = '—'; return; }
    el.innerHTML = `<p class="fir-sg-frase">Come sarebbe andato lo Stolto, e ognuno dei suoi segnali da solo, se avesse giocato dalla MD5 con le quote di allora (in ombra, non è denaro giocato).</p><div class="fir-sg-scroll"><table class="fir-sg-cf"><thead><tr><th>Regola</th><th>Giocate</th><th>Poste</th><th>Netto</th><th>Resa</th><th>CLV medio</th><th>Giornate in verde</th></tr></thead><tbody>`
      + R.slice().sort((a, b) => b.netto - a.netto).map((v) => `<tr class="${v.regola === 'LO STOLTO' ? 'fir-sg-io' : ''}"><td><span>${esc(v.regola)}</span></td><td class="n">${v.giocate}</td><td class="n">${eur(v.poste)}</td><td class="n ${v.netto > 0 ? 'ok' : v.netto < 0 ? 'bad' : ''}">${eurS(v.netto)}</td><td class="n">${(v.roi * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%</td><td class="n">${v.clv_medio == null ? '—' : (v.clv_medio * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%'}</td><td class="n">${v.giornate_in_verde} su ${v.giornate}</td></tr>`).join('')
      + '</tbody></table></div><p class="fir-sg-nota">CLV negativo: ha preso quote peggiori della chiusura di Pinnacle.</p>';
  });

  // ── Laboratorio, scheda della partita aperta: le tabelle del Saggio e dello Stolto ──
  dash.draw('sg-pg', (el) => {
    const B = F.simBase ? F.simBase() : null, P = B && F.simSel ? F.simSel(B) : null;
    const K = conti3();
    const x = (rows('saggio_partite') || []).find((z) => z.partita === P);
    if (!P || !x || !K.saggio) { el.replaceChildren(); return; }
    const due = [K.saggio, K.stolto].filter(Boolean);
    if (!due.some((k) => k.G.some((g) => g.partita === P) || x.calcio_inizio >= k.dal)) { el.replaceChildren(); return; }
    const [ca, os] = P.split('–').map((t) => t.trim());
    const pr = F.sim && F.sim.get(P);
    const r = K.ris(P) || (pr ? [pr[0], pr[1]] : null);
    const pv = (rows('saggio_prevede') || []).find((z) => z.partita === P);
    // 20/12: con una prova (non salvata) anche le giocate del Saggio e dello Stolto la seguono
    if (pr && !K.ris(P)) due.forEach((k) => { k.stato = (g) => { if (g.partita !== P) return { s: 'IN ATTESA', netto: 0 }; const ok = vince(g, r[0], r[1]); return { s: ok ? 'VINTA' : 'PERSA', netto: ok ? g.posta * (g.quota - 1) : -g.posta }; }; });
    let h = `<h3>Il Saggio, lo Stolto e il Furbo su questa partita</h3>`;
    const XM = (rows('saggio_matrici') || []).find((z) => z.partita === P);
    if (XM && XM.SAGGIO && XM.conti && XM.conti['LO STOLTO']) {
      const A = XM.SAGGIO, Bm = XM.conti['LO STOLTO'];
      h += `<p class="fir-hint">Rischio di chiudere in rosso: Saggio <b>${pct(A.prob_rosso)}</b>, Stolto <b>${pct(Bm.prob_rosso)}</b>. Atteso ogni 100 € giocati: Saggio <b>${su100(A.atteso_su_100)}</b>, Stolto <b>${su100(Bm.atteso_su_100)}</b>. Il giudice è il prezzo di Pinnacle senza margine.</p>`;
    }
    h += `<div class="fir-sg-due fir-sg-due-stretta">${due.map((k) => colonna(k, x, r, pv, ca, os, true)).join('')}</div>` + furboHtml(P, r, pv, ca, os) + `<p class="fir-hint"><a href="../saggio/index.html#sg-partite">Tutte le partite del Saggio, dello Stolto e del Furbo ›</a></p>`;
    el.innerHTML = h;
  });

  // ── Modelli: i giudizi per superficie e per partita ──
  dash.draw('sg-superfici', (el) => {
    const V = rows('saggio_superfici');
    if (!V) { el.textContent = '—'; return; }
    el.innerHTML = `<table class="fir-sg-tab"><thead><tr><th>Superficie</th><th>A chi crede</th><th>Fiducia nei modelli</th><th>I primi 3 modelli</th><th>Perché</th></tr></thead><tbody>`
      + V.map((v) => `<tr><td><b>${esc(v.superficie)}</b></td><td>${fiducia(v)}</td><td class="n">${Math.round((v.peso_ai_modelli || 0) * 100)}%</td><td>${esc((v.primi_3 || []).join(', '))}</td><td class="fir-sg-perche">${esc(v.frase)}</td></tr>`).join('')
      + '</tbody></table>';
  });
  dash.draw('sg-partite', (el) => {
    const P = rows('saggio_partite'), S = rows('saggio') || [];
    if (!P) { el.textContent = '—'; return; }
    el.innerHTML = P.map((p) => {
      const gs = S.filter((g) => g.partita === p.partita);
      return `<div class="fir-sg-card"><b>${esc(p.partita)}</b> <span class="muted">· ${esc(quando(p.calcio_inizio))}${gs.length ? ' · gioca ' + gs.map((g) => giocata(g, p.partita).cod + ' ' + eur(g.posta)).join(', ') : ''}</span><p class="fir-sg-frase">${esc(p.frase)}</p></div>`;
    }).join('');
  });
})();

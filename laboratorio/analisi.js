/* FIR — pagina «Analisi della giornata» (D-20261226-19, -25, -28). Un file per giornata in data/analisi/, scritto da
   FIR/tools/fir_analisi.py partendo dal database. Qui non c'è nessun numero: solo come si disegnano. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], id = s => document.getElementById('an-' + s);
const ESITI = ['1', 'X', '2', 'O2.5'], COLORE = {verso: '#2a5d9c', fermo: '#b9b4a8', via: '#c2570c'};

/* ── parole e numeri ── */
const n = (x, d = 1) => x.toFixed(d).replace('.', ','), perc = (x, d = 1) => n(100 * x, d) + '%';
const segno = (x, d = 1) => { const t = n(Math.abs(x), d); return (/[1-9]/.test(t) ? (x > 0 ? '+' : '−') : '') + t; };
const migliaia = t => String(t).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const euro = x => { const r = Math.round(x); return (r > 0 ? '+' : r < 0 ? '−' : '') + migliaia(Math.abs(r)) + ' €'; };
const centesimi = x => { const [a, b] = Math.abs(x).toFixed(2).split('.'); return (x > 0 ? '+' : x < 0 ? '−' : '') + migliaia(a) + ',' + b + ' €'; };
const quota = q => n(q, 3).replace(/0$/, ''), tono = x => x > 0 ? 'ok' : x < 0 ? 'bad' : '', Maiusc = t => t[0].toUpperCase() + t.slice(1);
const esito = (p, s) => ({'1': p.casa + ' vince', X: 'pareggio', '2': p.osp + ' vince', X2: p.osp + ' o pareggio', '1X': p.casa + ' o pareggio', '12': 'non pareggio', YES: 'segnano entrambe', NO: 'non segnano entrambe'})[s] || (s[0] === 'O' ? 'più di ' : 'meno di ') + s.slice(1).replace('.', ',') + ' gol';
const vinta = (s, h, a) => s[0] === 'O' || s[0] === 'U' ? (h + a > +s.slice(1)) === (s[0] === 'O') : ({'1': h > a, X: h === a, '2': h < a, '1X': h >= a, X2: h <= a, '12': h !== a, YES: h * a > 0, NO: h * a === 0})[s];
const giudizio = (buono, w) => buono && w ? ['Bravi', 'ok'] : buono ? ['Sfortunati', 'ok'] : w ? ['Fortunati', 'bad'] : ['Errore', 'bad'];
const nome = p => p.casa + ' – ' + p.osp, fin = c => c[0] + '–' + c[1];
const roma = o => new Intl.DateTimeFormat('it-IT', {timeZone: 'Europe/Rome', ...o});
const giorno = t => roma({weekday: 'long'}).format(new Date(t)), quandoE = t => roma({weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit'}).format(new Date(t));
const valore = (p, s, k) => p[k][s] * p.pc[s] - 1;
let G, P, M;   // la giornata, le partite in ordine di orario, i nomi dei due momenti confrontati

/* ── grafico a gradini di un valore nella settimana, con una riga di confronto e dei punti segnati ──
   c: {titolo, aria, nota, S: [[ora, valore]], fine, riga: {y, testo}, punti: [[ora, valore, testo]], passo(ampiezza), asse(v), dire(v), piu} */
function traccia(box, c) {
  box.innerHTML = `<b>${c.titolo}</b><svg role="img" aria-label="${c.aria}"></svg><div class="tip" hidden></div><small>${c.nota}</small>`;
  const v = $('svg', box), tip = $('.tip', box), S = c.S;
  const disegna = () => {
    const W = v.clientWidth, H = 250; if (!W) return;
    const l = 40, r = 14, t = 26, b = 26, ys = S.map(d => d[1]).concat(c.riga.y), lo = Math.min(...ys) - 2 * c.piu, hi = Math.max(...ys) + 3 * c.piu, x0 = S[0][0], x1 = c.fine;
    const X = m => l + (m - x0) / (x1 - x0) * (W - l - r), Y = q => t + (hi - q) / (hi - lo) * (H - t - b), passo = c.passo(hi - lo); let o = '';
    for (let k = Math.ceil(lo / passo); k * passo <= hi; k++) o += `<line x1="${l}" x2="${W - r}" y1="${Y(k * passo)}" y2="${Y(k * passo)}" stroke="#e8e4da"/><text x="${l - 6}" y="${Y(k * passo) + 4}" text-anchor="end" fill="#6b675f">${c.asse(k * passo)}</text>`;
    // mezzanotte italiana di ogni giorno, anche a cavallo dell'ora legale
    const ore = m => +roma({hour: 'numeric', hourCycle: 'h23'}).format(m), giorni = []; for (let m = Math.ceil(x0 / 36e5) * 36e5; m < x1; m += 36e5) if (ore(m) === 0) giorni.push(m);
    const largo = (W - l - r) / ((x1 - x0) / 864e5), lunga = (x1 - x0) / 864e5 > 8, ogni = Math.ceil((lunga ? 46 : 36) / largo);
    giorni.forEach((m, i) => {
      if (i % ogni === 0 && X(m) + 40 < W) o += `<text x="${X(m) + 4}" y="${H - 6}" fill="#6b675f">${lunga ? roma({day: 'numeric', month: 'numeric'}).format(m).replace(/^0|(?<=\/)0/g, '') : roma({weekday: 'short'}).format(m)}</text>`;
      o += `<line x1="${X(m)}" x2="${X(m)}" y1="${H - b}" y2="${H - b + 5}" stroke="#cfcabd"/>`;
    });
    const sm = c.riga.y < S[0][1] ? 18 : -7, alone = 'stroke="#fbfaf7" stroke-width="4" paint-order="stroke"';
    o += `<line x1="${l}" x2="${W - r}" y1="${Y(c.riga.y)}" y2="${Y(c.riga.y)}" stroke="var(--ara)" stroke-width="2" stroke-dasharray="6 4"/><text x="${l + 4}" y="${Y(c.riga.y) + sm}" fill="#1f1e1b" ${alone}>${c.riga.testo}</text>`;
    let linea = 'M' + X(S[0][0]) + ' ' + Y(S[0][1]); for (let i = 1; i < S.length; i++) linea += 'H' + X(S[i][0]) + 'V' + Y(S[i][1]);
    o += `<path d="${linea}H${X(c.punti.at(-1)[0])}" fill="none" stroke="var(--blu)" stroke-width="2"/>`;
    const a = m => { let y = S[0][1]; for (const d of S) if (d[0] <= m) y = d[1]; return y; };
    // etichette: sopra o sotto il punto, dalla parte dove non toccano la linea, la riga di confronto né le altre
    const Q = c.punti.map(([m, y, testo], i) => ({x: X(m) + (i === 2 ? 8 : 0), y: Y(y), t: testo, a: i === 2 ? 'end' : X(m) < l + 40 ? 'start' : 'middle'})), usa = [{x: l + 4, w: c.riga.testo.length * 7, y: Y(c.riga.y) + sm}];
    for (let m = x0; m < x1; m += (x1 - x0) / 80) usa.push({x: X(m) - 2, w: 4, y: Y(a(m)) + 5, h: 8}); usa.push({x: l, w: W - l - r, y: Y(c.riga.y) + 4, h: 6});
    for (let i = 1; i < S.length; i++) { const u = Y(S[i - 1][1]), z = Y(S[i][1]); if (Math.abs(u - z) > 12) usa.push({x: X(S[i][0]) - 3, w: 6, y: Math.max(u, z), h: Math.abs(u - z)}); }
    [2, 0, 1].forEach(i => {
      const q = Q[i], w = q.t.length * 7.3 + 6; q.px = i === 2 ? q.x - 8 : q.x; if (q.a === 'middle' && q.x + w / 2 > W) { q.a = 'end'; q.x = W; }
      const x = q.a === 'end' ? q.x - w : q.a === 'start' ? q.x : q.x - w / 2; let me = null;
      for (const d of [-12, 22, -28, 38, -44, 54]) { const y = q.y + d; if (y < 12 || y > H - b - 2) continue; const k = usa.reduce((s, u) => s + (x < u.x + u.w && u.x < x + w && y > u.y - (u.h || 15) && u.y > y - 15 ? (u.k || (u.w > 4 ? 20 : 1)) : 0), Math.abs(d) / 14); if (!me || k < me[0]) me = [k, y]; }
      q.ly = me ? me[1] : q.y - 12; usa.push({x, w, y: q.ly, k: 60});
    });
    Q.forEach(q => o += `<circle cx="${q.px}" cy="${q.y}" r="5" fill="var(--blu)" stroke="#fbfaf7" stroke-width="2"/><text x="${q.x}" y="${q.ly}" text-anchor="${q.a}" fill="#1f1e1b" ${alone}>${q.t}</text>`);
    v.innerHTML = o;
    v.onpointermove = e => {
      const q = v.getBoundingClientRect(), x = (e.clientX - q.left) * W / q.width, m = x0 + (x - l) / (W - l - r) * (x1 - x0); if (m < x0 || m > x1) return;
      tip.hidden = false; tip.textContent = roma({weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}).format(m) + ': ' + c.dire(a(m)); tip.style.left = Math.min(Math.max(0, X(m) - 60), W - 150) + 'px'; tip.style.top = Math.max(0, Y(a(m)) - 14) + 'px';
    };
    v.onpointerleave = () => tip.hidden = true;
  };
  new ResizeObserver(disegna).observe(v);
}
const chiusura = p => +new Date(p.via) - 24e5;

function grafico(box, p, s) {
  const S = p.serie.filter(r => r[1][s] != null).map(r => [+new Date(r[0]), 100 * r[1][s]]).concat([[chiusura(p), 100 * p.pc[s]]]).sort((a, b) => a[0] - b[0]);
  traccia(box, {titolo: 'Quanto era probabile: ' + esito(p, s), S, fine: +new Date(p.via), piu: 1, nota: 'Probabilità giusta secondo Pinnacle, tolto il suo margine.',
    aria: `Probabilità di ${esito(p, s)}: ${M.prima} ${perc(p.mer[s])}, quando giochiamo ${perc(p.ven[s])}, chiusura ${perc(p.pc[s])}. I nostri modelli: ${perc(p.mod[s])}.`,
    riga: {y: 100 * p.mod[s], testo: `i nostri modelli: ${perc(p.mod[s], 0)}`}, passo: a => a > 40 ? 10 : 5, asse: v => v + '%', dire: v => n(v) + '%',
    punti: [[+new Date(G.momenti.mer), 100 * p.mer[s], `${M.prima} ${perc(p.mer[s], 0)}`], [+new Date(G.momenti.ven), 100 * p.ven[s], `giochiamo ${perc(p.ven[s], 0)}`], [chiusura(p), 100 * p.pc[s], `chiusura ${perc(p.pc[s], 0)}`]]});
}

/* ── le parti della pagina ── */
function testata(T, S) {
  document.title = 'FIR — Analisi della giornata ' + G.giornata;
  id('quando').textContent = T.quando; id('titolo').textContent = T.titolo; id('intro').innerHTML = T.intro;
  const note = [G.stato === 'PROVVISORIA' ? 'Analisi provvisoria: la chiusura della giornata non è ancora finita.' : '', T.automatici.includes('tre') ? 'I testi di questa giornata li ha scritti il programma: i motivi dei movimenti non sono ancora stati cercati.' : ''].filter(Boolean);
  id('stato').hidden = !note.length; id('stato').textContent = note.join(' ');
  id('cifre').innerHTML = `<div><b class="${tono(G.netto)}">${euro(G.netto)}</b><small>il risultato dei ${G.conti.length} conti insieme, su ${migliaia(Math.round(G.poste))} € virtuali giocati</small></div>
    <div><b>${S.vinte} su ${G.scelte.length}</b><small>scelte del laboratorio azzeccate; al mercato ne risultavano probabili ${n(S.attese, 0)}</small></div>
    <div><b>${perc(S.buone / S.L.length, 0)}</b><small>a un prezzo migliore della chiusura: ${S.buone} scelte su ${S.L.length}. In totale, dalla ${G.prezzi_buoni.giornate[0][0]}: ${perc(G.prezzi_buoni.totale[0] / G.prezzi_buoni.totale[1], 0)}</small></div>`;
  id('passi').innerHTML = ['I dati', 'La previsione', 'La quota', 'La giocata', 'Il risultato'].map((t, i) => `<li><b>${t}</b>${T.passi[i]}</li>`).join('');
  id('imparato').innerHTML = T.imparato.map(x => `<li>${x}</li>`).join('');
  id('data').textContent = `Analisi della giornata ${G.giornata}, revisione ${G.revisione}, scritta ${quandoE(G.creata)}.`;
}

function trePartite(T) {
  const PROVA = {PROVATO: '', INDIZIO: ' È un indizio, non una prova.', NON_NOTO: ''};
  id('tre').innerHTML = T.tre.map(r => `<article class="part"><div><h3>${r.titolo}</h3>${r.testo.map(x => `<p>${x}</p>`).join('')}<p class="m"><b>Perché si è mossa:</b> ${r.perche.testo}${PROVA[r.perche.prova]}${r.perche.fonte ? ` Fonte: ${r.perche.fonte}.` : ''}</p></div>
    <div><div class="graf"></div><div class="chicca"><b>Il punto che confonde: ${r.confonde.domanda}</b><p>${r.confonde.risposta}</p><p class="c">${r.confonde.conti.join('<br>')}</p></div></div></article>`).join('');
  $$('.graf', id('tre')).forEach((e, i) => grafico(e, P.find(p => p.casa === T.tre[i].partita), T.tre[i].esito));
}

function esempi() {
  const REGOLA = {guida: 'La giocata più usata', migliore: 'Il prezzo migliore', peggiore: 'Il prezzo peggiore', movimento: 'La quota che si è mossa di più'}, presa = +new Date(G.momenti.ven);
  const dati = G.esempi.map(e => ({e, p: G.partite.find(p => p.id === e.f), Q: [e.serie[0][1], e.q, e.serie.at(-1)[1]]})), giorno1 = roma({weekday: 'long', day: 'numeric', month: 'long'});
  id('quote').innerHTML = `<div class="due"><p>Sono due domande diverse. <b>Abbiamo vinto?</b> Lo decide il risultato, ed è uguale in qualsiasi momento tu giochi. <b>Abbiamo comprato bene?</b> Lo decide la quota presa, confrontata con quella giusta alla chiusura.</p>
    <p>Nei grafici la linea è la quota di 1xBet. Quando il mercato ci crede di più, la quota scende. Sopra la riga tratteggiata il prezzo era buono, sotto era caro. Se la quota scende dopo la tua giocata, hai fatto bene a non aspettare.</p></div>
    <div class="quattro">${dati.map(({e, p, Q}) => {
      const giusta = 1 / e.pc, top = Math.max(...Q), qui = Q.indexOf(top), dove = ['alla prima quota', 'quando abbiamo giocato noi', 'alla chiusura'][qui], uguali = Math.max(...Q) - Math.min(...Q) < .01;
      const soldi = q => e.w ? euro(100 * (q - 1)) : euro(-100), riga = (t, q, noi) => `<tr class="${noi ? 'noi' : ''}"><td>${t}</td><td class="r">${quota(q)}</td><td class="r ${e.w ? 'ok' : 'bad'}">${soldi(q)}</td><td class="r ${tono(Math.round(1000 * (q * e.pc - 1)))}">${segno(100 * (q * e.pc - 1))}%</td></tr>`;
      return `<article><small>${REGOLA[e.regola]}</small><h3>${nome(p)} ${fin(p.ris)}: ${esito(p, e.se)}</h3><div class="graf"></div>
        <table><thead><tr><th>Se giocavi</th><th class="r">Quota</th><th class="r">Con 100 €</th><th class="r">Quanto valeva</th></tr></thead><tbody>${riga('alla prima quota, ' + giorno1.format(new Date(e.serie[0][0])), Q[0])}${riga('con noi, ' + giorno1.format(presa), Q[1], true)}${riga('alla chiusura', Q[2])}</tbody></table>
        <p><b>Abbiamo vinto?</b> ${e.w ? `<b class="ok">Sì.</b> Si vinceva in ogni momento: cambiava solo l'incasso.` : `<b class="bad">No.</b> Si perdeva in ogni momento: giocare prima o dopo non salvava la giocata.`}</p>
        <p><b>Abbiamo comprato bene?</b> ${e.clv > .005 ? '<b class="ok">Sì.</b>' : e.clv < -.005 ? '<b class="bad">No.</b>' : '<b>Quasi alla pari.</b>'} La quota giusta era ${n(giusta, 2)}, noi abbiamo preso ${quota(e.q)}. ${uguali ? 'La quota era quasi uguale in tutti e tre i momenti.' : `La quota più alta era ${dove}, ${quota(top)}${top * e.pc < 1 ? ', ma nemmeno quella bastava.' : '.'}`}</p></article>`;
    }).join('')}</div><small>Gli esempi si scelgono da soli, sempre con la stessa regola, fra le giocate del laboratorio e una sola volta per partita: ${G.esempi[0].regola === 'guida' && /Roma/.test(nome(dati[0].p)) ? 'la giocata più usata nella partita della Roma' : 'la giocata più usata'}, il prezzo migliore, il peggiore, la quota che si è mossa di più. Così si vedono anche gli errori. La chiusura è circa 40 minuti prima del via.</small>`;
  $$('.graf', id('quote')).forEach((box, i) => { const {e, p, Q} = dati[i], S = e.serie.map(r => [+new Date(r[0]), r[1]]), giusta = 1 / e.pc, amp = Math.max(...S.map(r => r[1]), giusta) - Math.min(...S.map(r => r[1]), giusta);
    traccia(box, {titolo: 'Quanto pagava 1xBet', S, fine: +new Date(p.via), piu: amp / 12, nota: 'La riga tratteggiata è la quota giusta alla chiusura, secondo Pinnacle senza margine.',
      aria: `Quota di ${esito(p, e.se)}: prima quota ${quota(Q[0])}, quando giochiamo ${quota(Q[1])}, chiusura ${quota(Q[2])}. Quota giusta ${n(giusta, 2)}.`, riga: {y: giusta, testo: `quota giusta ${n(giusta, 2)}`},
      passo: a => [.05, .1, .2, .5, 1, 2, 5, 10].find(k => a / k <= 6) || 20, asse: v => n(v, 2), dire: v => quota(v),
      punti: [[S[0][0], Q[0], `prima ${quota(Q[0])}`], [presa, Q[1], `giochiamo ${quota(Q[1])}`], [chiusura(p), Q[2], `chiusura ${quota(Q[2])}`]]}); });
}

function tabella(S) {
  const x = v => 100 * Math.min(v, .9) / .9;
  id('tabella').innerHTML = `<p>Per ogni partita, l'esito la cui probabilità è cambiata di più fra ${M.prima} e la chiusura, e la giocata più usata dal laboratorio. Tocca una partita per vedere il grafico.</p>
    <div class="leg"><span><i style="background:#9a958a;border-radius:50%"></i>${M.prima}</span><span><i style="background:var(--blu);border-radius:50%"></i>chiusura</span><span><i style="background:var(--ara);transform:rotate(45deg) scale(.8)"></i>media dei nostri modelli</span></div>
    <table class="tb"><thead><tr><th>Partita</th><th>Esito che si è mosso di più</th><th style="width:26%">Probabilità, da 0 a 90%</th><th class="r">Conveniva ${M.prima}?</th><th>La nostra giocata più usata</th><th>Giudizio</th></tr></thead><tbody>${P.map((p, i) => {
      const s = ESITI.reduce((a, b) => Math.abs(p.pc[b] - p.mer[b]) > Math.abs(p.pc[a] - p.mer[a]) ? b : a), a = p.mer[s], b = p.pc[s], w = p.q1mer[s] ? 100 * valore(p, s, 'q1mer') : null;
      const l = S.L.filter(l => l.f === p.id).sort((u, z) => z.n - u.n || z.conti - u.conti || z.q - u.q)[0], [t, k] = l ? giudizio(l.clv > 0, l.w) : ['Nessuna', ''];
      return `<tr class="ap" data-i="${i}" data-s="${s}"><td><button type="button" aria-expanded="false">${nome(p)}</button> <b>${fin(p.ris)}</b></td><td data-l="Esito che si è mosso di più">${esito(p, s)}</td><td data-l="Probabilità"><div class="db"><u style="left:${x(Math.min(a, b))}%;width:${x(Math.abs(a - b))}%"></u><i style="left:${x(a)}%;background:#9a958a"></i><i class="noi" style="left:${x(p.mod[s])}%"></i><i style="left:${x(b)}%;background:var(--blu)"></i></div><small>${perc(a, 0)} → ${perc(b, 0)}, noi ${perc(p.mod[s], 0)}</small></td><td class="r ${tono(w || 0)}" data-l="Conveniva ${M.prima}?">${w == null ? 'quota assente' : (w > 0 ? 'sì' : 'no') + ', ' + segno(w) + '%'}</td><td data-l="La nostra giocata più usata">${l ? `${esito(p, l.se)} a ${quota(l.q)}<br><small>valeva ${segno(100 * l.clv)}%, ${l.w ? 'vinta' : 'persa'}</small>` : 'nessuna'}</td><td data-l="Giudizio"><span class="vd ${k}">${t}</span></td></tr>`;
    }).join('')}</tbody></table><small>«Conveniva ${M.prima}?» è la quota di 1xBet di ${M.prima} moltiplicata per la probabilità giusta alla chiusura: sopra zero era un buon prezzo.</small>`;
  $('tbody', id('tabella')).onclick = e => {
    const r = e.target.closest('tr.ap'); if (!r) return; const o = r.nextElementSibling, bt = $('button', r);
    if (o && o.className === 'dt') { o.remove(); bt.setAttribute('aria-expanded', 'false'); return; }
    const t = document.createElement('tr'); t.className = 'dt'; t.innerHTML = '<td colspan="6"><div class="graf"></div></td>'; r.after(t); bt.setAttribute('aria-expanded', 'true'); grafico($('.graf', t), P[r.dataset.i], r.dataset.s);
  };
}

function bravi(S) {
  const pp = Object.fromEntries(P.map(p => [p.id, p])), bene = S.buone * 2 >= S.L.length, su = G.netto > 0;
  const casella = (b, w, come) => { const Q = S.L.filter(l => (l.clv > 0) === b && l.w === w).sort((x, y) => y.n - x.n || y.conti - x.conti), E = Q.find(l => !G.mai_esempio.includes(l.f)), [t, k] = giudizio(b, w); return `<div><span class="n">${Q.length}</span><b class="${k}">${t}</b><small>${come}.${E ? ` Esempio: ${nome(pp[E.f])}, ${esito(pp[E.f], E.se)} a ${quota(E.q)}` : ''}</small></div>`; };
  id('bravi').innerHTML = `<div class="due"><div><h3>Abbiamo giocato bene?</h3><div class="risp ${bene ? 'ok' : 'bad'}">${bene ? su ? 'Sì, ed è andata bene.' : 'Sì, ma è andata male.' : su ? 'No, ma è andata bene.' : 'No, ed è andata male.'}</div>
    <p>Una giocata è <b>buona</b> se la quota presa è più alta di quella giusta alla chiusura. È <b>vinta</b> se esce il risultato. Sono due cose diverse.</p><p>Su ${S.vinte} scelte vinte, ${S.L.filter(l => l.clv > 0 && l.w).length} erano a un prezzo buono. Le altre costavano troppo e sono entrate lo stesso.</p></div>
    <div class="quad">${casella(true, true, 'Prezzo buono, vinta')}${casella(false, true, 'Prezzo cattivo, vinta')}${casella(true, false, 'Prezzo buono, persa')}${casella(false, false, 'Prezzo cattivo, persa')}</div></div>
    <small>${G.scelte.length} scelte distinte dei conti del laboratorio. La stessa scelta fatta da più conti è contata una volta.${S.L.length < G.scelte.length ? ` ${G.scelte.length - S.L.length} non hanno la quota di chiusura e restano fuori dal giudizio.` : ''}</small>`;
}

function prezzi() {
  const B = G.prezzi_buoni, [b, m, cb, cm] = B.totale, da = B.giornate[0][0], max = Math.max(.5, ...B.giornate.map(r => r[1] / r[2]), ...B.conti.map(r => r[1] / r[2]));
  const riga = (t, b, m, c, tot) => `<span class="${tot ? 'tot' : ''}">${t}</span><div class="z"><i style="width:${100 * b / m / max}%"></i>${c == null ? '' : `<s style="left:${100 * c / max}%"></s>`}</div><span class="${tot ? 'tot' : ''}">${perc(b / m, 0)} <small>(${b} su ${m})</small></span>`;
  const conti = [...B.conti].filter(r => r[2]).sort((x, y) => y[1] / y[2] - x[1] / x[2]), diff = b / m - cb / cm, incerto = 2 * Math.sqrt(cb / cm * (1 - cb / cm) / m);
  id('prezzi').innerHTML = `<p>È il voto al metodo, più del guadagno: su 100 scelte, quante erano a un prezzo migliore della chiusura. Finora ${n(100 * b / m, 0)}. Prendendo a caso fra le stesse quote sarebbero state ${n(100 * cb / cm, 0)}${Math.abs(diff) < incerto ? '. La differenza è ancora piccola: per ora non possiamo dire di scegliere meglio del caso.' : diff < 0 ? ': per ora scegliamo peggio del caso.' : ': per ora scegliamo meglio del caso.'}</p>
    <div class="due"><div><h3>Per giornata e in totale</h3><div class="pb">${B.giornate.map(r => riga('Giornata ' + r[0], r[1], r[2], r[3] / r[4])).join('')}${riga(`Totale dalla ${da}`, b, m, cb / cm, true)}</div><div class="leg"><span><i style="background:var(--blu)"></i>le nostre scelte</span><span><i style="background:var(--ink);width:2px"></i>scegliendo a caso</span></div></div>
    <div><h3>Conto per conto, dalla ${da} a oggi</h3><div class="pb">${conti.map(r => riga(r[0], r[1], r[2], cb / cm)).join('')}</div><small>La riga nera è la stessa per tutti: il caso nel totale del laboratorio.</small></div></div>
    <small>Il totale conta i conti del laboratorio, e una volta sola la scelta fatta da più conti. ${conti.some(r => r[2] < 30) ? 'I conti con meno di 30 scelte dicono ancora poco: ' + conti.filter(r => r[2] < 30).map(r => r[0]).join(', ') + '.' : ''}</small>`;
}

function verso(T) {
  const L = G.lungo, pp = Object.fromEntries(G.partite.map(p => [p.id, p])), di = k => G.verso.filter(v => v.st === k).map(v => ({p: pp[v.f], s: v.s})).sort((a, b) => Math.abs(b.p.pc[b.s] - b.p.ini[b.s]) - Math.abs(a.p.pc[a.s] - a.p.ini[a.s]));
  const N = {verso: ['Viene verso di noi', 'La distanza fra il mercato e i nostri modelli si è accorciata di almeno 2 punti.'], fermo: ['Resta fermo', 'La distanza è rimasta quasi uguale: meno di 2 punti di differenza.'], via: ['Si allontana', 'La distanza è cresciuta di almeno 2 punti.']};
  const riga = v => `<li><b>${nome(v.p)}</b>, ${esito(v.p, v.s)}: ${perc(v.p.ini[v.s], 0)} → ${perc(v.p.pc[v.s], 0)}, noi ${perc(v.p.mod[v.s], 0)}</li>`, meta = L.lontane_verso / L.lontane, inc = 1 / Math.sqrt(L.lontane);
  id('verso').innerHTML = `<p>Per ogni partita guardiamo due cose: se vince la squadra di casa e se ci sono più di 2,5 gol. Confrontiamo il mercato di ${giorno(G.momenti.ini)}, quando i modelli hanno fermato i dati, con quello della chiusura.</p>
    <div class="tre3">${['verso', 'fermo', 'via'].map(k => { const V = di(k); return `<div style="border-color:${COLORE[k]}"><span class="n">${V.length} su ${G.verso.length}</span><b>${N[k][0]}</b><small>${N[k][1]}</small><ul>${V.slice(0, 3).map(riga).join('')}</ul>${V.length > 3 ? `<details><summary>Le altre ${V.length - 3}</summary><ul>${V.slice(3).map(riga).join('')}</ul></details>` : ''}</div>`; }).join('')}</div>
    <div><h3>Giornata per giornata</h3><div class="leg" style="margin:10px 0">${['verso', 'fermo', 'via'].map(k => `<span><i style="background:${COLORE[k]}"></i>${N[k][0].toLowerCase()}</span>`).join('')}</div>
    <div class="col" role="img" aria-label="Confronti per giornata: ${L.per_giornata.map(([m, a, b, c]) => `giornata ${m}, verso ${a}, fermo ${b}, via ${c}`).join('; ')}">${L.per_giornata.map(([m, a, b, c]) => `<div class="${m === G.giornata ? 'ora' : ''}" title="Giornata ${m}: verso di noi ${a}, fermo ${b}, si allontana ${c}">${[['via', c], ['fermo', b], ['verso', a]].map(([k, q]) => q ? `<i style="height:${170 * q / (a + b + c)}px;background:${COLORE[k]}"></i>` : '').join('')}<span>${m}</span></div>`).join('')}</div></div>
    <div class="due"><div><h3>Che cosa ci dice</h3><p>Dalla giornata ${L.per_giornata[0][0]} alla ${G.giornata}, su ${L.n} confronti, il mercato è venuto verso di noi ${L.verso} volte e si è allontanato ${L.via}. Le altre ${L.fermo} è rimasto quasi fermo.</p>
    <p>Quando partivamo lontani, almeno 5 punti, si è mosso dalla nostra parte <b>${L.lontane_verso} volte su ${L.lontane}</b>${Math.abs(meta - .5) < inc ? ': come lanciare una moneta. Per ora i nostri modelli non sanno in anticipo dove andrà il mercato.' : meta > .5 ? ': più di quanto farebbe una moneta.' : ': meno di quanto farebbe una moneta.'}</p>
    <p>E quando si allontana, ${L.errore_mercato < L.errore_noi ? 'sbaglia meno lui' : 'sbagliamo meno noi'}: il suo errore è ${n(L.errore_mercato, 2)}, il nostro ${n(L.errore_noi, 2)}. Più basso è meglio.</p></div><div class="chicca" style="align-self:start"><b>Il punto che confonde: ${T.verso.domanda}</b><p>${T.verso.risposta}</p></div></div>`;
}

function sezioneSe(T) {
  const e = id('se'), B = G.poste, SIM = G.simulazione;
  // per ogni partita: i biglietti ancora vivi senza guardarla
  const vivi = G.partite.map((_, i) => G.biglietti.map(t => ({v: t[2], s: (t[3].find(l => l[0] === i) || [])[1], ok: t[3].every(([f, s]) => f === i || vinta(s, ...G.partite[f].ris))})).filter(t => t.ok));
  const tot = (i, c) => vivi[i].reduce((a, t) => a + (!t.s || vinta(t.s, ...c) ? t.v : 0), -B), base = G.netto, PT = []; for (let h = 0; h < 5; h++) for (let a = 0; a < 5; a++) PT.push([h, a]);
  const gol = c => c[0] + c[1], righe = G.partite.map((p, i) => { const v = PT.map(c => [tot(i, c), c]), ord = k => [...v].sort((a, b) => k * (Math.round(a[0]) - Math.round(b[0])) || gol(a[1]) - gol(b[1]))[0]; return {i, p, w: ord(1), g: ord(-1)}; }).sort((a, b) => (b.g[0] - b.w[0]) - (a.g[0] - a.w[0]));
  const best = [...righe].sort((a, b) => b.g[0] - a.g[0])[0], worst = [...righe].sort((a, b) => a.w[0] - b.w[0])[0], [cv, ci, cc, cj, cd] = G.coppia, lo = Math.min(...righe.map(r => r.w[0])) - 200, hi = Math.max(...righe.map(r => r.g[0])) + 200, x = v => 100 * (v - lo) / (hi - lo);
  const segnoCol = v => v < 0 ? 'var(--bad)' : 'var(--ok)', tratto = (a, b, col) => b > a ? `<i style="left:${x(a)}%;width:${x(b) - x(a)}%;background:${col}"></i>` : '';
  const con = (i, c) => nome(G.partite[i]) + ' ' + fin(c);
  e.innerHTML = `<p>Abbiamo rigiocato gli stessi ${G.biglietti.length} biglietti, con le stesse poste, cambiando il risultato di una partita. Il totale vero è <b>${euro(base)}</b>. Ogni partita si apre sul risultato migliore per noi e sul peggiore. Tocca una casella per provarne un altro.</p>
    <div class="sim"><div><label>Partita<br><select class="chi">${P.map(p => { const i = G.partite.indexOf(p); return `<option value="${i}">${nome(p)} (finita ${fin(p.ris)})</option>`; }).join('')}</select></label><div class="m asse"></div><div class="gr"></div><div class="leg"><span><i style="background:color-mix(in srgb,var(--ok) 45%,#f1eee6)"></i>giornata in guadagno</span><span><i style="background:color-mix(in srgb,var(--bad) 45%,#f1eee6)"></i>giornata in perdita</span><span><i style="background:#f1eee6;outline:2px solid var(--ink);outline-offset:-2px"></i>risultato vero</span><span class="m">più scuro = cifra più grande</span></div></div>
    <div class="casi" aria-live="polite"></div></div>
    <div class="se"><div><b class="${tono(best.g[0])}">${euro(best.g[0])}</b><small>la sorpresa singola migliore: ${con(best.i, best.g[1])}</small></div><div><b class="${tono(worst.w[0])}">${euro(worst.w[0])}</b><small>la sorpresa singola peggiore: ${con(worst.i, worst.w[1])}</small></div><div><b class="${tono(cv)}">${euro(cv)}</b><small>le due sorprese insieme peggiori: ${con(ci, cc)} e ${con(cj, cd)}</small></div><div><b>${n(100 * SIM.perde, 0)} su 100</b><small>volte in cui si perdeva, rigiocando la giornata ${migliaia(SIM.giri)} volte con le probabilità della chiusura</small></div></div>
    <div><h3>Quale partita pesava di più</h3><p class="m" style="margin:6px 0">Il totale della giornata col risultato peggiore e col migliore per noi, fino a 4 gol per squadra. Verde: la giornata chiude in guadagno. Rosso: in perdita. La riga nera è il totale vero.</p>${righe.map(r => { const W = r.w[0] < base - 1, g = r.g[0] > base + 1; return `<div class="rg"><button type="button" data-i="${r.i}">${nome(r.p)} <b>${fin(r.p.ris)}</b></button><div class="z">${tratto(r.w[0], Math.min(0, r.g[0]), 'var(--bad)')}${tratto(Math.max(0, r.w[0]), r.g[0], 'var(--ok)')}<s style="left:${x(base)}%"></s><span style="left:0">${W ? fin(r.w[1]) + ': ' + euro(r.w[0]) : 'niente di peggio'}</span><span style="right:0">${g ? fin(r.g[1]) + ': ' + euro(r.g[0]) : 'niente di meglio'}</span></div></div>`; }).join('')}</div>
    <div class="due">${T.se.note.map(x => `<div class="chicca"><b>${x.domanda}</b><p>${x.risposta}</p></div>`).join('')}</div>
    <small>Nella simulazione il totale medio è ${euro(SIM.media)} e si fa meglio del totale vero ${n(100 * SIM.meglio, 0)} volte su 100. È una stima: i gol delle due squadre sono trattati come indipendenti. Il massimo che si poteva perdere era ${migliaia(Math.round(B))} €, cioè tutte le poste.</small>`;
  const parte = G.partite.findIndex(p => p.casa === T.se.partita), sel = $('.chi', e); let i = parte, c = null;   // c: la casella toccata; null = il migliore e il peggiore
  const caso = (p, titolo, c) => {   // da com'è andata al totale con il punteggio c, una giocata alla volta
    const g = {}; for (const t of vivi[i]) if (t.s) { const o = g[t.s] ??= {d: 0, a: vinta(t.s, ...p.ris), b: vinta(t.s, ...c)}; if (o.a !== o.b) o.d += o.b ? t.v : -t.v; }
    const cambia = Object.entries(g).filter(r => r[1].d).sort((a, b) => b[1].d - a[1].d), resta = Object.entries(g).filter(r => !r[1].d && r[1].a), fine = tot(i, c), pari = fin(p.ris) === fin(c);
    let k = base; const pti = [0, base, fine]; cambia.forEach(r => pti.push(k += r[1].d)); const l0 = Math.min(...pti), l1 = Math.max(...pti), z = v => 100 * (v - l0) / (l1 - l0 || 1), barra = (a, b, col) => `<div class="z"><i style="left:${z(Math.min(a, b))}%;width:${z(Math.max(a, b)) - z(Math.min(a, b))}%;background:${col}"></i></div>`;
    k = base;
    return `<div class="caso">${titolo ? `<small>${titolo}</small>` : ''}<h3 class="et">${pari ? `È finita davvero ${fin(c)}: ${euro(base)}` : `${nome(p)} <span style="white-space:nowrap">${fin(c)}:</span> ${(euro(fine) + ' invece di ' + euro(base)).replace(/ €/g, '\u00a0€')}`}</h3>
      <div class="wf"><span class="tot">Com'è andata</span>${barra(0, base, segnoCol(base))}<span class="r tot">${euro(base)}</span>` + cambia.map(([s, o]) => { const a = k; k += o.d; return `<span>${o.b ? 'entra' : 'salta'}: ${esito(p, s)}</span>${barra(a, k, '#9a958a')}<span class="r">${euro(o.d)}</span>`; }).join('') + (pari ? '' : `<span class="tot">Totale con ${fin(c)}</span>${barra(0, fine, segnoCol(fine))}<span class="r tot">${euro(fine)}</span>`) + `</div>
      <small class="non">${(cambia.length || pari ? '' : 'Non cambia niente: le nostre giocate su questa partita avevano lo stesso esito. ') + (resta.length && !pari ? 'Resta vinto: ' + resta.map(r => esito(p, r[0])).join(', ') + '.' : '')}</small></div>`;
  };
  const mostra = () => {
    const p = G.partite[i], r = righe.find(r => r.i === i), casi = c ? [['', c]] : [['Il migliore per noi', r.g[1]], ['Il peggiore per noi', r.w[1]]].filter(x => Math.abs(tot(i, x[1]) - base) >= 1), V = []; for (let h = 0; h < 5; h++) for (let a = 0; a < 5; a++) V.push(tot(i, [h, a]) - base); const mx = Math.max(1, ...V.map(d => Math.abs(base + d))); sel.value = i;
    $('.asse', e).textContent = `Righe: gol ${p.casa}. Colonne: gol ${p.osp}. In ogni casella: il totale della giornata e, sotto, la differenza da com'è andata.`;
    $('.gr', e).innerHTML = '<span></span>' + [0, 1, 2, 3, 4].map(a => `<span>${a}</span>`).join('') + [0, 1, 2, 3, 4].map(h => `<span>${h}</span>` + [0, 1, 2, 3, 4].map(a => { const d = V[h * 5 + a], T = base + d, vero = p.ris[0] === h && p.ris[1] === a, qui = casi.some(x => x[1][0] === h && x[1][1] === a), dif = Math.abs(d) < 1 ? 'uguale' : euro(d).replace(' €', '');
      // il colore dice se la giornata chiude sopra o sotto zero, non se fa meglio o peggio del vero: quello lo dice la differenza
      const k = vero ? 0 : 12 + 43 * (Math.abs(T) / mx) ** 1.6;
      return `<button type="button" data-c="${h}${a}" class="${vero ? 'vero ' : ''}${qui ? 'qui' : ''}" aria-pressed="${qui}" aria-label="${p.casa} ${h}, ${p.osp} ${a}: totale ${euro(T)}, ${vero ? 'il risultato vero' : dif === 'uguale' ? 'uguale a com\'è andata' : euro(d) + ' rispetto a com\'è andata'}" style="background:color-mix(in srgb,${T >= 0 ? 'var(--ok)' : 'var(--bad)'} ${k}%,#f1eee6)">${euro(T).replace(' €', '')}<small>${vero ? 'vero' : dif}</small></button>`; }).join('')).join('');
    $('.casi', e).innerHTML = casi.map(([t, c]) => caso(p, t, c)).join('') + (!c && casi.length < 2 ? `<p class="m">${casi.length ? (casi[0][0] === 'Il migliore per noi' ? 'Niente di peggio' : 'Niente di meglio') + ` di com'è andata: ${fin(p.ris)}, ${euro(base)}.` : 'Con qualunque risultato il totale restava lo stesso.'}</p>` : '') + (c ? '<button type="button" class="torna">Torna al migliore e al peggiore</button>' : '');
    const b = $('.torna', e); if (b) b.onclick = () => { c = null; mostra(); sel.focus({preventScroll: true}); };
  };
  const scegli = j => { i = +j; c = null; mostra(); };
  sel.onchange = () => scegli(sel.value);
  $('.gr', e).onclick = v => { const b = v.target.closest('button'); if (b) { c = [+b.dataset.c[0], +b.dataset.c[1]]; mostra(); $(`[data-c="${b.dataset.c}"]`, e).focus({preventScroll: true}); } };
  $$('.rg>button', e).forEach(b => b.onclick = () => { scegli(b.dataset.i); sel.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); });
  mostra();
}

function domande(T) {
  const D = T.domande, Z = G.prezzi, num = t => +t.replace(/[%.]/g, '').replace(',', '.'), q0 = num(D.prezzo.quota), p0 = num(D.prezzo.chiusura);
  const blocco = (d, resto, aperta) => `<details class="blocco"${aperta ? ' open' : ''}><summary>${d.domanda}</summary><div class="due"><div><div class="risp ${d.tono || ''}">${d.risposta}</div><p>${d.testo}</p></div>${resto}</div></details>`;
  id('domande').innerHTML = `<div>${blocco(D.prezzo, `<div class="calc"><b>Prova tu</b><label><span>Quota presa: <span class="qv"></span></span><input class="qz" type="range" min="${Math.max(1.01, q0 * .7).toFixed(2)}" max="${(q0 * 1.3).toFixed(2)}" step="0.005"></label><label><span>Probabilità alla chiusura: <span class="pv"></span></span><input class="pz" type="range" min="${Math.max(1, p0 - 15).toFixed(1)}" max="${Math.min(99, p0 + 15).toFixed(1)}" step="0.1"></label><output></output><small class="oz"></small></div>`, true)}
    ${blocco(D.quando, `<div><p>Abbiamo confrontato ${Z.n} prezzi di 1xBet: chi vince e più o meno di 2,5 gol.</p><table><tbody><tr><td>Era meglio ${M.prima}</td><td class="r"><b>${Z.prima}</b></td></tr><tr><td>Era meglio ${M.dopo}</td><td class="r"><b>${Z.dopo}</b></td></tr><tr><td>Uguale</td><td class="r"><b>${Z.n - Z.prima - Z.dopo}</b></td></tr><tr><td>Vantaggio medio ${M.prima}</td><td class="r"><b>${segno(100 * Z.media_prima)}%</b></td></tr><tr><td>Vantaggio medio ${M.dopo}</td><td class="r"><b>${segno(100 * Z.media_dopo)}%</b></td></tr></tbody></table><small>Il segno meno è il margine del bookmaker: giocando a caso si parte sempre sotto.</small></div>`)}
    ${blocco(D.perche, '<div class="graf"></div>')}</div>`;
  grafico($('.graf', id('domande')), P.find(p => p.casa === D.perche.partita), D.perche.esito);
  const q = $('.qz', id('domande')), p = $('.pz', id('domande')), conto = () => {
    const a = +q.value, b = +p.value, g = a * b - 100; $('.qv').textContent = n(a, 3); $('.pv').textContent = n(b) + '%';
    $('.calc output').innerHTML = `${n(a, 3)} × ${n(b)}% = <span class="${tono(g)}">${segno(g)}%</span>`; $('.oz').textContent = (g > 0 ? 'In media guadagni ' : 'In media perdi ') + n(Math.abs(g)) + ' € ogni 100 € giocati, se la chiusura è una stima giusta e lo ripeti su tante partite.';
  };
  q.value = q0; p.value = p0; q.oninput = p.oninput = conto; conto();
}

function dettagli(T) {
  const vero = p => p.ris[0] > p.ris[1] ? '1' : p.ris[0] < p.ris[1] ? '2' : 'X', fav = (p, k) => ['1', 'X', '2'].reduce((a, b) => p[k][b] > p[k][a] ? b : a), presi = k => P.filter(p => fav(p, k) === vero(p)).length, mx = Math.max(...G.clv.map(r => Math.abs(r[1])));
  const blocco = (t, x) => `<details class="blocco"><summary>${t}</summary><div>${x}</div></details>`;
  id('dettagli').innerHTML = '<div>' + blocco('Noi contro il mercato', `<p>Il risultato più probabile è uscito <b>${presi('mod')} volte su ${P.length}</b> per i nostri modelli e <b>${presi('pc')} su ${P.length}</b> per il mercato. Con dieci partite è quasi tutto caso: serve la serie lunga.</p><table><thead><tr><th>Partita</th><th>Noi</th><th>Mercato</th></tr></thead><tbody>${P.map(p => `<tr><td>${nome(p)} ${fin(p.ris)}</td>${['mod', 'pc'].map(k => { const f = fav(p, k), y = f === vero(p); return `<td>${esito(p, f)} ${perc(p[k][f], 0)} <span class="${y ? 'ok' : 'bad'}" aria-label="${y ? 'giusto' : 'sbagliato'}">${y ? '✓' : '✗'}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table>`)
    + blocco('I conti, uno per uno', `<table><thead><tr><th>Conto</th><th class="r">Risultato</th><th class="r">Scelte a prezzo buono</th></tr></thead><tbody>${G.conti.map(r => { const c = G.comprate[r[0]]; return `<tr><td>${r[0]}</td><td class="r ${tono(r[1])}">${centesimi(r[1])}</td><td class="r">${c ? c[0] + ' su ' + c[1] : 'non misurate'}</td></tr>`; }).join('')}</tbody></table>`)
    + blocco('Come sta andando FIR nel tempo', `<p>Quanto valevano in media i nostri prezzi rispetto alla chiusura, giornata per giornata. Sotto zero vuol dire che abbiamo comprato caro.</p>${G.clv.map(r => `<div class="bar"><span>Giornata ${r[0]}</span><i style="width:${100 * Math.abs(r[1]) / mx}%;background:var(--${r[1] < 0 ? 'bad' : 'ok'})"></i><span class="r">${segno(100 * r[1])}%</span></div>`).join('')}<small>I conti del laboratorio che contano per il giudizio ufficiale, che arriva alla giornata 23.</small>`)
    + blocco('Quali dati sono veri e quali mancano', `<p><b>Dati veri:</b> quote di Pinnacle e 1xBet per tutta la settimana; previsioni di ${G.modelli} modelli scritte ${quandoE(G.previsione)}; ${G.biglietti.length} biglietti di ${G.conti.length} conti, presi ${quandoE(G.momenti.ven)}, prima della prima partita; risultati.</p><p><b>Mancano:</b> ${T.mancano.length ? T.mancano.join(' ') : 'niente di quello che serve a questa pagina.'}</p>`) + '</div>';
}

/* ── scelta della giornata ── */
const scelta = id('giornata'), leggi = f => fetch('data/analisi/' + f, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
let indice, turno = 0;
async function mostraGiornata(md) {
  const mio = ++turno, x = await leggi(indice.find(r => r.giornata === md).file); if (mio !== turno) return;
  G = x; P = [...G.partite].sort((a, b) => a.via < b.via ? -1 : a.via > b.via ? 1 : 0);
  const a = giorno(G.momenti.mer), b = giorno(G.momenti.ven); M = a === b ? {prima: 'prima', dopo: 'dopo'} : {prima: a, dopo: b};
  const T = G.testi, L = G.scelte.filter(l => l.clv != null), S = {L, vinte: G.scelte.filter(l => l.w).length, buone: L.filter(l => l.clv > 0).length, attese: L.reduce((k, l) => k + l.pc, 0)};
  id('tutto').hidden = false; id('attesa').hidden = true; scelta.value = md;
  testata(T, S); trePartite(T); esempi(); tabella(S); bravi(S); prezzi(); verso(T); sezioneSe(T); domande(T); dettagli(T);
}
const errore = e => { console.error(e); id('attesa').hidden = false; id('attesa').textContent = "Non riesco a caricare l'analisi. Ricarica la pagina."; };
const daIndirizzo = () => { const m = +location.hash.slice(1); mostraGiornata(indice.some(r => r.giornata === m) ? m : indice.at(-1).giornata).catch(errore); };
leggi('indice.json').then(x => {
  indice = x.rows; scelta.innerHTML = [...indice].reverse().map(r => `<option value="${r.giornata}">${r.giornata}</option>`).join('');
  scelta.onchange = () => { location.hash = scelta.value; }; addEventListener('hashchange', daIndirizzo); daIndirizzo();
}).catch(errore);
})();

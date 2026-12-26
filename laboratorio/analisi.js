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
  box.innerHTML = `<b>${c.titolo}</b><svg role="img" aria-label="${c.aria}"></svg><div class="tip" hidden></div>${c.nota ? `<small>${c.nota}</small>` : ''}`;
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
  traccia(box, {titolo: 'Quanto era probabile «' + esito(p, s) + '», secondo il mercato', S, fine: +new Date(p.via), piu: 1, nota: '',
    aria: `Probabilità di ${esito(p, s)}: ${M.prima} ${perc(p.mer[s])}, quando giochiamo ${perc(p.ven[s])}, chiusura ${perc(p.pc[s])}. I nostri modelli: ${perc(p.mod[s])}.`,
    riga: {y: 100 * p.mod[s], testo: `i nostri modelli: ${perc(p.mod[s], 0)}`}, passo: a => a > 40 ? 10 : 5, asse: v => v + '%', dire: v => n(v) + '%',
    punti: [[+new Date(G.momenti.mer), 100 * p.mer[s], `${M.prima} ${perc(p.mer[s], 0)}`], [+new Date(G.momenti.ven), 100 * p.ven[s], `noi giochiamo ${perc(p.ven[s], 0)}`], [chiusura(p), 100 * p.pc[s], `chiusura ${perc(p.pc[s], 0)}`]]});
}

/* ── ogni sezione ha la stessa forma: che cosa è successo, i dati, come leggerli, in breve ── */
const sezione = (intro, dati, leggi, breve) => `<div class="intro">${intro.map((x, i) => `<p class="${i ? '' : 'capo'}">${x}</p>`).join('')}</div>${dati}${guida(leggi, breve)}`;
const guida = (leggi, breve) => `<div class="guida"><b>Come leggerlo</b><ol>${leggi.map(x => `<li>${x}</li>`).join('')}</ol>${breve ? `<p><b>In breve.</b> ${breve}</p>` : ''}</div>`;
const medio = v => segno(100 * v) + ' €', volte = k => k === 1 ? '1 volta' : k + ' volte';
const la = s => (/^(Atalanta|Inter|Udinese)$/.test(s) ? "l'" : /^(Roma|Juventus|Lazio|Fiorentina)$/.test(s) ? 'la ' : 'il ') + s;
const fosse = (p, s) => ({'1': la(p.casa) + ' avesse vinto', X: 'fosse finita pari', '2': la(p.osp) + ' avesse vinto', '1X': la(p.casa) + ' avesse vinto o pareggiato', X2: la(p.osp) + ' avesse vinto o pareggiato', '12': 'una delle due avesse vinto', YES: 'avessero segnato tutte e due', NO: 'una delle due non avesse segnato'})[s] || (s[0] === 'O' ? `ci fossero stati almeno ${Math.ceil(+s.slice(1))} gol` : `ci fossero stati al massimo ${Math.floor(+s.slice(1))} gol`);

/* ── le parti della pagina ── */
function testata(T, S) {
  document.title = 'FIR — Analisi della giornata ' + G.giornata;
  id('quando').textContent = T.quando; id('titolo').textContent = T.titolo; id('intro').innerHTML = T.intro;
  const note = [G.stato === 'PROVVISORIA' ? 'Analisi provvisoria: la chiusura della giornata non è ancora finita.' : '', T.senza_motivi ? 'In qualche partita non abbiamo ancora cercato perché il mercato ha cambiato idea.' : ''].filter(Boolean);
  id('stato').hidden = !note.length; id('stato').textContent = note.join(' ');
  id('cifre').innerHTML = `<div><b class="${tono(G.netto)}">${euro(G.netto)}</b><small>quanto hanno ${G.netto < 0 ? 'perso' : 'guadagnato'} insieme i nostri ${G.conti.length} conti, giocando ${migliaia(Math.round(G.poste))} € virtuali</small></div>
    <div><b>${S.vinte} su ${G.scelte.length}</b><small>giocate vinte dai conti del laboratorio. Secondo il mercato ce ne aspettavamo ${n(S.attese, 0)}</small></div>
    <div><b>${S.buone} su ${S.L.length}</b><small>giocate comprate a un buon prezzo, cioè il ${perc(S.buone / S.L.length, 0)}. Dalla giornata ${G.prezzi_buoni.giornate[0][0]} a oggi: ${perc(G.prezzi_buoni.totale[0] / G.prezzi_buoni.totale[1], 0)}</small></div>`;
  const e = G.esempi[0], p = G.partite.find(p => p.id === e.f);
  id('parole').innerHTML = [['Quota', `Quanto paga il bookmaker. «${Maiusc(esito(p, e.se))}» a ${quota(e.q)}: se vinci, con 100 € te ne tornano ${n(100 * e.q, 0)}, cioè ${n(100 * (e.q - 1), 0)} di guadagno. Se perdi, perdi i 100 €.`],
    ['Mercato', 'Tutti quelli che scommettono, messi insieme. Dalle quote si ricava quanto ritengono probabile ogni risultato. Noi usiamo quelle di Pinnacle, tolta la parte che il bookmaker tiene per sé.'],
    ['Chiusura', "Circa 40 minuti prima del via: è l'ultima quota che guardiamo. A quel punto il mercato conosce quasi tutte le notizie, quindi la usiamo come metro."],
    ['Quota giusta', `La quota che, giocando tante volte, non fa né guadagnare né perdere. Se alla chiusura una giocata è probabile al ${perc(e.pc, 0)}, la quota giusta è 1 ÷ ${perc(e.pc, 0)} = ${n(1 / e.pc, 2)}.`],
    ['Buon prezzo', 'Una quota presa più alta di quella giusta. Se è più bassa, il prezzo è caro: puoi vincere una volta, ma a lungo andare perdi.'],
    ['Conto, giocata, biglietto', 'Un conto è un giocatore automatico. Una giocata è un pronostico. Un biglietto può contenerne più di uno: è una multipla, e vince solo se sono giusti tutti.']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  id('passi-capo').textContent = T.passi_capo; id('passi').innerHTML = ['I dati', 'La previsione', 'La quota', 'La giocata', 'Il risultato'].map((t, i) => `<li><b>${t}</b>${T.passi[i]}</li>`).join('');
  id('imparato').innerHTML = T.imparato.map(x => `<li>${x}</li>`).join('');
  id('data').textContent = `Analisi della giornata ${G.giornata}, revisione ${G.revisione}, scritta ${quandoE(G.creata)}.`;
}

function trePartite(T) {
  const PROVA = {PROVATO: '', INDIZIO: ' È un indizio, non una prova.', NON_NOTO: ''};
  id('tre-capo').textContent = T.tre_capo;
  id('tre').innerHTML = T.tre.map(r => `<article class="part"><div><h3>${r.titolo}</h3><p class="capo">${r.capo}</p>${r.testo.map(x => `<p>${x}</p>`).join('')}<p><b>Perché il mercato ha cambiato idea?</b> ${r.perche.testo}${PROVA[r.perche.prova]}${r.perche.fonte ? ` <small>Fonte: ${r.perche.fonte}.</small>` : ''}</p></div>
    <div><div class="graf"></div><small>La linea blu dice quanto il mercato riteneva probabile «${esito(P.find(p => p.casa === r.partita), r.esito)}», giorno per giorno. Se sale verso la riga tratteggiata, o ci scende, il mercato sta andando verso la previsione dei nostri modelli.</small>${r.confonde ? `<div class="chicca"><b>Il conto: ${r.confonde.domanda}</b><p>${r.confonde.risposta}</p><p class="c">${r.confonde.conti.join('<br>')}</p></div>` : ''}</div></article>`).join('');
  $$('.graf', id('tre')).forEach((e, i) => grafico(e, P.find(p => p.casa === T.tre[i].partita), T.tre[i].esito));
}

function esempi() {
  const REGOLA = {guida: 'La giocata più usata', migliore: 'Il prezzo migliore', peggiore: 'Il prezzo peggiore', movimento: 'La quota che si è mossa di più'}, QUANDO = ['alla prima uscita', 'quando abbiamo giocato', 'alla chiusura'], presa = +new Date(G.momenti.ven);
  const giorno2 = roma({weekday: 'short', day: 'numeric', month: 'short'}), dati = G.esempi.map(e => ({e, p: G.partite.find(p => p.id === e.f), Q: [e.serie[0][1], e.q, e.serie.at(-1)[1]]})), X = G.tempi, tot = X && X.prima + X.noi + X.chiusura + X.uguale;
  const utile = q => migliaia(Math.round(100 * (q - 1))) + ' €';
  const esempio = ({e, p, Q}) => {
    const giusta = 1 / e.pc, top = Math.max(...Q), low = Math.min(...Q), uguali = top - low < .01, massimo = top - e.q < .0005, dove = QUANDO[Q.indexOf(top)], buono = e.clv > .005, pari = Math.abs(e.clv) <= .005, cosa = esito(p, e.se);
    const capo = uguali ? 'La quota era quasi uguale in tutti e tre i momenti: qui il giorno in cui giocare non contava.'
      : (e.w ? `Abbiamo vinto, ${massimo ? 'e abbiamo incassato il massimo possibile' : 'ma abbiamo incassato meno del possibile'}. ` : `${massimo ? 'Se' : 'Anche se'} ${fosse(p, e.se)}, avremmo incassato ${massimo ? 'il massimo possibile' : 'meno del possibile'}. `)
      + (massimo ? `Abbiamo preso la quota più alta dei tre momenti, ${quota(e.q)}, mentre ${QUANDO[Q.indexOf(low)]} era ${quota(low)}: su 100 € sono <b>${utile(e.q)} di guadagno invece di ${utile(low)}</b>.` : `Abbiamo preso la quota a ${quota(e.q)}, mentre ${dove} era ${quota(top)}: su 100 € sono <b>${utile(e.q)} di guadagno invece di ${utile(top)}</b>.`);
    const riga = (t, g, q, noi) => { const vince = `<td class="r ok">+${utile(q)}</td>`, perde = '<td class="r bad">−100 €</td>', m = q * e.pc - 1; return `<tr class="${noi ? 'noi' : ''}"><td>${t}<small>${g}</small></td><td class="r">${quota(q)}</td>${e.w ? vince + perde : perde + vince}<td class="r ${tono(Math.round(1000 * m))}">${medio(m)}</td></tr>`; };
    return `<article><small>${REGOLA[e.regola]}</small><h3>Avevamo giocato: ${cosa}.<br>${nome(p)} è finita ${fin(p.ris)}: giocata ${e.w ? 'vinta' : 'persa'}.</h3><p class="capo">${capo}</p><div class="graf"></div>
      <table><thead><tr><th>Con 100 €</th><th class="r">Quota</th><th class="r">Com'è andata</th><th class="r">${e.w ? 'Se perdeva' : 'Se vinceva'}</th><th class="r">In media</th></tr></thead><tbody>${riga('prima uscita', giorno2.format(new Date(e.serie[0][0])), Q[0])}${riga('noi', giorno2.format(presa), Q[1], true)}${riga('chiusura', giorno2.format(chiusura(p)), Q[2])}</tbody></table>
      ${guida([`<b>Il grafico.</b> La linea blu è la quota di «${cosa}» da 1xBet, giorno per giorno. Più è alta, più si incassa vincendo.`,
        `<b>La tabella.</b> È la stessa giocata fatta in tre momenti. ${e.w ? 'Si vinceva sempre: cambiava solo quanto.' : 'Si perdeva sempre: il giorno cambia la quota, non il risultato della partita.'}`,
        `<b>«In media»</b> è quello che resta ogni 100 € se ripeti la giocata tante volte. Alla chiusura il mercato la dava al ${perc(e.pc, 0)}, quindi la quota giusta era ${n(giusta, 2)}, la riga tratteggiata. La nostra era ${pari ? 'quasi uguale' : buono ? 'più alta: un buon prezzo' : 'più bassa: un prezzo caro'}.`],
        `Giocata ${e.w ? 'vinta' : 'persa'}, ${pari ? 'a un prezzo quasi giusto' : buono ? `${e.w ? 'e' : 'ma'} comprata a un buon prezzo` : `${e.w ? 'ma' : 'e'} comprata cara`}${uguali ? '' : massimo ? ', nel momento migliore dei tre' : `. Il momento migliore era ${dove === QUANDO[0] ? 'la prima uscita' : 'la chiusura'}${top * e.pc < 1 ? ', ma era cara anche lì' : ''}`}.`)}</article>`;
  };
  const vince = X && ['prima', 'noi', 'chiusura'].reduce((a, b) => X[b] > X[a] ? b : a);
  id('quote').innerHTML = `<div class="intro"><p class="capo">La stessa giocata paga di più o di meno a seconda del giorno in cui la fai. Il giorno non cambia il risultato della partita: cambia quanto incassi se vinci.</p>
      <p>${X ? `Per ${tot} giocate su ${G.scelte.length} abbiamo confrontato tre momenti: la prima quota uscita, quella che abbiamo preso noi e quella di chiusura. ` : ''}Poi guardiamo da vicino quattro esempi, anche quelli andati male.</p></div>
    ${X ? `<div class="se"><div><b>${X.prima}</b><small>volte la quota più alta era alla prima uscita: abbiamo giocato troppo tardi</small></div><div><b>${X.noi}</b><small>volte era la nostra: abbiamo scelto il momento migliore</small></div><div><b>${X.chiusura}</b><small>volte era alla chiusura: abbiamo giocato troppo presto</small></div><div><b>${X.uguale}</b><small>volte era quasi uguale: il giorno non contava</small></div></div>
    <p><b>In breve.</b> ${{prima: 'In questa giornata, più spesso conveniva giocare prima.', noi: 'In questa giornata, più spesso abbiamo scelto il momento migliore.', chiusura: 'In questa giornata, più spesso conveniva aspettare.'}[vince]} Però il momento migliore si conosce solo dopo: per cambiare abitudine serve vederlo ripetersi in tante giornate.</p>` : ''}
    <div class="quattro">${dati.map(esempio).join('')}</div><small>Gli esempi li sceglie una regola, sempre la stessa, fra le giocate del laboratorio e una sola volta per partita: ${/Roma/.test(nome(dati[0].p)) ? 'la giocata più usata nella partita della Roma' : 'la giocata più usata'}, il prezzo migliore, il peggiore, la quota che si è mossa di più.</small>`;
  $$('.graf', id('quote')).forEach((box, i) => { const {e, p, Q} = dati[i], S = e.serie.map(r => [+new Date(r[0]), r[1]]), giusta = 1 / e.pc, amp = Math.max(...S.map(r => r[1]), giusta) - Math.min(...S.map(r => r[1]), giusta);
    traccia(box, {titolo: 'Quanto pagava 1xBet', S, fine: +new Date(p.via), piu: amp / 12, nota: '',
      aria: `Quota di ${esito(p, e.se)}: prima uscita ${quota(Q[0])}, quando abbiamo giocato ${quota(Q[1])}, chiusura ${quota(Q[2])}. Quota giusta ${n(giusta, 2)}.`, riga: {y: giusta, testo: `quota giusta ${n(giusta, 2)}`},
      passo: a => [.05, .1, .2, .5, 1, 2, 5, 10].find(k => a / k <= 6) || 20, asse: v => n(v, 2), dire: v => quota(v),
      punti: [[S[0][0], Q[0], `prima ${quota(Q[0])}`], [presa, Q[1], `noi ${quota(Q[1])}`], [chiusura(p), Q[2], `chiusura ${quota(Q[2])}`]]}); });
}

function tabella(S) {
  const x = v => 100 * Math.min(v, .9) / .9;
  id('tabella').innerHTML = `<div class="intro"><p class="capo">Le partite della giornata tutte insieme: dove il mercato ha cambiato idea, che cosa avevamo giocato noi e com'è andata.</p></div>
    <div class="leg"><span><i style="background:#9a958a;border-radius:50%"></i>${M.prima}</span><span><i style="background:var(--blu);border-radius:50%"></i>chiusura</span><span><i style="background:var(--ara);transform:rotate(45deg) scale(.8)"></i>media dei nostri modelli</span></div>
    <table class="tb"><thead><tr><th>Partita</th><th>Dove il mercato ha cambiato idea di più</th><th style="width:24%">Da quanto a quanto</th><th class="r">Comprandolo ${M.prima}</th><th>La nostra giocata più usata</th><th>Giudizio</th></tr></thead><tbody>${P.map((p, i) => {
      const s = ESITI.reduce((a, b) => Math.abs(p.pc[b] - p.mer[b]) > Math.abs(p.pc[a] - p.mer[a]) ? b : a), a = p.mer[s], b = p.pc[s], w = p.q1mer[s] ? 100 * valore(p, s, 'q1mer') : null;
      const l = S.L.filter(l => l.f === p.id).sort((u, z) => z.n - u.n || z.conti - u.conti || z.q - u.q)[0], [t, k] = l ? giudizio(l.clv > 0, l.w) : ['Nessuna', ''];
      return `<tr class="ap" data-i="${i}" data-s="${s}"><td><button type="button" aria-expanded="false">${nome(p)}</button> <b>${fin(p.ris)}</b></td><td data-l="Dove il mercato ha cambiato idea di più">${esito(p, s)}</td><td data-l="Da quanto a quanto"><div class="db"><u style="left:${x(Math.min(a, b))}%;width:${x(Math.abs(a - b))}%"></u><i style="left:${x(a)}%;background:#9a958a"></i><i class="noi" style="left:${x(p.mod[s])}%"></i><i style="left:${x(b)}%;background:var(--blu)"></i></div><small>${perc(a, 0)} → ${perc(b, 0)}, noi ${perc(p.mod[s], 0)}</small></td><td class="r ${tono(w || 0)}" data-l="Comprandolo ${M.prima}">${w == null ? 'quota assente' : segno(w) + ' €'}</td><td data-l="La nostra giocata più usata">${l ? `${esito(p, l.se)} a ${quota(l.q)}<br><small>${l.w ? 'vinta' : 'persa'}, comprata ${l.clv > 0 ? 'a un buon prezzo' : 'cara'}</small>` : 'nessuna'}</td><td data-l="Giudizio"><span class="vd ${k}">${t}</span></td></tr>`;
    }).join('')}</tbody></table>${guida(['<b>I pallini.</b> Vanno da 0 a 90%. Il grigio è quanto il mercato riteneva probabile quell\'esito ' + M.prima + ', il blu quanto lo riteneva alla chiusura, il rombo arancione quanto dicevano i nostri modelli.', `<b>«Comprandolo ${M.prima}»</b> dice quanto resta in media, ogni 100 € giocati, se compri quell'esito ${M.prima} da 1xBet e ripeti la giocata tante volte. Col più era un buon prezzo.`, '<b>Il giudizio</b> unisce prezzo e risultato della nostra giocata: bravi o sfortunati se il prezzo era buono, fortunati o errore se era caro.', 'Tocca una partita per vedere il suo grafico.'])}`;
  $('tbody', id('tabella')).onclick = e => {
    const r = e.target.closest('tr.ap'); if (!r) return; const o = r.nextElementSibling, bt = $('button', r);
    if (o && o.className === 'dt') { o.remove(); bt.setAttribute('aria-expanded', 'false'); return; }
    const t = document.createElement('tr'); t.className = 'dt'; t.innerHTML = '<td colspan="6"><div class="graf"></div></td>'; r.after(t); bt.setAttribute('aria-expanded', 'true'); grafico($('.graf', t), P[r.dataset.i], r.dataset.s);
  };
}

function bravi(S) {
  const pp = Object.fromEntries(P.map(p => [p.id, p])), bene = S.buone * 2 >= S.L.length, su = G.netto > 0;
  const casella = (b, w, come) => { const Q = S.L.filter(l => (l.clv > 0) === b && l.w === w).sort((x, y) => y.n - x.n || y.conti - x.conti), E = Q.find(l => !G.mai_esempio.includes(l.f)), [t, k] = giudizio(b, w); return `<div><span class="n">${Q.length}</span><b class="${k}">${t}</b><small>${come}.${E ? ` Esempio: ${nome(pp[E.f])}, ${esito(pp[E.f], E.se)} a ${quota(E.q)}` : ''}</small></div>`; };
  const vb = S.L.filter(l => l.clv > 0 && l.w).length, vc = S.L.filter(l => l.clv <= 0 && l.w).length;
  id('bravi').innerHTML = sezione([`${bene ? 'Abbiamo comprato quasi sempre bene' : 'Abbiamo comprato quasi sempre caro'}${su ? bene ? ', ed è andata bene.' : ', ma questa volta è andata bene lo stesso.' : bene ? ', ma questa volta è andata male.' : ', ed è andata male.'} Le giocate vinte sono ${vb + vc}: ${vb} a un buon prezzo, le altre ${vc} a un prezzo caro.`,
      'Vincere e giocare bene sono due cose diverse. Il risultato di una partita dipende anche dalla fortuna. Il prezzo no: se compri sempre bene, a lungo andare guadagni. Per questo dividiamo le giocate in quattro gruppi.'],
    `<div class="quad">${casella(true, true, 'Buon prezzo e giocata vinta')}${casella(false, true, 'Prezzo caro, ma giocata vinta')}${casella(true, false, 'Buon prezzo, ma giocata persa')}${casella(false, false, 'Prezzo caro e giocata persa')}</div>`,
    ['A sinistra ci sono le giocate comprate a un buon prezzo, a destra quelle care. Sopra le vinte, sotto le perse.', '«Bravi» è quello che vogliamo ripetere. «Fortunati» no: abbiamo vinto, ma la quota era troppo bassa per continuare così.', '«Sfortunati» non è un errore: la giocata era giusta e non è uscita.'],
    `${bene ? 'Più di metà delle giocate stava a sinistra: è la strada giusta.' : `A sinistra ci sono solo ${S.buone} giocate su ${S.L.length}. Per migliorare dobbiamo comprare meglio, non sperare di vincere di più.`}`)
    + `<small>Sono le giocate diverse fatte dai conti del laboratorio. Quando più conti fanno la stessa, la contiamo una volta.${S.L.length < G.scelte.length ? ` ${G.scelte.length - S.L.length} non hanno la quota di chiusura e restano fuori.` : ''}</small>`;
}

function prezzi() {
  const B = G.prezzi_buoni, [b, m, cb, cm] = B.totale, da = B.giornate[0][0], max = Math.max(.5, ...B.giornate.map(r => r[1] / r[2]), ...B.conti.map(r => r[1] / r[2]));
  const riga = (t, b, m, c, tot) => `<span class="${tot ? 'tot' : ''}">${t}</span><div class="z"><i style="width:${100 * b / m / max}%"></i>${c == null ? '' : `<s style="left:${100 * c / max}%"></s>`}</div><span class="${tot ? 'tot' : ''}">${perc(b / m, 0)} <small>(${b} su ${m})</small></span>`;
  const conti = [...B.conti].filter(r => r[2]).sort((x, y) => y[1] / y[2] - x[1] / x[2]), diff = b / m - cb / cm, incerto = 2 * Math.sqrt(cb / cm * (1 - cb / cm) / m);
  id('prezzi').innerHTML = sezione([`Su 100 giocate, finora ne abbiamo comprate ${n(100 * b / m, 0)} a un buon prezzo. Scegliendo a caso sarebbero state ${n(100 * cb / cm, 0)}.`,
    'È il voto al nostro metodo, e conta più del guadagno di una giornata, perché non dipende dalla fortuna. Per capire se è alto o basso lo confrontiamo con chi sceglie a caso fra le stesse quote.'], `
    <div class="due"><div><h3>Per giornata e in totale</h3><div class="pb">${B.giornate.map(r => riga('Giornata ' + r[0], r[1], r[2], r[3] / r[4])).join('')}${riga(`Totale dalla ${da}`, b, m, cb / cm, true)}</div><div class="leg"><span><i style="background:var(--blu)"></i>le nostre giocate</span><span><i style="background:var(--ink);width:2px"></i>scegliendo a caso</span></div></div>
    <div><h3>Conto per conto, dalla ${da} a oggi</h3><div class="pb">${conti.map(r => riga(r[0], r[1], r[2], cb / cm)).join('')}</div></div></div>`,
    ['Ogni barra blu dice quante giocate su cento erano a un buon prezzo. Più è lunga, meglio è.', 'La riga nera è chi sceglie a caso. Se la barra la supera, stiamo scegliendo meglio del caso.', 'Una barra sotto la metà è normale: in ogni quota il bookmaker tiene una parte per sé, quindi quasi tutte partono un po\' care.'],
    Math.abs(diff) < incerto ? 'Per ora non possiamo dire di scegliere meglio o peggio del caso: la differenza è piccola e le giocate sono ancora poche.' : diff < 0 ? 'Per ora scegliamo peggio del caso.' : 'Per ora scegliamo meglio del caso.')
    + `<small>Il totale conta una volta sola la giocata fatta da più conti. ${conti.some(r => r[2] < 30) ? 'I conti con meno di 30 giocate dicono ancora poco: ' + conti.filter(r => r[2] < 30).map(r => r[0]).join(', ') + '.' : ''}</small>`;
}

function verso(T) {
  const L = G.lungo, pp = Object.fromEntries(G.partite.map(p => [p.id, p])), di = k => G.verso.filter(v => v.st === k).map(v => ({p: pp[v.f], s: v.s})).sort((a, b) => Math.abs(b.p.pc[b.s] - b.p.ini[b.s]) - Math.abs(a.p.pc[a.s] - a.p.ini[a.s]));
  const N = {verso: ['Viene verso di noi', 'Il mercato ha cambiato idea nella direzione della nostra previsione.'], fermo: ['Resta fermo', 'La distanza fra noi e il mercato è cambiata poco, meno di 2 punti su 100.'], via: ['Si allontana', 'Il mercato ha cambiato idea nella direzione opposta alla nostra.']};
  const riga = v => `<li><b>${nome(v.p)}</b>, ${esito(v.p, v.s)}: dal ${perc(v.p.ini[v.s], 0)} al ${perc(v.p.pc[v.s], 0)}, noi ${perc(v.p.mod[v.s], 0)}</li>`, meta = L.lontane_verso / L.lontane, inc = 1 / Math.sqrt(L.lontane);
  const [av, af, aa] = ['verso', 'fermo', 'via'].map(k => di(k).length);
  id('verso').innerHTML = sezione([`In questa giornata il mercato si è avvicinato alle nostre previsioni ${volte(av)} su ${G.verso.length}, si è allontanato ${volte(aa)}, ed è rimasto quasi fermo le altre ${af}.`,
      `I nostri modelli fanno la previsione prima, poi per qualche giorno il mercato può cambiare idea. Se venisse spesso verso di noi, vorrebbe dire che vediamo le cose in anticipo. Per ogni partita controlliamo due domande: vince la squadra di casa? Ci sono più di 2,5 gol?`], `
    <div class="tre3">${['verso', 'fermo', 'via'].map(k => { const V = di(k); return `<div style="border-color:${COLORE[k]}"><span class="n">${V.length} su ${G.verso.length}</span><b>${N[k][0]}</b><small>${N[k][1]}</small><ul>${V.slice(0, 3).map(riga).join('')}</ul>${V.length > 3 ? `<details><summary>Le altre ${V.length - 3}</summary><ul>${V.slice(3).map(riga).join('')}</ul></details>` : ''}</div>`; }).join('')}</div>
    <div><h3>Giornata per giornata</h3><div class="leg" style="margin:10px 0">${['verso', 'fermo', 'via'].map(k => `<span><i style="background:${COLORE[k]}"></i>${N[k][0].toLowerCase()}</span>`).join('')}</div>
    <div class="col" role="img" aria-label="Confronti per giornata: ${L.per_giornata.map(([m, a, b, c]) => `giornata ${m}, verso ${a}, fermo ${b}, via ${c}`).join('; ')}">${L.per_giornata.map(([m, a, b, c]) => `<div class="${m === G.giornata ? 'ora' : ''}" title="Giornata ${m}: verso di noi ${a}, fermo ${b}, si allontana ${c}">${[['via', c], ['fermo', b], ['verso', a]].map(([k, q]) => q ? `<i style="height:${170 * q / (a + b + c)}px;background:${COLORE[k]}"></i>` : '').join('')}<span>${m}</span></div>`).join('')}</div></div>
    `, [`<b>I tre gruppi.</b> In ogni riga trovi quanto il mercato riteneva probabile quell'esito ${giorno(G.momenti.ini)} e alla chiusura, poi quanto dicevamo noi.`, '<b>Le colonne.</b> Una per giornata, con gli stessi tre colori. Una giornata sola dice poco: conta se il blu cresce col tempo.',
      `<b>Quando la pensavamo molto diversamente</b>, il mercato si è mosso dalla nostra parte ${L.lontane_verso} volte su ${L.lontane}, dalla giornata ${L.per_giornata[0][0]} alla ${G.giornata}${Math.abs(meta - .5) < inc ? ': come lanciare una moneta' : ''}.`, `<b>Quando si allontana, chi ha ragione?</b> ${L.errore_mercato < L.errore_noi ? 'Più spesso lui' : 'Più spesso noi'}: misurando l'errore delle previsioni, dove più basso è meglio, il mercato fa ${n(L.errore_mercato, 2)} e noi ${n(L.errore_noi, 2)}.`],
    Math.abs(meta - .5) < inc ? 'Per ora i nostri modelli non sanno in anticipo dove andrà il mercato.' : meta > .5 ? 'I nostri modelli vedono qualcosa prima del mercato, più di quanto farebbe una moneta.' : 'Il mercato va contro di noi più spesso di quanto farebbe una moneta.')
    + `<div class="chicca"><b>Il punto che confonde: ${T.verso.domanda}</b><p>${T.verso.risposta}</p></div>`;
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
  e.innerHTML = `<div class="intro"><p class="capo">Una sola partita diversa poteva cambiare la giornata: con ${con(best.i, best.g[1])} avremmo chiuso a <b>${euro(best.g[0])}</b>, con ${con(worst.i, worst.w[1])} a <b>${euro(worst.w[0])}</b>. Com'è andata davvero: ${euro(base)}.</p>
      <p>Abbiamo preso gli stessi ${G.biglietti.length} biglietti, con gli stessi soldi, e abbiamo cambiato il risultato di una partita alla volta. Serve a capire se dipendiamo troppo da una partita sola. Scegli una partita: vedi subito il risultato migliore e il peggiore per noi.</p></div>
    <div class="sim"><div><label>Partita<br><select class="chi">${P.map(p => { const i = G.partite.indexOf(p); return `<option value="${i}">${nome(p)} (finita ${fin(p.ris)})</option>`; }).join('')}</select></label><div class="m asse"></div><div class="gr"></div><div class="leg"><span><i style="background:color-mix(in srgb,var(--ok) 45%,#f1eee6)"></i>giornata in guadagno</span><span><i style="background:color-mix(in srgb,var(--bad) 45%,#f1eee6)"></i>giornata in perdita</span><span><i style="background:#f1eee6;outline:2px solid var(--ink);outline-offset:-2px"></i>risultato vero</span><span class="m">più scuro = cifra più grande</span></div></div>
    <div class="casi" aria-live="polite"></div></div>
    ${guida(['<b>La griglia.</b> Ogni casella è un possibile risultato: la riga dice i gol della squadra di casa, la colonna quelli degli ospiti. Il numero grande è il totale di tutta la giornata con quel risultato, il piccolo quanto cambia rispetto a com\'è andata.', '<b>I colori.</b> Verde: la giornata chiude in guadagno. Rosso: in perdita. Più è scuro, più la cifra è grande.', '<b>Le barre accanto.</b> «Entra» è una nostra giocata che con quel risultato diventava vinta, «salta» una che diventava persa. Gli euro sono quelli dei biglietti che la contenevano.', 'Tocca una casella per provare un altro risultato.'])}
    <div class="se"><div><b class="${tono(best.g[0])}">${euro(best.g[0])}</b><small>il totale migliore, cambiando una partita sola: ${con(best.i, best.g[1])}</small></div><div><b class="${tono(worst.w[0])}">${euro(worst.w[0])}</b><small>il totale peggiore, cambiando una partita sola: ${con(worst.i, worst.w[1])}</small></div><div><b class="${tono(cv)}">${euro(cv)}</b><small>il totale peggiore, cambiando due partite insieme: ${con(ci, cc)} e ${con(cj, cd)}</small></div><div><b>${n(100 * SIM.perde, 0)} su 100</b><small>volte si chiudeva in perdita. L'abbiamo rigiocata ${migliaia(SIM.giri)} volte al computer, con le probabilità del mercato</small></div></div>
    <div><h3>Quale partita pesava di più</h3><p class="m" style="margin:6px 0">Ogni barra va dal totale peggiore al migliore, cambiando solo quella partita, fino a 4 gol per squadra. Più è lunga, più la giornata dipendeva da lì. La riga nera è com'è andata davvero. Verde è guadagno, rosso è perdita.</p>${righe.map(r => { const W = r.w[0] < base - 1, g = r.g[0] > base + 1; return `<div class="rg"><button type="button" data-i="${r.i}">${nome(r.p)} <b>${fin(r.p.ris)}</b></button><div class="z">${tratto(r.w[0], Math.min(0, r.g[0]), 'var(--bad)')}${tratto(Math.max(0, r.w[0]), r.g[0], 'var(--ok)')}<s style="left:${x(base)}%"></s><span style="left:0">${W ? fin(r.w[1]) + ': ' + euro(r.w[0]) : 'niente di peggio'}</span><span style="right:0">${g ? fin(r.g[1]) + ': ' + euro(r.g[0]) : 'niente di meglio'}</span></div></div>`; }).join('')}</div>
    <div class="due">${T.se.note.map(x => `<div class="chicca"><b>${x.domanda}</b><p>${x.risposta}</p></div>`).join('')}</div>
    <p><b>In breve.</b> Rigiocando la giornata tante volte, in media si chiudeva a ${euro(SIM.media)}, e si faceva meglio di com'è andata ${n(100 * SIM.meglio, 0)} volte su 100. ${SIM.meglio < .4 && base > SIM.media ? 'Quindi questa volta siamo stati fortunati.' : SIM.meglio > .6 ? 'Quindi questa volta siamo stati sfortunati.' : 'Quindi è andata più o meno come ci si poteva aspettare.'}</p><small>È una stima: il computer tratta i gol delle due squadre come se non si influenzassero. Il massimo che si poteva perdere era ${migliaia(Math.round(B))} €, cioè tutti i soldi giocati.</small>`;
  const parte = G.partite.findIndex(p => p.casa === T.se.partita), sel = $('.chi', e); let i = parte, c = null;   // c: la casella toccata; null = il migliore e il peggiore
  const caso = (p, titolo, c) => {   // da com'è andata al totale con il punteggio c, una giocata alla volta
    const g = {}; for (const t of vivi[i]) if (t.s) { const o = g[t.s] ??= {d: 0, a: vinta(t.s, ...p.ris), b: vinta(t.s, ...c)}; if (o.a !== o.b) o.d += o.b ? t.v : -t.v; }
    const cambia = Object.entries(g).filter(r => r[1].d).sort((a, b) => b[1].d - a[1].d), resta = Object.entries(g).filter(r => !r[1].d && r[1].a), fine = tot(i, c), pari = fin(p.ris) === fin(c);
    let k = base; const pti = [0, base, fine]; cambia.forEach(r => pti.push(k += r[1].d)); const l0 = Math.min(...pti), l1 = Math.max(...pti), z = v => 100 * (v - l0) / (l1 - l0 || 1), barra = (a, b, col) => `<div class="z"><i style="left:${z(Math.min(a, b))}%;width:${z(Math.max(a, b)) - z(Math.min(a, b))}%;background:${col}"></i></div>`;
    k = base;
    return `<div class="caso">${titolo ? `<small>${titolo}</small>` : ''}<h3 class="et">${pari ? `È finita davvero ${fin(c)}: ${euro(base)}` : `${nome(p)} <span style="white-space:nowrap">${fin(c)}:</span> ${(euro(fine) + ' invece di ' + euro(base)).replace(/ €/g, '\u00a0€')}`}</h3>
      <div class="wf"><span class="tot">Com'è andata</span>${barra(0, base, segnoCol(base))}<span class="r tot">${euro(base)}</span>` + cambia.map(([s, o]) => { const a = k; k += o.d; return `<span>${o.b ? 'entra' : 'salta'}: ${esito(p, s)}</span>${barra(a, k, '#9a958a')}<span class="r">${euro(o.d)}</span>`; }).join('') + (pari ? '' : `<span class="tot">Totale con ${fin(c)}</span>${barra(0, fine, segnoCol(fine))}<span class="r tot">${euro(fine)}</span>`) + `</div>
      <small class="non">${(cambia.length || pari ? '' : 'Non cambia niente: le nostre giocate su questa partita avevano lo stesso esito. ') + (resta.length && !pari ? 'Restano vinte: ' + resta.map(r => esito(p, r[0])).join(', ') + '.' : '')}</small></div>`;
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
  id('domande').innerHTML = `<div>${blocco(D.prezzo, `<div class="calc"><b>Prova tu: sposta i cursori</b><label><span>La quota che prendi: <span class="qv"></span></span><input class="qz" type="range" min="${Math.max(1.01, q0 * .7).toFixed(2)}" max="${(q0 * 1.3).toFixed(2)}" step="0.005"></label><label><span>Quanto è probabile, secondo la chiusura: <span class="pv"></span></span><input class="pz" type="range" min="${Math.max(1, p0 - 15).toFixed(1)}" max="${Math.min(99, p0 + 15).toFixed(1)}" step="0.1"></label><output></output><small class="oz"></small></div>`, true)}
    ${blocco(D.quando, `<div><table><tbody><tr><td>Quota più alta ${M.prima}</td><td class="r"><b>${volte(Z.prima)}</b></td></tr><tr><td>Quota più alta ${M.dopo}</td><td class="r"><b>${volte(Z.dopo)}</b></td></tr><tr><td>Quota uguale</td><td class="r"><b>${volte(Z.n - Z.prima - Z.dopo)}</b></td></tr><tr><td>In media ogni 100 €, giocando ${M.prima}</td><td class="r"><b>${medio(Z.media_prima)}</b></td></tr><tr><td>In media ogni 100 €, giocando ${M.dopo}</td><td class="r"><b>${medio(Z.media_dopo)}</b></td></tr></tbody></table><small>Il segno meno c'è quasi sempre: è la parte che il bookmaker tiene per sé. Chi gioca a caso parte sotto.</small></div>`)}</div>`;
  const q = $('.qz', id('domande')), p = $('.pz', id('domande')), conto = () => {
    const a = +q.value, b = +p.value, g = a * b - 100; $('.qv').textContent = n(a, 3); $('.pv').textContent = n(b) + '%';
    $('.calc output').innerHTML = `<span class="${tono(g)}">${segno(g)} €</span>`; $('.oz').textContent = `${g > 0 ? 'Buon prezzo: in media guadagni' : 'Prezzo caro: in media perdi'} questa cifra ogni 100 € giocati, se ripeti la giocata tante volte. Il conto: ${n(a, 3)} × ${n(b)} = ${n(a * b)}, cioè quanto ti torna in media per 100 €.`;
  };
  q.value = q0; p.value = p0; q.oninput = p.oninput = conto; conto();
}

function dettagli(T) {
  const vero = p => p.ris[0] > p.ris[1] ? '1' : p.ris[0] < p.ris[1] ? '2' : 'X', fav = (p, k) => ['1', 'X', '2'].reduce((a, b) => p[k][b] > p[k][a] ? b : a), presi = k => P.filter(p => fav(p, k) === vero(p)).length, mx = Math.max(...G.clv.map(r => Math.abs(r[1])));
  const blocco = (t, x) => `<details class="blocco"><summary>${t}</summary><div>${x}</div></details>`;
  id('dettagli').innerHTML = '<div>' + blocco('Noi contro il mercato', `<p class="capo">I nostri modelli hanno indovinato chi vinceva ${presi('mod')} volte su ${P.length}, il mercato ${presi('pc')} su ${P.length}.</p><p>Per ogni partita trovi il risultato che ciascuno riteneva più probabile, con la percentuale. ✓ vuol dire che è uscito. Con così poche partite conta molto il caso: il confronto vero si fa su tante giornate.</p><table><thead><tr><th>Partita</th><th>Noi</th><th>Mercato</th></tr></thead><tbody>${P.map(p => `<tr><td>${nome(p)} ${fin(p.ris)}</td>${['mod', 'pc'].map(k => { const f = fav(p, k), y = f === vero(p); return `<td>${esito(p, f)} ${perc(p[k][f], 0)} <span class="${y ? 'ok' : 'bad'}" aria-label="${y ? 'giusto' : 'sbagliato'}">${y ? '✓' : '✗'}</span></td>`; }).join('')}</tr>`).join('')}</tbody></table>`)
    + blocco('I conti, uno per uno', `<p class="capo">${G.conti.filter(r => r[1] > 0).length} conti su ${G.conti.length} hanno chiuso in guadagno.</p><p>La prima colonna dice quanto ha guadagnato o perso ogni conto. La seconda quante delle sue giocate erano a un buon prezzo: è quella che, a lungo andare, separa un conto bravo da uno fortunato.</p><table><thead><tr><th>Conto</th><th class="r">Com'è andato</th><th class="r">A buon prezzo</th></tr></thead><tbody>${G.conti.map(r => { const c = G.comprate[r[0]]; return `<tr><td>${r[0]}</td><td class="r ${tono(r[1])}">${centesimi(r[1])}</td><td class="r">${c ? c[0] + ' su ' + c[1] : 'non misurate'}</td></tr>`; }).join('')}</tbody></table>`)
    + blocco('Come sta andando FIR nel tempo', `<p class="capo">${G.clv.at(-1)[1] < 0 ? 'Finora compriamo caro' : 'In questa giornata abbiamo comprato bene'}: nella giornata ${G.clv.at(-1)[0]}, in media ${medio(G.clv.at(-1)[1])} ogni 100 € giocati.</p><p>Ogni barra è una giornata: dice quanto resterebbe in media, ogni 100 €, giocando tante volte a quelle quote. Col meno abbiamo comprato caro. L'obiettivo è portarla sopra zero.</p>${G.clv.map(r => `<div class="bar"><span>Giornata ${r[0]}</span><i style="width:${100 * Math.abs(r[1]) / mx}%;background:var(--${r[1] < 0 ? 'bad' : 'ok'})"></i><span class="r">${medio(r[1])}</span></div>`).join('')}<small>Sono i conti del laboratorio che valgono per il giudizio finale, alla giornata 23.</small>`)
    + blocco('Quali dati sono veri e quali mancano', `<p><b>Dati veri:</b> le quote di Pinnacle e 1xBet per tutta la settimana; le previsioni di ${G.modelli} modelli scritte ${quandoE(G.previsione)}; ${G.biglietti.length} biglietti di ${G.conti.length} conti, presi ${quandoE(G.momenti.ven)}, prima della prima partita; i risultati veri. Niente è stato ricostruito dopo.</p><p><b>Mancano:</b> ${T.mancano.length ? T.mancano.join(' ') : 'niente di quello che serve a questa pagina.'}</p>`) + '</div>';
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

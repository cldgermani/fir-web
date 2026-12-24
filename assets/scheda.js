/* Schede: come funziona, in parole semplici (3-4 righe). La parte tecnica viene dai dati. */
window.FIR_SCHEDE_TESTI = {
  modelli: {
    'FIR-BASE-v1.0': 'È il metro di paragone. Guarda solo i gol: quanti ne segna e ne prende ogni squadra, in casa e in trasferta, in questa stagione. Con poche partite i numeri ingannano, quindi li tira verso la media del campionato, sempre meno man mano che si gioca. Da lì calcola la probabilità di ogni risultato. È il modello ufficiale: gli altri devono batterlo.',
    'FIR-PRIOR-v0.1': 'Come BASE, ma con memoria. A inizio stagione non parte dalla media del campionato ma da com\'era la squadra l\'anno scorso, se l\'allenatore è lo stesso. Se l\'allenatore è cambiato o la squadra è neopromossa, riparte dalla media come BASE. L\'idea: chi non ha cambiato guida somiglia alla squadra dell\'anno prima.',
    'FIR-HYB-v0.1': 'Un ibrido. Per dire chi vince usa PRIOR, che su questo va meglio; per dire quanti gol si segnano usa BASE. Le due parti finiscono in un\'unica tabella dei risultati, così le probabilità restano coerenti fra loro.',
    'FIR-LEADER-v0.1': 'Non è un modello nuovo ma una regola di scelta. Per ogni tipo di scommessa prende la previsione del modello che in quel momento è primo in classifica su quella scommessa: per l\'1X2 uno, per l\'Over/Under magari un altro. Serve a capire se scegliere il migliore caso per caso rende più che usare sempre BASE.',
    'FIR-XGATT-v0.2': 'Come BASE, ma per l\'attacco guarda anche gli xG, cioè quanto erano buone le occasioni create, non solo i gol fatti. I gol dipendono molto dalla fortuna, le occasioni meno. Gol e xG pesano metà e metà. Per la difesa usa solo i gol subiti, perché gli xG concessi non sono nei dati.',
    'FIR-XGATT-v0.1': 'Prima versione di XGATT, sostituita dalla v0.2. Come BASE, ma per l\'attacco guarda anche gli xG, cioè la qualità delle occasioni create, oltre ai gol fatti. Per la difesa solo i gol subiti.',
    'FIR-CARDS-v0.1': 'Prevede i cartellini gialli. Per ogni squadra guarda quanti gialli e falli fa, e quanti ne fa fare agli avversari, rispetto alla media del campionato. Quanto pesa ogni cosa è stimato su quasi vent\'anni di partite. A inizio stagione parte dall\'anno prima, tirato verso la media.',
    'FIR-CORNERS-v0.1': 'Prevede i calci d\'angolo. Per ogni squadra guarda angoli e tiri, fatti e concessi, rispetto alla media del campionato. Quanto pesa ogni cosa è stimato su quasi vent\'anni di partite. A inizio stagione parte dall\'anno prima, tirato verso la media.',
    'FIR-CARDS-BASE-v0.1': 'Il metro di paragone per i gialli: usa solo la media del campionato e l\'effetto del giocare in casa, senza guardare le squadre. Serve a capire se CARDS, che invece guarda le squadre, aggiunge davvero qualcosa.',
    'FIR-CORNERS-BASE-v0.1': 'Il metro di paragone per gli angoli: usa solo la media del campionato e l\'effetto del giocare in casa, senza guardare le squadre. Serve a capire se CORNERS, che invece guarda le squadre, aggiunge davvero qualcosa.',
    'FIR-STYLE-v0.1': 'Parte da PRIOR e aggiunge lo stile di gioco. Divide le squadre in 4 tipi, guardando cross, lanci lunghi, pressing, gioco aereo e palle inattive, e stima come rende ogni tipo contro gli altri: una squadra da cross contro una difesa debole di testa segna più del solito. I tipi sono fissati sui dati dell\'anno scorso.',
    'FIR-STYLE-v0.2': 'Come STYLE, ma il tipo di gioco di ogni squadra viene ricalcolato a ogni giornata, unendo i dati dell\'anno scorso e di quest\'anno. Così una squadra che ha cambiato allenatore o modo di giocare cambia anche tipo. Gli incroci fra tipi pesano come in STYLE.',
    'FIR-TEAM-v0.1': 'Guarda più dei gol: anche tiri e tiri in porta, fatti e subiti, che dicono quanto una squadra crea e concede anche quando il pallone non entra. Quanto pesa ogni misura è stimato su quasi vent\'anni di partite. A inizio stagione parte dall\'anno prima, tirato verso la media.',
    'FIR-ENS-v0.1': 'Una media. Prende le previsioni di tutti i modelli registrati e ne fa la media, tutti con lo stesso peso. L\'idea è che gli errori dei singoli si compensino a vicenda.',
    'FIR-GXG-v0.1': 'Fa la media fra due modi di misurare la forza di una squadra: dai gol, come PRIOR, e dagli xG, la qualità delle occasioni. L\'idea è che dove uno dei due sbaglia l\'altro corregga.',
    'FIR-OPP-v0.1': 'Come BASE, ma tiene conto di chi hai incontrato: tre gol all\'ultima in classifica valgono meno di tre gol alla prima. Attacco e difesa di tutte le squadre vengono stimati insieme, pesando la forza degli avversari affrontati.',
    'FIR-PK-v0.1': 'Come PRIOR, ma decide da sé quanto fidarsi delle poche partite giocate. BASE tira i numeri verso la media sempre con la stessa forza; PK stima quella forza dai dati dell\'anno scorso, separata per attacco e difesa. In pratica si fida prima dei gol fatti che di quelli subiti.',
    'FIR-PKS-v0.1': 'PK più lo stile di gioco: prima la forza con la fiducia stimata come in PK, poi la correzione per gli incroci fra tipi di gioco come in STYLE.',
    'FIR-SOT-v0.1': 'Misura la forza dai tiri in porta invece che dai gol. I tiri in porta sono molti più dei gol, quindi dipendono meno dalla fortuna di un singolo episodio. A inizio stagione parte dalla squadra dell\'anno scorso, come PRIOR.',
    'FIR-SOTK-v0.1': 'Come SOT, misura la forza dai tiri in porta, ma decide da sé quanto fidarsi delle poche partite giocate, stimandolo sui dati dell\'anno scorso come fa PK con i gol.',
    'FIR-XG-v0.1': 'Misura la forza dagli xG, cioè dalla qualità delle occasioni, invece che dai gol. L\'idea è che le occasioni dicano la forza vera meglio dei gol, che dipendono molto dalla fortuna. A inizio stagione parte dalla squadra dell\'anno scorso, come PRIOR.'
  },
  conti: {
    'PORT-EV': 'Per ogni partita FIR calcola la probabilità di ogni esito e la confronta con la quota. Se la quota paga più di quanto dovrebbe, con un vantaggio stimato di almeno il 2%, è una giocata «a valore». EV mette insieme queste giocate in singole e multiple fino a 5 partite. Posta fissa, circa 25 € a ticket.',
    'PORT-STRUCT': 'Gioca gli esiti che FIR ritiene più probabili, senza guardare se la quota conviene. Li mette in singole, triple e multiple fino a 5 partite. Vince spesso ma paga poco: serve a vedere se puntare sul probabile basta. Posta fissa, circa 25 € a ticket. Fermo dopo la MD16: rigiocato contro il prezzo di Pinnacle perdeva il 9,6% di quanto giocato.',
    'PORT-FK': 'Sceglie le giocate a valore come EV, ma la posta cambia: più FIR vede vantaggio, più punta (un quarto della regola di Kelly, mai oltre l\'1% del conto). Per questo le poste vanno da una decina a quasi 40 €. Fermo dopo la MD16: rigiocato contro il prezzo di Pinnacle perdeva l\'11,3% di quanto giocato. Al suo posto c\'è KELLY.',
    'PORT-SINGLE': 'Solo singole: una partita per ticket, e solo quando secondo FIR la quota conviene. È il modo più semplice e meno rischioso di giocare il valore. Posta fissa, circa 25 € a ticket.',
    'PORT-TRIPLE': 'Giocate a valore in singole, doppie e triple. Sta a metà fra SINGLE ed EV: un po\' più di rischio per vincite più alte. Posta fissa, circa 25 € a ticket. Fermo dopo la MD16: rigiocato contro il prezzo di Pinnacle perdeva il 6,6% di quanto giocato. Al suo posto c\'è DOPPIE.',
    'PORT-KELLY': 'È FK rifatto, dalla MD17. Gioca solo singole. Per la probabilità non si fida solo di FIR: prende la via di mezzo fra FIR e Pinnacle, e gioca se la quota migliore fra quattro bookmaker paga almeno il 2% in più del giusto. Più vantaggio vede, più punta, fino all\'1% del conto. Con MKT ha in comune tutto tranne la posta: il confronto dice se conviene puntare di più dove si vede più vantaggio.',
    'PORT-DOPPIE': 'È TRIPLE rifatto, dalla MD17. Gioca singole e doppie, mai triple. La probabilità è la via di mezzo fra FIR e Pinnacle, e ogni partita deve essere conveniente da sola, non solo il ticket intero. Posta fissa, circa 25 € a ticket. Il confronto con MKT, che gioca solo singole, dice se le doppie aiutano o costano.',
    'PORT-MKT': 'Dalla MD17. Gioca singole a valore come SINGLE, ma si fida di FIR solo a metà: l\'altra metà della probabilità viene da Pinnacle, il bookmaker che sbaglia meno. Prende la quota più alta fra 1xBet, Codere, William Hill e Unibet. Posta fissa, circa 25 € a ticket. È il metro per KELLY e DOPPIE.',
    'PORT-OVER': 'Dalla MD17. Ha le regole di MKT, ma gioca solo gli Over 1,5, 2,5 e 3,5, cioè scommette che si segni tanto. Sugli Over FIR vede spesso valore: questo conto serve a capire se ha ragione. Posta fissa, circa 25 € a ticket.',
    'PORT-PREZZO': 'Dalla MD17. Non usa nessun modello. Calcola il prezzo giusto di Pinnacle, senza margine, e gioca solo quando uno fra quattro bookmaker paga almeno il 2% in più. Gioca poco. Posta fissa, circa 25 € a ticket.',
    'PORT-SHRINK': 'Come TRIPLE, ma più prudente: invece di fidarsi solo di FIR usa una probabilità a metà fra FIR e il mercato. Quando FIR e il bookmaker sono molto lontani spesso è FIR a sbagliare, e così quelle giocate le evita.',
    'PORT-BEST': 'Gioca le stesse singole di SINGLE, con le stesse poste, ma ognuna alla quota più alta fra 1xBet, Codere, William Hill e Unibet. La differenza fra BEST e SINGLE dice quanto vale scegliere il bookmaker. Gioca dalla MD15.',
    'SAGGIO-PREZZO': 'Il secondo conto del Saggio, dal 19/12 sera. Non crede a nessun modello: gioca solo quando 1xBet paga almeno l\'1% sopra il prezzo giusto di Pinnacle, senza margine. È l\'unica regola che ha retto su 14 stagioni provate fuori campione. Posta a un quarto di Kelly, al massimo l\'1% del conto e, dalla MD17, 50 € a partita. Si giudica sul CLV dopo 50 giocate.',
    'LO STOLTO': 'Il contrario del Saggio, dal 19/12 sera. Non guarda mai il mercato e segue l\'andamento. Sei segnali votano: il modello che ha vinto più soldi, la forma delle squadre, la giocata che ha reso di più, quella uscita più spesso, le sorprese che tornano e le giocate dove i nostri conti stanno vincendo. Gioca le più votate, al massimo 2 a partita: 50 € con un voto, 65 con due, 80 con tre o più. Dalla MD17 non supera 50 € in tutto su una partita: se le giocate chiedono di più, riduce le poste.',
    'SAGGIO': 'Il conto del Saggio, il controllore che sta sopra tutto FIR. Parte da 10.000 € il 19/12, con le partite ancora da giocare. Sull\'1X2 e la doppia chance crede al mercato, che lì sbaglia meno dei modelli. Sui gol si fida dei modelli che hanno indovinato di più. Poi decide le poste guardando tutti i risultati possibili della partita insieme, per perdere il meno possibile qualunque cosa succeda. Solo singole. Su ogni partita metteva circa 125 €; dalla MD17 al massimo 50 €.',
    'PORT-LEADER': 'Singole a valore come SINGLE, ma la probabilità non viene da BASE: per ogni tipo di scommessa usa il modello primo in classifica su quella scommessa. La differenza con SINGLE dice quanto vale scegliere il modello. Gioca dalla MD15.'
  }
};

/* Schede a pannello (19/12/2026, richiesta dell'utente, forma A).
   Un nome di modello (pagina Modelli) o di conto (pagina Laboratorio) è cliccabile ovunque e apre la sua scheda:
   un pannello sopra la pagina, «← Indietro» in alto a sinistra; il tasto indietro del telefono la chiude (pushState),
   anche lo scorrimento verso destra (parte ad almeno 28 px dal bordo sinistro, orizzontale almeno 1,4 volte il verticale,
   oltre 90 px); alla chiusura si torna allo stesso pixel. Una scheda alla volta; il link con ?scheda= la apre. */
(function () {
  const PAG = (window.FIR_SITO || {}).pagina;
  if (PAG !== 'modelli' && PAG !== 'laboratorio') return;
  const TIPO = PAG === 'modelli' ? 'modello' : 'conto';
  const T = window.FIR_SCHEDE_TESTI || { modelli: {}, conti: {} };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const corto = (m) => String(m || '').replace('FIR-', '').replace(/-v0\.1$|-v1\.0$/, '').replace(/-v(\d)\.(\d)$/, ' v$1.$2');
  const PARAM = 'scheda';

  // ── nomi → id ──
  const alias = new Map();
  const add = (k, id) => { if (k && !alias.has(k)) alias.set(k, id); };
  if (TIPO === 'conto') {
    Object.keys(T.conti).forEach((id) => { add(id.replace('PORT-', ''), id); add(id, id); add('LAB-' + id, id); });
  }
  const pronto = (TIPO === 'modello' ? fetch('data/modelli.json').then((r) => r.json()).then((j) => {
    const ids = (j.rows || j).map((r) => r.modello);
    ids.forEach((id) => { const c = corto(id); add(id, id); add(c, id); add(id.replace(/-v\d\.\d$/, ''), id); add(c.replace(' v0.2', '²'), id); });
    add('BASE', 'FIR-BASE-v1.0');
    return ids;
  }) : Promise.resolve()).catch(() => null);

  // ── nomi cliccabili: si segnano le foglie il cui testo è un nome ──
  const VIETATI = 'button, a, select, option, label, input, textarea, th, [role="tab"], .fir-mx-p, .fir-sk, title';
  function segna() {
    const root = document.getElementById('dash-root');
    if (!root) return;
    root.querySelectorAll('b, strong, span, td, div, li, text, tspan, p, em').forEach((el) => {
      if (el.hasAttribute('data-fir-scheda') || el.childElementCount) return;
      const t = el.textContent.trim().replace(/[:·]$/, '').trim();
      if (!t || t.length > 30) return;
      const id = alias.get(t);
      if (!id || el.closest(VIETATI)) return;
      el.setAttribute('data-fir-scheda', id);
      el.classList.add('fir-nome');
      if (el.tagName !== 'text' && el.tagName !== 'tspan') { el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); }
      el.setAttribute('aria-label', `Apri la scheda di ${t}`);
    });
  }
  let tSegna = 0;
  const pianifica = () => { clearTimeout(tSegna); tSegna = setTimeout(segna, 120); };
  pronto.then(() => {
    segna();
    const root = document.getElementById('dash-root');
    if (root) new MutationObserver(pianifica).observe(root, { childList: true, subtree: true, characterData: true });
    const id = new URLSearchParams(location.search).get(PARAM);
    if (id) apri(id, null, 'link');
  });

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest && ev.target.closest('[data-fir-scheda]');
    if (!el || el.closest('.fir-sk')) return;
    ev.preventDefault(); ev.stopPropagation();
    apri(el.getAttribute('data-fir-scheda'), el, 'clic');
  }, true);
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && aperta) { ev.preventDefault(); chiudi('utente'); return; }
    const el = ev.target.closest && ev.target.closest('[data-fir-scheda]');
    if (el && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.stopPropagation(); apri(el.getAttribute('data-fir-scheda'), el, 'clic'); }
  }, true);

  // ── pannello ──
  let aperta = null; // { id, ov, sk, y, da, storia }
  const url = (id) => { const u = new URL(location.href); if (id) u.searchParams.set(PARAM, id); else u.searchParams.delete(PARAM); return u.pathname + u.search + u.hash; };

  function apri(id, da, come) {
    if (TIPO === 'modello' ? !alias.has(id) && !/^FIR-/.test(id) : !T.conti[id]) return;
    if (aperta && aperta.id === id) return;
    const y = aperta ? aperta.y : window.scrollY;
    const daEl = aperta ? aperta.da : da;
    let storia = aperta ? aperta.storia : false;
    if (aperta) togli(false);
    if (come === 'clic') {
      if (storia) history.replaceState({ firScheda: id }, '', url(id));
      else { history.pushState({ firScheda: id }, '', url(id)); storia = true; }
    }
    const ov = document.createElement('div');
    ov.className = 'fir-sk-ov';
    ov.addEventListener('click', () => chiudi('utente'));
    const sk = document.createElement('div');
    sk.className = 'fir-sk';
    sk.setAttribute('role', 'dialog');
    sk.setAttribute('aria-modal', 'true');
    sk.setAttribute('aria-labelledby', 'fir-sk-titolo');
    sk.innerHTML = `<div class="fir-sk-in"><div class="fir-sk-top"><button type="button" class="fir-sk-back">← Indietro</button><span class="fir-sk-cosa">${TIPO === 'modello' ? 'Scheda modello' : 'Scheda conto'}</span></div><div class="fir-sk-corpo"><p class="muted">Carico…</p></div></div>`;
    sk.querySelector('.fir-sk-back').addEventListener('click', () => chiudi('utente'));
    document.body.append(ov, sk);
    document.documentElement.classList.add('fir-sk-blocca');
    aperta = { id, ov, sk, y, da: daEl, storia };
    scorrimento(sk);
    sk.querySelector('.fir-sk-back').focus({ preventScroll: true });
    riempi(sk.querySelector('.fir-sk-corpo'), id);
  }

  function togli(ripristina) {
    if (!aperta) return;
    const a = aperta;
    aperta = null;
    a.ov.remove(); a.sk.remove();
    if (ripristina) {
      document.documentElement.classList.remove('fir-sk-blocca');
      window.scrollTo(0, a.y);
      if (a.da && a.da.isConnected) a.da.focus({ preventScroll: true });
    }
  }

  // «utente»: Indietro, Esc, velo o scorrimento. Se la scheda ha la sua voce nella cronologia si torna indietro
  // (così il tasto indietro e Indietro fanno la stessa cosa); se è arrivata da un link si toglie solo il parametro.
  function chiudi() {
    if (!aperta) return;
    if (aperta.storia && history.state && history.state.firScheda) { history.back(); return; }
    togli(true);
    history.replaceState(history.state && history.state.firScheda ? null : history.state, '', url(null));
  }

  window.addEventListener('popstate', () => {
    const id = new URLSearchParams(location.search).get(PARAM);
    if (!id) { togli(true); return; }
    if (!aperta || aperta.id !== id) pronto.then(() => apri(id, null, 'storia'));
  });

  function scorrimento(sk) {
    let x0 = null, y0 = 0, dx = 0, dy = 0, orizz = false;
    sk.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      const sx = t.clientX - sk.getBoundingClientRect().left;
      x0 = e.touches.length === 1 && sx >= 28 ? t.clientX : null; y0 = t.clientY; dx = dy = 0; orizz = false;
    }, { passive: true });
    sk.addEventListener('touchmove', (e) => {
      if (x0 == null) return;
      const t = e.touches[0]; dx = t.clientX - x0; dy = t.clientY - y0;
      if (!orizz && Math.abs(dx) > 10 && Math.abs(dx) > 1.4 * Math.abs(dy)) orizz = true;
      if (orizz && dx > 0 && !matchMedia('(prefers-reduced-motion: reduce)').matches) sk.style.transform = `translateX(${dx}px)`;
    }, { passive: true });
    sk.addEventListener('touchend', () => {
      if (x0 == null) return;
      x0 = null;
      if (dx > 90 && Math.abs(dx) > 1.4 * Math.abs(dy)) chiudi('utente');
      else sk.style.transform = '';
    });
  }

  // ── contenuto ──
  const cache = {};
  const J = (p) => (cache[p] = cache[p] || fetch(p).then((r) => r.json()).then((d) => d.rows || d));
  const Phi = (z) => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
  const caso = (z) => Math.round(100 * (1 - Phi(Math.abs(z))));
  const mil = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v * 1000));
  const eur = (v) => (Math.round(v) > 0 ? '+' : Math.round(v) < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('it-IT') + ' €';
  const cls = (v) => (Math.round(v) > 0 ? 'ok' : Math.round(v) < 0 ? 'bad' : 'muted');
  const chip = (r) => r ? `<span class="fir-sk-chip ${esc(String(r).split(' ')[0])}">${esc(String(r).toLowerCase())}</span>` : '';

  function grafico(pts, alto, lab, oggi) {
    const w = 480, h = 150;
    if (pts.length < 2) return '';
    const xs = pts.map((_, i) => 26 + i * (w - 80) / (pts.length - 1));
    const vs = pts.map((p) => p.v);
    let lo = Math.min(...vs, alto ? vs[0] : 0), hi = Math.max(...vs, alto ? vs[0] : 0);
    if (lo === hi) { lo -= 1; hi += 1; }
    const y = (v) => alto ? 26 + (v - lo) / (hi - lo) * (h - 54) : 26 + (hi - v) / (hi - lo) * (h - 54);
    let s = `<svg class="fir-sk-graf" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(pts.map((p) => p.x + ' ' + lab(p.v)).join(', '))}">`;
    if (!alto && lo < 0 && hi > 0) s += `<line x1="10" x2="${w - 10}" y1="${y(0)}" y2="${y(0)}" class="zero"/>`;
    const n = oggi ? pts.length - 1 : pts.length;
    s += `<polyline class="linea" points="${pts.slice(0, n).map((p, i) => xs[i] + ',' + y(p.v)).join(' ')}"/>`;
    if (oggi) s += `<line class="linea oggi" x1="${xs[n - 1]}" y1="${y(pts[n - 1].v)}" x2="${xs[n]}" y2="${y(pts[n].v)}"/>`;
    pts.forEach((p, i) => {
      s += `<circle cx="${xs[i]}" cy="${y(p.v)}" r="3.5"/><text class="x" x="${xs[i]}" y="${h - 6}" text-anchor="middle">${esc(p.x)}</text><text class="v" x="${xs[i]}" y="${y(p.v) - 9}" text-anchor="middle">${esc(lab(p.v))}</text>`;
    });
    return s + '</svg>';
  }

  async function riempi(el, id) {
    try {
      el.innerHTML = TIPO === 'modello' ? await modello(id) : conto(id);
    } catch (e) {
      el.innerHTML = '<p class="muted">Scheda non disponibile.</p>';
    }
  }

  async function modello(id) {
    const [mod, am, cm, cl, cr] = await Promise.all(['data/modelli.json', 'data/analisi_modelli.json', 'data/classifica_media.json', 'data/classifica_dal_vivo.json', 'data/crescita.json'].map(J));
    const m = mod.find((r) => r.modello === id) || { modello: id };
    const a = am.find((r) => r.modello === id) || {}, c = cr.find((r) => r.modello === id) || {};
    const serie = cm.filter((r) => r.modello === id);
    const ult = serie.find((r) => r.ultima), bt = serie.find((r) => r.fase === 'backtest');
    const live = cl.filter((r) => r.ultima && r.modello === id && r.pos != null).sort((x, y) => x.pos - y.pos);
    const base = id === 'FIR-BASE-v1.0';
    const riga = (r) => `<tr><td><b>${esc(r.superficie)}</b></td><td class="n">${r.pos}° su ${r.n_modelli}</td>` + (base || r.delta == null ? '<td></td><td></td>' : `<td class="n ${r.delta < 0 ? 'ok' : 'bad'}">${mil(r.delta)}</td><td class="n muted">caso ${caso(r.z)}%</td>`) + '</tr>';
    let h = `<h2 id="fir-sk-titolo">${esc(corto(id))}${chip(m.ruolo)}</h2>`;
    h += `<p class="fir-sk-come">${esc(T.modelli[id] || m.ipotesi || '')}</p>`;
    if (ult) {
      h += `<div class="fir-sk-kpi"><div><b>${ult.pos}° su ${ult.n_modelli}</b><span>classifica dal vivo (${esc(ult.colonna)})</span></div>`
        + (bt ? `<div><b>${bt.pos}° su ${bt.n_modelli}</b><span>nel backtest ${esc(bt.colonna)}</span></div>` : '<div><b>—</b><span>non era nel backtest</span></div>')
        + (base ? '<div><b>riferimento</b><span>gli altri si misurano su di lui</span></div>' : `<div><b>${ult.meglio_di_base} su ${ult.superfici}</b><span>tipi di scommessa dove sbaglia meno di BASE</span></div>`) + '</div>';
    } else {
      h += `<p class="muted">Non è nella classifica dei modelli sui gol${/CARDS|CORNERS/.test(id) ? ': prevede ' + (/CARDS/.test(id) ? 'i cartellini' : 'gli angoli') + ', che hanno una prova a parte' : ''}.</p>`;
    }
    if (serie.length > 1) h += `<h3>Come si è mosso in classifica</h3>${grafico(serie.map((s) => ({ x: s.colonna, v: s.pos })), true, (v) => v + '°')}`;
    if (live.length) {
      h += `<h3>Dove va meglio</h3><table>${live.slice(0, 3).map(riga).join('')}</table>`;
      h += `<h3>Dove va peggio</h3><table>${live.slice(-3).reverse().map(riga).join('')}</table>`;
      if (!base) h += '<p class="fir-sk-nota">Numeri: di quanto sbaglia meno (verde) o più (rosso) di BASE, in millesimi di log-loss, sulle partite dal vivo. «Caso»: la probabilità che la differenza sia solo fortuna; sotto il 5% è netta.</p>';
    }
    const tec = [['L\'idea da provare', m.ipotesi], ['Come è fatto', m.note], ['Forza da', m.forza_da], ['A inizio stagione parte da', m.contrazione_verso], ['Avversari', m.aggiustamento_avversario], ['Dati', m.dati_usati], ['Ogni giornata entra', c.entra_ogni_giornata], ['Può crescere', c.margine_crescita]].filter((r) => r[1]);
    h += '<details class="fir-sk-tec"><summary>La parte tecnica</summary>';
    if (a.sintesi) h += `<p>${esc(a.sintesi)}</p>`;
    h += `<table>${tec.map((r) => `<tr><td class="muted">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>`;
    if ((a.diagnosi || []).length) h += `<h3>Cosa non va</h3><ul>${a.diagnosi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if ((a.come_migliorare || []).length) h += `<h3>Come migliorarlo</h3><ul>${a.come_migliorare.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    return h + '</details>';
  }

  const TETTO = ' Dalla MD17 al massimo 50 € in tutto su una partita: se le giocate chiedono di più, le poste si riducono in proporzione.';
  const POSTA_KELLY = 'Un decimo della regola di Kelly, al massimo l\'1% del saldo per ticket e il 5% per giornata, euro interi, minimo 2 €.' + TETTO;
  // un conto che non ha ancora giocato: come ragiona, da quando parte e con che regole
  const RICALCOLO = { 'PORT-KELLY': '19 singole, −1,8% di quanto giocato', 'PORT-DOPPIE': '21 singole e 36 doppie, −3,6% di quanto giocato', 'PORT-MKT': 'solo singole, −2,2% di quanto giocato' };
  function nuovo(id) {
    const righe = [['Regola', FIR.desc[id]], ['Poste', id === 'PORT-KELLY' ? POSTA_KELLY : 'Lo 0,25% del saldo (25 € su 10.000), euro interi, minimo 2 €, al massimo il 5% del saldo per giornata.' + TETTO]];
    if (RICALCOLO[id]) righe.push(['Rigiocato sulle MD14–16', RICALCOLO[id] + ', contro il prezzo di Pinnacle senza margine.']);
    return `<h2 id="fir-sk-titolo">${esc(id.replace('PORT-', ''))}<span class="fir-sk-chip">dalla MD${FIR.DALLA[id]}</span></h2><p class="fir-sk-come">${esc(T.conti[id])}</p>`
      + `<div class="fir-sk-kpi"><div><b>10.000 €</b><span>conto di partenza</span></div><div><b>MD${FIR.DALLA[id]}</b><span>la prima giornata che gioca</span></div><div><b>0</b><span>ticket giocati finora</span></div></div>`
      + `<details class="fir-sk-tec" open><summary>La parte tecnica</summary><table>${righe.map((r) => `<tr><td class="muted">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table></details>`;
  }

  function conto(id) {
    if (window.FIR && FIR.inArrivo && FIR.inArrivo().includes(id)) return nuovo(id);
    const fermo = window.FIR && FIR.FERMI && FIR.FERMI[id];
    const D = (k) => (window.dash && dash.data(k)) || {};
    const d = (D('dettaglio').data || []).find((r) => r.strategia === id);
    const k = (D('conti').data || []).find((r) => r.strategia === id) || {};
    const cl = (D('conti_live').data || []).find((r) => r.strategia === id) || {};
    const pg = (D('per_giornata').data || []);
    const tk = (D('ticket').data || []).filter((t) => t.strategia === id);
    const tl = new Map((D('ticket_live').data || []).map((t) => [t.ticket, t]));
    if (!d) return '<p class="muted">Conti non ancora caricati.</p>';
    const START = 10000;
    const ora = (cl.patrimonio_live != null ? cl.patrimonio_live : d.patr_quote) - START;
    const mdOra = Math.max(...pg.map((x) => x.giornata));
    const mie = pg.filter((x) => x.strategia === id).sort((a, b) => a.giornata - b.giornata);
    const prec = mie.filter((x) => x.giornata < mdOra).pop();
    const prima = prec ? prec.patrimonio - START : 0;
    const oggi = ora - prima;
    const serie = [{ x: 'inizio', v: 0 }].concat(mie.filter((x) => x.giornata < mdOra).map((x) => ({ x: 'MD' + x.giornata, v: x.patrimonio - START })));
    if (mie.some((x) => x.giornata === mdOra)) serie.push({ x: 'MD' + mdOra + ' ora', v: ora });
    const ap = tk.filter((t) => { const l = tl.get(t.ticket); return (l ? l.stato_live : t.stato) === 'APERTO'; });
    const nome = id.replace('PORT-', '');
    let h = `<h2 id="fir-sk-titolo">${esc(nome)}<span class="fir-sk-chip">${id === 'SAGGIO' || id === 'SAGGIO-PREZZO' ? 'conto del Saggio, dal 19/12' : id === 'LO STOLTO' ? 'il contrario del Saggio, dal 19/12' : fermo ? 'fermo dopo la MD' + fermo : 'conto di prova'}</span></h2>`;
    h += `<p class="fir-sk-come">${esc(T.conti[id] || '')}</p>`;
    h += `<div class="fir-sk-kpi"><div><b class="${cls(oggi)}">${eur(oggi)} oggi</b><span>durante la MD${mdOra}, coi risultati inseriti</span></div>`
      + `<div><b class="${cls(ora)}">${eur(ora)}</b><span>in totale dall'inizio (${Math.round(START + ora).toLocaleString('it-IT')} €)</span></div>`
      + `<div><b>${cl.vinti_live != null ? cl.vinti_live : d.vinti} vinti · ${cl.persi_live != null ? cl.persi_live : d.persi} persi</b><span>${ap.length} ticket ancora aperti</span></div></div>`;
    h += `<h3>Andamento, giornata per giornata</h3>${grafico(serie, false, eur, mie.some((x) => x.giornata === mdOra))}`;
    if (d.in_gioco > 0) {
      h += `<h3>Dove può finire</h3><table>`
        + `<tr><td class="muted">Se perde tutti gli aperti</td><td class="n ${cls(d.patr_min - START)}">${eur(d.patr_min - START)}</td></tr>`
        + `<tr><td class="muted">Quello che si aspetta FIR</td><td class="n ${cls(d.patr_fir - START)}">${eur(d.patr_fir - START)}</td></tr>`
        + `<tr><td class="muted">Se vince tutti gli aperti</td><td class="n ${cls(d.patr_max - START)}">${eur(d.patr_max - START)}</td></tr>`
        + `<tr><td class="muted">In gioco adesso</td><td class="n">${Math.round(d.in_gioco).toLocaleString('it-IT')} €</td></tr></table>`;
    }
    if (ap.length) {
      h += `<h3>Ticket aperti (${ap.length})</h3><table>${ap.map((t) => `<tr><td><b>${t.gambe === 1 ? 'Singola' : t.gambe + ' partite'}</b> · ${t.posta.toLocaleString('it-IT')} € a ${t.quota.toLocaleString('it-IT')}<div class="fir-sk-gambe">${esc(t.giocate.split(' + ').map((g) => g.replace(/ @.*/, '')).join(' · '))}</div></td><td class="n ok">${eur(t.vincita_potenziale - t.posta)}</td></tr>`).join('')}</table><p class="fir-sk-nota">A destra quanto guadagna il ticket se vince.</p>`;
    }
    h += '<details class="fir-sk-tec"><summary>La parte tecnica</summary><table>'
      + [['Regola', (window.FIR && FIR.desc && FIR.desc[id]) || ''], ['Ticket giocati', String(k.ticket != null ? k.ticket : tk.length)], ['Giocato', Math.round(d.giocato).toLocaleString('it-IT') + ' €'], ['Resa sui ticket chiusi', cl.roi_live != null ? (cl.roi_live * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%' : '—'],
        ['Singole · doppie · multiple', `${d.singole} · ${d.doppie} · ${d.multiple}`], ['Quota media', String(d.quota_media).replace('.', ',')], ['Partite giuste e sbagliate', `${d.gambe_vinte} giuste, ${d.gambe_perse} sbagliate`], ['Partita più esposta', d.esp_partita ? `${d.esp_partita} (${d.esp_max} €)` : '—'],
        ['Poste', id === 'SAGGIO-PREZZO' ? 'Un quarto della regola di Kelly, al massimo l\'1% del conto per giocata.' + TETTO : id === 'LO STOLTO' ? '50 € con un voto, 65 con due, 80 con tre o più; quote fra 1,40 e 4,00, al massimo 2 giocate a partita.' + TETTO : id === 'SAGGIO' ? 'Circa 125 € a partita fino alla MD16, divisi fra una o due giocate guardando tutti i risultati insieme, quote fino a 6.' + TETTO : id === 'PORT-FK' ? 'Un quarto della regola di Kelly, al massimo l\'1% del saldo per ticket e il 5% per giornata, un solo bookmaker per ticket.' : id === 'PORT-KELLY' ? POSTA_KELLY : 'Lo 0,25% del saldo (25 € su 10.000), euro interi, minimo 2 €, al massimo il 5% del saldo per giornata, un solo bookmaker per ticket.' + (fermo ? '' : TETTO)]].map((r) => `<tr><td class="muted">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')
      + '</table></details>';
    return h;
  }

  // i dati del Laboratorio cambiano coi risultati inseriti: la scheda aperta si aggiorna
  if (TIPO === 'conto' && window.dash && dash.onData) dash.onData(() => { if (aperta) riempi(aperta.sk.querySelector('.fir-sk-corpo'), aperta.id); });
  window.FIR_SCHEDA = { apri: (id) => apri(id, null, 'clic'), chiudi: () => chiudi('utente') };
})();

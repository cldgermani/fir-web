  window.FIR = { strategia: '', stato: '', aperto: '', cella: null, ticketScelto: '' };
  // formato italiano con il punto delle migliaia anche a 4 cifre (it-IT da solo scrive 9827)
  window.FIR.n = (v, d0, d1) => v.toLocaleString('de-DE', { minimumFractionDigits: d0, maximumFractionDigits: d1 });
  window.FIR.eur = (v) => (v == null ? '—' : window.FIR.n(v, 2, 2) + ' €');
  window.FIR.eur0 = (v) => (v == null ? '—' : window.FIR.n(Math.round(v), 0, 0) + ' €');
  window.FIR.eurS = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + window.FIR.n(Math.abs(v), 2, 2) + ' €');
  window.FIR.pct = (v) => (v == null ? '—' : (v > 0 ? '+' : '') + (v * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 }) + '%');
  window.FIR.desc = {
    'PORT-STRUCT': 'Per probabilità, multiple fino a 5 gambe',
    'PORT-EV': 'Per valore atteso, multiple fino a 5 gambe',
    'PORT-FK': 'Valore atteso, posta di Kelly',
    'PORT-SINGLE': 'Solo singole a valore',
    'PORT-TRIPLE': 'Singole, doppie e triple a valore',
    'PORT-SHRINK': 'Valore con probabilità a metà fra FIR e mercato',
    'PORT-BEST': 'Le singole di SINGLE alla quota migliore fra 4 bookmaker',
    'PORT-LEADER': 'Singole a valore col primo della classifica per superficie',
    'PORT-KELLY': 'FK rifatto: le singole di MKT, con la posta che cresce col vantaggio',
    'PORT-DOPPIE': 'TRIPLE rifatto: singole e doppie, ogni partita a valore da sola',
    'PORT-MKT': 'Singole a valore a metà fra FIR e Pinnacle, alla quota migliore fra 4 bookmaker',
    'PORT-OVER': 'Come MKT, ma solo Over 1,5, 2,5 e 3,5',
    'PORT-PREZZO': 'Nessun modello: solo quote almeno il 2% sopra il prezzo giusto di Pinnacle',
    'SAGGIO-PREZZO': 'Secondo conto del Saggio: solo quote sopra il prezzo giusto di Pinnacle',
    'LO STOLTO': 'Il contrario del Saggio: segue l\'andamento, non guarda il mercato',
    'SAGGIO': 'Il Saggio: mercato su 1X2 e doppia chance, i modelli migliori sui gol, poste su tutti i risultati insieme'
  };
  // 24/12: conti fermati (ultima giornata giocata) e conti che partono dopo (prima giornata), come LAB_RETIRED_AFTER e
  // from_matchday in wia-poc FIR/tools/fir_portfolio.py. I fermati restano come storia; i nuovi si annunciano finché
  // non arrivano i loro dati.
  window.FIR.FERMI = { 'PORT-STRUCT': 16, 'PORT-FK': 16, 'PORT-TRIPLE': 16 };
  window.FIR.DALLA = { 'PORT-KELLY': 17, 'PORT-DOPPIE': 17, 'PORT-MKT': 17, 'PORT-OVER': 17, 'PORT-PREZZO': 17 };
  window.FIR.inArrivo = () => {
    const t = dash.data('ticket'), c = dash.data('conti');
    if (t.status !== 'ok' || c.status !== 'ok') return [];
    const ci = new Set([...t.data, ...c.data].map((r) => r.strategia));
    return Object.keys(window.FIR.DALLA).filter((s) => !ci.has(s));
  };
  window.FIR.fermo = (parent, s) => { if (window.FIR.FERMI[s]) window.FIR.el(parent, 'span', 'fir-fermo', `fermo dopo la MD${window.FIR.FERMI[s]}`); };
  window.FIR.book = { onexbet: '1xBet', codere_it: 'Codere', williamhill: 'William Hill', unibet_eu: 'Unibet', unibet_nl: 'Unibet', pinnacle: 'Pinnacle' };
  window.FIR.when = (iso) => new Date(iso).toLocaleString('it-IT', { timeZone: 'Europe/Rome', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  window.FIR.key = (partita) => partita.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '_');
  window.FIR.RISULTATI = 'data/shared/risultati';
  window.FIR.short = (s) => String(s).replace('PORT-', '');
  window.FIR.cls = (st) => (st === 'VINTA' || st === 'VINTO' ? 'ok' : st === 'PERSA' || st === 'PERSO' ? 'bad' : '');
  window.FIR.enc = (pairs) => pairs.map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  window.FIR.el = (parent, tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; };
  window.FIR.mark = (e, src, field, where) => { e.dataset.source = src; e.dataset.field = field; if (where) e.dataset.where = where; return e; };
  window.FIR.ordine = (rows) => rows.slice().sort((a, b) => b.netto - a.netto || a.strategia.localeCompare(b.strategia));
  window.FIR.tip = (host) => {
    const t = window.FIR.el(host, 'div', 'fir-tip');
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative'; // il fumetto si misura dal riquadro che lo contiene
    t.hidden = true;
    return {
      show(ev, lines) {
        t.replaceChildren(...lines.map(([txt, cls]) => window.FIR.el(null, 'div', cls || '', txt)));
        t.hidden = false;
        const r = host.getBoundingClientRect(), z = host.offsetWidth ? r.width / host.offsetWidth || 1 : 1; // z: ingrandimento del monitor grande
        const cx = (ev.clientX - r.left) / z, cy = (ev.clientY - r.top) / z;
        let x = cx + 14, y = cy + 14;
        if (x + t.offsetWidth > host.clientWidth) x = Math.max(0, cx - t.offsetWidth - 14);
        if (y + t.offsetHeight > host.clientHeight + 40) y = Math.max(0, cy - t.offsetHeight - 14);
        t.style.left = x + 'px'; t.style.top = y + 'px';
      },
      hide() { t.hidden = true; }
    };
  };

  // ── calcoli provvisori: risultato del feed se c'è, altrimenti quello inserito a mano ──

  dash.calc('gambe_live', {
    inputs: ['gambe', 'partite', 'risultati'],
    title: 'Esito di ogni gamba (provvisorio)',
    description: 'Risultato del feed se la partita è finita, altrimenti quello inserito a mano; poi la regola della giocata sui 90 minuti.',
    fn: (gambe, partite, risultati) => {
      const score = new Map();
      for (const r of risultati) if (r.partita != null && r.casa != null && r.ospiti != null) score.set(r.partita, [Number(r.casa), Number(r.ospiti), 'MANUALE']);
      for (const p of partite) if (p.stato === 'FINITA' && p.risultato) { const [a, b] = p.risultato.split('–').map(Number); score.set(p.partita, [a, b, 'FEED']); }
      return gambe.map((l) => {
        const s = score.get(l.partita);
        if (!s) return { ticket: l.ticket, gamba: l.gamba, stato_live: 'IN ATTESA', fonte: '' };
        const [h, a, fonte] = s;
        const [sur, sel] = l.giocata.split(' ');
        const r = h > a ? '1' : a > h ? '2' : 'X';
        let ok;
        if (sur === '1X2') ok = sel === r;
        else if (sur === 'DC') ok = sel.includes(r);
        else if (sur === 'BTTS') ok = (h > 0 && a > 0) === (sel === 'YES');
        else { const line = Number(sel.slice(1)); ok = sel[0] === 'O' ? h + a > line : h + a < line; }
        return { ticket: l.ticket, gamba: l.gamba, stato_live: ok ? 'VINTA' : 'PERSA', fonte };
      });
    }
  });

  dash.calc('ticket_live', {
    inputs: ['ticket', 'gambe_live'],
    title: 'Stato di ogni ticket (provvisorio)',
    description: 'Regolato se lo è in FIR; altrimenti perso se una gamba è persa, vinto se lo sono tutte, aperto negli altri casi. Vincita = posta × quota, per difetto al centesimo.',
    fn: (ticket, gambeLive) => {
      const by = d3.group(gambeLive, (g) => g.ticket);
      return ticket.map((t) => {
        if (t.stato === 'VINTO' || t.stato === 'PERSO') return { ticket: t.ticket, stato_live: t.stato, vincita_live: t.vincita, provvisorio: false };
        const ls = by.get(t.ticket) || [];
        const lost = ls.some((l) => l.stato_live === 'PERSA');
        const won = ls.length > 0 && ls.every((l) => l.stato_live === 'VINTA');
        const stato = lost ? 'PERSO' : won ? 'VINTO' : 'APERTO';
        return { ticket: t.ticket, stato_live: stato, vincita_live: won ? Math.round(t.vincita_potenziale * 100) / 100 : 0, provvisorio: stato !== 'APERTO' };
      });
    }
  });

  dash.calc('conti_live', {
    inputs: ['conti', 'ticket', 'ticket_live'],
    title: 'Conti con i risultati provvisori',
    description: 'Saldo ufficiale + poste dei ticket ancora aperti + vincite dei ticket vinti non ancora regolati.',
    fn: (conti, ticket, ticketLive) => {
      const live = new Map(ticketLive.map((t) => [t.ticket, t]));
      return conti.map((c) => {
        const mine = ticket.filter((t) => t.strategia === c.strategia);
        let aperti = 0, inGioco = 0, vinteProv = 0, vinti = 0, persi = 0, giocato = 0, vinto = 0;
        for (const t of mine) {
          const l = live.get(t.ticket) || { stato_live: 'APERTO', vincita_live: 0, provvisorio: false };
          if (l.stato_live === 'APERTO') { aperti++; inGioco += t.posta; continue; }
          if (l.stato_live === 'VINTO') vinti++; else persi++;
          giocato += t.posta; vinto += l.vincita_live;
          if (l.provvisorio) vinteProv += l.vincita_live;
        }
        const patrimonio = Math.round((c.saldo + inGioco + vinteProv) * 100) / 100;
        return { conto: c.conto, strategia: c.strategia, patrimonio_live: patrimonio,
                 variazione_live: patrimonio / c.saldo_iniziale - 1, aperti_live: aperti,
                 vinti_live: vinti, persi_live: persi,
                 roi_live: giocato ? (vinto - giocato) / giocato : null };
      });
    }
  });

  window.FIR.pct0 = (v) => (v == null ? '—' : (v * 100).toLocaleString('it-IT', { maximumFractionDigits: 0 }) + '%');
  window.FIR.num = (v, d) => (v == null ? '—' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }));

  dash.calc('dettaglio', {
    inputs: ['conti', 'ticket', 'gambe', 'gambe_live', 'ticket_live'],
    title: 'Dettaglio di ogni portafoglio (provvisorio)',
    description: 'Per conto: budget giocato, perso, incassato e in gioco; scenari sui ticket aperti (tutti vinti, tutti persi, attesa FIR, valore alle quote, e il patrimonio che ne risulta); gambe giuste e sbagliate; struttura ed esposizione. Usa gli esiti provvisori.',
    fn: (conti, ticket, gambe, gambeLive, ticketLive) => {
      const r2 = (v) => Math.round(v * 100) / 100;
      const legSt = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const legs = d3.group(gambe, (g) => g.ticket);
      const live = new Map(ticketLive.map((t) => [t.ticket, t]));
      return conti.map((c) => {
        const mine = ticket.filter((t) => t.strategia === c.strategia);
        const o = { giocato: 0, perso: 0, incassato: 0, posta_decisi: 0, in_gioco: 0, pot_vinto: 0, atteso_fir: 0,
                    valore_mercato: 0, vinte_prov: 0, aperti_vivi: 0, gambe_vinte: 0, gambe_perse: 0, gambe_attesa: 0,
                    sbagliate_fir: 0, vinti: 0, persi: 0, vinti_attesi: 0, persi_una_gamba: 0, singole: 0, doppie: 0,
                    multiple: 0, somma_quote: 0 };
        const esp = new Map();
        for (const t of mine) {
          const L = live.get(t.ticket) || { stato_live: 'APERTO', vincita_live: 0, provvisorio: false };
          const ls = (legs.get(t.ticket) || []).map((l) => ({ ...l, st: legSt.get(l.ticket + '#' + l.gamba) || l.stato }));
          o.giocato += t.posta; o.somma_quote += t.quota;
          if (ls.length === 1) o.singole++; else if (ls.length === 2) o.doppie++; else o.multiple++;
          let pAll = 1;
          for (const l of ls) {
            pAll *= l.prob_fir;
            if (l.st === 'VINTA') o.gambe_vinte++;
            else if (l.st === 'PERSA') o.gambe_perse++;
            else o.gambe_attesa++;
            if (l.st === 'VINTA' || l.st === 'PERSA') o.sbagliate_fir += 1 - l.prob_fir;
          }
          if (L.stato_live === 'APERTO') {
            const pend = ls.filter((l) => l.st !== 'VINTA' && l.st !== 'PERSA');
            o.in_gioco += t.posta;
            o.pot_vinto += t.vincita_potenziale;
            o.atteso_fir += t.vincita_potenziale * pend.reduce((p, l) => p * l.prob_fir, 1);
            o.valore_mercato += t.vincita_potenziale * pend.reduce((p, l) => p / l.quota, 1);
            if (ls.some((l) => l.st === 'VINTA')) o.aperti_vivi++;
            for (const p of new Set(pend.map((l) => l.partita))) esp.set(p, (esp.get(p) || 0) + t.posta);
          } else {
            o.posta_decisi += t.posta;
            o.vinti_attesi += pAll;
            if (L.stato_live === 'VINTO') {
              o.vinti++; o.incassato += L.vincita_live; o.posta_vinti = (o.posta_vinti || 0) + t.posta;
              if (L.provvisorio) o.vinte_prov += L.vincita_live;
            } else {
              o.persi++; o.perso += t.posta;
              if (ls.filter((l) => l.st === 'PERSA').length === 1 && ls.every((l) => l.st === 'VINTA' || l.st === 'PERSA')) o.persi_una_gamba++;
            }
          }
        }
        const decise = o.gambe_vinte + o.gambe_perse;
        let espMax = 0, espP = '—';
        for (const [p, v] of esp) if (v > espMax) { espMax = v; espP = p; }
        const patrMin = c.saldo + o.vinte_prov;
        return {
          strategia: c.strategia, giocato: r2(o.giocato), perso: r2(o.perso), incassato: r2(o.incassato),
          netto: r2(o.incassato - o.posta_decisi), in_gioco: r2(o.in_gioco),
          posta_decisi: r2(o.posta_decisi), posta_vinti: r2(o.posta_vinti || 0),
          utile_vinti: r2(o.incassato - (o.posta_vinti || 0)),
          pot_vinto: r2(o.pot_vinto), pot_perso: r2(o.in_gioco),
          patr_min: r2(patrMin), patr_max: r2(patrMin + o.pot_vinto),
          patr_quote: r2(patrMin + o.valore_mercato), patr_fir: r2(patrMin + o.atteso_fir),
          ev_fir: r2(o.atteso_fir - o.in_gioco), valore_mercato: r2(o.valore_mercato),
          aperti_vivi: o.aperti_vivi, gambe_vinte: o.gambe_vinte, gambe_perse: o.gambe_perse, gambe_attesa: o.gambe_attesa,
          pct_sbagliate: decise ? o.gambe_perse / decise : null, pct_sbagliate_fir: decise ? o.sbagliate_fir / decise : null,
          vinti: o.vinti, persi: o.persi, vinti_attesi: Math.round(o.vinti_attesi * 10) / 10,
          persi_una_gamba: o.persi_una_gamba, singole: o.singole, doppie: o.doppie, multiple: o.multiple,
          quota_media: mine.length ? r2(o.somma_quote / mine.length) : null,
          esp_max: r2(espMax), esp_partita: espP
        };
      });
    }
  });

  dash.calc('per_partita', {
    inputs: ['gambe', 'gambe_live', 'ticket'],
    title: 'Gambe per partita (provvisorio)',
    description: 'Per partita, tutti i conti insieme: gambe giocate, vinte, perse, in attesa, probabilità FIR media delle giocate e poste dei ticket bocciati da una gamba persa su quella partita.',
    fn: (gambe, gambeLive, ticket) => {
      const st = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const posta = new Map(ticket.map((t) => [t.ticket, t.posta]));
      const out = new Map();
      for (const l of gambe) {
        const s = st.get(l.ticket + '#' + l.gamba) || l.stato;
        const o = out.get(l.partita) || { partita: l.partita, gambe: 0, vinte: 0, perse: 0, attesa: 0, somma_p: 0, poste_bocciate: 0 };
        o.gambe++; o.somma_p += l.prob_fir;
        if (s === 'VINTA') o.vinte++;
        else if (s === 'PERSA') { o.perse++; o.poste_bocciate += posta.get(l.ticket) || 0; }
        else o.attesa++;
        out.set(l.partita, o);
      }
      return [...out.values()]
        .map((o) => ({ partita: o.partita, gambe: o.gambe, vinte: o.vinte, perse: o.perse, attesa: o.attesa,
                       prob_media: Math.round(o.somma_p / o.gambe * 1000) / 1000,
                       poste_bocciate: Math.round(o.poste_bocciate * 100) / 100 }))
        .sort((a, b) => b.poste_bocciate - a.poste_bocciate || b.gambe - a.gambe);
    }
  });

  dash.calc('per_superficie', {
    inputs: ['gambe', 'gambe_live'],
    title: 'Gambe per tipo di giocata e conto (provvisorio)',
    description: 'Per giornata (e per tutte le giornate insieme), giocata e conto, più la colonna di tutti i conti: gambe, vinte, perse, in attesa, precisione = vinte / decise, precisione attesa da FIR = media delle probabilità FIR sulle gambe decise, quota media, rendimento = Σ(quota − 1 se vinta, −1 se persa) / gambe decise.',
    fn: (gambe, gambeLive) => {
      const st = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const acc = new Map();
      const add = (md, giocata, strategia, l, s) => {
        const k = md + '|' + giocata + '|' + strategia;
        const o = acc.get(k) || { chiave: k, giornata: md, giocata, strategia, gambe: 0, vinte: 0, perse: 0, attesa: 0, somma_p_decise: 0, somma_quote: 0, ritorno: 0 };
        o.gambe++; o.somma_quote += l.quota;
        if (s === 'VINTA') { o.vinte++; o.somma_p_decise += l.prob_fir; o.ritorno += l.quota - 1; }
        else if (s === 'PERSA') { o.perse++; o.somma_p_decise += l.prob_fir; o.ritorno -= 1; }
        else o.attesa++;
        acc.set(k, o);
      };
      for (const l of gambe) {
        const s = st.get(l.ticket + '#' + l.gamba) || l.stato;
        for (const md of [String(l.giornata), 'tutte'])
          for (const strat of [l.strategia, 'Tutti i conti']) add(md, l.giocata, strat, l, s);
      }
      return [...acc.values()].map((o) => {
        const dec = o.vinte + o.perse;
        return { chiave: o.chiave, giornata: o.giornata, giocata: o.giocata, strategia: o.strategia, gambe: o.gambe, vinte: o.vinte, perse: o.perse, attesa: o.attesa,
                 precisione: dec ? o.vinte / dec : null,
                 precisione_fir: dec ? Math.round(o.somma_p_decise / dec * 1000) / 1000 : null,
                 quota_media: Math.round(o.somma_quote / o.gambe * 100) / 100,
                 rendimento: dec ? Math.round(o.ritorno / dec * 1000) / 1000 : null };
      });
    }
  });
  window.FIR.ordineGiocata = (g) => {
    const [sur, sel] = g.split(' ');
    const a = { '1X2': 0, DC: 1, OU: 2, BTTS: 3 }[sur] ?? 9;
    const b = sur === 'OU' ? Number(sel.slice(1)) * 10 + (sel[0] === 'O' ? 0 : 1) : ['1', 'X', '2', '1X', 'X2', '12', 'YES', 'NO'].indexOf(sel);
    return a * 1000 + b;
  };
  window.FIR.supGiornata = 'tutte';
  window.FIR.supSel = null;
  dash.calc('per_giornata', {
    inputs: ['ticket', 'ticket_live', 'gambe', 'gambe_live'],
    title: 'Ogni conto giornata per giornata (provvisorio)',
    description: 'Per giornata e conto: giocato, ticket vinti, persi e aperti, netto della giornata (incassato − poste dei ticket decisi), netto e patrimonio cumulati (10.000 € + netto cumulato), ROI della giornata, gambe sbagliate e quelle attese da FIR, posizione per patrimonio e variazione dalla giornata prima. Un conto entra dalla sua prima giornata con ticket.',
    fn: (ticket, ticketLive, gambe, gambeLive) => {
      const START = 10000, r2 = (v) => Math.round(v * 100) / 100;
      const live = new Map(ticketLive.map((t) => [t.ticket, t]));
      const legSt = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const first = new Map();
      for (const t of ticket) first.set(t.strategia, Math.min(first.get(t.strategia) ?? Infinity, t.giornata));
      const mds = [...new Set(ticket.map((t) => t.giornata))].sort((a, b) => a - b);
      const acc = new Map();
      const get = (md, s) => {
        const k = md + '|' + s;
        if (!acc.has(k)) acc.set(k, { chiave: k, giornata: md, strategia: s, giocato: 0, vinti: 0, persi: 0, aperti: 0,
          posta_decisi: 0, incassato: 0, gambe_vinte: 0, gambe_perse: 0, sbagliate_fir: 0 });
        return acc.get(k);
      };
      for (const t of ticket) {
        const o = get(t.giornata, t.strategia);
        const L = live.get(t.ticket) || { stato_live: 'APERTO', vincita_live: 0 };
        o.giocato += t.posta;
        if (L.stato_live === 'APERTO') o.aperti++;
        else { o.posta_decisi += t.posta; if (L.stato_live === 'VINTO') { o.vinti++; o.incassato += L.vincita_live; } else o.persi++; }
      }
      for (const l of gambe) {
        const st = legSt.get(l.ticket + '#' + l.gamba) || l.stato;
        if (st !== 'VINTA' && st !== 'PERSA') continue;
        const o = get(l.giornata, l.strategia);
        if (st === 'VINTA') o.gambe_vinte++; else o.gambe_perse++;
        o.sbagliate_fir += 1 - l.prob_fir;
      }
      const out = [], prevPos = new Map(), cum = new Map();
      for (const md of mds) {
        const rows = [...first.keys()].filter((s) => first.get(s) <= md).map((s) => get(md, s));
        for (const o of rows) {
          const netto = o.incassato - o.posta_decisi;
          cum.set(o.strategia, (cum.get(o.strategia) || 0) + netto);
          const dec = o.gambe_vinte + o.gambe_perse;
          Object.assign(o, { netto: r2(netto), netto_cum: r2(cum.get(o.strategia)), patrimonio: r2(START + cum.get(o.strategia)),
            roi: o.posta_decisi ? Math.round(netto / o.posta_decisi * 1000) / 1000 : null,
            pct_sbagliate: dec ? o.gambe_perse / dec : null, pct_sbagliate_fir: dec ? o.sbagliate_fir / dec : null,
            giocato: r2(o.giocato), posta_decisi: r2(o.posta_decisi), incassato: r2(o.incassato) });
          delete o.sbagliate_fir;
        }
        rows.sort((a, b) => b.patrimonio - a.patrimonio || a.strategia.localeCompare(b.strategia));
        rows.forEach((o, i) => {
          o.pos = i + 1;
          o.var = prevPos.has(o.strategia) ? prevPos.get(o.strategia) - o.pos : null;
          o.nuovo = !prevPos.has(o.strategia) && md !== mds[0];
        });
        rows.forEach((o) => { prevPos.set(o.strategia, o.pos); o.fermo = md > (window.FIR.FERMI[o.strategia] ?? Infinity); });
        out.push(...rows);
      }
      return out;
    }
  });

  dash.calc('turni', {
    inputs: ['partite', 'risultati', 'per_giornata', 'gambe', 'gambe_live', 'ticket'],
    title: 'Report di ogni giornata (provvisorio)',
    description: 'Per giornata, tutti i conti insieme: partite con un risultato, giocato, netto, ticket vinti, persi e aperti, gambe sbagliate contro quelle attese da FIR, il conto migliore e il peggiore della giornata per netto, e la partita che ha bocciato più poste.',
    fn: (partite, risultati, perGiornata, gambe, gambeLive, ticket) => {
      const r2 = (v) => Math.round(v * 100) / 100;
      const man = new Set(risultati.filter((r) => r.partita != null && r.casa != null).map((r) => r.partita));
      const legSt = new Map(gambeLive.map((g) => [g.ticket + '#' + g.gamba, g.stato_live]));
      const posta = new Map(ticket.map((t) => [t.ticket, t.posta]));
      const mds = [...new Set(perGiornata.map((r) => r.giornata))].sort((a, b) => a - b);
      return mds.map((md) => {
        const rows = perGiornata.filter((r) => r.giornata === md);
        const ps = partite.filter((p) => p.giornata === md);
        const boc = new Map();
        for (const l of gambe) if (l.giornata === md && (legSt.get(l.ticket + '#' + l.gamba) || l.stato) === 'PERSA')
          boc.set(l.partita, (boc.get(l.partita) || 0) + (posta.get(l.ticket) || 0));
        let caro = null, caroV = 0;
        for (const [p, v] of boc) if (v > caroV) { caro = p; caroV = v; }
        const gv = d3.sum(rows, (r) => r.gambe_vinte), gp = d3.sum(rows, (r) => r.gambe_perse);
        const attese = d3.sum(rows, (r) => (r.pct_sbagliate_fir || 0) * (r.gambe_vinte + r.gambe_perse));
        const dec = rows.filter((r) => r.vinti + r.persi > 0).sort((a, b) => b.netto - a.netto || a.strategia.localeCompare(b.strategia));
        const giocato = d3.sum(rows, (r) => r.giocato), decisi = d3.sum(rows, (r) => r.posta_decisi), netto = d3.sum(rows, (r) => r.netto);
        return { giornata: md, partite: ps.length, partite_decise: ps.filter((p) => p.stato === 'FINITA' || man.has(p.partita)).length,
                 giocato: r2(giocato), netto: r2(netto), roi: decisi ? Math.round(netto / decisi * 1000) / 1000 : null,
                 vinti: d3.sum(rows, (r) => r.vinti), persi: d3.sum(rows, (r) => r.persi), aperti: d3.sum(rows, (r) => r.aperti),
                 pct_sbagliate: gv + gp ? gp / (gv + gp) : null, pct_sbagliate_fir: gv + gp ? attese / (gv + gp) : null,
                 migliore: dec.length ? dec[0].strategia : null, migliore_netto: dec.length ? dec[0].netto : null,
                 peggiore: dec.length ? dec[dec.length - 1].strategia : null, peggiore_netto: dec.length ? dec[dec.length - 1].netto : null,
                 partita_cara: caro, partita_cara_poste: r2(caroV) };
      });
    }
  });
  window.FIR.md = null;

  window.FIR.nomeGiocata = (g) => {
    const [sur, sel] = g.split(' ');
    if (sur === '1X2') return { '1': 'Segno 1 (casa)', X: 'Segno X (pareggio)', '2': 'Segno 2 (ospite)' }[sel] || g;
    if (sur === 'DC') return 'Doppia chance ' + sel;
    if (sur === 'OU') return (sel[0] === 'O' ? 'Over ' : 'Under ') + sel.slice(1).replace('.', ',');
    if (sur === 'BTTS') return sel === 'YES' ? 'Entrambe segnano: sì' : 'Entrambe segnano: no';
    return g;
  };

  // ── inserimento manuale ──

  window.FIR.flash = (ok) => {
    document.querySelectorAll('#msg-ok').forEach((p) => { p.hidden = !ok; });
    document.querySelectorAll('#msg-errore').forEach((p) => { p.hidden = ok; });
    clearTimeout(window.FIR.flashT);
    window.FIR.flashT = setTimeout(() => document.querySelectorAll('#msg-ok').forEach((p) => { p.hidden = true; }), 2500);
  };
  window.FIR.doc = async (partita) => {
    const db = await claude.use('db');
    return db.doc(`${window.FIR.RISULTATI}/${window.FIR.key(partita)}`);
  };
  document.querySelectorAll('#form-risultato').forEach((form) => {
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const sel = form.querySelector('select');
      const h = form.querySelector('#gol-casa'), a = form.querySelector('#gol-ospiti');
      if (!sel || !sel.value || !h || !a || h.value === '' || a.value === '') return;
      try {
        const d = await window.FIR.doc(sel.value);
        await d.set({ partita: sel.value, casa: Number(h.value), ospiti: Number(a.value), inserito: new Date().toISOString() });
        h.value = ''; a.value = '';
        window.FIR.flash(true);
      } catch { window.FIR.flash(false); }
    });
    form.querySelectorAll('#cancella-risultato').forEach((b) => b.addEventListener('click', async () => {
      const sel = form.querySelector('select');
      if (!sel || !sel.value) return;
      try { const d = await window.FIR.doc(sel.value); await d.delete(); window.FIR.flash(true); }
      catch { window.FIR.flash(false); }
    }));
  });
  document.querySelectorAll('#filtro-stato').forEach((s) => {
    s.addEventListener('change', () => { window.FIR.stato = s.value; ['ticket', 'conteggio', 'muro'].forEach((n) => dash.draw(n)); });
  });

  window.FIR.manual = () => {
    const r = dash.data('risultati');
    return new Map((r.status === 'ok' ? r.data : []).filter((x) => x.partita != null).map((x) => [x.partita, x]));
  };
  window.FIR.filtered = () => {
    const t = dash.data('ticket'), l = dash.data('ticket_live');
    if (t.status !== 'ok') return null;
    const live = new Map((l.status === 'ok' && l.data ? l.data : []).map((x) => [x.ticket, x]));
    const f = window.FIR;
    return t.data
      .map((r) => ({ ...r, live: live.get(r.ticket) || { stato_live: 'APERTO', provvisorio: false, vincita_live: 0 } }))
      .filter((r) => (!f.mdT || String(r.giornata) === f.mdT) && (!f.strategia || r.strategia === f.strategia) && (!f.stato || r.live.stato_live === f.stato));
  };
  window.FIR.legStates = () => {
    const gl = dash.data('gambe_live');
    return new Map((gl.status === 'ok' && gl.data ? gl.data : []).map((l) => [l.ticket + '#' + l.gamba, l.stato_live]));
  };
  window.FIR.strategie = () => {
    const d = dash.data('dettaglio');
    if (d.status === 'ok' && d.data && d.data.length) return window.FIR.ordine(d.data).map((r) => r.strategia);
    const c = dash.data('conti');
    return c.status === 'ok' ? c.data.map((r) => r.strategia) : [];
  };


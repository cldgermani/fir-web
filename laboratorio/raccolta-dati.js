/* FIR — «Raccolta dati»: che cosa raccogliamo, da dove, chi lo usa, dove vogliamo arrivare.
   I testi e gli stati vengono tutti da data/raccolta_dati.json (wia-poc, FIR/tools/fir_registro_dati.py esporta). */
(() => {
  const STATI = {
    usato: ['Usato dai modelli', 'entra in almeno un modello di forecast'],
    altro: ['Usato solo per altro', 'conti, misure e schede, ma nessun modello'],
    fermo: ['Raccolto e fermo', 'lo salviamo, non lo usa ancora nessuno'],
    manca: ['Non lo abbiamo', 'nessuna fonte, o raccolta che non funziona'],
  };
  const $ = (id) => document.getElementById(id);
  const E = (tag, attr, figli) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) {
      if (v == null || v === false) continue;
      if (k === 'testo') n.textContent = v; else if (k === 'clic') n.addEventListener('click', v); else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...[figli ?? []].flat(9).filter((x) => x != null && x !== false));
    return n;
  };
  const segno = (s) => E('span', { class: `rd-segno ${s}`, 'aria-hidden': 'true' });
  const semplifica = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const plurale = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
  const giorno = (iso) => new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' });

  let D, dati, fonti, modelli;
  const S = { vista: 'concetti', stato: null, cerca: '' };

  const chip = (id, via) => {
    const m = modelli[id];
    return E('span', { class: 'rd-modello' + (via ? ' via' : ''), title: m.semplice + (via ? ' Lo usa tramite un altro modello.' : ''), testo: m.nome });
  };
  const chips = (d) => (d.modelli.length || d.tramite.length
    ? E('div', { class: 'rd-modelli' }, [d.modelli.map((m) => chip(m)), d.tramite.map((m) => chip(m, true))])
    : E('span', { class: 'rd-muto', testo: d.stato === 'manca' ? 'nessuno, manca il dato' : 'nessun modello' }));
  const nomiFonti = (d) => (d.fonti.length ? [...new Set(d.fonti.map((f) => fonti[f].nome.split(':')[0]))].join(', ') : 'nessuna fonte');
  const statoTesto = (d) => (d.rotto ? 'Raccolta che non funziona' : STATI[d.stato][0]);
  const ok = (d) => (!S.stato || d.stato === S.stato) && (!S.cerca || d.testo.includes(S.cerca));

  /* ── il dettaglio di un dato ── */
  function scheda(d) {
    const raccolta = d.fonti.length ? d.fonti.map((f) => {
      const x = fonti[f];
      return E('div', {}, [E('p', {}, [E('b', { testo: x.nome }), `. ${x.come}`]), E('p', { class: 'rd-tecnico', testo: `Quando: ${x.quando}. Nel database: ${x.dove}.` })]);
    }) : E('p', { testo: 'Non lo raccogliamo da nessuna parte.' });
    const uso = [
      d.modelli.length ? E('p', { testo: 'Modelli che lo leggono: ' + d.modelli.map((m) => modelli[m].nome).join(', ') + '.' }) : E('p', { testo: 'Nessun modello di forecast lo usa.' }),
      d.tramite.length ? E('p', { testo: 'Lo usano tramite altri modelli: ' + d.tramite.map((m) => modelli[m].nome).join(', ') + '.' }) : null,
      d.altri_usi.length ? [E('p', { testo: 'Altri usi:' }), E('ul', {}, d.altri_usi.map((t) => E('li', { testo: t })))] : null,
    ];
    const arrivo = d.arrivo.length ? d.arrivo.map((a) => E('div', {}, [E('p', {}, [E('b', { testo: a.per }), `. ${a.cosa}.`]), E('p', { class: 'rd-tecnico' }, [tempo(a), origine(a)])]))
      : E('p', { testo: 'È già dove deve stare: nessun altro uso previsto.' });
    return E('div', { class: 'rd-corpo' }, [
      E('p', { testo: d.semplice }),
      d.nota ? E('p', { class: 'rd-muto', testo: d.nota }) : null,
      E('div', { class: 'rd-schede' }, [
        E('div', {}, [E('h3', { testo: 'Da dove e come' }), raccolta, d.fonti.length ? E('p', { class: 'rd-tecnico', testo: `Dettaglio: per ${d.grana}.` + (d.quanti ? ` Oggi: ${d.quanti}.` : '') }) : null]),
        E('div', {}, [E('h3', { testo: 'Oggi: chi lo usa' }), uso]),
        E('div', {}, [E('h3', { testo: 'Punto di arrivo' }), arrivo]),
      ]),
      d.voci.length ? voci(d) : null,
    ]);
  }
  const tempo = (a) => (a.quando.startsWith('quando ') ? `${a.quando[0].toUpperCase()}${a.quando.slice(1)}. ` : `Quando: ${a.quando}. `);
  const origine = (a) => (a.scritto ? `Già scritto: ${a.scritto}.` : E('span', { class: 'rd-proposta', testo: 'Proposta di Claude, da decidere.' }));
  function voci(d) {
    const n = d.voci.filter((v) => v.vuota).length;
    const trovate = S.cerca && d.voci.some((v) => semplifica(v.nome).includes(S.cerca));
    return E('details', { class: 'rd-voci', open: trovate || d.voci.length <= 3 }, [
      E('summary', { testo: plurale(d.voci.length, 'statistica Opta', 'statistiche Opta') + (n ? ` (${n} sempre a zero: la fonte non ${n === 1 ? 'la' : 'le'} riempie)` : '') }),
      E('ul', {}, d.voci.map((v) => E('li', { class: v.vuota ? 'vuota' : null, title: v.codice, testo: v.nome + (v.vuota ? ' (sempre a zero)' : '') }))),
    ]);
  }

  /* ── vista per concetto ── */
  function riga(d) {
    const r = E('details', { class: 'rd-riga', id: 'dato-' + d.id }, E('summary', {}, [
      E('span', { class: 'rd-freccia', 'aria-hidden': 'true' }),
      E('div', { class: 'rd-nome' }, [d.nome, E('div', { class: 'rd-stato' }, [segno(d.stato), statoTesto(d)])]),
      E('div', {}, [E('span', { class: 'rd-etichetta', testo: 'Da: ' }), nomiFonti(d)]),
      E('div', {}, chips(d)),
      E('div', {}, [E('span', { class: 'rd-etichetta', testo: 'Punto di arrivo: ' }), d.arrivo.length ? d.arrivo.map((a) => a.per).join('; ') : E('span', { class: 'rd-muto', testo: 'nessun altro uso previsto' })]),
    ]));
    r.addEventListener('toggle', () => { if (r.open && r.children.length === 1) r.append(scheda(d)); });
    return r;
  }
  const conta = (lista) => E('div', { class: 'rd-conta' }, Object.keys(STATI).map((s) => {
    const n = lista.filter((d) => d.stato === s).length;
    return n ? E('span', { title: STATI[s][0] }, [segno(s), String(n), E('span', { class: 'rd-nascosto', testo: STATI[s][0] })]) : null;
  }));
  function concetti() {
    return D.concetti.map((c) => {
      const lista = c.dati.filter(ok);
      if (!lista.length) return null;
      return E('details', { class: 'rd-gruppo', id: 'concetto-' + c.id, open: !!(S.cerca || S.stato) }, [
        E('summary', {}, [E('span', { class: 'rd-freccia', 'aria-hidden': 'true' }), E('h2', { testo: c.nome }), conta(lista), E('p', { testo: c.semplice })]),
        E('div', { class: 'rd-testa', 'aria-hidden': 'true' }, ['', 'Dato', 'Da dove', 'Modelli che lo usano', 'Punto di arrivo'].map((t) => E('span', { testo: t }))),
        lista.map(riga),
      ]);
    });
  }

  /* ── le altre viste: lo stesso elenco girato ── */
  const vaiA = (d) => E('button', { type: 'button', class: 'rd-link', testo: d.nome, clic: () => apri(d.id) });
  const voce = (d, testo) => E('li', {}, [segno(d.stato), vaiA(d), E('span', {}, testo)]);
  const meta = (d, a) => voce(d, [`${a.cosa}. `, E('span', { class: 'rd-tecnico' }, [tempo(a), origine(a)])]);
  const gruppo = (id, nome, semplice, destra, corpo) => E('details', { class: 'rd-gruppo', id, open: !!(S.cerca || S.stato) }, [
    E('summary', {}, [E('span', { class: 'rd-freccia', 'aria-hidden': 'true' }), E('h2', { testo: nome }), destra, E('p', { testo: semplice })]),
    E('div', { class: 'rd-elenco' }, corpo),
  ]);
  function perModello() {
    return D.modelli.map((m) => {
      const suoi = dati.filter((d) => ok(d) && d.modelli.includes(m.id));
      const via = dati.filter((d) => ok(d) && d.tramite.includes(m.id));
      const attesi = dati.filter(ok).flatMap((d) => d.arrivo.filter((a) => a.modelli.includes(m.id)).map((a) => [d, a]));
      if (!suoi.length && !via.length && !attesi.length && (m.ruolo !== 'sceglie' || S.cerca || S.stato)) return null;
      const da = m.tramite.map((t) => modelli[t].nome).join(', ');
      return gruppo('modello-' + m.id, m.nome, m.semplice, E('span', { class: 'rd-muto', testo: m.ruolo === 'sceglie' ? 'nessun dato suo' : plurale(suoi.length + via.length, 'dato', 'dati') }), [
        suoi.length ? E('ul', {}, suoi.map((d) => voce(d, nomiFonti(d)))) : null,
        via.length ? [E('h3', { testo: 'Tramite ' + da }), E('ul', {}, via.map((d) => voce(d, nomiFonti(d))))] : null,
        attesi.length ? [E('h3', { testo: 'Punto di arrivo: che cosa gli serve ancora' }), E('ul', {}, attesi.map(([d, a]) => meta(d, a)))] : null,
        m.ruolo === 'sceglie' ? E('p', { testo: 'Sceglie fra: ' + da + '.' }) : null,
      ]);
    });
  }
  function perArrivo() {
    const mete = new Map();
    dati.filter(ok).forEach((d) => d.arrivo.forEach((a) => mete.set(a.per, [...(mete.get(a.per) || []), [d, a]])));
    return [...mete].sort((a, b) => b[1].length - a[1].length).map(([per, xs]) => {
      const pronti = xs.filter(([d]) => d.stato !== 'manca').length;
      return gruppo(null, per, plurale(xs.length, 'dato collegato', 'dati collegati'), E('span', { class: 'rd-muto', testo: pronti === xs.length ? 'dati pronti' : pronti ? `${pronti} dati su ${xs.length} pronti` : 'dati da trovare' }),
        E('ul', {}, xs.map(([d, a]) => meta(d, a))));
    });
  }
  function perFonte() {
    return D.fonti.map((f) => {
      const suoi = dati.filter((d) => ok(d) && d.fonti.includes(f.id));
      return suoi.length ? gruppo(null, f.nome, f.cosa, E('span', { class: f.stato === 'non funziona' ? 'rd-proposta' : 'rd-muto', testo: f.stato === 'attiva' ? f.modo : f.stato }), [
        E('p', { testo: f.come }), E('p', { class: 'rd-tecnico', testo: `Quando: ${f.quando}. Nel database: ${f.dove}.` }),
        E('ul', {}, suoi.map((d) => voce(d, d.modelli.length ? 'Modelli: ' + d.modelli.map((m) => modelli[m].nome).join(', ') : 'Nessun modello')))]) : null;
    });
  }

  /* ── pagina ── */
  const VISTE = { concetti, modelli: perModello, arrivo: perArrivo, fonti: perFonte };
  function disegna() {
    document.querySelectorAll('.rd-viste button').forEach((b) => {
      const si = b.dataset.vista === S.vista;
      b.setAttribute('aria-selected', String(si)); b.tabIndex = si ? 0 : -1;
      if (si) $('rd-vista').setAttribute('aria-labelledby', b.id);
    });
    document.querySelectorAll('.rd-num').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.stato === S.stato)));
    const righe = VISTE[S.vista]().filter(Boolean);
    $('rd-vista').replaceChildren(...(righe.length ? righe : [E('p', { class: 'rd-muto', testo: 'Nessun dato con questi filtri.' })]));
    bottone();
  }
  const gruppi = () => [...document.querySelectorAll('#rd-vista > details')];
  const bottone = () => { $('rd-tutto').textContent = gruppi().length && gruppi().every((g) => g.open) ? 'Chiudi tutto' : 'Apri tutto'; };
  function apri(id) {
    Object.assign(S, { vista: 'concetti', stato: null, cerca: '' });
    $('rd-cerca').value = '';
    disegna();
    const r = $('dato-' + id);
    if (!r) return;
    r.parentElement.open = true; r.open = true;
    r.scrollIntoView({ block: 'start' });
    r.firstElementChild.focus({ preventScroll: true });
    history.replaceState(null, '', '#dato-' + id);
  }
  function daIndirizzo() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('dato-')) return apri(h.slice(5));
    if (VISTE[h]) S.vista = h;
    disegna();
  }

  function avvia(json) {
    D = json;
    fonti = Object.fromEntries(D.fonti.map((f) => [f.id, f]));
    modelli = Object.fromEntries(D.modelli.map((m) => [m.id, m]));
    dati = D.concetti.flatMap((c) => c.dati.map((d) => Object.assign(d, {
      testo: semplifica([c.nome, d.nome, d.semplice, nomiFonti(d), ...[...d.modelli, ...d.tramite].map((m) => modelli[m].nome), ...d.arrivo.map((a) => a.per), ...d.voci.map((v) => v.nome)].join(' · ')),
    })));
    $('rd-riepilogo').append(...Object.entries(STATI).map(([s, [nome, spiega]]) => E('button', { type: 'button', class: 'rd-num', 'data-stato': s, 'aria-pressed': 'false', clic: () => { S.stato = S.stato === s ? null : s; disegna(); } },
      [E('b', { testo: String(dati.filter((d) => d.stato === s).length) }), E('span', {}, [segno(s), nome]), E('small', { testo: spiega })])));
    $('rd-breve').textContent = `Delle ${D.opta_totali} statistiche Opta che salviamo per ogni giocatore, i modelli ne usano ${D.opta_usate}. Nelle righe, il bordo pieno è un modello che legge il dato, quello tratteggiato un modello che lo usa passando da un altro. LEADER non ha dati suoi: sceglie fra i modelli.`;
    $('rd-data').textContent = `Registro del ${giorno(D.aggiornato)}, numeri del database al ${giorno(D.esportato)}.`;
    document.querySelector('.rd-viste').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { S.vista = b.dataset.vista; history.replaceState(null, '', '#' + S.vista); disegna(); }
    });
    document.querySelector('.rd-viste').addEventListener('keydown', (e) => {
      const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!passo) return;
      const tutti = [...e.currentTarget.children];
      const b = tutti[(tutti.indexOf(document.activeElement) + passo + tutti.length) % tutti.length];
      b.click(); b.focus();
    });
    $('rd-cerca').addEventListener('input', (e) => { S.cerca = semplifica(e.target.value.trim()); disegna(); });
    $('rd-tutto').addEventListener('click', () => { const tutti = gruppi().every((g) => g.open); gruppi().forEach((g) => { g.open = !tutti; }); bottone(); });
    $('rd-vista').addEventListener('toggle', bottone, true);
    window.addEventListener('hashchange', daIndirizzo);
    daIndirizzo();
  }

  fetch('data/raccolta_dati.json').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(avvia)
    .catch((e) => { console.error(e); $('rd-vista').replaceChildren(E('p', { testo: 'I dati non si sono caricati. Riprova a ricaricare la pagina.' })); });
})();

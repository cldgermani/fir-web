/* FIR — «Release notes»: la versione in uso e che cosa è cambiato, versione per versione.
   Tutto viene da data/release.json, scritto da FIR/tools/fir_release.py a partire dal registro delle versioni. */
(() => {
  const NOMI = { versione: 'Versione', major: 'Novità', minor: 'Miglioria', micro: 'Correzione', base: 'Inizio' };
  const $ = (id) => document.getElementById(id);
  const E = (tag, attr, ...figli) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) n.setAttribute(k, v);
    n.append(...figli.filter((x) => x != null));
    return n;
  };
  const giorno = (iso, forma) => new Date(iso + 'T12:00:00Z').toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', ...forma });
  const lungo = (iso) => giorno(iso, { day: 'numeric', month: 'long', year: 'numeric' });
  const breve = (iso) => giorno(iso, { day: 'numeric', month: 'short', year: 'numeric' });
  const famiglia = (numero) => numero.split('.').slice(0, 2).join('.');
  const etichetta = (v) => E('span', { class: `rn-livello ${v.livello}` }, NOMI[v.livello]);
  const data = (v) => E('span', { class: 'rn-data' }, E('time', { datetime: v.data }, breve(v.data)), v.dedotta ? ' (dedotta)' : null);
  const ritirata = (v) => (v.ritirata ? E('b', { class: 'rn-ritirata' }, 'Ritirata') : null);

  function gruppo(voci, attuale) {
    const capo = voci[voci.length - 1], altre = voci.slice(0, -1);   // la più vecchia apre la famiglia: 2.1, poi 2.1.1…
    return E('section', { class: 'rn-gruppo', 'aria-labelledby': `v${capo.numero}` },
      E('div', { class: 'rn-capo' }, E('h2', { id: `v${capo.numero}` }, capo.numero), etichetta(capo), data(capo)),
      E('div', { class: 'rn-corpo' },
        E('p', { class: 'rn-titolo' }, capo.cosa, ritirata(capo), capo.numero === attuale ? E('b', { class: 'rn-uso' }, 'In uso') : null),
        altre.length ? E('ol', {}, ...altre.map((v) => E('li', { id: `v${v.numero}` },
          E('b', { class: 'rn-numero' }, v.numero),
          E('span', { class: 'rn-cosa' }, v.cosa, ritirata(v), v.numero === attuale ? E('b', { class: 'rn-uso' }, 'In uso') : null),
          etichetta(v), data(v)))) : null));
  }

  function avvia(d) {
    const ora = d.voci.find((v) => v.numero === d.attuale);
    $('rn-ora').replaceChildren(
      E('p', { class: 'rn-ora-numero' }, `FIR ${d.attuale}`),
      E('div', {}, E('p', { class: 'rn-ora-cosa' }, ora.cosa),
        E('p', { class: 'rn-muto' }, `In uso dal ${lungo(d.dal)}, ore ${d.ora}`)));
    const gruppi = new Map();
    for (const v of d.voci) {
      const f = famiglia(v.numero);
      if (!gruppi.has(f)) gruppi.set(f, []);
      gruppi.get(f).push(v);
    }
    $('rn-storia').replaceChildren(...[...gruppi.values()].map((g) => gruppo(g, d.attuale)));
    if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }

  fetch('data/release.json', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(avvia)
    .catch(() => { $('rn-storia').replaceChildren(E('p', {}, 'Non riesco a caricare lo storico delle versioni. Ricarica la pagina.')); });
})();

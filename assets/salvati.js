/* Risultati salvati nel sito (19/12/2026, richiesta dell'utente): valgono su ogni dispositivo.
   Prima che la pagina legga il browser, ogni risultato salvato entra fra i «tuoi risultati» del Laboratorio,
   una volta sola: se poi lo cambi o lo togli in questo browser, resta come l'hai lasciato.
   Gira sia nel Laboratorio sia in Modelli (leggono gli stessi risultati). */
(function () {
  var R = window.FIR_SALVATI || [];
  if (!R.length) return;
  var CH = 'fir:laboratorio:store', AP = 'fir:salvati:applicati';
  var chiave = function (p) { return p.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '_'); };
  try {
    var st = JSON.parse(localStorage.getItem(CH) || '{}');
    var ap = JSON.parse(localStorage.getItem(AP) || '[]');
    var coll = st['data/shared/risultati'] = st['data/shared/risultati'] || {};
    var cambiato = false;
    R.forEach(function (r) {
      var id = [r.partita, r.casa, r.ospiti, r.inserito].join('|');
      if (ap.indexOf(id) >= 0) return;
      var k = chiave(r.partita), mio = coll[k];
      // se in questo browser c'è un risultato inserito dopo, vince quello
      if (!mio || !mio.inserito || !r.inserito || mio.inserito <= r.inserito) {
        coll[k] = { partita: r.partita, casa: r.casa, ospiti: r.ospiti, inserito: r.inserito || new Date().toISOString(), salvato_nel_sito: true };
        cambiato = true;
      }
      ap.push(id);
    });
    if (cambiato) localStorage.setItem(CH, JSON.stringify(st));
    localStorage.setItem(AP, JSON.stringify(ap));
  } catch (e) { /* niente */ }
})();

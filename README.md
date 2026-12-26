# FIR — sito

Sito statico di FIR: https://cldgermani.github.io/fir-web/

Il menu segue cinque passi:

1. **Dati** — `laboratorio/raccolta-dati.html`, `modelli/#dati` (raccolta automatica), `modelli/#quote`
2. **Modelli** — `modelli/#modelli`
3. **Forecast** — `modelli/#forecast`
4. **Benchmark** — `modelli/#sintesi`, `#superfici`, `#benchmark`, `#vivo`
5. **Giocate** — `laboratorio/`, `saggio/`

I numeri in `modelli/data/` si rigenerano con `FIR/tools/fir_sito_modelli.py` nel repository del progetto.

Il numero di versione in ogni pagina e `release/` (Release notes) si rigenerano con `FIR/tools/fir_release.py esporta` nel repository del progetto: mai a mano.

Le scelte di chi usa il sito (filtri, pronostici, risultati provati) restano nel browser e nel link; `#ricomincia` le cancella.
Il sito è generato da `FIR/tools/sito/costruisci.py` nel repository del progetto.

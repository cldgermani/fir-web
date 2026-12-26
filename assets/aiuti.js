/* FIR — aiuti alla lettura (D-20261226-22). Unico posto dei testi: per ogni pagina, il punto a cui agganciarsi e quattro voci,
   sempre in quest'ordine: a cosa serve, come si legge, come lo usiamo, attenzione a.
   Regole per chi scrive: niente numeri della giornata (invecchiano), gli esempi sono inventati e lo dicono.
   Se un punto non c'è più, la pagina va avanti e lo scrive nella console: fir-aiuti: punto non trovato. */
(() => {
  const VOCI = ['A cosa serve', 'Come si legge', 'Come lo usiamo', 'Attenzione a'];
  const TESTI = {
    modelli: {
      /* Benchmark › Chi va meglio */
      '#titolo-mx-tabella': [
        'A vedere in un colpo d’occhio dove ogni modello è forte e dove è debole.',
        'Scegli una riga (il modello) e scorri le colonne (i tipi di scommessa). Verde: sbaglia meno di FIR-BASE. Rosso: sbaglia di più. Esempio inventato: −20 vuol dire 20 millesimi di errore in meno. A destra, il posto medio: più è basso, meglio è.',
        'Per capire quali modelli tenere d’occhio, e su quale scommessa. Non decide niente: decide la gara ufficiale, dopo la MD25.',
        'Le caselle senza bordo: il colore c’è, ma la differenza può essere ancora fortuna. Conta il bordo pieno.'],
      '#titolo-mx-classifica': [
        'A sapere, per ogni scommessa, chi è primo e quanto è lontano FIR-BASE.',
        'Ogni riga è una scommessa, da sinistra (chi sbaglia meno) a destra. La casella nera è FIR-BASE: chi sta alla sua sinistra oggi fa meglio. I nomi con il bordo sono i due sfidanti ufficiali.',
        'Guardiamo se gli stessi nomi restano a sinistra giornata dopo giornata. Solo gli sfidanti con il bordo possono prendere il posto di BASE.',
        'Il primo posto da solo dice poco: con poche partite cambia spesso. Il colore pieno conta più della posizione.'],
      '#titolo-mx-migliore': [
        'A distinguere un modello bravo da uno fortunato.',
        'Confronta le prime due colonne: il primo nel backtest (il passato rifatto) e il primo dal vivo. Poi leggi il «caso»: 3 su 100 vuol dire che la sola fortuna darebbe un vantaggio così 3 volte su 100, 40 su 100 che è quasi testa o croce.',
        'Un modello ci convince quando è davanti in tutte e due le prove e il «caso» è sotto 5.',
        '«Il primo cambia»: le due prove non sono d’accordo, quindi non c’è ancora un vincitore. Con tante scommesse e tanti modelli, qualche «caso» basso esce anche per fortuna.'],
      '#titolo-mx-andamento': [
        'A vedere se un modello migliora con costanza o vive di una giornata buona.',
        'La linea dello zero è FIR-BASE. Una linea che sale vuol dire che il modello prevede meglio di BASE, una che scende che prevede peggio. Guarda la pendenza: una salita regolare vale più di un solo scalino.',
        'Per scoprire chi è affidabile su quale scommessa, e per accorgerci presto se qualcuno sta peggiorando.',
        'Qui in alto è meglio; nella «Gara fra modelli» è il contrario, sotto lo zero è meglio. E ogni grafico ha la sua scala: fra due grafici confronta i numeri, non le altezze.'],
      '#titolo-mx-schede': [
        'A conoscere un modello alla volta.',
        'Tre linee per scheda: chi vince, Over/Under 2,5, entrambe segnano. Sopra lo zero va meglio di BASE. L’ultima riga dice la scommessa dove è più forte e quella dove è più debole.',
        'Per ricordarci che un modello può essere buono sui gol e scarso su chi vince: lo giudichiamo scommessa per scommessa.',
        'Tutte le schede hanno la stessa scala, quindi qui le altezze si possono confrontare.'],
      /* Forecast */
      '#titolo-fc-panoramica': [
        'A confrontare tutte le partite della giornata su una sola scommessa.',
        'Scegli l’esito dal menu. Ogni riga è una partita, ogni colonna un modello; in fondo la media dei modelli e il mercato. Il colore dice se il modello dà più o meno probabilità del mercato; bianco vuol dire che sono d’accordo.',
        'Per trovare le partite dove i modelli e il mercato la vedono in modo diverso: sono quelle da studiare.',
        'Un colore forte non è un affare: può voler dire che è il modello a sbagliare. Di solito il mercato è un avversario difficile.'],
      '#titolo-fc-partita': [
        'A vedere tutto quello che i modelli dicono di una partita.',
        'Ogni riga è un modello, ogni colonna un esito, in probabilità. Leggi una colonna dall’alto in basso: numeri vicini vuol dire modelli d’accordo. Il bordo segna i 7 modelli migliori su quella scommessa.',
        'Prima della partita, per capire se un’idea ha dietro tanti modelli o uno solo.',
        'Molti modelli partono dagli stessi dati: se sono in dieci a dire la stessa cosa, non sono dieci pareri indipendenti.'],
      '#titolo-fc-professore': [
        'A leggere in parole che cosa rende particolare ogni modello in questa giornata.',
        'Una scheda per modello: da che parte pende rispetto al mercato e dove si stacca di più. La frase «da verificare» è una previsione sul modello, che si controlla a giornata finita.',
        'Per imparare il carattere dei modelli, e per vedere dopo se il giudizio era giusto.',
        'È un commento, non un consiglio: non cambia nessun modello e nessuna giocata.'],
      '#titolo-fc-distanza': [
        'A sapere quanto ogni modello ragiona con la sua testa.',
        'Il numero è la distanza media dal mercato, in punti di probabilità. Esempio inventato: il mercato dice 50% e il modello 54%, la distanza è 4. Numero basso: la pensa come il mercato.',
        'Un modello troppo vicino al mercato aggiunge poco; uno troppo lontano deve dimostrare di avere ragione.',
        'Vicino non vuol dire bravo, e lontano non vuol dire furbo. Chi sbaglia meno si vede nel Benchmark.'],
      '#titolo-fc-speciali': [
        'A sapere quanti angoli e quanti gialli ci aspettiamo in ogni partita.',
        'Il numero è il totale delle due squadre. Confronta «Angoli» con «Angoli, solo lega»: la differenza è quello che il modello aggiunge guardando le due squadre invece della media del campionato. Lo stesso per i gialli.',
        'Solo per osservare, finché il confronto con il mercato non regge per più giornate.',
        'È una media, non un pronostico: con 9,5 angoli attesi, 6 o 13 restano possibili.'],
      /* Benchmark › La gara fra modelli */
      '#titolo-g9-serie': [
        'A seguire la gara ufficiale: due sfidanti contro il campione, scommessa per scommessa.',
        'Lo zero è il campione. Una linea sotto lo zero vuol dire che lo sfidante sbaglia meno. La fascia intorno è l’incertezza: finché tocca lo zero, il risultato è «pari».',
        'È il grafico che decide: dopo la MD25 lo sfidante passa solo se tutta la sua fascia sta sotto lo zero.',
        'Qui in basso è meglio, al contrario dell’«Andamento» in «Chi va meglio». E prima del verdetto non si cambia niente, anche se una linea sembra già decisa.'],
      '#titolo-cl-media': [
        'A dire chi va bene in generale, su tutte le scommesse insieme.',
        '«Posizione media» 5 vuol dire che di solito è quinto: più bassa è, meglio è. Le frecce dicono chi è salito o sceso dopo l’ultima giornata.',
        'Per vedere chi è solido dappertutto. Per giocare conta di più la classifica della singola scommessa.',
        'Un modello può essere primo qui senza essere il migliore in nessuna scommessa, e viceversa.'],
      '#titolo-classifica': [
        'A vedere come sarebbero andati i modelli sulle giornate passate.',
        'Ogni riga è una scommessa, dal migliore al peggiore. Sotto il primo c’è il suo errore, sotto gli altri quanto sono distanti. In grigio chi è nettamente dietro. L’ultima colonna è il mercato alla chiusura.',
        'È servito a scegliere gli sfidanti. Ora il giudizio passa alle partite dal vivo.',
        'È il passato rifatto, non previsioni fatte davvero prima: indica dove guardare, non chi ha vinto.'],
      /* Modelli */
      '#titolo-crescita': [
        'A capire di che cosa si nutre ogni modello e chi può ancora migliorare.',
        '«Forza misurata» va da 0 a 100%: dice quanta differenza vera fra le squadre si vede già dai dati di questa stagione. «Margine» è quanto può crescere da qui alla fine.',
        'Per avere pazienza con chi ha bisogno di più partite, e per decidere quali dati raccogliere.',
        'Non è la percentuale di pronostici giusti. Un modello può avere una forza misurata alta e prevedere peggio di un altro.'],
      '#titolo-respinti': [
        'A spiegare perché un modello «respinto» compare ancora nelle classifiche.',
        'Ogni riga dice contro chi ha perso e su che cosa. L’ultima colonna elenca le scommesse dove è ancora in gara come sfidante.',
        'Non buttiamo via un modello per una sola prova: può perdere su chi vince ed essere utile sui gol.',
        '«Respinto» riguarda solo il test su chi vince, fatto sulle giornate passate.'],
      '#titolo-decisioni': [
        'A sapere che cosa decideremo e quando, senza cambiare idea a metà strada.',
        'Ogni riga è una decisione: chi è in gara, in quale giornata si chiude e dove guardare nel frattempo.',
        'Le regole sono scritte prima di vedere i risultati. Alla data indicata si guarda il numero e si applica la regola.',
        'Fino a quella data i numeri sono provvisori, anche quando sembrano chiari.'],
      /* Benchmark › Angoli e gialli */
      '#vivo > h2': [
        'A vedere se su angoli, gialli e chi vince i nostri modelli sanno qualcosa che il mercato non sa.',
        'Ogni riga è una partita con la sua linea, per esempio Over 9,5 angoli. Confronta «Modello» e «Pinnacle»: la differenza è in punti. Esempio inventato: modello 43%, Pinnacle 53%, differenza −10. Nel disegno i tre segni sono modello, riferimento e Pinnacle.',
        'Solo per misurare. Nessuna giocata, finché il confronto non regge per più giornate.',
        'Se la differenza va sempre dalla stessa parte, di solito è il modello a essere tarato male, non il mercato a sbagliare dieci volte.'],
      /* Dati › Le quote nel tempo («Una partita nel tempo» ha il suo aiuto nella pagina) */
      '#titolo-mov-tabella': [
        'A vedere come il mercato ha cambiato idea durante la settimana.',
        'Leggi una riga da sinistra a destra: apertura, metà settimana, laboratorio, prima del via. In ogni casella c’è la probabilità e sotto la quota. «Movimento» è la differenza fra l’ultima e la prima. Se la probabilità sale, la quota scende.',
        'Per capire quando conviene giocare: se un esito tende a salire, la quota migliore era quella presa presto.',
        'Punti e vantaggio sono due cose diverse. Esempio inventato: da 40% a 44% sono 4 punti, ma chi ha preso la quota del 40% ha circa il 10% in più del prezzo giusto (44 diviso 40).'],
      '#titolo-mov-sopra': [
        'A trovare le quote che pagano più del prezzo giusto.',
        '«Giusto» è la quota di Pinnacle senza il suo guadagno. «Contro il giusto» +2% vuol dire che, a lungo andare, 100 € giocati così ne renderebbero 102, se Pinnacle ha ragione.',
        'È il punto di partenza dei conti che cercano il prezzo. Il giudizio arriva dopo, confrontando la quota presa con quella di chiusura (CLV).',
        'Un vantaggio così non dice che la giocata vincerà: dice che il prezzo è buono. E le quote cambiano in fretta: questa è una fotografia.'],
      /* Benchmark › Contro il mercato */
      '#titolo-bmx-mercato': [
        'A rispondere alla domanda più importante: qualcuno dei nostri batte il mercato?',
        'Verde: sbaglia meno di Pinnacle. Rosso: sbaglia di più. Sotto trovi quante partite («10 p» sono 10 partite) e il «caso», cioè quanto può essere fortuna.',
        'Finché nessun modello è nettamente meglio di Pinnacle, il prezzo di Pinnacle resta il nostro riferimento.',
        'Le righe hanno numeri di partite diversi: un verde su 10 partite vale molto meno di un verde su 30.'],
      '#titolo-bmx-misure': [
        'A controllare che il migliore sia davvero il migliore, cambiando metro.',
        'La log-loss è il metro ufficiale. Le altre colonne dicono se anche con Brier e RPS vince lo stesso modello, e come va contro Pinnacle.',
        'Se metri diversi danno lo stesso nome, ci fidiamo di più.',
        'I metri si somigliano: se sono d’accordo è un buon segno, non una prova. Guarda sempre anche il «caso».'],
      '#titolo-bmx-schede': [
        'A vedere quanto è solido ogni modello.',
        'Le barre dicono su quante scommesse il modello fa meglio di BASE, una volta con la log-loss e una con il Brier. Due barre simili: il risultato non dipende dal metro.',
        'Per scartare chi sembra buono con un metro solo.',
        'Le barre contano su quante scommesse vince, non di quanto. Il «di quanto» è l’errore medio, scritto accanto al nome.'],
      '#titolo-superfici': [
        'A scendere nei numeri di ogni confronto, per chi lavora sui dati.',
        'Scegli il riferimento dal menu. Sotto zero il modello fa meglio del riferimento; fra parentesi, quanti errori standard. Il colore compare solo oltre 2.',
        'Per controllare da dove viene un verde o un rosso delle tabelle più in alto.',
        'Con così tante caselle, qualcuna si colora per caso.'],
      /* Dati › La raccolta automatica */
      '#titolo-lavori': [
        'A sapere quali programmi raccolgono i dati, da soli.',
        'Ogni riga è un lavoro: che cosa salva, quando parte, quanto costa in crediti e quando ha salvato l’ultima volta.',
        'Se l’ultima cattura è troppo vecchia rispetto a «Quando», qualcosa si è fermato e va controllato.',
        'Gli orari sono UTC: in Italia un’ora in più d’inverno, due d’estate.'],
      '#titolo-cutoff': [
        'A provare che nessuna previsione ha barato usando notizie arrivate dopo.',
        'Il tempo scorre da sinistra a destra. I dati (risultati, snapshot, quote) sono pallini e rombi; il trattino è il cutoff, l’ultimo momento che la previsione poteva conoscere. Tutto quello che sta alla sua destra, quella previsione non lo sapeva.',
        'È il controllo di onestà: il cutoff deve stare prima dell’inizio della giornata.',
        'I cutoff del backtest sono previsioni rifatte dopo, fingendo di essere in quel momento. Quelli dal vivo sono previsioni vere.'],
    },
    laboratorio: {
      '#tabellone-conti > .fir-tc-testa': [
        'A vedere in un posto solo chi sta guadagnando e chi sta perdendo.',
        'Una riga per conto, una colonna per giornata: verde guadagno, rosso perdita. Nella barra della giornata, il pallino è dove siamo ora e la parte colorata è dove si può ancora finire: si stringe a ogni risultato.',
        'Per seguire la giornata mentre si gioca e confrontare i modi di giocare.',
        'Il saldo di poche giornate è quasi tutto fortuna. Per decidere usiamo il CLV, cioè se prendiamo quote migliori della chiusura.'],
      '#cifra-riepilogo > h3': [
        'A capire quale partita ci ha fatto guadagnare e quale ci è costata.',
        'Una barra per partita: verde quello che ha portato, rosso quello che ha tolto. Le due tinte separano le singole dalle multiple. Il numero è la somma.',
        'Per partire dalle partite più rosse quando analizziamo gli errori.',
        'Una multipla vinta si divide fra le sue partite; una persa pesa solo su quelle che l’hanno bocciata. Per questo la cifra può essere diversa da quella del tabellone dei risultati.'],
      '#sim-tabellone > h3': [
        'A sapere quale risultato ci conviene, e quale ci fa male.',
        'In verticale i gol della squadra di casa, in orizzontale quelli degli ospiti. Ogni casella è il guadagno o la perdita dei conti con quel risultato: vincita meno posta dei ticket che vincono, meno la posta di quelli che perdono. Passa sopra una casella per il dettaglio conto per conto.',
        'Prima della partita, per vedere quanto siamo esposti. Dopo, la casella del tuo risultato dice che cosa ha fatto ai conti.',
        'Le multiple ancora aperte su altre partite qui valgono zero. Il confronto è sempre con la partita non ancora giocata, e le altre prove in corso restano ferme.'],
      '#sim-cosa-blocco > h3': [
        'A sapere per che cosa fare il tifo.',
        'Ogni riga è una giocata ancora aperta, con due probabilità: quella che sta dentro la quota presa e quella di FIR.',
        'Se la probabilità di FIR è più alta di quella della quota, per il modello il prezzo è buono.',
        'Quando FIR è molto più ottimista della quota, di solito è FIR che sbaglia.'],
      '#sim-conti-tabella-titolo': [
        'A vedere come questa partita tocca ogni conto.',
        'La colonna evidenziata è il guadagno o la perdita con il tuo risultato. Le ultime due sono il risultato migliore e quello peggiore per quel conto.',
        'Per trovare chi ha rischiato troppo su una partita sola: basta guardare «Il peggiore».',
        'Due conti possono volere risultati opposti: il totale di tutti nasconde queste differenze.'],
      '#blocco-scenari > h2': [
        'A vedere dove può arrivare ogni conto quando la giornata finisce.',
        'La linea verticale sono i 10.000 € di partenza. Il rombo è dove il conto stava prima della giornata. L’ombra va da «perdo tutti i ticket aperti» a «li vinco tutti»; il cerchio è quello che si aspetta FIR.',
        'Per capire quanto resta in ballo: ombra larga, giornata ancora aperta; niente ombra, giornata finita.',
        'I due estremi quasi non succedono mai. Guarda la zona vicino al cerchio, e ricorda che FIR tende a essere ottimista.'],
      '#confronto > h2': [
        'A confrontare i modi di giocare, non solo i saldi.',
        'Per ogni conto: patrimonio, ticket vinti, persi e aperti, giocate sbagliate e ROI, cioè il guadagno ogni 100 € giocati. La lineetta │ è quante ne doveva sbagliare secondo FIR.',
        'Se le sbagliate superano la lineetta, FIR era troppo sicuro. Tocca una riga per aprire il conto.',
        'Chi gioca multiple perde più ticket ma vince cifre più alte: non confrontare solo i ticket vinti.'],
      '#blocco-netto > h2': [
        'A vedere subito chi è sopra e chi è sotto.',
        'Una barra per conto: quanto ha incassato, meno tutto quello che ha giocato, sui ticket già decisi.',
        'È la risposta veloce a «come stiamo andando?».',
        'Dice com’è andata, non perché: un conto può essere in verde per un solo ticket fortunato.'],
      '#nel-tempo > h2': [
        'A tenere la storia di tutte le giornate.',
        'Una riga per giornata, la più recente in alto. «Gambe sbagliate / attese» confronta gli errori veri con quelli previsti da FIR. L’ultima colonna è la partita più costosa.',
        'Per cercare errori che si ripetono, giornata dopo giornata.',
        'Una giornata buona o cattiva da sola non dice niente. Decideremo sul CLV alla MD23.'],
      '#blocco-andamento > h3': [
        'A vedere il cammino di ogni conto, non solo dove è arrivato.',
        'Ogni linea è un conto, ogni punto il suo patrimonio a fine giornata. Tutti partono da 10.000 €.',
        'Per riconoscere chi cresce piano e chi va su e giù: a parità di arrivo, il primo rischia meno.',
        'I conti non sono partiti tutti insieme: chi ha giocato una giornata sola non si confronta con chi ne ha giocate tre.'],
      '#un-conto > h2': [
        'A guardare un conto da vicino.',
        'Scegli la giornata e il conto. La prima tabella dice come va per tipo di giocata, la seconda partita per partita. «Rendimento» è quanto avrebbe reso 1 € su ogni giocata di quel tipo.',
        'Per trovare che cosa un conto sa fare bene e che cosa dovrebbe smettere di giocare.',
        'Guarda sempre vinte e perse accanto al rendimento: +100% su due giocate non è una prova.'],
      '#partite > h2': [
        'A vedere chi ha giocato che cosa, su ogni partita.',
        'Righe le partite, colonne i conti. Verde vinta, rosso barrato persa, grigio in attesa. «×3» è la stessa giocata in 3 ticket.',
        'Per accorgerci quando molti conti puntano sulla stessa cosa: se va male, perdono tutti insieme.',
        'Una giocata verde dentro una multipla non vuol dire ticket vinto: devono essere verdi tutte.'],
      '#superfici > h2': [
        'A scoprire su quali scommesse guadagniamo e su quali no.',
        'In alto la precisione accanto a quella attesa da FIR, al centro vinte e perse, in basso quanto rende 1 € a giocata. Verde rende, rosso perde.',
        'Per decidere, con abbastanza giocate, quali tipi di scommessa tenere.',
        'Precisione alta e casella rossa possono stare insieme: si indovina spesso, ma a quote troppo basse.'],
      '#giocate > h2': [
        'A ritrovare ogni singola giocata fatta.',
        'Ogni riquadro è un ticket, ogni pallina una giocata. Bordo verde vinto, rosso perso, grigio aperto. Tocca per aprirlo.',
        'Per rivedere un ticket preciso: perché è stato scelto e quale giocata l’ha fatto perdere.',
        'Una multipla persa con una sola pallina rossa non è «quasi vinta»: più partite si mettono insieme, più succede.'],
      '#tu-contro-i-modelli > h2': [
        'A misurare le tue intuizioni contro i modelli e il mercato.',
        'Metti il risultato esatto prima del via. Nella tabella, ogni casella è scelte giuste su scelte decise: 6/10 vuol dire 6 giuste su 10.',
        'Per vedere, con molte partite, se dove ti senti sicuro ci prendi davvero di più.',
        'Si contano solo le partite con un tuo pronostico, così il confronto è alla pari. Con poche partite vince spesso il caso.'],
      '#sovra-verifica-titolo': [
        'A trovare le squadre che raccolgono più, o meno, di quello che producono.',
        'Rosso: segna o si salva più di quanto dicono le occasioni. Verde: meno. Nella tabella confronta i punti fatti con quelli attesi.',
        'Per controllare la tua idea: chi è «sopra» prima o poi cala. Se è vera, le squadre rosse fanno meno punti degli attesi.',
        'Non dice quando calerà. Per ora si guarda e basta: non entra in nessun modello.'],
    },
    saggio: {
      '#sg-partite': [
        'A confrontare come giocano la stessa partita quattro teste diverse.',
        'Ogni riga è una partita, con le giocate di ognuno e la posta. Aprila per leggere il perché e vedere come finirebbe con ogni risultato.',
        'Per capire quale modo di ragionare regge nel tempo, non chi ha avuto ragione una volta.',
        'Il Furbo e Geppetto giocano davvero dalla MD17: prima è «in ombra», cioè quello che avrebbero giocato.'],
      '#sg-va > summary': [
        'A vedere se il Saggio fa meglio degli altri conti, ad armi pari.',
        'La colonna «Netto» conta solo le partite giocate anche dal Saggio. «V · P · A» sono ticket vinti, persi e aperti.',
        'Per il confronto onesto usiamo «Netto». L’ultima colonna è la giornata intera e serve solo come contorno.',
        'Il Saggio cerca di perdere di rado, non di vincere tanto: in una giornata fortunata è normale che sia superato.'],
      '#sg-tab > summary': [
        'A vedere chi è il più bravo su ogni tipo di scommessa.',
        'Ogni casella è il guadagno ogni 100 € giocati, con sotto il posto e quante giocate. Il bordo segna il migliore della colonna.',
        'Per capire da chi imparare su ogni scommessa.',
        '«In ombra» non sono giocate vere: è la regola provata sul passato. E un primo posto con 2 giocate non vale niente.'],
      '#sg-mx > summary': [
        'A controllare se il Saggio distribuisce i soldi meglio degli altri.',
        '«Rosso» è la probabilità di finire la partita in perdita: più è bassa, meglio è. «Atteso su 100» è quanto dovrebbe rendere in media ogni 100 €, «Fatto su 100» quanto ha reso davvero.',
        'Giudichiamo prima rosso e atteso, che dicono se la scelta era buona; poi il fatto, che dipende anche dalla fortuna.',
        'Un atteso appena sotto zero è normale: è il guadagno che il bookmaker mette nella quota.'],
      '#sg-prezzo > summary': [
        'A provare la strada più semplice: giocare solo quando il prezzo è buono.',
        'Ogni riga è una giocata, con la quota presa e quanto stava sopra il prezzo giusto di Pinnacle. +2% vuol dire pagata il 2% più del giusto.',
        'Dopo 50 giocate guarderemo il CLV: se è positivo, la regola funziona anche quando il saldo è rosso.',
        'Gioca poco e spesso quote alte, quindi perde spesso. Poche giocate rosse non dicono che la regola è sbagliata.'],
      '#sg-ieri > summary': [
        'A vedere come sarebbero andati altri modi di ragionare del Saggio.',
        'Ogni riga è una variante partita da 10.000 €. «Resa» è il guadagno ogni 100 € giocati. «CLV medio» positivo vuol dire quote migliori della chiusura.',
        'Per avere idee di miglioramento da provare in avanti, su partite nuove.',
        'Scegliere la variante migliore sul passato è facile e inganna: qualcuna va bene per caso.'],
      '#sg-stolto > summary': [
        'A vedere quale dei segnali dello Stolto vale qualcosa.',
        'Ogni riga è un segnale giocato da solo. Guarda insieme «Resa» (ogni 100 € giocati), «CLV medio» e «Giornate in verde».',
        'Un segnale ci interessa quando ha resa e CLV positivi insieme.',
        'Resa positiva con CLV negativo di solito è fortuna: ha preso prezzi cattivi ed è andata bene lo stesso.'],
      '#sg-furbo > summary': [
        'A vedere se mescolare le giocate di tutti conviene.',
        '«Netto su 100» è quello che è successo, «Atteso su 100» quello che la scelta valeva, «Rosso medio» quanto spesso si perde.',
        'Guardiamo atteso e rosso: il Furbo deve rendere almeno come gli altri perdendo più di rado.',
        'È in ombra, sul passato: non è denaro giocato. Dalla MD17 si vede dal vivo.'],
      '#sg-geppetto > summary': [
        'Ad avere un termine di paragone semplice: uno che segue il mercato e gli amici.',
        'Prima il risultato di Geppetto e i motivi per cui gioca. Più sotto, ogni conto contro il suo Geppetto, cioè lo stesso ticket ma con il favorito del mercato.',
        'Se un conto non batte il suo Geppetto, le sue scelte coraggiose non stanno aggiungendo niente.',
        'Lo scarto cresce o crolla con poche giocate diverse: guarda anche in quante giornate il conto ha vinto.'],
    },
    raccolta: {
      '.rd-guida': [
        'A sapere quali dati abbiamo, chi li usa e che cosa manca.',
        'Il simbolo accanto a ogni dato dice lo stato: usato dai modelli, usato solo per altro, raccolto e fermo, non lo abbiamo. In alto puoi filtrare per stato; le quattro viste mostrano gli stessi dati girati in modi diversi.',
        'Per decidere il prossimo passo: usare un dato già raccolto costa meno che cercarne uno nuovo.',
        '«Raccolto e fermo» non è un errore: spesso aspetta il modello che lo userà. Lo trovi in «Punto di arrivo».'],
    },
    analisi: {
      '#an-h-bravi': [
        'A separare le giocate fatte bene da quelle solo fortunate.',
        'Quattro caselle: prezzo buono o cattivo, vinta o persa. Esempio inventato: una giocata a 2,10 con probabilità giusta del 50% è a un prezzo buono, anche se poi perde.',
        'Guardiamo la colonna del prezzo buono: è quella che, col tempo, porta guadagno. Le vinte a prezzo cattivo non si ripetono.',
        'Il prezzo giusto è una stima fatta alla chiusura. Sulla singola giocata può sbagliare, su tante molto meno.'],
      '#an-h-prezzi': [
        'A dare un voto al metodo che non dipende dalla fortuna.',
        'La barra dice quante scelte su cento erano a un prezzo migliore della chiusura. La riga nera è il confronto: quante sarebbero state scegliendo a caso fra le stesse quote.',
        'Un conto ci interessa quando la sua barra resta oltre la riga nera per molte giornate. È il criterio per un eventuale portafoglio vero.',
        'Una barra sotto la metà è normale, perché ogni quota ha dentro il margine del bookmaker. Conta il confronto con il caso, e servono molte scelte.'],
      '#an-h-verso': [
        'A vedere se il mercato, dopo le nostre previsioni, ci ha seguito.',
        'Tre gruppi: viene verso di noi, resta fermo, si allontana. In ogni riga: quanto dava il mercato prima, quanto alla chiusura, quanto davamo noi.',
        'Se il mercato venisse spesso verso di noi, vorrebbe dire che vediamo le cose prima. Allora converrebbe giocare presto.',
        'Una giornata sola dice poco: guarda la fila di colonne, dalla prima giornata a oggi.'],
      '#an-h-se': [
        'A capire quanto il risultato della giornata dipendeva da poche partite.',
        'Scegli una partita: accanto trovi il risultato migliore e il peggiore per noi, e quali giocate entravano o saltavano. Tocca una casella per provare un altro punteggio. Verde: la giornata chiude in guadagno. Rosso: in perdita. Il numero piccolo dice quanto cambia rispetto a com’è andata.',
        'Per vedere se stiamo mettendo troppo peso su una sola partita, soprattutto con le multiple.',
        'Le sorprese migliori e peggiori sono casi estremi, non previsioni. Per sapere che cosa era normale, guarda quante volte su cento si perdeva.'],
    },
  };

  const pagina = /raccolta-dati/.test(location.pathname) ? 'raccolta' : /analisi/.test(location.pathname) ? 'analisi' : (location.pathname.match(/\/(modelli|laboratorio|saggio)\//) || [])[1];
  for (const [punto, testi] of Object.entries(TESTI[pagina] || {})) {
    const dove = document.querySelector(punto);
    if (!dove) { console.warn('fir-aiuti: punto non trovato', punto); continue; }
    const d = document.createElement('details');
    d.className = 'fir-aiuto';
    const s = document.createElement('summary');
    s.textContent = 'Come si legge';
    const nome = (dove.querySelector('h2') || dove).textContent.trim();
    if (pagina !== 'raccolta') s.setAttribute('aria-label', 'Come si legge: ' + nome);
    const dl = document.createElement('dl');
    VOCI.forEach((v, i) => {
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = v; dd.textContent = testi[i];
      dl.append(dt, dd);
    });
    d.append(s, dl);
    dove.after(d);
  }
})();

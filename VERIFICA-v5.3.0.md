# Verifica AttiviTaxi 5.3.0

Controlli eseguiti sul pacchetto:

- sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js`;
- identificatori HTML univoci e assenza del box Eccezioni nelle Impostazioni;
- presenza dei contatori Ferie/Permessi e della versione applicativo;
- limite ferie aggiuntive a 30 giorni unici, con esclusione di permessi e Ferie Comunali;
- modifica diretta nel calendario di turno, Riposo Comunale e Ferie Comunale;
- sostituzione in blocco delle Ferie Comunali e ripristino tramite eliminazione della modifica;
- evidenza fuxia degli elementi modificati e rimozione di Eccezione dalla legenda;
- assegnazione di Riposo Aggiuntivo ai giorni passati privi di incasso e di altra assenza;
- profilo demo senza incassi né rifornimenti di sabato e domenica;
- export del registro basato su tabella HTML, senza immagine di fondo né annotazioni per metodo;
- visualizzazione di Riposo Comunale, Riposo Aggiuntivo, Ferie Comunale, Ferie comunale sostitutiva, Ferie e Permesso nell'export;
- coerenza della cache PWA, del pacchetto GitHub Pages e del file standalone.

Le regole automatiche continuano a seguire la D.D. Roma Capitale QG/2926/2025 per l'intervallo coperto dai dati ufficiali incorporati.

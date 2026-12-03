# Verifica AttiviTaxi 5.4.0

Controlli eseguiti sul pacchetto:

- sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js`;
- identificatori HTML univoci;
- assenza della dicitura “Ferie Comunale spostata” nell’applicazione;
- nessun bordo di eccezione per lo spostamento delle Ferie Comunali;
- turno non visualizzato nei giorni con ferie, permessi o riposi di qualsiasi tipo;
- profilo demo privo di incassi durante ferie personali, permessi e Ferie Comunali;
- layout Impostazioni compatto a tre, due o una colonna in base alla larghezza;
- coerenza della cache PWA, del pacchetto GitHub Pages e del file standalone.

Le regole automatiche continuano a seguire la D.D. Roma Capitale QG/2926/2025 per l'intervallo coperto dai dati ufficiali incorporati.

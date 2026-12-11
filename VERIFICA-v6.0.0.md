# Verifica AttiviTaxi 6.0.0

## Controlli statici
- Sintassi JavaScript di app.js, shift-data.js e test-data.js validata.
- Identificatori HTML univoci e selettori JavaScript verificati.
- Cache PWA aggiornata a `attivitaxi-v6.0.0`.
- Archivio ZIP verificato senza errori.

## Test browser
Eseguiti con Chromium in viewport desktop 1440×1000 e iPhone 390×844:
- nessun errore console o runtime;
- tre controlli Home visibili sulla stessa riga e dentro il viewport iPhone;
- campi rimossi assenti;
- regime ordinario con soli due campi base nelle Impostazioni e solo banner nel Consuntivo;
- ruolo titolare: compenso seconda guida incluso; ruolo seconda guida: compenso escluso;
- default di 4 ore nel periodo configurato e blocco del superamento;
- chiusura turno e stato verde scuro;
- blocco incasso durante Riposo Comunale;
- quattro classificazioni della giornata senza attività;
- sei gruppi di controlli nella chiusura mese;
- chiusura, blocco modifica e riapertura del mese.

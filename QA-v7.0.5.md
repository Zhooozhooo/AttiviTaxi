# QA — AttiviTaxi 7.0.5

## Controlli statici completati
- Sintassi di `app.js`, `shift-data.js`, `test-data.js`, `sw.js` e JS incorporato nello standalone validata con `node --check`.
- Parità di HTML, CSS e script applicativo tra PWA e standalone verificata.
- Rimossi KPI e badge riassuntivi in tutte le viste; gli importi e i movimenti restano nel calendario e nell'elenco.
- Evidenza di coerenza: il selettore CSS dei pulsanti conserva il font responsivo originale.
- Preservata la chiave locale degli account per continuità con la 7.0.4; nuove credenziali generano hash e codice di recupero con Web Crypto.
- Nessuna chiamata a GitHub, nessuna invocazione di API di invio email; conferma delegata a un'unica bozza `mailto:`.

## Test manuali ancora necessari
- Registrazione completa e apertura della bozza di conferma nel programma di posta su dispositivi reali.
- Recupero nome utente, recupero password tramite codice e cambio password, incluso refresh del browser e profili legacy.
- Visualizzazione calendario con anomalie di coerenza, soprattutto su Safari/iPhone.
- Regressione funzionale del profilo demo, turni, spese, incassi e lavoro offline.

## Limitazione di invio email
Questa è una PWA statica e offline: senza servizio email e relativa configurazione, non può spedire automaticamente un'email di conferma. Il pulsante prepara una sola bozza nel client di posta; l'invio va eseguito dall'utente. Non c'è link di verifica.

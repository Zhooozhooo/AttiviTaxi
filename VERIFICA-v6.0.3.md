# Verifica AttiviTaxi 6.0.3

## Controlli eseguiti

- Sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js` validata con Node.js.
- Struttura HTML analizzata: identificatori univoci, senza duplicati.
- Verificata l’assenza della stringa **Non lavorato** nell’interfaccia e nel registro corrispettivi.
- Verificato il rendering contemporaneo del turno ufficiale e di **Turno previsto senza incassi**.
- Verificata l’assenza del box rosa “Classifica la giornata” nell’editor.
- Verificato il calcolo automatico e live dei target di coerenza per il mese visualizzato.
- Verificato che i mesi chiusi non ricevano evidenziazioni gialle modificabili.
- Verificato il focus più intenso dopo il clic su uno specifico alert.
- Cache PWA aggiornata a `attivitaxi-v6.0.3`.

## Controllo consigliato dopo la pubblicazione

Aprire dicembre 2026 con l’utente demo: dal 7 al 10 devono essere visibili sia **T2 · Mattina 2** sia **Turno previsto senza incassi**. Aggiungere un incasso o classificare una giornata e verificare che il giallo scompaia immediatamente.

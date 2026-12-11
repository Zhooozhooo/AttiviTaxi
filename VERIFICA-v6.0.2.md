# Verifica AttiviTaxi 6.0.2

## Controlli eseguiti

- Sintassi di `app.js`, `shift-data.js` e `test-data.js` validata con Node.js.
- Struttura HTML analizzata: 160 identificatori univoci, senza duplicati.
- Verificata l’assenza di classi a tonalità alternate per i mesi chiusi.
- Verificata la griglia del calendario a sette colonne fluide, senza larghezza minima o overflow orizzontale.
- Verificato il rendering di **Non lavorato** e il collegamento all’editor con le quattro classificazioni previste.
- Verificata l’assenza dell’alert “Spese durante ferie o riposi”.
- Verificato il collegamento alert → vista Mese e il focus giallo su tutti i target.
- Verificata la modifica diretta degli importi evidenziati.
- Verificata l’assenza dei box esplicativi nella scheda turno.
- Cache PWA aggiornata a `attivitaxi-v6.0.2`.

## Controllo consigliato dopo la pubblicazione

Su iPhone reale, aprire un mese con molti dettagli e verificare la leggibilità delle sette colonne sia in Safari sia nella PWA installata.

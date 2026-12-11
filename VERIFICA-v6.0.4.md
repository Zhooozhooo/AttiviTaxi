# Verifica AttiviTaxi 6.0.4

## Controlli eseguiti

- Sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js` validata con Node.js.
- Struttura di `index.html` analizzata: 166 identificatori, senza duplicati.
- Riferimenti locali del pacchetto verificati: nessun asset mancante.
- Bilanciamento CSS verificato: 953 blocchi aperti e chiusi.
- Manifest JSON validato.
- Standalone generato con asset, PDF, CSS e script incorporati; nessun riferimento locale esterno residuo.
- Tutti e quattro gli script incorporati nello standalone validati con Node.js.

## Prove del parser vocale

Superati i casi:

- `Incasso di 35,50 euro con Uber` → 35,50 €.
- `Incasso di trentacinque euro con Uber` → 35,00 €.
- `Spesa di quarantotto euro e cinquanta centesimi di benzina` → 48,50 €, Carburante.
- `Spesa di duecentocinquanta euro per manutenzione` → 250,00 €, Manutenzione.
- Date relative (`ieri`) ed esplicite (`18 dicembre 2026`).
- Metodi Free Now, carta e contanti.
- Stato spesa pianificata, turno Mattina 2 e nota esplicita.

## Sicurezza del flusso

- La dettatura compila soltanto il modulo aperto e non richiama il salvataggio automatico.
- Il salvataggio richiede sempre il pulsante **Salva** e continua a usare i controlli di coerenza esistenti.
- In assenza della Web Speech API viene mostrato il campo testuale per la dettatura della tastiera.
- I target gialli vengono restituiti solo quando è presente un alert selezionato nel Consuntivo.
- La navigazione fuori dal calendario azzera il focus dell’alert.

## Cache PWA

Cache aggiornata a `attivitaxi-v6.0.4`.

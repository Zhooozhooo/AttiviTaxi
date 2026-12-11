# Verifica AttiviTaxi 6.0.5

## Controlli eseguiti

- Sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js`.
- Identificatori HTML e riferimenti locali del pacchetto.
- Manifest, cache PWA, file dello standalone e script incorporati.
- Regole di visualizzazione Giorno/Mese per **Turno previsto senza incassi**.
- Precompilazione orari per T2 feriale, T2 fine settimana, T2 in riduzione, T6 del venerdì e T7.

## Prove del parser vocale

Casi inclusi:

- `Incasso di 35 euro con Uber oggi` → 35,00 €.
- `Incasso di 35€ con Uber oggi` → 35,00 €.
- `Incasso di €35 con Uber oggi` → 35,00 €.
- `Incasso 35 con Uber oggi` → 35,00 €.
- `Spesa 48 di carburante pagata con carta` → 48,00 €.
- `Spesa di 48,50 di carburante` → 48,50 €.
- `Spesa di 1.234,56 euro` → 1.234,56 €.
- `Spesa quarantotto euro di carburante` → 48,00 €.
- `Incasso di 35 euro e 50 centesimi` → 35,50 €.
- Una data isolata come `10/12/2026` non viene interpretata come importo.

## Cache PWA

Cache aggiornata a `attivitaxi-v6.0.5`.

# AttiviTaxi 6.0.1

Versione correttiva costruita sulla 6.0.0.

## Home

- La barra **Periodo / Giorno / Mostra** usa un layout fluido senza sovrapposizioni: i tre gruppi restano sulla stessa riga e si restringono anche sui dispositivi più piccoli.
- Le giornate con un turno ufficiale restano indicate come **Turno non specificato**, **Turno aperto** o **Turno chiuso**, anche se non hanno incassi.
- Nella vista Mese, tutte le giornate di un mese chiuso hanno sfondi grigi alternati e contenuti leggibili.
- Nella vista Anno, ogni mese chiuso ha un box grigio con indicatore **Chiuso**.
- Rimosse tutte le bordature, gli outline e le barre laterali dalle giornate del calendario.

## Turni, ferie e riposi

- Riverificata l'intera matrice delle 53 settimane rispetto al PDF ufficiale D.D. QG/2926/2025.
- Confermato per la licenza demo 4578 il turno T2 dal 7 al 10 dicembre 2026, senza Riposo Comunale o Ferie Comunali.
- Confermato per la licenza 8076 il Riposo Comunale il 19 e 20 dicembre 2026, non il 5 e 6 dicembre.
- La scheda turno non mostra più **Elimina**.
- Gli unici stati del turno sono **Non specificato**, **Aperto** e **Chiuso**; non viene più mostrato come elemento modificato.
- **Chiudi turno / Riapri turno** è in basso a sinistra, accanto ad **Annulla** e **Salva**.

## Controlli di coerenza

- All'apertura del Consuntivo viene selezionato il mese non chiuso più vecchio.
- Dopo una chiusura viene selezionato automaticamente il successivo mese aperto più vecchio.
- Il mese attuale e i mesi futuri non possono essere chiusi.
- Gli alert con anomalie sono cliccabili e portano direttamente alla correzione nella stessa applicazione, senza aprire nuove schede.

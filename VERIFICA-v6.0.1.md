# Verifica AttiviTaxi 6.0.1

## Controlli eseguiti

- Sintassi di `app.js`, `shift-data.js` e `test-data.js` validata con Node.js.
- Struttura HTML analizzata: 160 identificatori univoci, senza duplicati.
- Tutte le **53 tabelle settimanali** del PDF ufficiale D.D. QG/2926/2025 confrontate programmaticamente con la matrice `ROTATION`: nessuna differenza.
- Verificati i regimi di Riposo Comunale al 33% e al 25%, compresa la regola domenica/lunedì per T6-T7.
- Verificati i periodi di Ferie Comunali di agosto 2026 e dicembre 2026/gennaio 2027.
- Profilo demo licenza 4578: 7-10 dicembre 2026 = T2 Mattina 2, senza ferie o riposi e senza trasformazione automatica in “Nessuna attività”.
- Licenza 8076: nessun riposo il 5-6 dicembre; Riposo Comunale il 19-20 dicembre 2026.
- Verificati i blocchi di chiusura per mese attuale e futuro, la selezione del mese aperto più vecchio e i collegamenti dagli alert alla correzione.
- Verificata l'assenza del comando Elimina nella scheda turno e la gestione dei soli stati Non specificato / Aperto / Chiuso.
- Render statici a 320 px e 390 px controllati per la barra Home, le quattro tonalità grigie delle giornate chiuse e il box annuale chiuso.
- Cache PWA aggiornata a `attivitaxi-v6.0.1`.

## Limitazione della verifica

Nel contenitore non era disponibile un browser Chromium/WebKit. Il controllo visuale è stato quindi eseguito con rendering statico a larghezze mobili, affiancato dai test strutturali e funzionali sopra elencati. È consigliato un ultimo controllo sul dispositivo iPhone reale dopo la pubblicazione.

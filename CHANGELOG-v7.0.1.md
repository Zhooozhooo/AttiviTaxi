# AttiviTaxi 7.0.1 — Interfaccia Home e Scheda turno

- Rimossa la data ripetuta sotto il selettore Giorno/Mese/Anno.
- In modalità Giorno la data visibile nel selettore usa sempre `GG/MM/AAAA` (ad esempio `28/01/2026`), con input data nativo preservato per la scelta della data.
- Eliminato il pulsante «Ripristina orari proposti» e il relativo listener; rimangono la compilazione iniziale e l'aggiornamento automatico al cambio turno finché l'utente non personalizza gli orari.
- Sincronizzazione dell'etichetta giorno anche quando la data cambia dall'input nativo; invariati i selettori Mese/Anno.
- Cache offline portata a `attivitaxi-v7.0.1`.

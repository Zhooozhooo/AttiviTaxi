# Verifica AttiviTaxi 7.0.2 — 15 dicembre 2026

- Validazione sintattica JavaScript di `app.js`, `shift-data.js`, `test-data.js`, `sw.js` e script app integrato nello standalone.
- Test deterministico del seed: nessun incasso o scheda turno durante i fine settimana, riposi comunali, ferie comunali, ferie personali e permessi; riposi aggiuntivi non duplicati sui riposi/ferie preesistenti.
- Due nuove settimane di ferie solo nei giorni lavorativi senza riposi o ferie comunali (11–15 maggio; 2–6 novembre): 20 giorni di ferie personali complessivi su 30 disponibili.
- 9 tipologie di incasso presenti e assegnate per singolo movimento; tutti i giorni con più di un incasso hanno almeno due metodi distinti.
- Confermata la rimozione di controllo e listener «Carica dati dimostrativi» da versione multi-file e standalone; mantenuto il ripristino demo con conferma.
- Codice app, seed e regole ufficiali nello standalone identici ai rispettivi file sorgente.
- Le modifiche al profilo demo già esistente NON sono effettuate in modo automatico: usare «Ripristina dati demo» per ricaricare il nuovo seed.
- Controlli statici e integrità ZIP superati; verifica visiva/manuale su browser, Safari/iOS e persistenza tra aggiornamenti non eseguite.

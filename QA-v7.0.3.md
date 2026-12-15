# Controlli AttiviTaxi 7.0.3

- Sintassi JavaScript verificata per app.js, test-data.js, shift-data.js e sw.js con `node --check`.
- 213 giornate lavorate nel seed: 213 rifornimenti Carburante (uno a giornata), tutti tra 20 € e 35 €; nessuno in giornate non lavorate.
- 1.811 incassi, con importo individuale tra 20 € e 50 € e ricavo giornaliero tra 250 € e 300 €; più metodi per giornata.
- 63 spese non-Carburante conservate identiche alla release 7.0.2; turni, riposi e ferie mantenuti.
- Test di coerenza statici: mese chiuso, turno chiuso, ferie e riposo controllati nel suggerimento e nel salvataggio incasso.
- Le sei categorie annuali richieste sono presenti; non compaiono «giornate non classificate» e «modifiche» nelle card Anno.
- Standalone ricostruito usando i medesimi app.js, test-data.js e styles.css della PWA; PDF e icone inclusi.

**Limitazione:** non eseguito test visuale su browser/iPhone reale in questo ambiente (motori browser non installati). Verificare sul dispositivo in particolare la tipografia delle tre viste e i picker nativi.

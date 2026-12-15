# Verifica AttiviTaxi 7.0.0 — 15 dicembre 2026

## Verifiche automatizzate eseguite
- `node --check` dei file JS; generazione dataset 7.0.0 e test di invarianti.
- 14 assert di test in Node.js, inclusi riposi 8076, T2 7–10 dicembre, T6 venerdì, orari T5, bypass e limite seconda guida.
- Parsing della struttura HTML, cinque KPI, quattro campi bypass, controllo ZIP.

## Verifiche che restano aperte
- AT7-01–AT7-16: tutti gli scenari di integrazione browser DOM, salvataggio login/logout, UI tastiera/schermo e interazione calendario richiedono esecuzione in browser. La logica non è prova di correttezza del DOM.
- Safari iPhone 320/360/390px, PWA offline e aggiornamento cache reali: NON eseguiti.
- Backup anonimo reale 6.0.5 → 7.0.0: non fornito, non testato end-to-end.
- Chiusura storica nel demo simulata con invarianti: non equivale a operazioni manuali di chiusura effettuate via UI.
- Repository/tag Git 6.0.5 non verificati: richiesta remota Git bloccata; sorgenti usati sono i file della cartella originale utente.

## Esito
Pacchetto tecnico candidato 7.0.0, da collaudare prima di distribuire ad utenti reali. Non attestato come rilascio di produzione.

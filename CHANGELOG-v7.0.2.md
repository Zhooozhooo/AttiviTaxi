# AttiviTaxi 7.0.2 — Aggiornamento simulazione utente demo

- Eliminato il pulsante generico «Carica dati dimostrativi» da Impostazioni e relativo codice JavaScript (versione PWA e standalone).
- Mantenuto «Ripristina dati demo» soltanto nell’account demo, con conferma esplicita e senza sovrascrivere automaticamente dati precedenti.
- Inseriti riposi aggiuntivi per i sabati e le domeniche da gennaio a dicembre 2026, eccetto le giornate già coperte da Riposo Comunale o ferie personali/comunali.
- Inserite altre due settimane di ferie personali: 11–15 maggio e 2–6 novembre 2026. Totale ferie personali: 20 giorni su 30 disponibili (esclusi permessi).
- Eliminati incassi e schede turno in tutte le giornate di riposo di fine settimana, riposo comunale e ferie/permessi personali e comunali.
- Riassegnati i metodi a ogni singolo incasso con distribuzione pseudocasuale deterministica su tutti i metodi configurati, incluso Uber, FreeNow, ITTaxi, WeTaxi, ChiamaTaxi, AppTaxi e Altro.
- Aggiornati versione applicativo, seed demo, cache offline, standalone, documentazione e checksum.
- Il profilo demo già salvato resta immutato finché non viene eseguito «Ripristina dati demo»; gli altri profili non sono modificati.

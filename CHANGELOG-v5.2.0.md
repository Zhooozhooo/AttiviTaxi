# AttiviTaxi 5.2.0

## Correzioni di coerenza

- Il profilo di test aggiorna automaticamente le basi demo precedenti senza richiedere un'importazione manuale.
- Nome, cognome, codice fiscale, Partita IVA, indirizzo, licenza e radiotaxi del profilo Luca Bianchi sono verificati e ripristinati se mancanti.
- Il dataset demo usa ora i turni ufficiali della licenza 4578 e non registra incassi o carburante nei riposi settimanali obbligatori.
- Riposi settimanali, riduzioni obbligatorie, ferie personali ed eccezioni sono evidenziati con colori, indicatori e classi distinte nel calendario mensile.
- La panoramica annuale mantiene la grafica per mese e aggiunge i conteggi di riposi, riduzioni, ferie ed eccezioni.
- La navigazione Home consente di raggiungere mesi e anni futuri per consultare le spese pianificate.
- Il Consuntivo usa le etichette coerenti `Ricavi totali`, `Altri ricavi`, `Fee piattaforme` e `Seconda guida`.

## Compatibilità

I backup precedenti restano importabili. Le modifiche aggiunte manualmente al profilo test sono conservate durante la migrazione; i soli record di base `demo4578-*` vengono riallineati al dataset corretto.

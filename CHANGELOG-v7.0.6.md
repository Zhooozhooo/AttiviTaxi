# AttiviTaxi 7.0.6

- Eliminata completamente la conferma via email della registrazione.
- Rimossi il pulsante «Prepara email di conferma», l'apertura del client di posta tramite `mailto:` e i relativi messaggi di interfaccia.
- Il profilo viene creato e aperto subito, senza verifica o conferma email.
- Rimane la visualizzazione una sola volta del codice di recupero password, utile per il ripristino offline.
- Versione PWA, standalone e cache offline aggiornate; conservate le funzionalità della 7.0.5.

## Correzione indicatori Home (ripristino 7.0.6)
- Ripristinati i cinque KPI originali nella Home, visibili nelle viste Giorno, Mese e Anno: Giorni lavorati, Ore lavorate, Incassi, Spese pagate, Saldo.
- Ripreso il calcolo originale della 7.0.4: turni chiusi con orari validi per giorni e ore; incassi lordi, spese pagate e saldo al netto delle commissioni.
- Il badge aggregato «N voci · X € netto» nell'agenda non è stato reintrodotto.
- Aggiornato l'identificatore cache per aggiornare la PWA installata, senza alterare versione dati, login, backup o altre funzionalità.

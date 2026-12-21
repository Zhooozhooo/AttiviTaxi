# AttiviTaxi 8.0.0

Prima di aggiornare, esportare il backup JSON. Consultare CHANGELOG-v8.0.0.md e QA-v8.0.0.md.

# AttiviTaxi 7.0.6

PWA statica e offline-first per la gestione locale di un’attività taxi, aggiornata dal rilascio precedente.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi, controlli di coerenza e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 7.0.4

- Seconda guida: layout reattivo dei campi del limite attività giornaliera; selettori e date rimangono all’interno della scheda.
- Registro corrispettivi: nella finestra di esportazione è presente **Chiudi**, nascosto nel PDF stampato.
- Promemoria: **Visualizza** apre direttamente la specifica spesa pianificata (anche tramite notifica di sistema, quando supportata).

## Novità 7.0.3

- Demo: su ogni giornata lavorata una spesa Carburante tra 20 e 35 €, senza cambiare le altre categorie di spesa, e incassi da 20 a 50 € ciascuno con totale giornaliero da 250 a 300 €.
- Coerenza incasso: ora segnala e blocca anche i mesi chiusi e i turni chiusi.
- Selettore centrale con dimensione del font stabile nelle viste Giorno, Mese e Anno.
- Vista Anno: per mese soltanto conteggi delle giornate lavorate, riposi aggiuntivi/comunali, ferie aggiuntive/comunali e malattia.
- Profili già creati non modificati automaticamente; per aggiornare un profilo demo, usare «Ripristina dati demo».

## Novità 7.0.2

- Rimossa la voce «Carica dati dimostrativi»; rimane «Ripristina dati demo» solo per l’utente di test.
- Dataset demo: riposo nei fine settimana (senza duplicare riposi o ferie comunali), altre due settimane di ferie personali (11–15 maggio e 2–6 novembre 2026), nessun incasso o scheda turno nelle giornate di assenza.
- Metodi degli incassi distribuiti per singolo movimento con seed pseudocasuale riproducibile: Carta, Contanti, Uber, FreeNow, ITTaxi, WeTaxi, ChiamaTaxi, AppTaxi e Altro; più tipologie nei giorni con più incassi.
- Per vedere la nuova simulazione in un profilo demo già esistente, usare «Ripristina dati demo», che sovrascrive soltanto i dati demo dopo conferma.

## Novità 7.0.1

- La data nella modalità **Giorno** del selettore Home è visualizzata come **GG/MM/AAAA** (es. `28/01/2026`), indipendentemente dal formato nativo del browser. Il calendario nativo resta disponibile.
- Rimossa la data duplicata sotto il selettore Giorno/Mese/Anno.
- Rimosso il pulsante «Ripristina orari proposti» dalla Scheda turno. La proposta automatica all'apertura e al cambio turno rimane attiva finché gli orari non sono stati modificati manualmente.

## Novità 7.0.0

- Configurazione persistente degli orari di bypass Mattina e Pomeriggio.
- Scheda turno con orari proposti, salvataggio e chiusura coerenti.
- Navigazione Home con data di riferimento unica e cinque indicatori economici/operativi.
- Demo licenza 4578 simulata fino al 12 dicembre 2026, con turni fino al 10 chiusi e mesi fino a novembre chiusi.
- Build standalone HTML inclusa.

### Compatibilità
I profili e backup precedenti vengono letti mantenendo lo schema storico; le proprietà nuove ricevono default senza reset. Prima di aggiornare la PWA salvare un backup JSON. Le modifiche a un demo esistente non sono rimpiazzate automaticamente: per rigenerarlo usare l'apposito Ripristina dati demo.


- Configurazione persistente degli orari di bypass Mattina e Pomeriggio.
- Scheda turno con orari proposti, salvataggio e chiusura coerenti.
- Navigazione Home con data di riferimento unica e cinque indicatori economici/operativi.
- Demo licenza 4578 simulata fino al 12 dicembre 2026, con turni fino al 10 chiusi e mesi fino a novembre chiusi.
- Build standalone HTML inclusa.

### Compatibilità
I profili e backup precedenti vengono letti mantenendo lo schema storico; le proprietà nuove ricevono default senza reset. Prima di aggiornare la PWA salvare un backup JSON. Le modifiche a un demo esistente non sono rimpiazzate automaticamente: per rigenerarlo usare l'apposito Ripristina dati demo.


- Nei giorni passati con **Turno previsto senza incassi** il turno ufficiale non viene più mostrato come evento separato, né nella vista Giorno né nel calendario mensile.
- La **Scheda turno** propone automaticamente ora di inizio e fine in base al turno ufficiale e alla disciplina oraria del giorno: feriale, fine settimana o periodo di riduzione.
- Se si cambia turno nella scheda, gli orari proposti vengono aggiornati finché non sono stati modificati manualmente.
- La compilazione vocale riconosce gli importi scritti o dettati con `euro`, `€` oppure senza indicazione della valuta.
- Sono gestiti importi con virgola o punto decimale e il formato italiano con separatore delle migliaia.
- Nessun movimento viene salvato automaticamente: l’utente deve sempre controllare i campi e premere **Salva**.

## Esempi vocali

- `Incasso 35 con Uber oggi.`
- `Incasso 35,50 € con Uber oggi, turno Mattina 2.`
- `Spesa 48 di carburante oggi pagata con carta.`
- `Spesa di 1.234,56 euro per manutenzione.`

## Profilo demo

Il pulsante **Entra come utente di test** usa il profilo incorporato **Luca Bianchi · licenza 4578** e conserva il calcolo ufficiale della turnazione 2026. Dal 7 al 10 dicembre il calendario mostra soltanto **Turno previsto senza incassi**, senza duplicare il turno T2.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v7.0.4`.

## Compatibilità vocale

Il riconoscimento diretto usa `SpeechRecognition` / `webkitSpeechRecognition` quando disponibile e richiede il permesso del microfono. In Safari/PWA iPhone il supporto può variare; in quel caso il campo testuale consente di usare il microfono della tastiera iOS. La qualità dipende dal dispositivo, dal browser, dalla connessione e dal rumore ambientale.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono i dati ufficiali incorporati della D.D. QG/2926/2025. Le stime fiscali sono gestionali e devono essere verificate con il commercialista. Utilizzare la funzione vocale solo a veicolo fermo.

## Novità 7.0.5
- Rimossi i riquadri KPI e gli indicatori riepilogativi in alto alle viste Giorno, Mese e Anno. Le schede e i movimenti restano disponibili.
- Controllo di coerenza: evidenziazione gialla senza modificare la dimensione normale del font, anche su schermi piccoli.
- Accesso: recupero email dell'utente tramite anagrafica locale e recupero password tramite codice monouso locale salvato alla registrazione/ultimo cambio. Non è possibile ripristinare la password precedente o recuperarla da un altro dispositivo.
- Impostazioni: cambio password con verifica password corrente e rigenerazione del codice di recupero.
- La registrazione è immediata e non richiede conferme via email. Non vengono preparati né inviati messaggi di conferma. Il codice di recupero password viene mostrato una volta sul dispositivo.
- I profili precedenti rimangono leggibili; per i profili esistenti senza codice di recupero serve il cambio password autenticato per generarne uno.

## Novità 7.0.6
- Eliminata la conferma della registrazione via email: rimossi pulsante, testo informativo e gestione della bozza di posta.
- Dopo la creazione l’account è subito utilizzabile; resta la schermata per copiare il codice di recupero password, necessario per reimpostarla offline.
- Conservati accesso, registrazione in tre passaggi, recupero credenziali, cambio password e dati locali.

## Correzione 7.0.6 — cinque indicatori Home
Gli indicatori Giorni lavorati, Ore lavorate, Incassi, Spese pagate e Saldo sono stati ripristinati per Giorno, Mese e Anno. Rimane rimosso soltanto il badge testuale aggregato dell'agenda («9 voci · 255,17 € netto» nell'esempio). La cache offline ha un identificatore aggiornato per applicare la correzione.

# AttiviTaxi 4.6.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Struttura attuale

L’applicazione è organizzata in tre moduli essenziali:

- **Home** — vista unificata Giorno, Mese e Anno per incassi, spese, scadenze, turni, ferie, composizioni ed elenco filtrato a 8 elementi;
- **Consuntivo** — riepilogo fiscale mensile/annuale ed esportazione PDF;
- **Impostazioni** — profilo, licenza e turnazione, PDF dei turni, ferie personali, seconda guida, regime fiscale, promemoria e backup.

I precedenti moduli separati **Incassi**, **Spese** e **Ferie e Turni** sono stati rimossi. Incassi e spese si inseriscono dai comandi rapidi dell’header e si consultano/modificano direttamente dalla Home. Le ferie aggiuntive si gestiscono in Impostazioni. La turnazione continua ad alimentare la Home e la proposta del turno nei nuovi incassi tramite la matrice locale di `shift-data.js`.

## Dati e compatibilità

- I profili e i backup precedenti restano compatibili: lo schema dati di incassi, spese, ferie e impostazioni non è stato modificato.
- Tutti i dati restano nel browser e sono separati per profilo. Anche un PDF turni caricato dall’utente viene conservato localmente in IndexedDB.
- I riposi obbligatori sono sincronizzati automaticamente dalla licenza configurata.
- Il profilo di test continua a usare `test-data.js`.

## File essenziali

- `index.html` — interfaccia;
- `app.js` — logica applicativa;
- `styles.css` — stile responsive;
- `shift-data.js` — regole di turnazione incorporate;
- `test-data.js` — dati del profilo dimostrativo;
- `turni-ufficiali-2026.pdf` — documento ufficiale predefinito visualizzabile dalle Impostazioni;
- `manifest.webmanifest`, `sw.js`, icone e logo — installazione PWA e modalità offline.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`.

## Verifiche consigliate dopo l’aggiornamento

1. Accedere con il profilo abituale o con l’utente di test.
2. Controllare le viste Home Giorno, Mese e Anno.
3. Inserire e modificare un incasso e una spesa dalla Home.
4. Aggiungere una ferie da Impostazioni e verificarla nel calendario Home.
5. Visualizzare il PDF dei turni e provare il caricamento/ripristino di un PDF locale.
6. Verificare Consuntivo, backup JSON e promemoria.

## Nota

I calcoli fiscali sono stime gestionali. Verificare aliquote e importi con il proprio consulente fiscale.

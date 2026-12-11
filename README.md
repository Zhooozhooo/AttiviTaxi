# AttiviTaxi 6.0.3

PWA statica e offline-first per la gestione locale di un’attività taxi, aggiornata dalla versione 6.0.2.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi, controlli di coerenza e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Correzioni 6.0.3

- Il turno ufficiale resta sempre visibile nei giorni senza ferie o riposi, anche quando non risultano incassi.
- Nei giorni passati senza incassi compare, accanto al turno, la voce grigia **Turno previsto senza incassi** con matita per registrare volontariamente Riposo Aggiuntivo, Malattia, Guasto o Altro.
- L’editor non mostra più il box rosa “Classifica la giornata” ed è stato rinominato **Turno previsto senza incassi**.
- Le anomalie dei controlli di coerenza sono evidenziate automaticamente in giallo nella vista Mese, senza dover avviare la chiusura.
- I target gialli sono calcolati sui dati correnti e scompaiono automaticamente dopo la correzione.
- Il clic su uno specifico alert mantiene un’evidenza più intensa sui giorni collegati.

## Profilo demo

Il pulsante **Entra come utente di test** usa il profilo incorporato **Luca Bianchi · licenza 4578** e conserva il calcolo ufficiale della turnazione 2026. Dal 7 al 10 dicembre il calendario mostra il turno T2 insieme all’avviso **Turno previsto senza incassi**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v6.0.3`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono i dati ufficiali incorporati della D.D. QG/2926/2025. Le stime fiscali sono gestionali e devono essere verificate con il commercialista.

# AttiviTaxi 6.0.2

PWA statica e offline-first per la gestione locale di un’attività taxi, aggiornata dalla versione 6.0.1.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi, controlli di coerenza e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Correzioni 6.0.2

- Tutti i giorni di un mese chiuso usano lo **stesso sfondo grigio**; il box annuale resta grigio e marcato **Chiuso**.
- Il calendario mensile usa sempre sette colonne responsive e rimane interamente visibile senza scorrimento orizzontale, anche su iPhone.
- La scheda turno contiene solo i campi operativi, senza box esplicativi.
- Nei giorni passati con turno previsto ma senza incassi compare **Non lavorato** in grigio chiaro; la matita consente di classificare la giornata come Riposo Aggiuntivo, Malattia, Guasto o Altro.
- Le spese sostenute durante ferie o riposi non generano più alert nei controlli per la chiusura del mese.
- Gli alert cliccabili aprono la vista Mese del calendario e colorano in giallo tutte le giornate e gli elementi collegati; gli importi evidenziati possono essere modificati direttamente.

## Profilo demo

Il pulsante **Entra come utente di test** usa il profilo incorporato **Luca Bianchi · licenza 4578** e conserva il calcolo ufficiale della turnazione 2026.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v6.0.2`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono i dati ufficiali incorporati della D.D. QG/2926/2025. Le stime fiscali sono gestionali e devono essere verificate con il commercialista.

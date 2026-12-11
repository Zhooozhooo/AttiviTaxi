# AttiviTaxi 6.0.1

PWA statica e offline-first per la gestione locale di un’attività taxi, aggiornata dalla versione 6.0.0.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi, controlli di coerenza e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Correzioni 6.0.1

- Barra Home **Periodo / Giorno / Mostra** fluida, sempre su una riga e senza sovrapposizioni.
- Turni ufficiali mostrati anche nei giorni passati senza incassi.
- Calendario privo di bordature sulle giornate.
- Giorni dei mesi chiusi in quattro tonalità di grigio; box annuale dei mesi chiusi grigio e marcato **Chiuso**.
- Selezione automatica del mese aperto più vecchio nei controlli di coerenza.
- Divieto di chiudere il mese attuale e quelli futuri.
- Alert di coerenza cliccabili con apertura diretta della correzione nella stessa applicazione.
- Scheda turno senza Elimina e con soli stati **Non specificato / Aperto / Chiuso**.
- **Chiudi turno / Riapri turno** posizionato in basso a sinistra.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato **Luca Bianchi · licenza 4578**. Il 7, 8, 9 e 10 dicembre 2026 il calendario mostra correttamente il turno **T2 Mattina 2**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v6.0.1`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono i dati ufficiali incorporati della D.D. QG/2926/2025. Le stime fiscali sono gestionali e devono essere verificate con il commercialista.

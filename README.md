# AttiviTaxi 6.0.4

PWA statica e offline-first per la gestione locale di un’attività taxi, aggiornata dalla versione 6.0.3.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi, controlli di coerenza e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 6.0.4

- Le evidenziazioni gialle del calendario compaiono soltanto dopo il clic su un alert nel Consuntivo.
- Il giallo viene eliminato quando si lascia il calendario, si cambia periodo o si passa a un altro mese.
- I nuovi pulsanti microfono permettono di compilare incassi e spese parlando in italiano.
- Il riconoscimento prova a valorizzare importo, data, metodo, tipologia/categoria, stato, turno e nota.
- La compilazione vocale non salva mai automaticamente: l’utente deve controllare i campi e premere **Salva**.
- Nei browser senza riconoscimento diretto si può usare la dettatura della tastiera nel campo testuale di supporto.

## Esempi vocali

- `Incasso di 35 euro con Uber oggi, turno Mattina 2.`
- `Spesa di 48 euro di carburante oggi pagata con carta.`
- `Spesa pianificata di 220 euro per manutenzione il 18 dicembre.`

## Profilo demo

Il pulsante **Entra come utente di test** usa il profilo incorporato **Luca Bianchi · licenza 4578** e conserva il calcolo ufficiale della turnazione 2026. Dal 7 al 10 dicembre il calendario mostra il turno T2 insieme all’avviso **Turno previsto senza incassi**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v6.0.4`.

## Compatibilità vocale

Il riconoscimento diretto usa `SpeechRecognition` / `webkitSpeechRecognition` quando disponibile e richiede il permesso del microfono. In Safari/PWA iPhone il supporto può variare; in quel caso il campo testuale consente di usare il microfono della tastiera iOS. La qualità dipende dal dispositivo, dal browser, dalla connessione e dal rumore ambientale.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono i dati ufficiali incorporati della D.D. QG/2926/2025. Le stime fiscali sono gestionali e devono essere verificate con il commercialista. Utilizzare la funzione vocale solo a veicolo fermo.

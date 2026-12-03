# AttiviTaxi 5.3.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale mensile o annuale e registro corrispettivi ricostruito come tabella.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 5.3

- Etichette **Riposo Comunale** e **Ferie Comunale** uniformate in tutta l’interfaccia.
- **Riposo Aggiuntivo** nei giorni passati senza incassi e senza un’altra assenza.
- Matita nel calendario per cambiare turno, autorizzare il lavoro durante il Riposo Comunale e spostare in blocco le Ferie Comunali.
- Elementi modificati in fuxia; eliminata la voce generica Eccezione dalla legenda e dalle Impostazioni.
- Ferie e permessi numerati con contatori; limite di 30 giorni per le sole ferie aggiuntive.
- Versione applicativo visibile nelle Impostazioni.
- Registro corrispettivi senza immagine di fondo e senza annotazioni per metodo; nei giorni senza incassi mostra riposi e ferie.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato **Luca Bianchi · licenza 4578**. Il dataset 5.3 non contiene incassi o rifornimenti di sabato e domenica. In **Impostazioni → Dati** è disponibile **Ripristina dati demo**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v5.3.0`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono la D.D. QG/2926/2025 per l’intervallo coperto dai dati ufficiali incorporati. I conteggi fiscali sono stime gestionali da verificare con il commercialista.

# AttiviTaxi 5.5.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale mensile o annuale e registro corrispettivi ricostruito come tabella.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 5.4

- Lo spostamento delle **Ferie Comunali** non aggiunge più la voce “Ferie Comunale spostata” sui giorni originari e non cambia il bordo delle giornate coinvolte.
- Il **turno non viene mostrato** nei giorni con ferie, permessi, Riposo Comunale o Riposo Aggiuntivo.
- Il profilo di test elimina automaticamente gli incassi che ricadono in ferie personali, permessi o Ferie Comunali.
- I riquadri delle **Impostazioni** usano un layout compatto a colonne, senza spazi vuoti tra box di altezza diversa.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato **Luca Bianchi · licenza 4578**. Il dataset 5.4 non contiene incassi o rifornimenti di sabato e domenica. In **Impostazioni → Dati** è disponibile **Ripristina dati demo**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v5.5.0`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono la D.D. QG/2926/2025 per l’intervallo coperto dai dati ufficiali incorporati. I conteggi fiscali sono stime gestionali da verificare con il commercialista.

# AttiviTaxi 5.6.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale mensile o annuale e registro corrispettivi ricostruito come tabella.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 5.6

- Il **Riposo Comunale** segue le variazioni della riduzione di organico indicate nel PDF ufficiale: rotazione a 3 fasce nei periodi al 33% e a 4 fasce nei periodi al 25%.
- Le soglie delle licenze ordinarie cambiano automaticamente tra `1-2882 / 2883-5766 / 5767-fine` e `1-2162 / 2163-4326 / 4327-6488 / 6489-fine`.
- Sono gestite anche le corrispondenti soglie MU e i riavvii della sequenza del 25 aprile, 7 novembre e 28 novembre 2026.
- Per la licenza **8076**, dicembre 2026 mostra il Riposo Comunale il **19 e 20**, non il 5 e 6.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato **Luca Bianchi · licenza 4578**. Il dataset 5.6 non contiene incassi nei periodi di ferie personali, permessi o Ferie Comunali. In **Impostazioni → Dati** è disponibile **Ripristina dati demo**.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v5.6.0`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche seguono la D.D. QG/2926/2025 per l’intervallo coperto dai dati ufficiali incorporati. I conteggi fiscali sono stime gestionali da verificare con il commercialista.

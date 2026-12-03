# AttiviTaxi 5.2.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** - viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** - stima fiscale mensile o annuale per regime forfettario o ordinario e registro corrispettivi.
- **Impostazioni** - profilo, licenza, radiotaxi, PDF turni, riposi, eccezioni, ferie, seconda guida, promemoria e backup.

## Novità 5.2

- Il profilo test viene riallineato automaticamente alla simulazione completa **Luca Bianchi · licenza 4578**, compresi nome e cognome.
- I record demo rispettano turni, riposi settimanali, riduzione obbligatoria e ferie personali.
- Il calendario mensile evidenzia chiaramente **Riposo settimanale**, **Riduzione obbligatoria**, **Ferie personali** ed **Eccezione manuale**.
- La panoramica annuale mostra, per ogni mese, i conteggi degli stati del calendario mantenendo la grafica economica richiesta.
- Mesi e anni futuri sono selezionabili per consultare spese pianificate.
- Etichette del Consuntivo uniformate.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato. Le modifiche aggiunte dall’utente restano memorizzate; durante un aggiornamento vengono riallineati solo i record di base `demo4578-*`. In **Impostazioni → Dati** resta disponibile **Ripristina dati demo**.

Configurazione verificata:

- Luca Bianchi;
- licenza ordinaria 4578;
- Partita IVA aperta il 1 dicembre 2025;
- regime forfettario al 5%, coefficiente di redditività 67%;
- RadioTaxi 3570;
- turnazione ufficiale, nessuna seconda guida;
- 1.981 incassi su 286 giornate e 351 spese dal 1 gennaio al 3 dicembre 2026.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v5.2.0`.

## Avvertenze

Turni e riposi automatici seguono la D.D. QG/2926/2025, valida dal 10 gennaio 2026 al 15 gennaio 2027. Eventuali cambi autorizzati devono essere registrati come eccezioni. I conteggi fiscali sono stime gestionali da verificare con il commercialista.

# AttiviTaxi 5.1.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** - viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** - stima fiscale mensile o annuale per regime forfettario o ordinario.
- **Impostazioni** - profilo, licenza, radiotaxi, turni, riposi, eccezioni, ferie, seconda guida, promemoria e backup.

## Novità 5.1

- Il pulsante **Entra come utente di test** incorpora il profilo completo **Luca Bianchi · demo licenza 4578**, senza richiedere l'importazione di un backup.
- Il primo accesso crea automaticamente il dataset; gli accessi successivi conservano le modifiche locali.
- Nel profilo di test, **Impostazioni → Dati** include **Ripristina dati demo** per tornare alla simulazione iniziale.

## Novità 5.0

- Il calendario distingue **Turno**, **Riposo settimanale**, **Riduzione obbligatoria**, **Ferie personali** ed **Eccezione manuale**.
- I riposi settimanali sono calcolati dalla colonna “Licenze non in servizio” della D.D. QG/2926/2025: T1-T5 sabato/domenica, T6-T7 domenica/lunedì, con rotazione delle fasce licenza ogni tre settimane.
- Le Impostazioni consentono di gestire cambi turno, lavoro autorizzato durante un riposo, riposi aggiuntivi e periodi di riduzione sostitutivi.
- Nello step 2 della registrazione si sceglie **Cooperativa / Partita IVA**; la Partita IVA è richiesta soltanto nella seconda opzione.
- Nello step 2 e nelle Impostazioni è disponibile la multiselezione dei radiotaxi.
- Le tipologie di incasso comprendono anche **WeTaxi**, **ChiamaTaxi** e **AppTaxi**.

## Dati e compatibilità

I backup precedenti restano compatibili. I nuovi campi ricevono valori predefiniti durante la normalizzazione. Tutti i dati restano nel browser.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings -> Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`.

## Verifiche consigliate

1. Impostare una licenza compresa in ciascuna delle tre fasce e controllare i riposi di sabato, domenica e lunedì.
2. Creare un’eccezione e verificarne la precedenza nel calendario.
3. Registrare un nuovo profilo con Cooperativa e uno con Partita IVA.
4. Selezionare più radiotaxi e verificare il salvataggio nelle Impostazioni.
5. Inserire incassi WeTaxi, ChiamaTaxi e AppTaxi e controllare Home e Consuntivo.

## Avvertenza

Turni e riposi automatici seguono i dati incorporati della D.D. QG/2926/2025. Eventuali cambi autorizzati devono essere registrati come eccezioni. Tutti i conteggi fiscali sono stime gestionali da verificare con il commercialista.

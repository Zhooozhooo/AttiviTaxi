# AttiviTaxi 4.7.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** - viste Giorno, Mese e Anno, calendario, composizione con contatori e movimenti filtrati.
- **Consuntivo** - stima fiscale mensile o annuale, con regime selezionato in evidenza e calcolo distinto per forfettario e ordinario.
- **Impostazioni** - profilo, licenza, turni, ferie, seconda guida, regime fiscale, promemoria e backup.

## Novità 4.7

- Ogni voce delle composizioni Incassi, Fee e Spese mostra il numero di movimenti.
- L’accantonamento è indicato esplicitamente come stima da verificare con il commercialista.
- Il regime selezionato è evidenziato nel Consuntivo.
- Il regime ordinario stima costi deducibili, INPS, base IRPEF, IRPEF progressiva 2026, crediti e addizionali configurabili.
- I due precedenti pulsanti PDF sono sostituiti da **Esporta registro corrispettivi**. Il filtro Periodo genera un mese oppure dodici pagine per l’intero anno.
- Il registro usa il modello allegato; riporta dati anagrafici disponibili, incassi lordi giornalieri, totale mensile e annotazioni per riposi/ferie e tipologie.

## Dati e compatibilità

I backup precedenti restano compatibili. I nuovi campi fiscali e anagrafici ricevono valori predefiniti sicuri durante la normalizzazione. Tutti i dati restano nel browser.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings -> Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`.

## Verifiche consigliate

1. Controllare i contatori nella Home con i filtri Giorno, Mese e Anno.
2. Confrontare Consuntivo forfettario e ordinario.
3. Completare Partita IVA, indirizzo e parametri ordinari nelle Impostazioni.
4. Esportare un mese e l’intero anno dal Consuntivo.
5. Nel dialogo di stampa scegliere **Salva come PDF** e formato A4 verticale.

## Avvertenza

Tutti i conteggi fiscali sono stime gestionali. Verificare regime, deducibilità, aliquote, detrazioni, addizionali e importi con il commercialista.

# AttiviTaxi 4.9.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** - viste Giorno, Mese e Anno, calendario, composizione con contatori e riquadro Movimenti espandibile.
- **Consuntivo** - stima fiscale mensile o annuale, con regime selezionato in evidenza e calcolo distinto per forfettario e ordinario.
- **Impostazioni** - profilo, licenza, turni, ferie, seconda guida, regime fiscale, promemoria e backup.

## Novità 4.9

- La Home mostra la label **Periodo** sopra i selettori **Giorno / Mese / Anno**.
- Il selettore del giorno è rinominato **Giorno** e dispone, come Mese e Anno, dei comandi **precedente / successivo**.
- La toolbar della Home resta visibile durante lo scorrimento con un layout più compatto.
- Nella vista Giorno il riquadro finale **Movimenti** è nascosto perché duplica l’agenda giornaliera.
- Su smartphone il menu laterale a comparsa è rimosso; la navigazione resta disponibile nella barra inferiore.

## Dati e compatibilità

I backup precedenti restano compatibili. I nuovi campi fiscali e anagrafici ricevono valori predefiniti sicuri durante la normalizzazione. Tutti i dati restano nel browser.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings -> Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`.

## Verifiche consigliate

1. Verificare le frecce precedente/successivo nelle viste Giorno, Mese e Anno.
2. Scorrere la Home e controllare che la toolbar resti visibile sotto l’header.
3. Nella vista Giorno verificare che il riquadro finale Movimenti non sia presente.
4. Su smartphone verificare barra inferiore, logout e assenza del menu laterale.
5. Esportare un mese dal Consuntivo e controllare la Partita IVA nell’intestazione.

## Avvertenza

Tutti i conteggi fiscali sono stime gestionali. Verificare regime, deducibilità, aliquote, detrazioni, addizionali e importi con il commercialista.

# AttiviTaxi 4.8.0

PWA statica e offline-first per la gestione locale di un’attività taxi.

## Moduli

- **Home** - viste Giorno, Mese e Anno, calendario, composizione con contatori e riquadro Movimenti espandibile.
- **Consuntivo** - stima fiscale mensile o annuale, con regime selezionato in evidenza e calcolo distinto per forfettario e ordinario.
- **Impostazioni** - profilo, licenza, turni, ferie, seconda guida, regime fiscale, promemoria e backup.

## Novità 4.8

- La barra mobile non duplica più i pulsanti Incasso e Spesa e include il comando **Esci**.
- Il riquadro **Movimenti** è chiuso per impostazione predefinita, espandibile e impaginato a 50 elementi.
- Il filtro **Tipologia / categoria** riunisce tipologie di incasso e categorie di spesa.
- La Partita IVA può essere acquisita durante la registrazione, modificata nelle Impostazioni e riportata nel registro corrispettivi PDF.

## Dati e compatibilità

I backup precedenti restano compatibili. I nuovi campi fiscali e anagrafici ricevono valori predefiniti sicuri durante la normalizzazione. Tutti i dati restano nel browser.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings -> Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`.

## Verifiche consigliate

1. Su smartphone controllare la barra inferiore e il logout.
2. Aprire il riquadro Movimenti e provare filtro e paginazione.
3. Registrare un profilo con Partita IVA e verificarla nelle Impostazioni.
4. Esportare un mese dal Consuntivo e controllare la Partita IVA nell’intestazione.
5. Nel dialogo di stampa scegliere **Salva come PDF** e formato A4 verticale.

## Avvertenza

Tutti i conteggi fiscali sono stime gestionali. Verificare regime, deducibilità, aliquote, detrazioni, addizionali e importi con il commercialista.

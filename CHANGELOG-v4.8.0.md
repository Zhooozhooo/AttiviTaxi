# AttiviTaxi 4.8.0

## Navigazione mobile
- Rimossi dalla barra inferiore i comandi duplicati **Incasso** e **Spesa**; restano disponibili nell’header.
- Aggiunto il comando **Esci** per effettuare il logout anche da smartphone.

## Home
- Il riquadro **Movimenti filtrati** è stato rinominato **Movimenti**.
- Il riquadro è espandibile e viene caricato chiuso per impostazione predefinita.
- La paginazione mostra 50 elementi per pagina.
- Aggiunto un filtro unificato **Tipologia / categoria**, che comprende tipologie di incasso e categorie di spesa disponibili nel periodo selezionato.

## Registrazione, Impostazioni e PDF
- Aggiunta la Partita IVA facoltativa al primo passaggio della registrazione, con controllo su 11 cifre.
- Il dato viene salvato nel profilo ed è modificabile nelle Impostazioni.
- La Partita IVA viene riportata nell’intestazione del registro corrispettivi esportato dal Consuntivo.

## Compatibilità
- Lo schema dei dati rimane compatibile con i backup precedenti; i profili esistenti ricevono il nuovo campo senza perdita di dati.

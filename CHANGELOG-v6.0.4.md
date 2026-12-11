# AttiviTaxi 6.0.4

## Evidenziazioni del calendario

- Le evidenziazioni gialle non sono più calcolate automaticamente all’apertura del calendario.
- Il giallo compare esclusivamente dopo il clic su un alert nei **Controlli automatici di coerenza** del Consuntivo.
- Viene evidenziato soltanto il gruppo di elementi collegato all’alert selezionato.
- L’evidenziazione viene azzerata quando si lascia il calendario, si cambia periodo o si seleziona un altro mese.
- Se l’anomalia viene corretta restando nel calendario, il relativo giallo scompare al ricalcolo.

## Inserimento vocale sperimentale

- Aggiunto un microfono accanto ai comandi rapidi **Spesa** e **Incasso**.
- Aggiunto il comando **Compila con voce** nei moduli di nuovo incasso e nuova spesa.
- Riconoscimento in italiano di importo, data, metodo, tipologia di incasso, categoria e stato della spesa, turno e nota esplicita.
- Nessun movimento viene salvato automaticamente: i campi compilati devono sempre essere verificati e confermati con **Salva**.
- Se la Web Speech API non è disponibile, resta utilizzabile il campo testuale con la dettatura della tastiera del dispositivo.

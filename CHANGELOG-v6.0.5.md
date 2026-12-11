# AttiviTaxi 6.0.5

## Calendario

- **Turno previsto senza incassi** sostituisce la visualizzazione del turno ufficiale nei giorni passati senza incassi.
- La soppressione vale nella vista Giorno, nella cella mensile e nel testo descrittivo della cella.
- Le giornate con incassi, i turni odierni o futuri e i turni chiusi continuano a mostrare normalmente il turno.

## Scheda turno

- Ora di inizio e fine vengono precompilate dalla matrice oraria ufficiale.
- Sono rispettati gli orari feriali, del fine settimana, dei periodi di riduzione e l’estensione del T6 del venerdì.
- Anche un cambio turno privo di orari salvati riceve la proposta corretta.
- Cambiando la tendina del turno, la proposta viene aggiornata finché l’utente non modifica manualmente gli orari.

## Dettatura vocale

- Corretto il riconoscimento degli importi con simbolo `€`, sia prima sia dopo la cifra.
- Aggiunto il riconoscimento degli importi senza parola o simbolo di valuta.
- Supportati virgola e punto decimale, formato italiano con migliaia, numeri pronunciati e centesimi.
- Date e numeri del turno vengono esclusi dalla selezione automatica dell’importo quando possibile.

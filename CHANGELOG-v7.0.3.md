# AttiviTaxi 7.0.3 — Dati demo, controllo incassi e panoramica anno

- Nel dataset **demo licenza 4578**, per ogni giornata con turno lavorato e chiuso viene registrata esattamente **una spesa Carburante**, pagata, tra 20 e 35 €. Non vengono aggiunte spese di carburante alle giornate non lavorate.
- Tutte le spese di tipologia **diversa da Carburante** sono state conservate, senza alterarne i valori o i campi. Le precedenti spese Carburante sono state sostituite per evitare rifornimenti su riposi o ferie.
- Gli incassi sintetici sono ora composti da singoli movimenti da **20 a 50 €**, con una somma giornaliera di **250–300 €** su ciascuna giornata lavorata. La tipologia cambia pseudocasualmente a ogni movimento, utilizzando tutti i metodi previsti. La generazione è riproducibile (seed per data).
- Nella label **Controllo coerenza** degli incassi compare anche se **il mese è chiuso** o **il turno è chiuso**. La stessa verifica blocca il salvataggio di incassi non consentiti; le altre verifiche di ferie e riposi restano attive.
- Il testo del selettore Home centrale mostra sempre lo **stesso font** in Giorno/Mese/Anno anche nei layout stretti, mantenendo GG/MM/AAAA in Giorno.
- In **Anno** ogni mese visualizza solo giornate lavorate, riposi aggiuntivi, riposi comunali, ferie aggiuntive, ferie comunali, giorni di malattia (se presenti). Rimossi i contatori «giornate non classificate» e «modifiche» e i dettagli monetari delle schede annuali.
- Aggiornati build PWA, standalone e cache per la versione 7.0.3. I dati reali/profili esistenti non vengono riscritti. Per applicare il nuovo dataset a un demo già salvato, usare **Ripristina dati demo** con conferma.

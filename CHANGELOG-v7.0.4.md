# AttiviTaxi 7.0.4 — correzioni UX

- **Seconda guida:** campi, selettore mesi e limiti giornalieri con larghezze minime e griglie adattive; nessuna larghezza fissa deve forzare sovrapposizioni nella card Impostazioni.
- **Registro corrispettivi:** pulsante **Chiudi** in barra ancorata sulla finestra di esportazione. Il pulsante è nascosto durante la stampa PDF e chiude la finestra aperta dall'app, ritornando a quella originale (se il browser consente `window.close`).
- **Promemoria spese:** pulsante **Visualizza** associato a ciascuna spesa pianificata in scadenza, che apre direttamente la maschera di modifica della spesa specifica. Le notifiche di sistema indirizzano alla stessa spesa attraverso il service worker o il parametro `expense` se l'app è chiusa. Un mese chiuso conserva il blocco delle modifiche.
- Aggiornati applicativo, cache offline, standalone e documentazione alla versione 7.0.4. Dati e profili non modificati.

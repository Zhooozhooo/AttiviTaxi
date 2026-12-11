# AttiviTaxi 6.0.0

PWA statica e offline-first per la gestione locale di un’attività taxi, realizzata evolvendo direttamente la versione 5.6.0.

## Moduli preservati

- **Home** — viste Giorno, Mese e Anno, calendario unificato, composizione e movimenti.
- **Consuntivo** — stima fiscale, registro corrispettivi e chiusura mensile.
- **Impostazioni** — profilo, licenza, radiotaxi, PDF turni, ferie e permessi, seconda guida, promemoria e backup.

## Novità 6.0

1. Periodo, Giorno/Mese/Anno e Mostra sono sempre su una sola riga, anche su iPhone.
2. Lo split delle fee è sotto la composizione delle spese.
3. Nelle Impostazioni sono rimossi Inquadramento attività, Attività/descrizione e Valuta.
4. Con regime ordinario le Impostazioni mostrano soltanto anno di inizio e regime; il Consuntivo mostra il banner del regime senza stime fiscali automatiche.
5. La seconda guida distingue utilizzatore titolare/seconda guida e non somma il compenso della seconda guida agli incassi quando l’utilizzatore è la seconda guida.
6. I turni hanno ora di inizio/fine, chiusura operativa e stato verde scuro nel calendario.
7. Gli incassi durante ferie o riposi sono bloccati, salvo lavoro autorizzato.
8. Le giornate senza dati sono indicate come “Nessuna attività registrata” e classificabili come Riposo Aggiuntivo, Malattia, Guasto o Altro.
9. Per la seconda guida è configurabile il limite giornaliero, inizialmente 4 ore dal 10 gennaio al 31 marzo 2026.
10. Il Consuntivo include chiusura mese, alert di coerenza, blocco delle modifiche e riapertura controllata.

## Profilo demo

Il pulsante **Entra come utente di test** crea o aggiorna il profilo incorporato **Luca Bianchi · licenza 4578**. Il dataset storico della 5.6.0 è preservato e migrato al nuovo schema 6.0.

## Pubblicazione su GitHub Pages

Caricare tutti i file del pacchetto nella root del branch `main`. In **Settings → Pages** usare **Deploy from a branch**, branch `main`, cartella `/(root)`. Dopo il deploy eseguire un ricaricamento completo per acquisire la cache `attivitaxi-v6.0.0`.

## Avvertenze

Turni, Riposo Comunale e Ferie Comunali automatiche continuano a seguire i dati ufficiali incorporati della D.D. QG/2926/2025. I parametri del limite seconda guida sono modificabili in Impostazioni in previsione di futuri PDF ufficiali. Le stime fiscali del forfettario restano gestionali; per il regime ordinario la versione 6.0 non effettua una stima automatica.

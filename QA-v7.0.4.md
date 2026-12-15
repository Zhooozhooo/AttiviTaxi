# QA versione 7.0.4

## Verifiche automatizzate

- Controllo sintassi JavaScript con `node --check` per i sorgenti PWA e per il blocco applicativo dello standalone.
- Controllo parità di stili, JS, contenuto UI e versione tra standalone e PWA.
- Controllo statico della presenza dei tre interventi; verifica ZIP, hash.
- Non sono stati modificati i file relativi al dataset demo e ai turni ufficiali.

## Collaudo browser/dispositivo necessario

- Verificare seconda guida attiva (titolare e utilizzatore Seconda guida), larghezze 320, 375, 390, 768, 1024 px e test input data/ora, con e senza limiti.
- Esportare registro mensile e annuale, provare **Chiudi** dopo o prima della stampa su Safari iOS/Chrome e verificare che torni all'app.
- Impostare due spese pianificate con promemoria nello stesso giorno: ogni **Visualizza** deve aprire la propria spesa. Testare salvataggio, dati rimasti invariati, mese chiuso e tap su notifica sistema da app già aperta e da app chiusa.

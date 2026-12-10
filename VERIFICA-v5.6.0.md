# Verifica AttiviTaxi 5.6.0

Controlli eseguiti sul pacchetto:

- sintassi di `app.js`, `shift-data.js`, `test-data.js` e `sw.js`;
- identificatori HTML univoci;
- cache PWA aggiornata e contenente tutti gli asset richiesti;
- confronto di 45 tabelle settimanali mediante estrazione testuale dal PDF e verifica visiva della tabella dell'11 luglio 2026 non estratta correttamente;
- corrispondenza delle 46 tabelle applicabili con le fasce al 33% e al 25%; le altre 7 settimane ricadono nelle Ferie Comunali obbligatorie;
- verifica puntuale della licenza 8076: nessun Riposo Comunale il 5-6 dicembre e Riposo Comunale il 19-20 dicembre 2026;
- verifica delle soglie ordinarie e MU, delle transizioni del 25 aprile, 7 novembre e 28 novembre e della regola T1-T5/T6-T7;
- font dei controlli di inserimento fissato a 16 px su iPhone;
- `safe-area-inset-top`, `right`, `bottom` e `left` applicati alle viste mobili;
- barra superiore e toolbar sticky compensate per l'area di stato iPhone;
- 1.525 incassi demo su 221 giornate, senza sovrapposizioni con ferie personali, permessi o Ferie Comunali;
- coerenza di versione tra applicazione, dataset demo, service worker, documentazione e standalone;
- struttura e integrità del pacchetto GitHub Pages e del file standalone.

# AttiviTaxi 8.0.0 - Verifiche

## Controlli statici realmente eseguiti
- PASS: JS syntax
- PASS: Home default
- PASS: Calendar moved
- PASS: Month closure moved
- PASS: Dashboard month list
- PASS: Dashboard year list
- PASS: Voice time parser
- PASS: Optional time input
- PASS: Legacy revenue shift retained
- PASS: PWA cache updated
- PASS: Standalone JS synchronized
- PASS: Standalone PDF embedded
- PASS: Unique HTML IDs

## Non eseguiti
- Test interattivi browser/DOM e verifica visiva: browser Chromium non disponibile in questo ambiente.
- Safari/iPhone reale, PWA installata, cache offline, input vocale con microfono e test di integrazione end-to-end.
- Prova import/export backup reale con dati personali.

**Stato: build candidata, non release collaudata per produzione.**

## Ulteriori controlli
- PASS: shift-data.js invariato dalla 7.0.6
- PASS: test-data.js invariato dalla 7.0.6
- PASS: turni-ufficiali-2026.pdf invariato dalla 7.0.6
- PASS: sintassi JavaScript dopo le correzioni finali.
- PASS: standalone allineata al codice JavaScript finale.

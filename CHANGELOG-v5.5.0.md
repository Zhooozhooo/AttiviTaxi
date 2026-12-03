# AttiviTaxi 5.5.0

## Interfaccia iPhone

- I campi `input`, `select` e `textarea` usano almeno 16 px su iPhone, evitando lo zoom automatico di Safari al focus.
- La barra superiore rispetta `safe-area-inset-top`: i pulsanti rapidi **Spesa** e **Incasso** restano sotto orologio, Dynamic Island e tacca quando la PWA è installata nella schermata Home.
- Barra inferiore, contenuto, autenticazione, finestre modali e notifiche interne rispettano le aree sicure laterali e inferiori.
- La barra dei filtri sticky tiene conto dell'altezza aggiuntiva della barra di stato.

## Profilo demo

- Ricontrollati tutti gli incassi del profilo demo rispetto a ferie personali, permessi e Ferie Comunali.
- Il dataset incorporato non contiene incassi in alcuno dei periodi di assenza configurati.
- La pulizia automatica degli eventuali dati demo salvati localmente resta attiva all'aggiornamento.

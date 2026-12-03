# Verifica completa AttiviTaxi 5.2.0

## Esito

Verifica superata su struttura, dati, regole turni, calendario, registrazione, Home, Consuntivo, Impostazioni, PWA e pacchetti di distribuzione. Il controllo deterministico comprende 51 asserzioni superate, oltre alla revisione visiva delle viste mensile e annuale.

## Controlli eseguiti

- sintassi JavaScript di `app.js`, `shift-data.js`, `test-data.js` e `sw.js`;
- unicità degli identificatori HTML e presenza degli asset offline;
- profilo demo: Luca Bianchi, licenza ordinaria 4578, Partita IVA forfettaria, RadioTaxi 3570;
- 1.981 incassi su 286 giornate, 351 spese, identificatori univoci e importi coerenti;
- nessun incasso demo nei riposi settimanali, nelle riduzioni obbligatorie o nelle ferie personali;
- corrispondenza dei turni demo dal 10 gennaio 2026 con la matrice ufficiale incorporata;
- periodi obbligatori della licenza 4578: 15-21 agosto 2026 e 3-7 gennaio 2027;
- riposi T1-T5 sabato/domenica, T6-T7 domenica/lunedì e regola seconda guida;
- evidenza distinta di riposi, riduzioni, ferie ed eccezioni nelle viste Giorno, Mese e Anno;
- migrazione non distruttiva del profilo test precedente e comando `Ripristina dati demo`;
- metodi di incasso, fee, imponibilità, spese pianificate e promemoria;
- registrazione Cooperativa/Partita IVA, radiotaxi multipli, seconda guida e regimi fiscali;
- Consuntivo forfettario/ordinario, INPS 2026 e registro corrispettivi;
- cache PWA 5.2.0, ZIP GitHub Pages e file standalone.

## Riferimento normativo incorporato

Le regole automatiche sono limitate alla D.D. Roma Capitale QG/2926/2025, valida dal 10 gennaio 2026 al 15 gennaio 2027. Cambi autorizzati e situazioni personali devono essere registrati come eccezioni.

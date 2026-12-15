
# AttiviTaxi — Specifiche funzionali e tecniche complete · baseline 6.0.5 → obiettivo 7.0.0
  
**Documento:** specifiche funzionali e tecniche complete per l'evoluzione AttiviTaxi 7.0.0  
**Baseline di riferimento:** 6.0.5 (derivata da 5.6.0)  
**Data di consolidamento dei requisiti:** 15 dicembre 2026  
**Lingua:** italiano  
**Stato:** **specifica 7.0.0 concordata, release NON creata né verificata né pubblicata**. I tentativi precedenti di generare lo ZIP 7.0.0 non sono riusciti.  
**Legenda:** `B` = comportamento o contratto storico documentato per 6.0.5; `N7` = nuova richiesta della release candidata 7.0.0, da implementare; `V` = da verificare tramite test; `D` = difetto/rischio della baseline segnalato o rilevato.
  
**Regola fondamentale:** la release di riferimento è **AttiviTaxi 6.0.5 derivata dalla 5.6.0**. Il prototipo **6.0 Lab** è un ramo sperimentale riscritto da zero e **non** costituisce la base di questa linea. Le successive versioni, la «Rebuild» e qualunque repository potenzialmente aggiornato non devono sostituire la 6.0.5 senza scelta esplicita del proprietario.

## Premessa e stato di rilascio

Questo documento conserva **integralmente il perimetro funzionale della baseline 6.0.5** e aggiunge i requisiti concordati per la **futura 7.0.0**. Le sezioni storiche descrivono la 6.0.5 e **non certificano il buon funzionamento in runtime**; le aggiunte marcate `N7` sono **specifiche di sviluppo**, non caratteristiche già implementate. Non esistono, sulla base delle informazioni disponibili, una build 7.0.0 validata, uno ZIP 7.0.0 generato o una pubblicazione GitHub 7.0.0 da attestare. Nessun codice sorgente viene modificato da questo documento.

La richiesta che ha guidato l'aggiornamento è: bypass Mattina/Pomeriggio con orari configurabili e precompilati; coerenza di navigazione Giorno/Mese/Anno e formato data leggibile; dataset dimostrativo consistente sino al **12 dicembre 2026** con chiusure corrette fino al **10 dicembre 2026**; cinque indicatori in Home da screenshot. Il precedente requisito di mostrare ore lavorate e turni chiusi è recepito tramite gli indicatori **Ore lavorate** e **Giorni lavorati** (conteggio di giorni con un turno effettivamente chiuso), con regole esplicite di qualità dato.

### 1. Scopo, perimetro, affidabilità delle informazioni
  
AttiviTaxi è una **web app/PWA statica offline-first** per un'attività taxi a Roma. Gestisce incassi, spese, turnazione e assenze secondo la disciplina taxi comunale, seconda guida, consuntivi e stime fiscali, controlli di coerenza, chiusura dei mesi, backup e interazione vocale assistita. È pensata per desktop e soprattutto per iPhone, anche installata dalla schermata Home. I dati applicativi sono **locali al dispositivo/browser**: non è documentato un server di account, un database remoto o una sincronizzazione cloud.

#### 1.1 Fonti e status delle affermazioni
- **D = documentato nelle sorgenti recuperate in rappresentazione testuale:** contenuto dell'archivio AttiviTaxiWeb-v6.0.5 (1).zip indicizzato, inclusi app.js, shift-data.js, test-data.js, styles.css, sw.js, index.html, manifest e guide, oltre a CHANGELOG-v6.0.5.md, VERIFICA-v6.0.5.md, README.md, GITHUB-PAGES.md.
- **R = requisito confermato nella cronologia delle release:** richieste del proprietario e descrizioni dei rilasci 5.4.0–6.0.5; un requisito storico non dimostra da solo che il codice attuale si comporti correttamente.
- **V = verifica da eseguire sul codice originale e su dispositivo:** il testo indicizzato di uno ZIP non è una copia binaria dei sorgenti; alcune sezioni sono state trasformate, escapate o spezzate dal servizio di indicizzazione. Non trattare questi estratti come file eseguibili, checksum o prova di test end-to-end. La documentazione VERIFICA-v6.0.5.md dichiara controlli, ma non è una nuova esecuzione dei test in questa sessione.  
**Conflitto rilevante (`D`, ancora aperto):** la release 6.0.5 dichiara la precompilazione degli orari del turno, ma il proprietario ha successivamente riferito che **sul dispositivo gli orari non si compilavano automaticamente**. Questo è un **difetto aperto da riprodurre**. Analogamente, la richiesta successiva di mostrare **ore lavorate e numero di turni chiusi** in Home (Giorno/Mese/Anno) è una **modifica richiesta dopo la 6.0.5, non una caratteristica confermata della baseline**. Non attribuire alla 6.0.5 soluzioni che appartengono a versioni successive.

### 2. Architettura e distribuzione

#### 2.1 Stack e modello applicativo (D)
- Front-end **HTML5 + CSS3 + JavaScript nativo**, senza framework SPA o build system evidenziato nel pacchetto. L'applicazione usa un modello a pagina singola con sezioni mostrate/nascoste, eventi DOM, finestre <dialog>, rendering tramite stringhe HTML e gestione stato in memoria.
- Script applicativo principale in una **IIFE** (() => { 'use strict'; ... })(); in app.js. Lo stato attivo è state; lo store di profili è store; la sessione usa userEmail. renderAll() rigenera Home, Consuntivo, Impostazioni e versione visibile.
- Logica ufficiale dei turni separata in shift-data.js, esposta come window.TAXI_SHIFT_RULES; dati demo in test-data.js, esposti come window.TAXI_TEST_PROFILE. **L'ordine di caricamento degli script conta**: questi due moduli devono essere disponibili prima di app.js.
- index.html contiene le tre viste e i form. styles.css contiene il design responsive, inclusi successivi override di compatibilità mobile. sw.js contiene la logica della cache PWA.
- manifest.webmanifest configura la web app standalone, lingua it-IT, start_url e scope relativi, tema scuro; icone 192 e 512 pixel. .nojekyll evita l'elaborazione Jekyll su GitHub Pages.
- AttiviTaxi-Standalone-v6.0.5.html è il formato autonomo di prova, derivato dagli stessi moduli, senza richiedere il caricamento di file esterni dell'app; deve rimanere coerente con la build web.
- Nessuna libreria esterna o chiamata di backend risulta necessaria per le funzionalità principali nei materiali recuperati. Il riconoscimento vocale, le notifiche e i download PDF dipendono tuttavia da API e permessi del browser.

#### 2.2 Inventario essenziale del pacchetto (D)


| File | Responsabilità |
| --- | --- |
| index.html | Accesso, registrazione, shell, Home, Consuntivo, Impostazioni, modale movimenti e scheda turno |
| styles.css | Tema, griglie, calendario, layout compatti, adattamenti iPhone e stampa |
| shift-data.js | Turni T1–T7, orari, gruppi licenze, ferie comunali obbligatorie e riposi comunali |
| test-data.js | Profilo demo precaricato licenza 4578 con dati simulati |
| app.js | Autenticazione locale, stato, transazioni, viste, calendario, fiscalità, backup, alert, voce |
| sw.js | Installazione cache, aggiornamento, fetch offline e click notifiche |
| manifest.webmanifest | Metadati PWA e icone |
| icon-192.png, icon-512.png, logo-attivitaxi.png | Iconografia e marchio |
| turni-ufficiali-2026.pdf | Documento normativo consultabile dall'app |
| README.md, GITHUB-PAGES.md | Guida e istruzioni di pubblicazione |
| CHANGELOG-v6.0.5.md, VERIFICA-v6.0.5.md | Modifiche dichiarate e suite di controllo documentata |
| AttiviTaxi-Standalone-v6.0.5.html | Variante HTML autonoma di collaudo |


  
Non presupporre che una lista attuale del repository remoto corrisponda esattamente al pacchetto 6.0.5. Repository indicato dal proprietario: https://github.com/Zhooozhooo/AttiviTaxi; URL di pubblicazione storico: https://zhooozhooo.github.io/AttiviTaxi/ (verificare il caso della directory e la versione realmente deployata).

#### 2.3 Flusso di esecuzione (D)
- L'utente accede, si registra o apre il demo. Gli account sono distinti per email nello store locale.
- enterApp() seleziona i dati profilo, chiama normalizeData() e syncMandatoryHolidays(), persiste e aggiorna le viste.
- scheduleForDate(dateISO) combina la turnazione ufficiale, il ruolo, il tipo di licenza e le eccezioni manuali.
- totals(), i renderer della Home e renderReport() leggono gli stessi revenues, expenses, holidays e shiftExceptions.
- Le form validate aggiornano le collezioni e chiamano save(); i controlli di mese chiuso o assenza intervengono prima del salvataggio.
- Il service worker può riproporre risorse della cache in assenza di rete; il dato applicativo non dipende dal service worker e permane nel browser locale.

### 3. Persistenza, identità e schema dati

#### 3.1 Persistenza e migrazioni (D)
- localStorage['taxiLedger.accounts.v2']: documento JSON contenente accounts indicizzati per email minuscola; ciascun account contiene almeno name, salt, hash, createdAt, data; il profilo di test ha anche isTestAccount e seedVersion.
- localStorage['taxiLedger.session.v2']: email dell'utente corrente, usata per recuperare la sessione al riavvio.
- Migrazione legacy da localStorage['taxiLedgerV30']: utenti users, credenziali legacy, incassi/costi e ferie convertiti nel modello corrente. Al primo login la password legacy può essere convertita in hash.
- Password locali: crypto.subtle.digest('SHA-256', salt + ':' + password); **non** è una gestione identità centralizzata, e non equivale a una password KDF moderna come Argon2/PBKDF2. I dati finanziari in localStorage non risultano cifrati: considerare il perimetro di sicurezza locale e le copie di backup.
- IndexedDB **attivitaxi.documents.v1**, object store **shiftPdfs**, chiave profile:${userEmail}: eventuale PDF dei turni sostitutivo caricato dall'utente; il file standard resta turni-ufficiali-2026.pdf. Il caricamento PDF è limitato a **20 MB** nel codice.
- Backup JSON del **profilo attivo**, con wrapper {app:'AttiviTaxi',version,exportedAt,data}; import supporta strutture profile.data, data o payload diretto, normalizzando formati precedenti. **Verificare l'eventuale esclusione dal backup degli altri account e dei PDF conservati in IndexedDB**: non presumere che il singolo JSON sia l'archivio completo di ogni asset.

#### 3.2 Schema logico principale (D)
```javascript
// Schema descrittivo, non codice da incollare senza verifica.
profileData = {
  version: '6.0.5',
  revenues: [ {id, date:'YYYY-MM-DD', amount, method, shift, note} ],
  expenses: [ {id, date:'YYYY-MM-DD', amount, category, status, method, note} ],
  holidays: [ {id, start:'YYYY-MM-DD', end:'YYYY-MM-DD', name, type, locked, source, note} ],
  shiftExceptions: [ {id, kind, start, end, shift, startTime, endTime,
                     closed, closedAt, absenceType, replacementStart,
                     replacementEnd, sourceHolidayId, note} ],
  monthClosures: { 'YYYY-MM': {closed, closedAt, reopenedAt, warnings} },
  reminderLog: {},
  settings: { /* identità, licenza, fiscalità, seconda guida, promemoria */ }
};
```
Le proprietà sono **opzionali in base al tipo**: non interpretare tutte le chiavi di shiftExceptions come sempre obbligatorie. kind include shift (scheda turno), work (autorizzazione durante il riposo), rest (riposo/assenza classificata), reduction (spostamento Ferie Comunali). holidays.type: municipal, vacation, permission; locked:true per periodi comunali automatici. La normalizzazione retrocompatibile aggiunge campi mancanti e può mappare valori legacy.

#### 3.3 Settings da mantenere (D)
- Identità: name, firstName, lastName, taxCode, address, vatNumber, businessMode (campo storico), radioTaxi (array).
- Licenza: license, licenseType (ordinary / mu), shiftMode (official, morning, afternoon).
- Ruolo e seconda guida: secondDriver, appUserRole (owner / secondDriver), secondDriverAmount (compenso imponibile mensile), secondDriverAssignments ({year:['01',...,'12']}), secondDriverDailyLimitHours (default **4**), secondDriverLimitStart (**2026-01-10**), secondDriverLimitEnd (**2026-03-31**).
- Fiscalità: startYear, fiscalRegime (flat / ordinary), profitability (default storico demo **67%**), inpsManagement (artisan/merchant), inpsReduction35, campi pregressi relativi a deducibilità/oneri e aliquote. Alcuni campi sono conservati per compatibilità anche quando l'interfaccia del regime ordinario li nasconde.
- Promemoria: expenseReminders e registro di notifiche in reminderLog.  
**Contratto sulle migrazioni:** non cancellare, rinominare o riclassificare proprietà conservate soltanto perché non appaiono più nella UI. Impostare una nuova versione di schema e implementare una migrazione testabile per ogni modifica incompatibile.


#### 3.4 Impostazioni aggiuntive per i bypass (`N7`)
- **Impostazioni → Gestione turni** deve offrire, quando selezionata la modalità **Bypass Mattina** (`shiftMode: morning`), due campi orari editabili: **Inizio 07:00** e **Fine 15:00**; e, quando selezionata **Bypass Pomeriggio** (`shiftMode: afternoon`), **Inizio 15:00** e **Fine 23:00**. I valori iniziali non devono essere hardcoded solo nella scheda turno: vanno mostrati in Impostazioni e salvati nel profilo.
- I due intervalli devono essere **configurabili indipendentemente** (proposta di campi persistenti: `settings.bypassMorningStart`, `settings.bypassMorningEnd`, `settings.bypassAfternoonStart`, `settings.bypassAfternoonEnd`); il nome esatto delle proprietà va armonizzato col codice, mantenendo schema e backup compatibili. Se un profilo legacy non contiene tali proprietà, usare rispettivamente `07:00–15:00` e `15:00–23:00` senza cancellare altri settings.
- Cambiare la modalità non elimina gli orari dell'altra modalità. Le modifiche devono permanere dopo Salva, riavvio, logout/login, esportazione/importazione JSON. Validare `HH:mm`, durata coerente e attraversamento della mezzanotte; eventuali errori devono essere visibili prima del salvataggio.
- La modalità `official` continua a usare le fasce T1–T7 ufficiali e **non** deve essere sovrascritta dalle configurazioni bypass. Le modalità bypass sono personalizzate, **non** orari normativi ufficiali. La seconda guida mantiene gli eventuali limiti di durata applicabili.

### 4. Domini funzionali

#### 4.1 Accesso e profilo (D/R)
- Login e registrazione; creazione profilo guidata in tre passaggi: **Anagrafica**, **Licenza Taxi**, **Regime fiscale**.
- Codice fiscale validato in forma alfanumerica di 16 caratteri; Partita IVA, quando presente, di 11 cifre; radiotaxi a selezione multipla.
- Login demo senza password, con dati di test separati dal profilo reale; reset demo dedicato e caricamento opzionale di piccoli dati dimostrativi.
- L'utente può modificare Impostazioni, esportare/importare backup e cancellare localmente il proprio profilo.

#### 4.2 Incassi (D)
- revenues contiene data, importo positivo, metodo di incasso, turno associato e nota; add/edit/delete tramite scheda movimento.
- Metodi e percentuali fee codificate in revenueMethods della 6.0.5: **Carta 0%, Contanti 0%, Uber 7%, FreeNow 10,4%, ITTaxi 0%, WeTaxi 0%, ChiamaTaxi 0%, AppTaxi 0%, Altro 0%**. Le percentuali sono parametri del programma, **non garanzia delle commissioni contrattuali attuali**.
- Ai fini della stima: Carta/Contanti/piattaforme elencate sono indicati come taxable:true; other come taxable:false. Carta e piattaforme sono traced:true, contanti e other false.
- totals() aggrega ricavi lordi, fee di piattaforma, ricavi netti e saldo operativo; commissione calcolata per movimento come amount * fee / 100.
- Nel salvataggio, coherenceReasonsForDate() blocca un incasso se sul giorno sono presenti Riposo Comunale, ferie/permessi o riposo/assenza esplicita; work autorizzato può disattivare il blocco relativo. Valutare il comportamento effettivo delle sovrapposizioni prima di cambiare la precedenza delle regole.
- I turni suggeriti nei movimenti derivano dal calendario, ma l'utente può scegliere un valore differente.

#### 4.3 Spese, pianificazione e promemoria (D)
- Categorie: Carburante, Canone, Manutenzione, Gomme, Assicurazione, Lavaggio, Pedaggi, Commercialista, Revisione, F24 Inps, F24 Irpef, F24 Inail, Altro.
- Stati: **paid**, **planned**, **cancelled**. Le **spese pagate** riducono il margine del periodo; le pianificate sono conteggiate separatamente e le annullate non contribuiscono al saldo operativo.
- Nuova spesa: in data futura si propone planned, in data corrente/passata paid (salvo scelta manuale).
- Promemoria delle spese pianificate **5 giorni e 1 giorno prima**: banner nell'app, permessi di notifica browser ove supportati, memoria degli avvisi già mostrati. Controllo all'apertura, al ritorno in primo piano e con intervallo orario; **non presumere notifiche push server-side quando l'app è chiusa**.
- **Decisione 6.0.2:** una spesa registrata durante ferie o riposo **non è di per sé un alert bloccante** della chiusura mese. Le spese pianificate non confermate restano invece bloccanti.

#### 4.4 Home: Giorno, Mese, Anno (D/R)
- Unica barra su una riga per **Periodo** (Giorno/Mese/Anno), selettore di data con navigazione, e **Mostra** (Tutto/Incassi/Spese), anche su schermi stretti. Non devono accavallarsi; comprimere gli elementi e preservare la leggibilità.
- **Giorno:** contesto turni/assenze, elenco movimenti, importi e filtri.
- **Mese:** calendario da 7 colonne, ogni data con importi pagati/pianificati, eventi, ferie/riposi/turni, icona matita. Deve essere **completamente contenuto nel viewport senza scrolling orizzontale**. Le celle non hanno bordi colorati per segnalare ferie comunali spostate o altre modifiche.
- **Anno:** panoramica dei 12 mesi, totali e indicatori di ferie/riposi/modifiche; click sul mese apre la vista mensile.
- Mese chiuso: sfondo **grigio uniforme su tutti i giorni** in vista Mese; **riquadro mensile grigio** e badge «Chiuso» in vista Anno.
- Eventi **Turno previsto senza incassi** per un giorno passato con turno ufficiale disponibile, senza ricavi e senza assenze: il messaggio appare **in luogo dell'evento turno** e dispone della matita per registrare una classificazione reale. Non creare automaticamente un «Riposo Aggiuntivo» soltanto per assenza di ricavi. Se manca anche il turno, il messaggio è «Nessuna attività registrata».
- Per giorno odierno/futuro, giorno passato con incassi e turno non mascherato da assenza, il turno può apparire normalmente. **Nessun turno ufficiale visualizzato in un giorno con ferie/permessi/riposi effettivi.**
- I highlight **gialli** degli alert di coerenza sono **transitori**: solo dopo click su un alert nel Consuntivo, con le date/elementi specifici; si annullano lasciando il calendario, cambiando periodo o mese, o risolvendo l'anomalia. Non evidenziare automaticamente tutti gli alert senza click (regola 6.0.4, che sostituisce quella transitoria 6.0.3).
- Footer/banner della **baseline 6.0.5** deve mostrare **6.0.5** in Impostazioni → Dati. Per la candidata 7.0.0 la versione visibile, script, cache, documentazione e standalone dovranno coincidere **solo quando la build esisterà e avrà superato i test**.


#### 4.4.1 Periodo e navigazione sincronizzati (`N7`)
- Il selettore di data del **Giorno** deve visualizzare, in lingua italiana, giorno numerico, abbreviazione alfabetica del mese e anno numerico, per esempio **`12 Dic 2026`**. Se il controllo di input nativo continua a rendere `12/15/2026` o `15/12/2026` secondo il browser, offrire un'etichetta di presentazione italiana esplicita, lasciando l'input data accessibile e funzionale.
- Giorno, Mese e Anno devono condividere **un'unica data di riferimento** (data ISO locale `YYYY-MM-DD`) e derivare da essa rispettivamente giorno preciso, `YYYY-MM` e anno. Esempio: selezionare il **12 dicembre 2026** in Giorno e passare a Mese deve aprire **dicembre 2026**; passare ad Anno deve aprire **2026**; tornare a Giorno deve conservare il 12 dicembre, non tornare a oggi o a una data precedente.
- Se si naviga direttamente tra mesi o anni, aggiornare coerentemente la data di riferimento mantenendo, dove possibile, il giorno numerico selezionato; se il giorno non esiste nel nuovo mese (es. 31 → febbraio), usare l'ultimo giorno valido del mese di destinazione e mantenere stabilità durante gli ulteriori cambi di vista.
- Le frecce precedenti/successive muovono **di un giorno** in Giorno, **di un mese** in Mese, **di un anno** in Anno. Il click su una cella giorno/mese imposta la data di riferimento appropriata. Il filtro **Mostra: Tutto/Incassi/Spese** resta indipendente dall'intervallo; non deve spostare la selezione temporale.
- Tutti i totali, badge, calendario, chiusure, turni e KPI devono utilizzare il medesimo periodo attivo. Evitare errori di fuso UTC che anticipano o posticipano il giorno visualizzato.

#### 4.4.2 Cinque indicatori Home (`N7`; layout da immagine fornita)
Sotto la barra **Periodo / Giorno–Mese–Anno / Mostra** inserire **cinque riquadri compatti** nell'ordine e con le etichette della schermata di riferimento: **Giorni lavorati**, **Ore lavorate**, **Incassi**, **Spese pagate**, **Saldo**. L'immagine mostra nel giorno senza attività i valori rispettivamente **`0`**, **`0 h`**, **`0,00 €`**, **`0,00 €`**, **`0,00 €`**. Riprodurre l'impostazione visiva senza aggiungere per default un sesto riquadro.

| Indicatore | Regola funzionale richiesta per 7.0.0 |
| --- | --- |
| **Giorni lavorati** | Conteggio delle **date uniche di servizio** con scheda di turno `kind='shift'`, `closed:true` e durata effettiva valida e positiva. Non contare un turno soltanto previsto, aperto o un giorno di ferie/riposo; deduplicare più record dello stesso giorno. Il numero di schede chiuse può differire dai giorni lavorati quando vi sono più turni nella stessa data; per preservare il requisito storico di “turni chiusi”, renderlo disponibile nel dettaglio/tooltip del KPI oppure definire il criterio univoco nel modello di dominio, senza aggiungere un sesto KPI non richiesto. |
| **Ore lavorate** | Somma delle **durate effettive registrate** (`startTime`, `endTime`) per le schede di turno chiuse nel periodo; usare `shiftDurationHours()` e gestire il termine oltre mezzanotte. Non sommare la durata della matrice ufficiale come se fosse lavorata. Se una scheda chiusa è priva di orari validi, escluderne le ore dal totale e segnalare l'incompletezza nel dettaglio: il valore `0 h` non deve nascondere una misura sconosciuta. |
| **Incassi** | Totale importi lordi dei movimenti `revenues` del periodo selezionato, prima delle commissioni, secondo lo stesso aggregato già usato nella Home/Consuntivo. Denominazione “Incassi” e tooltip devono chiarire “lordi”, quando serve. |
| **Spese pagate** | Somma di `expenses.amount` per record con `status:'paid'` e data nel periodo, **escludendo** `planned` e `cancelled`. |
| **Saldo** | **Incassi netti da fee piattaforma − Spese pagate** sul medesimo periodo, in coerenza con `totals()` e con il saldo operativo della 6.0.5; non confonderlo con stime fiscali, contributi o disponibilità bancaria. |

- In **Giorno** contare esclusivamente la data selezionata; in **Mese** tutte le date del mese selezionato; in **Anno** l'intero anno selezionato. Attribuire l'intero turno alla **data di inizio del servizio** per giorni lavorati e ore anche se termina dopo mezzanotte, evitando doppi conteggi tra giorni/mesi/anni.
- Usare i valori correnti al variare di data, periodo, filtro e in seguito a salvataggio/riapertura di turno o modifica di incassi/spese. Il filtro **Mostra** riguarda la visibilità della lista movimenti e non deve azzerare arbitrariamente KPI che hanno una semantica fissa.
- Valori monetari con `it-IT`, virgola decimale, due cifre, spazio e simbolo `€`; ore con `h`, gestione dei decimali quando servono; saldo negativo visibile con segno. A zero mostrare valori espliciti, non celle vuote. Mantenere in viewport i cinque KPI su iPhone tramite adattamento responsive senza troncamento dei valori.
- I conteggi non devono includere turni futuri programmati né presumere che un incasso, da solo, dimostri che il turno sia stato lavorato o chiuso. Qualsiasi dato demo chiuso deve rispettare la stessa regola dell'utente reale.

#### 4.5 Turnazione taxi Roma 2026/27 (D)
  
**Fonte normativa incorporata:** Determinazione Dirigenziale Roma Capitale **QG/2926/2025 del 18 dicembre 2025**, con disciplina **2026-01-10–2027-01-15** (10 gennaio 2026–15 gennaio 2027). Le regole vanno trattate come **versionate per periodo**, non estese automaticamente al 2027 successivo. Fuori intervallo getShift() ufficiale restituisce null, salvo modalità bypass.
- **Gruppo licenza:** groupForLicense(n) = ((n - 1) % 20) + 1 per numero positivo; gruppi **1–20**.
- **Rotazione:** matrice ROTATION di **20 settimane × 20 gruppi** trascritta dalle **53 tabelle settimanali** del documento; le settimane partono di sabato dal 2026-01-10. Riga selezionata da weekIndex % 20, colonna dal gruppo di licenza. Il valore è un turno da T1 a T7, valido per la settimana sabato–venerdì.
- Turni: **T1 Mattina 1**, **T2 Mattina 2**, **T3 Intermedio**, **T4 Pomeriggio 1**, **T5 Pomeriggio 2**, **T6 Seminotte**, **T7 Notte**.
- Modalità alternativa morning / afternoon: turno fisso personalizzato («Mattina fissa»/«Pomeriggio fisso»), senza un T numerico; non inventare un orario ufficiale per queste modalità.  
**Matrice oraria (fasce riportate nel codice 6.0.5):**

| Turno | Feriale | Sabato/domenica | Periodi di riduzione |
| --- | --- | --- | --- |
| T1 Mattina 1 | 06:00–15:00 | 06:00–16:00 | 06:00–16:00 |
| T2 Mattina 2 | 07:00–16:00 | 07:00–17:00 | 06:00–16:00 |
| T3 Intermedio | 08:30–17:30 | 10:00–20:00 | 10:00–20:00 |
| T4 Pomeriggio 1 | 14:00–23:00 | 14:00–24:00 | 14:00–24:00 |
| T5 Pomeriggio 2 | 15:00–24:00 | 15:00–01:00 | 14:00–24:00 |
| T6 Seminotte | 17:00–02:00 | 17:00–03:00 | 17:00–03:00 |
| T7 Notte | 20:00–06:00 | 20:00–06:00 | 20:00–06:00 |


  
**Eccezione:** T6 **venerdì non in riduzione** 17:00–03:00; i giorni di riduzione nel codice sono **1–28 agosto 2026** e **24 dicembre 2026–12 gennaio 2027**. Orari con fine dopo mezzanotte vanno interpretati come giorno successivo. **Questi sono intervalli del turno previsti dalla matrice, non automaticamente ore lavorate effettive.**  
**Riposi Comunali:** non dedurli semplicemente dal numero di settimana o usare sempre tre gruppi. Il codice applica:

| Inizio settimana nel periodo | Regime | Fasce |
| --- | --- | --- |
| 10/01–18/04/2026 | riduzione ~33% | 3 |
| 25/04–31/10/2026 | riduzione ~25% | 4 |
| 07/11–21/11/2026 | riduzione ~33% | 3 |
| 28/11–19/12/2026 | riduzione ~25% | 4 |


  
A ciascun cambio di regime **la sequenza riparte da fascia 0**. Per licenze ordinarie con **3 fasce**: 1–2882, 2883–5766, 5767 e successive. Con **4 fasce**: 1–2162, 2163–4326, 4327–6488, 6489 e successive. Per licenze MU: con **3 fasce** 1–66, 67–134, 135–200; con **4 fasce** 1–50, 51–100, 101–150, 151–200. Nella fascia di stop selezionata: T1–T5 riposano sabato e domenica; T6–T7 domenica e lunedì; per il ruolo seconda guida il codice applica il ramo di riposo sabato/domenica. Il controllo viene omesso nei periodi di riduzione sopra indicati. Confrontare i casi normativi sulla copia PDF originale prima di qualsiasi modifica.  
**Regression test storico obbligatorio:** licenza **8076** deve risultare a Riposo Comunale **19–20 dicembre 2026** e **non** il 5–6 dicembre 2026: bug corretto dalla **5.6.0** sostituendo la rotazione erroneamente sempre a 3 fasce.  
**Ferie Comunali obbligatorie:** finestre automatiche legate alla classe licenza, con quattro fasce A–D:

| Fascia | Licenza ordinaria | MU | Agosto | Dicembre/gennaio |
| --- | --- | --- | --- | --- |
| A | 1–2162 | 1–50 | 01–07/08/2026 | 24–28/12/2026 |
| B | 2163–4326 | 51–100 | 08–14/08/2026 | 29/12/2026–02/01/2027 |
| C | 4327–6488 | 101–150 | 15–21/08/2026 | 03–07/01/2027 |
| D | 6489+ | 151–200 | 22–28/08/2026 | 08–12/01/2027 |


  
syncMandatoryHolidays() ricostruisce i periodi automatici, contrassegnandoli locked e source:'QG/2926/2025'. Le ferie personali non vengono sovrascritte. La variazione manuale di Ferie Comunali usa shiftExceptions.kind='reduction' con intervallo originale e sostitutivo, sostituendo la visibilità della finestra e **senza scrivere «Ferie Comunale spostata» nei giorni originari o segnalarli con un bordo**.  
**Ferie e permessi personali:** modificabili nelle Impostazioni, distinti dalle ferie automatiche; le ferie aggiuntive sono limitate a **30 giorni complessivi** (il codice conta le date uniche di ferie personali; i permessi sono conteggiati separatamente). Il turno non va mostrato in giorni di assenza. absenceType delle giornate non lavorate: additionalRest, sick, breakdown, other → Riposo Aggiuntivo, Malattia, Guasto, Altro.

#### 4.6 Scheda turno, stati e durata (D/R)
- Modifica del turno tramite **matita sul calendario**. Stati ammessi: **Non specificato** (nessun record), **Aperto** (record presente, closed:false), **Chiuso** (closed:true, closedAt). Non introdurre uno stato «modificato» distinto, né un pulsante Elimina turno.
- Campi: turno, **ora inizio**, **ora fine**, nota. Pulsante contestuale **Chiudi turno / Riapri turno** in basso a sinistra, accanto a **Annulla** e **Salva**; dopo chiusura il turno è evidenziato **verde scuro**. Niente box esplicativi ridondanti nella scheda.
- In apertura openCalendarEdit('shift', date), la funzione defaultShiftTimes() cerca l'orario nel turno ufficiale o in hoursForTurn(), converte 24:00 in 00:00 per input HTML, e adatta il termine in caso di limite della seconda guida.
- Se il turno cambia nel select, ricalcolare i default **finché l'utente non abbia digitato manualmente gli orari**. Non sovrascrivere una modifica esplicita. Preservare i dati già salvati e verificare anche l'editor di un cambio turno con hours:'Modifica calendario'.
- **Difetto aperto post-6.0.5:** la precompilazione era dichiarata ma non si verificava per il proprietario. Testare orari **prima della prima modifica**, dopo cambio turno, su record già salvato, con variazioni di regime, notte/24:00 e seconda guida; non limitarsi a test unitari della matrice.
- Durata effettiva: shiftDurationHours(start,end) calcola la differenza considerando mezzanotte. Il ruolo secondDriver blocca salvataggio/chiusura oltre il limite configurato nelle date di validità. Default: **4 ore dal 10/01 al 31/03/2026**; configurazione modificabile se cambiano le prescrizioni. Non interpretare T1–T7 come autorizzazione automatica a lavorare tutta l'ampiezza della fascia.


#### 4.6.1 Precompilazione della scheda turno: requisito correttivo (`N7`, difetto `D` aperto)
- All'apertura della scheda tramite matita, distinguere: **(a)** record di turno salvato: mostrarne prioritariamente gli orari effettivi; **(b)** nuovo turno in modalità bypass: proporre gli orari configurati in **Gestione turni** per Mattina o Pomeriggio; **(c)** nuovo turno ufficiale: proporre la fascia oraria T1–T7 pertinente a data, giorno settimana e riduzione; **(d)** turno senza fascia applicabile: non inventare un orario e indicare che è da compilare.
- L'ordine di precedenza è **orario salvato e intenzionalmente personalizzato > configurazione bypass selezionata > fascia ufficiale > nessuna proposta**. Non sovrascrivere valori digitati manualmente; se il selettore turno cambia prima di una modifica manuale, aggiornare la proposta in base al turno selezionato. Se i campi sono già stati modificati, l'utente deve poter decidere di ripristinare gli orari proposti senza perdita silenziosa.
- Gli orari personalizzati in Impostazioni devono apparire **effettivamente nei campi `ora inizio` e `ora fine`** della scheda turno, non solo nella descrizione. I valori in scheda sono ulteriormente modificabili per quel servizio senza alterare automaticamente i default globali del bypass.
- Salvare e riaprire deve restituire gli stessi orari e stato; la chiusura deve registrare `closed:true` e `closedAt` corretto senza cambiare inavvertitamente la durata. Se un turno chiuso è aperto solo per modificare la nota, non rigenerare `closedAt` (correzione da convalidare con il proprietario sul comportamento esatto), e non trasformarlo in una giornata senza incassi.
- Convertire per input HTML `24:00` in `00:00` senza perdere l'informazione di fine oltre mezzanotte; verificare T5, T6 e T7, venerdì e periodi speciali. Applicare in fase di salvataggio i vincoli della seconda guida.
- È **obbligatorio un test browser DOM**: i test unitari della funzione `defaultShiftTimes()` da soli non chiudono il difetto segnalato nella 6.0.5. Valutare l'interazione tra `openCalendarEdit`, render successivi, listener del select e caricamento del record.

#### 4.6.2 Gestione dei turni chiusi senza incassi (`D`/`V`)
Se esiste un record di turno chiuso e valido, mantenere il badge/stato **Chiuso** verde scuro anche quando i ricavi del giorno sono zero. La frase **«Turno previsto senza incassi»** è un avviso per il turno **ancora non registrato/da classificare**, non deve cancellare la presenza di un turno effettivamente chiuso. Verificare entrambe le viste Giorno e Mese, senza dedurre assenze dall'assenza di ricavi.

#### 4.7 Seconda guida e contabilizzazione (D/R)
- Attivazione esplicita, utente **Titolare** o **Seconda guida**, compenso imponibile mensile configurabile, mesi di assegnazione per anno.
- Se il profilo è **titolare** e la seconda guida è attiva, il compenso imponibile viene sommato alla base fiscale **solo nei mesi assegnati**. Se il profilo è la **seconda guida**, tale compenso **non** viene sommato agli incassi del suo consuntivo.
- I limiti orari sono impostazioni per periodo e ruolo, non vincoli applicati indiscriminatamente al titolare. Rispettare riposi/ferie della licenza anche in presenza di seconda guida.

#### 4.8 Consuntivo e fiscalità (D/R)
- Selezione anno e intero anno/mese; totals() separa ricavi imponibili, fee piattaforma, spese paid e spese planned, e calcola un margine operativo.
- **Forfettario:** aliquota sostitutiva **5%** nei primi 5 anni di attività, **15%** dal sesto, calcolata dall'anno di inizio; coefficiente redditività configurabile (demo 67%). Base imponibile stimata da incassi imponibili + compenso seconda guida, moltiplicata per coefficiente; INPS stimato e sottratto alla base per imposta sostitutiva. Parametri INPS 2026 presenti nel codice: reddito minimale **18.808 €**, soglia **56.224 €**, contributo minimo artigiani **4.521,36 €** / commercianti **4.611,64 €**, aliquote **24% / 24,48%** e riduzione opzionale **35%**. **Non sono parametri da riutilizzare in anni futuri senza aggiornamento normativo.**
- **Ordinario:** decisione utente nella 6.0.0: nelle Impostazioni mostrare soltanto **Anno inizio attività** e **Regime fiscale**; nel Consuntivo mostrare il banner **«ORDINARIO · IRPEF PROGRESSIVA»**, senza stima fiscale dettagliata. Il codice recuperato contiene funzioni per calcoli IRPEF progressivi (scaglioni 23/33/43% con limiti 28.000/50.000 €) e oneri/detrazioni, **ma renderReport() ritorna anticipatamente in regime ordinario** dopo il banner; non presentare quelle funzioni latenti come un report ordinario effettivamente esposto nella 6.0.5. L'immagine storica del proprietario è il riferimento per la UI.
- **Registro corrispettivi:** generazione HTML da stampare/salvare in PDF tramite window.open() e window.print(), formato A4, una pagina per mese (12 per l'anno), intestazione con anagrafica/Partita IVA se presente e valori giornalieri. Non è una pipeline PDF server-side.
- Tutte le stime sono **gestionali e non sostituiscono il commercialista**; mantenere il disclaimer.

#### 4.9 Controlli di coerenza e chiusura mese (D/R)
  
Il mese viene chiuso dal Consuntivo. La funzione monthClosureChecks(month) raggruppa:

| Controllo | Severity in codice | Comportamento |
| --- | --- | --- |
| unclosed — Turni non chiusi | **blocking** | Giorni con turno previsto senza record chiuso |
| planned — Spese non confermate | **blocking** | Spese ancora pianificate |
| revenueAbsence — Incassi durante ferie/riposi | **blocking** | Incassi incompatibili con assenze effettive |
| duration — Limite ore seconda guida | **blocking** | Turno oltre il limite giornaliero configurato |
| unclassified — Turni previsti senza incassi | **warning** | Giorni passati senza incassi da verificare, senza trasformazione automatica in ferie |


  
**Non includere «spese durante riposi/ferie» fra i blocchi**: richiesta esplicita 6.0.2. Qualsiasi nuova regola deve essere concordata e distinta dalle regole della baseline.
- Il sistema propone il **mese aperto più vecchio** nell'intervallo storico dei dati; dopo la chiusura passa al successivo. Il **mese corrente e quelli futuri non si possono chiudere**.
- Gli alert con anomalie possono essere **cliccati** e portano al calendario mensile nella stessa applicazione, evidenziando soltanto date/elementi del controllo con **giallo**. Le evidenziazioni sono volatili (vedere §4.4).
- Blocchi attivi impediscono la chiusura; i warning vengono registrati, ma non impediscono automaticamente la chiusura. monthClosures[YYYY-MM] conserva closed, timestamp e warning. Mese chiuso: divieto di modificare movimenti e calendario interessati fino alla **riapertura esplicita** (con conferma).
- Testare sia la UI (pulsanti disabilitati) sia tutti i percorsi di salvataggio/modifica/cancellazione: il blocco non deve essere soltanto visivo.

#### 4.10 Inserimento vocale assistito (D/R)
- Avviabile con il microfono presso **Incasso/Spesa** o con **Compila con voce** nella scheda. Browser API: SpeechRecognition oppure webkitSpeechRecognition, lingua **it-IT**, risultato singolo, permesso microfono. In assenza di supporto, area testo manuale compatibile con la **dettatura della tastiera iOS**, poi pulsante **Interpreta testo**.
- Parser locale di testo, non un assistente cloud: extractVoiceAmount(), extractVoiceDate(), riconoscimento metodo incasso, categoria e stato spesa, turno e note. Gestisce simbolo **€** prima/dopo cifra, parola euro o assenza di valuta; virgola/punto, migliaia italiane, numeri dettati e centesimi.
- Esempi da preservare: Incasso 35 con Uber oggi → 35 €; Incasso €35 con Uber oggi → 35 €; Spesa 48 di carburante pagata con carta → 48 €; Spesa di 1.234,56 euro → 1.234,56 €; Spesa quarantotto euro → 48 €; Incasso di 35 euro e 50 centesimi → 35,50 €.
- Una data isolata (10/12/2026) non deve diventare importo. Escludere, per quanto possibile, numeri dei turni e date dai candidati importo.
- **Nessun salvataggio automatico**: l'utente controlla campi, eventuali ambiguità e clicca **Salva**. Non usare il riconoscimento vocale durante la guida; mostrare avvertenza di sicurezza.
- **Limitazione da verificare sul campo:** compatibilità effettiva Safari/PWA iPhone, permessi, lingua, rumore, importi in parole e casi con più numeri.

### 5. Scelte UI/UX e compatibilità mobile
- Layout desktop con sidebar; mobile con topbar e navigazione inferiore. Layout Impostazioni a riquadri **compatti e responsive**, senza grandi vuoti causati da colonne rigide.
- IPhone: per evitare l'ingrandimento automatico al focus usare **font-size almeno 16 px** sugli input, select e textarea; non disabilitare lo zoom accessibile dell'utente. Supportare viewport-fit=cover e env(safe-area-inset-top/right/bottom/left) per topbar, pulsanti e barra inferiore della PWA, così non finiscono sotto orologio/notch/Home indicator.
- Vista calendario: **7 colonne repeat(7,minmax(0,1fr))**, min-width:0, contenuti abbreviati e testo ridimensionato su schermi stretti. Mantenere sempre visibili tutte le colonne e le matite senza overflow laterale.
- Colori semantici: verde per turno, **verde scuro** per turno chiuso; grigio chiaro per «Turno previsto senza incassi»; grigio uniforme per mese chiuso; giallo solo per focus temporaneo di correzione dal Consuntivo; altre tinte per Ferie Comunali, riposi, ferie personali, spese e ricavi. Nessun bordo di cella usato per segnalare «ferie spostate».
- La classe CSS contiene varie stratificazioni storiche di override; refactoring graduale ammesso solo a parità di rendering su iPhone e desktop.

### 6. Cronologia decisionale da non perdere


| Versione | Modifiche stabilizzate o descritte |
| --- | --- |
| 5.4.0 | Nascondere turni durante ferie/permessi/riposi; nessun bordo o etichetta «Ferie Comunale spostata» nei giorni originali; pulizia demo; Impostazioni compatte |
| 5.5.0 | Input iPhone senza auto-zoom; safe areas della PWA; verifica assenza incassi demo nelle ferie |
| 5.6.0 | Corretti Riposi Comunali distinguendo 33%/25%, 3/4 fasce, test licenza 8076 |
| 6.0 Lab | Prototipo distinto **non** usato come baseline della linea 6.0 |
| 6.0.0 | Ripartenza da 5.6.0: Home su una riga, UI semplificata, ordinario solo banner, titolare/seconda guida, scheda turno e chiusura, coerenza e chiusura mese |
| 6.0.1 | Correzioni responsive, calendario senza bordi, selezione mese aperto più vecchio, link alert→calendario, no eliminazione turno, test T2 demo 7–10 dicembre |
| 6.0.2 | Sfondo grigio uniforme mesi chiusi, calendario a 7 colonne, niente box descrittivi turno, giornate senza incassi non classificate automaticamente, spese durante riposo non bloccanti |
| 6.0.3 | «Turno previsto senza incassi» con matita; modifica temporanea delle evidenziazioni gialle automatiche (**poi annullata**) |
| 6.0.4 | Giallo solo dopo click sul controllo, poi sparisce; prima dettatura voce assistita |
| **6.0.5** | Nascondere l'evento turno quando appare «Turno previsto senza incassi»; default orari da matrice; parser importi con/senza € e numeri in lettere |
| **Post-6.0.5 — ora requisiti della 7.0.0 pianificata** | Proprietario segnala default orari ancora difettoso e chiede ore lavorate e turni chiusi in Home. Le richieste successive per 7.0.0 aggiungono bypass configurabili, Home sincronizzata, demo coerente e i cinque KPI da screenshot (specificati in §3.4, §4.4, §4.6 e §7.2). |



### 7. Verifiche di accettazione per ripartenza
  
**Ogni release futura deve eseguire una suite automatica e una verifica visiva/operativa:**
- **Integrità baseline:** file presenti, script nell'ordine corretto, sintassi JS, HTML senza ID duplicati e selettori non risolti; versione coerente in UI, app.js, service worker, cache (attivitaxi-v6.0.5 nella baseline), standalone, manifest se necessario, README/changelog.
- **Dati:** create/login/logout; profili multipli isolati; migrazione da taxiLedgerV30; import backup vecchio e nuovo; round-trip export→import senza perdita; gestione IndexedDB PDF distinta.
- **Incassi e spese:** tutti i metodi e commissioni, contanti imponibili, «Altro» non imponibile, planned/paid/cancelled, promemoria T−5/T−1; divieti su giorno assente, non su spese durante assenze.
- **Turnazione:** matrice completa 53 settimane rispetto al PDF; licenza 8076 19–20/12 vs 5–6/12; gruppo demo 4578; T2 7–10/12/2026; cambio 3↔4 fasce; MU; agosto/inverno; T6 del venerdì, weekend, riduzione, orari oltre mezzanotte, bypass.
- **Precompilazione:** aprire matita turno su T2 feriale, T2 weekend, T2 periodo di riduzione, T6 venerdì, T7; controllare valori realmente visibili nei campi; cambiare select; non sovrascrivere orari editati; mantenere valori su riapertura; non superare limiti seconda guida.
- **Assenze:** ferie comunali A–D; spostamenti originario/sostitutivo senza bordo/testo storico; 30 giorni ferie personali; permessi; riposi, malattia e guasto; nessun turno in giornate assenti; work autorizzato.
- **Home:** Giorno/Mese/Anno, filtri, chiusure grigie, sette colonne su viewport 320/360/390 e desktop, riga Periodo/Giorno/Mostra, etichetta «Turno previsto senza incassi» senza doppio turno, mascheramento turno durante assenze.
- **Chiusure mese:** blocchi vs warning; mese corrente/futuro non chiudibile; mese aperto più vecchio; blocco di edit e cancellazione; riapertura; alert cliccabili e highlight giallo temporaneo.
- **Fiscalità:** forfettario 5→15% e INPS 2026; titolare vs seconda guida nei mesi assegnati; ordinario **solo banner**, senza report dettagliato; registro A4 12 pagine annuali.
- **Voce:** tutti i casi di VERIFICA-v6.0.5.md, incluse € prima/dopo, numeri senza valuta, migliaia, «centesimi», date isolate e più numeri; validazione e consenso dell'utente prima di salvare; prova reale iPhone.
- **Offline/PWA:** installazione e aggiornamento service worker, reset vecchie cache, primo avvio offline dopo installazione, nav iOS sotto notch e Home indicator, input a 16 px, microfono e notifiche con permessi negati/non disponibili.
- **Non regressione:** verificare dati del demo e saldo su set fixtures identici fra baseline e release candidata. Non garantire funzionamento solo perché la sintassi passa.

#### 7.1 Profilo demo/fixture 6.0.5 (D; dati storici, non seed 7.0.0)
- Nome: **Luca Bianchi · demo licenza 4578**, accesso test senza password, seedVersion storico demo-licenza-4578-2026-v5-v6.0.1.
- Dataset incorporato: **1.525 incassi**, **286 spese** (di cui **282 pagate** e **4 pianificate**), **2 ferie personali** (7–11 aprile e 12–16 ottobre 2026), nessuna eccezione turno precaricata. Ricavi simulati dal **1 gennaio al 3 dicembre 2026**.
- Il dataset letto non contiene incassi nelle due ferie personali e nella finestra delle Ferie Comunali di licenza 4578 (15–21 agosto); removeTestRevenuesDuringAbsences() elimina inoltre incassi demo coincidenti con ferie/periodi comunali all'accesso/upgrade. **Confermare su build originale anche l'assenza di incassi in Riposo Comunale**: la funzione di pulizia citata filtra ferie, non tutti i riposi settimanali.
- Il **7–10 dicembre 2026** non presenta incassi nel dataset, ma il calendario deve calcolare il **T2 Mattina 2**; la UI mostra soltanto **«Turno previsto senza incassi»**, non il turno duplicato e non una falsa assenza. Non inferire che «senza incassi» equivalga a «non lavorato».


#### 7.2 Dataset dimostrativo previsto per la 7.0.0 (`N7`)
- Conservare il profilo **Luca Bianchi, licenza 4578**, come utenza demo separata dai profili reali. Rigenerare/aggiornare il dataset di esempio con **dati simulati coerenti fino al 12 dicembre 2026 incluso**: incassi, tipologie di pagamento, spese, turni, ferie, permessi e riposi. Non creare date successive al 12 dicembre in un seed dichiarato “fino al 12”. Le quantità storiche di §7.1 (1.525 incassi, 286 spese, ecc.) descrivono **solo il seed 6.0.5** e non vanno presentate come conteggi del nuovo seed senza generazione e verifica.
- La distribuzione dei **metodi di incasso deve variare realmente per giornata e numero di transazioni**: giorni con uno, più o nessun incasso; combinazioni realistiche e diverse di contanti, carte, Uber, FreeNow e altri metodi; non imporre “un movimento per ogni metodo ogni giorno”. Valori e fee devono rispettare i parametri `revenueMethods`; date, importi e aggregati devono essere riconciliabili.
- Le giornate con ferie comunali, ferie/permessi personali, Riposi Comunali e assenze non derogate **non devono contenere incassi incompatibili**. Evitare record lavoro nei giorni non lavorabili, tranne dove una regola esplicita di autorizzazione lo consenta. Non assegnare automaticamente “Riposo Aggiuntivo” a ogni giornata senza incasso.
- **Tutti i turni di lavoro sino al 10 dicembre 2026 incluso** devono avere schede turno con orari effettivi coerenti, `closed:true` e timestamp di chiusura; le giornate senza lavoro per assenza/riposo non richiedono una falsa chiusura turno. Un giorno chiuso senza incassi è ammesso se la simulazione è plausibile; deve restare chiaramente identificato come turno chiuso.
- **Tutti i mesi pregressi fino a novembre 2026 incluso** devono risultare **chiusi** in `monthClosures`, con `closedAt`, senza controlli bloccanti ancora aperti, e devono essere immutabili fino alla riapertura esplicita. **Dicembre 2026 è il mese corrente** al momento della specifica (15 dicembre 2026): non deve essere chiuso anticipatamente, anche se i turni fino al 10 dicembre risultano chiusi. “Fino al 10 dicembre” si riferisce ai turni, non alla chiusura dell'intero mese di dicembre. Non chiudere gennaio 2027 o periodi futuri.
- **11 e 12 dicembre** devono avere attività o assenze coerenti con l'intento di simulazione e con la normativa; non attribuire loro una chiusura obbligatoria in assenza di richiesta. Il caso storico **7–10 dicembre: turno ufficiale T2 Mattina 2** rimane un test della matrice, ma il nuovo dataset non è obbligato a preservare la precedente assenza totale di incassi di quei quattro giorni, purché si mantenga **una fixture separata** per verificare “Turno previsto senza incassi”. Non usare il demo modificato per invalidare involontariamente quel test storico.
- Il rinnovo dei dati demo deve essere **idempotente e circoscritto esclusivamente al profilo demo**, con seedVersion nuovo e strategia di migrazione/reset chiara: mai sostituire un profilo utente reale, né sovrascrivere senza avviso modifiche manuali apportate al demo. La chiusura dei mesi nel seed non deve derivare da bypass nascosti ai controlli dell'app.
- Verificare matematicamente: nessun incasso in assenza non autorizzata, date incluse nel limite, distribuzione dei metodi non deterministica per giorno ma riproducibile con seed esplicito nei test, perimetro delle commissioni, continuità import/export, e KPI Home pari alla somma effettiva delle registrazioni. **Non dichiarare queste verifiche superate finché non esiste il dataset 7.0.0.**

### 8. Rischi e debiti tecnici da verificare prima di nuove funzionalità
- **Critico / UX:** precompilazione orari segnalata come guasta dopo il rilascio. Riprodurre sul codice originale e dispositivo, prima di affidarsi al changelog.
- **Critico / dati:** localStorage non cifrato, credenziali con singolo SHA-256 salato, perdita del browser/dispositivo e rischio import sovrascrittivo. Migliorare solo con migrazione esplicita, senza perdere gli account locali.
- **Critico / continuità:** artefatti di precedenti sessioni sono risultati irrecuperabili; il repository e un archivio ZIP **versionato con checksum** devono essere la fonte di verità, mai la sola chat. Non rilasciare «6.0.6» come derivazione dalla 6.0.5 se non si è in possesso della build 6.0.5 autentica.
- **PWA:** il fetch nel service worker usa rete-prima con fallback a cache e index.html; verificare gli errori di rete, i limiti cache, l'eviction, le risposte cross-origin e aggiornamenti atomici per non mescolare release.
- **Dati fiscali e normativi:** regole turni valide solo per la finestra 2026/27 e parametri fiscali hardcoded 2026; aggiornare su fonti ufficiali, con test e distinzione anno/regime. Il PDF utente caricato cambia il documento consultabile, **non necessariamente le regole codificate in shift-data.js**.
- **Consuntivo ordinario:** esistono formule latenti, mentre il requisito finale espone solo banner; evitare di abilitare accidentalmente il vecchio report nel refactoring.
- **Calendar UX:** la soppressione di turni in assenze e giorni senza incassi può nascondere informazioni valide; separare modello di calendario dalla logica di presentazione e testare i casi di precedenza.
- **Backup:** distinguere il JSON del profilo dal PDF in IndexedDB e dalle impostazioni browser; verificare le dimensioni/localStorage quota, le importazioni legacy e la consistenza post-aggiornamento.
- **Codice monolitico:** app.js è denso e intreccia stato, rendering, fiscalità e parser; introdurre test automatizzati e un refactor progressivo per responsabilità, senza riscrittura totale o cambi di schema impliciti.
- **Dettatura:** supporto browser non universale e parser euristico ambiguo, soprattutto con più numeri. Convalida e conferma manuale restano obbligatorie.

### 9. Procedura di sviluppo/rilascio permanente
- **Congelare il punto di partenza:** identificare ZIP autentico 6.0.5, file originali, SHA-256, commit/tag Git e screenshot comportamentali. Non usare gli estratti testuali di un archivio come sorgenti per una release.
- **Caricare o clonare il repository** e confrontarlo con la baseline. Qualora sia già più recente, creare un branch separato da commit/tag 6.0.5 o chiedere quale versione usare; non fare downgrade silenziosi.
- **Aprire e leggere tutte le sorgenti**, manifest, sw.js, changelog e PDF ufficiale. Redigere una mappa delle funzioni e una matrice di test. Verificare per primi i difetti aperti.
- **Lavorare in Git** con branch per intervento, commit piccoli, tag vX.Y.Z, CHANGELOG, test e decisioni esplicite. Conservare il dato di baseline e prove visive.
- **Non modificare automaticamente gli account degli utenti:** prima di distribuire eseguire export backup JSON. Le migrazioni vanno rese idempotenti e testate contro i profili delle versioni precedenti.
- **Produrre due artefatti coerenti:** ZIP completo per GitHub Pages e standalone HTML. Aggiornare stringa versione, cache PWA, guide e SHA-256; validare contenuto e avvio di entrambi.
- **Pubblicare GitHub Pages:** caricare i file **nella root** del branch main, Settings → Pages → Deploy from a branch → main → /(root), attendere deploy e forzare reload/riapertura PWA; se su iPhone persiste cache precedente, rimuovere/reinstallare solo dopo aver garantito l'esportazione dei dati locali.
- **Archiviare ogni release** in un repository/tag e in una copia indipendente: ZIP, standalone, changelog, guida di deploy, test/QA, screenshot, eventuali fixtures e checksum. Usare filename con numero versione; non sovrascrivere la release precedente.
- **Consegna con report di verifica reale:** quali test automatici, browser/viewport e dispositivi sono stati effettivamente eseguiti; quali sono rimasti solo documentati o non testati. Non dichiarare superato un test su iPhone se non è stato eseguito su iPhone.
### 10. Evoluzione concordata per 7.0.0 (stato: DA SVILUPPARE)

**Richieste confermate dopo la baseline 6.0.5, ora parte del contratto funzionale 7.0.0:**
- **Correggere davvero la precompilazione di orari in Scheda turno** su tutti i flussi, con regressioni funzionali UI e non solo test di hoursForTurn().
- **Aggiungere indicatori discreti in Home (Giorno/Mese/Anno)**: (a) numero di **turni chiusi** = giornate con record shiftExceptions.kind='shift' e closed:true nel periodo, deduplicate per data; (b) **ore effettivamente lavorate** = somma delle durate tra startTime e endTime dei turni chiusi nel periodo, gestendo fine oltre mezzanotte. Definire esplicitamente casi di turni multipli, orari mancanti, riposi autorizzati e date di attribuzione senza inventare i risultati. Mostrare 0/«—» quando il dato non è disponibile e non confondere ore previste con ore effettive.  
I due bisogni storici sono ora ricondotti ai cinque riquadri richiesti dalla schermata (§4.4.2). Restano da verificare in collaudo i casi ambigui, in particolare più turni nello stesso giorno e orari mancanti. Il documento non attesta l’implementazione del contratto.

### 11. Materiale indispensabile per implementazione e collaudo
- File sorgenti **originali** del pacchetto 6.0.5 (elenco §2.2), **non** soltanto uno ZIP indicizzato o copie incollate dalla risposta.
- Documento corrente AttiviTaxi-SPECIFICHE-COMPLETE-v6.0.5.md e il prompt AttiviTaxi-PROMPT-NUOVA-CHAT-v6.0.5.md.
- Copia di turni-ufficiali-2026.pdf e screenshot di riferimento per il regime ordinario (se disponibile), oltre a screenshot su iPhone dei difetti riscontrati.
- Eventuale branch/tag autentico v6.0.5, checksum e commit, e un **backup JSON di esempio anonimizzato** (mai credenziali reali o dati personali non necessari).  
**Criterio di successo del passaggio:** la nuova chat sa distinguere architettura attuale, regole da non rompere, difetti aperti e richieste future; verifica i sorgenti prima di proporre modifiche e produce release recuperabili senza dipendere dal contesto di una chat precedente.


### 12. Matrice di accettazione specifica della 7.0.0

Tutte le prove sotto sono **da eseguire** su una futura build candidata; nessuna è presentata come superata. Integrano (non sostituiscono) la suite completa di §7.

| ID | Requisito | Scenari di test obbligatori | Esito atteso | Stato |
| --- | --- | --- | --- | --- |
| AT7-01 | Configurazione bypass Mattina | Abilita Mattina; visualizza 07:00–15:00; modifica 06:30–14:30; salva, riapri e riloggati | Persistenza del default e visibilità nella scheda turno | Da testare |
| AT7-02 | Configurazione bypass Pomeriggio | Abilita Pomeriggio; visualizza 15:00–23:00; modifica 16:00–00:00 e riapri | Preservati valori modificabili; mezzanotte interpretata correttamente | Da testare |
| AT7-03 | Nessuna interferenza tra modalità | Mattina personalizzata → Pomeriggio personalizzata → official → ritorno a Mattina | I default delle due modalità restano distinti; official usa T1–T7 | Da testare |
| AT7-04 | Precompilazione visibile | Scheda nuova per T2 feriale, T2 sab/dom, T6 venerdì, T7, riduzioni e bypass | Campi DOM di inizio/fine popolati correttamente | Da testare |
| AT7-05 | Orari salvati e manuali | Cambia turno prima/dopo digitazione, salva, chiudi, riapri, modifica nota | Nessuna sovrascrittura accidentale, `closedAt` stabile se il turno rimane chiuso | Da testare |
| AT7-06 | Seconda guida | Limite 4 h nel periodo 10/01–31/03/2026 e bypass con durata eccedente | Validazione salva/chiudi coerente con limite configurato | Da testare |
| AT7-07 | Home: sincronizzazione | Giorno 12 Dic 2026 → Mese → Anno → Giorno; passaggio 31 gen → feb; frecce | 12 dicembre / dicembre / 2026 coerenti; clamp mese corto | Da testare |
| AT7-08 | Formato data | iPhone Safari/PWA, desktop, localizzazione e focus input | Label visibile tipo `12 Dic 2026`, controllo accessibile | Da testare |
| AT7-09 | KPI Giorni e Ore | Turno chiuso senza incassi, aperto, overnight, due record stessi giorno, record senza orari, ferie | Solo giornate lavorate effettive; ore sommate da orari validi, niente doppio conteggio | Da testare |
| AT7-10 | KPI economici | Incasso carta, Uber con fee, spesa paid/planned/cancelled, saldo negativo | Incassi lordi, Spese pagate, saldo operativo netto concordanti con `totals()` | Da testare |
| AT7-11 | KPI e responsività | Giorno/Mese/Anno, filtro Mostra, iPhone 320/360/390 px, desktop | Cinque riquadri leggibili, numeri/segni corretti, nessun overflow | Da testare |
| AT7-12 | Demo distribuzione | Seed sino 12/12/2026; analisi metodi e numero di incassi per data | Variabilità e coerenza; nessuno schema 1-per-metodo-per-giorno | Da testare |
| AT7-13 | Demo chiusure | Controlla giorni sino 10/12; mesi fino 11/2026; dicembre | Turni lavorati sino 10/12 chiusi; mesi storici chiusi; dicembre aperto | Da testare |
| AT7-14 | Demo assenze | Ferie e Riposi Comunali licenza 4578, ferie personali, 7–10 dicembre in fixture separata | Nessun ricavo in assenza non autorizzata; regressione T2 e avviso senza doppio turno | Da testare |
| AT7-15 | Versioning e conservazione | Backup 6.0.5, import/export, seedVersion, assets, cache, standalone, ZIP | Nessuna perdita di profili; due artefatti equivalenti; cache 7.0.0 corretta | Da testare |
| AT7-16 | Chiusura mensile e UI | Warning/blocchi, cambio vista, click alert, verde scuro e grigio mesi | Tutte le precedenze e i divieti della baseline ancora rispettati | Da testare |

#### 12.1 Criteri di accettazione e di rilascio
- Lo sviluppo **parte da sorgenti autentici 6.0.5**, non dalla 6.0 Lab, Rebuild, successive release o ricostruzioni testuali. Il codice e il PDF originale della turnazione devono essere identificati e congelati prima di modificare le funzioni.
- Tutti i casi AT7-01–AT7-16 e le regressioni baseline rilevanti devono essere riportati con prova verificabile; distinguere test statici, automatizzati DOM, test in browser, Safari/iPhone reale, offline/PWA e test non eseguiti. Un test isolato degli orari non chiude il difetto UI.
- I dati utente non possono essere cancellati o migrati in modo distruttivo. Confrontare un backup anonimizzato precedente e successivo e gestire cache service worker tra versioni.
- Versionare con `7.0.0` **solo gli artefatti effettivamente prodotti** (`app.js`, indicazioni UI, `sw.js`/cache, standalone, changelog, guide e pacchetto ZIP), con checksum dell'archivio, commit/tag identificabile e test documentati. Non assegnare uno stato di release completata sulla base delle sole specifiche.
- Il caricamento/pubblicazione su GitHub Pages richiede un intervento distinto e verificato; questa specifica non equivale ad autorizzazione o evidenza di deploy.

### 13. Stato di attuazione al 15 dicembre 2026

| Oggetto | Stato documentale | Stato di esecuzione |
| --- | --- | --- |
| Baseline 6.0.5 | Documento funzionale/tecnico disponibile; audit precedente disponibile | Baseline di riferimento; difetto precompilazione ancora aperto |
| Bypass 07:00–15:00 e 15:00–23:00 editabili | **Requisito 7.0.0 definito** | **Non verificato né dichiarato implementato** |
| Home sincronizzata e data `12 Dic 2026` | **Requisito 7.0.0 definito** | **Non verificato né dichiarato implementato** |
| Demo sino al 12/12, turni sino al 10/12, mesi storici chiusi | **Requisito 7.0.0 definito** | **Dataset 7.0.0 non generato/validato** |
| Cinque KPI da screenshot | **Requisito 7.0.0 definito** | **Non verificati né dichiarati implementati** |
| ZIP, standalone e pubblicazione 7.0.0 | Procedura e criteri descritti | **Non disponibili: i tentativi precedenti non sono riusciti; nessun deploy attestato** |

**Fine delle specifiche: questo documento è un contratto progettuale, non una dichiarazione di completamento della 7.0.0.**


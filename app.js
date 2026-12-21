(() => {
  'use strict';

  const STORAGE_KEY = 'taxiLedger.accounts.v2';
  const SESSION_KEY = 'taxiLedger.session.v2';
  const APP_VERSION = '9.0.0';
  const TEST_PROFILE = window.TAXI_TEST_PROFILE || null;
  const shiftRules = window.TAXI_SHIFT_RULES;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, '0');
  const localISO = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = localISO();
  const currentMonth = today.slice(0, 7);
  const currentYear = today.slice(0, 4);
  const monthNames = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
  const INPS_2026 = {
    minimumIncome:18808,
    firstBandLimit:56224,
    reductionFactor:.65,
    artisan:{label:'Artigiani',minimumContribution:4521.36,rate:24},
    merchant:{label:'Commercianti',minimumContribution:4611.64,rate:24.48}
  };
  const IRPEF_2026 = [
    {limit:28000,rate:23},
    {limit:50000,rate:33},
    {limit:Infinity,rate:43}
  ];
  const revenueShiftOptions = ['Mattina 1','Mattina 2','Intermedio','Pomeriggio 1','Pomeriggio 2','Seminotte','Notte','Mattina fissa','Pomeriggio fissa','Turno rosa','Turno spezzato','Mattina','Pomeriggio','Altro'];
  const revenueMethods = {
    card:{label:'Carta',fee:0,traced:true,taxable:true},
    cash:{label:'Contanti',fee:0,traced:false,taxable:true},
    uber:{label:'Uber',fee:7,traced:true,taxable:true},
    freenow:{label:'FreeNow',fee:10.4,traced:true,taxable:true},
    ittaxi:{label:'ITTaxi',fee:0,traced:true,taxable:true},
    wetaxi:{label:'WeTaxi',fee:0,traced:true,taxable:true},
    chiamataxi:{label:'ChiamaTaxi',fee:0,traced:true,taxable:true},
    apptaxi:{label:'AppTaxi',fee:0,traced:true,taxable:true},
    other:{label:'Altro',fee:0,traced:false,taxable:false}
  };
  const revenueMethod = method => revenueMethods[method] || revenueMethods.other;
  const expenseCategories = ['Carburante','Canone','Manutenzione','Gomme','Assicurazione','Lavaggio','Pedaggi','Commercialista','Revisione','F24 Inps','F24 Irpef','F24 Inail','Altro'];
  const expenseStatusMeta = {
    paid:{label:'Pagata'}, planned:{label:'Pianificata'}, cancelled:{label:'Annullata'}
  };
  const expenseStatus = status => expenseStatusMeta[status] ? status : (status === 'planned' ? 'planned' : 'paid');
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  const esc = value => String(value ?? '').replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
  const money = value => new Intl.NumberFormat('it-IT', {style:'currency', currency:'EUR'}).format(Number(value) || 0);
  const pct = value => `${(Number(value) || 0).toLocaleString('it-IT', {maximumFractionDigits:1})}%`;
  const parseDate = iso => new Date(`${iso}T12:00:00`);
  const dateLabel = iso => iso ? parseDate(iso).toLocaleDateString('it-IT', {day:'2-digit', month:'short', year:'numeric'}) : '—';
  const monthLabel = ym => parseDate(`${ym}-01`).toLocaleDateString('it-IT', {month:'long', year:'numeric'});
  const daysInclusive = (start, end, weekdaysOnly = false) => {
    let count = 0;
    for (let d = parseDate(start), last = parseDate(end); d <= last; d.setDate(d.getDate() + 1)) {
      if (!weekdaysOnly || (d.getDay() !== 0 && d.getDay() !== 6)) count++;
    }
    return count;
  };
  function personalHolidayDays(items) {
    const dates=new Set();
    (items||[]).forEach(item=>{
      if(!item?.start||!item?.end)return;
      for(let date=parseDate(item.start),last=parseDate(item.end);date<=last;date.setDate(date.getDate()+1))dates.add(localISO(date));
    });
    return dates.size;
  }

  let store = loadStore();
  let userEmail = localStorage.getItem(SESSION_KEY) || store.migratedSession || '';
  if(userEmail&&!localStorage.getItem(SESSION_KEY)) localStorage.setItem(SESSION_KEY,userEmail);
  let state = null;
  let dashPeriod = 'day';
  const dashValues = {day: today, month: currentMonth, year: currentYear};
  let referenceDay = today;
  function clampReference(year,month,day) {
    const last=new Date(year,month,0,12).getDate();
    return `${year}-${pad(month)}-${pad(Math.min(day,last))}`;
  }
  function setReferenceDay(iso) {
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(iso)))return;
    const [y,m,d]=iso.split('-').map(Number);
    if(m<1||m>12||d<1||d>new Date(y,m,0,12).getDate())return;
    referenceDay=iso; dashValues.day=iso;dashValues.month=iso.slice(0,7);dashValues.year=iso.slice(0,4);
  }
  function moveReferenceToPeriod(period,value) {
    if(period==='day')return setReferenceDay(value);
    const year=Number(period==='year'?value:value.slice(0,4)),month=period==='month'?Number(value.slice(5,7)):Number(referenceDay.slice(5,7));
    if(year<2000||year>9999||month<1||month>12)return;
    setReferenceDay(clampReference(year,month,Number(referenceDay.slice(8,10))));
  }
  let homeTypeFilter = 'all';
  let homeEntryCategoryFilter = 'all';
  let homeEntriesPage = 1;
  let selectedSecondDriverYear = currentYear;
  let currentShiftPdf = null;
  let currentShiftPdfUrl = '';
  let closureCalendarFocus = null;
  const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let voiceRecognition = null;

  function loadStore() {
    try {
      const current=JSON.parse(localStorage.getItem(STORAGE_KEY));
      if(current?.accounts) return current;
    } catch {}
    /* Recupera anche i profili creati dalla versione 3.0, che usava una chiave e uno schema diversi. */
    try {
      const legacy=JSON.parse(localStorage.getItem('taxiLedgerV30'));
      if(Array.isArray(legacy?.users)&&legacy.users.length) {
        const migrated={accounts:{},migratedSession:''};
        legacy.users.forEach(user=>{
          const email=String(user.email||'').trim().toLowerCase(); if(!email)return;
          const salt=uuid();
          migrated.accounts[email]={name:user.name||'Utente',salt,hash:'',legacyPassword:String(user.password||''),createdAt:new Date().toISOString(),data:migrateV30Data(user.data||{},user.name||'Utente')};
          if(user.id===legacy.session)migrated.migratedSession=email;
        });
        localStorage.setItem(STORAGE_KEY,JSON.stringify(migrated));
        return migrated;
      }
    } catch {}
    return {accounts:{}};
  }
  function persistStore() { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); }
  function defaultData(name = '') {
    return {
      version: APP_VERSION,
      revenues: [], expenses: [], holidays: [], shiftExceptions:[], monthClosures:{}, reminderLog:{},
       settings: {name, firstName:'', lastName:'', taxCode:'', businessMode:'cooperative', vatNumber:'', radioTaxi:[], address:'', business:'', currency:'EUR', license:'', licenseType:'ordinary', shiftMode:'official', bypassMorningStart:'07:00', bypassMorningEnd:'15:00', bypassAfternoonStart:'15:00', bypassAfternoonEnd:'23:00', secondDriver:false, appUserRole:'owner', secondDriverAmount:0, secondDriverAssignments:{}, secondDriverDailyLimitHours:4, secondDriverLimitStart:'2026-01-10', secondDriverLimitEnd:'2026-03-31', startYear:Number(currentYear), fiscalRegime:'flat', taxRateFirst:5, taxRateAfter:15, profitability:67, inpsManagement:'artisan', inpsReduction35:true, ordinaryExpenseDeductibility:100, ordinaryOtherCosts:0, ordinaryOtherDeductions:0, ordinaryTaxCredits:0, regionalSurtaxRate:0, municipalSurtaxRate:0, expenseReminders:true}
    };
  }
  function migrateV30Data(data,name='') {
    const methodMap={Carta:'card',Contanti:'other',Altro:'other',Uber:'uber',FreeNow:'freenow',ITTaxi:'ittaxi',WeTaxi:'wetaxi',ChiamaTaxi:'chiamataxi',AppTaxi:'apptaxi'};
    const s=data.settings||{}, assignments={};
    Object.entries(s.secondDriverMonths||{}).forEach(([key,enabled])=>{if(!enabled||!/^\d{4}-\d{2}$/.test(key))return;const [year,month]=key.split('-');(assignments[year]||(assignments[year]=[])).push(month);});
    const fixed=String(s.fixedShift||'').toLowerCase();
    return {
      ...defaultData(name),
      revenues:(data.income||data.incomes||data.revenues||[]).map(x=>({id:x.id||uuid(),date:x.date,amount:Number(x.amount)||0,method:methodMap[x.type]||x.method||'other',shift:x.shift||'',time:x.time||'',note:x.notes??x.note??''})),
      expenses:(data.expenses||data.costs||[]).map(x=>({id:x.id||uuid(),date:x.date,amount:Number(x.amount)||0,category:x.category||'Altro',status:expenseStatus(x.status),method:x.method||'card',note:x.notes??x.note??''})),
      holidays:(data.holidays||data.vacations||[]).map(x=>({id:x.id||uuid(),start:x.start,end:x.end,name:x.label||x.name||'Ferie',note:x.note||'',locked:x.kind==='forced',source:x.kind==='forced'?'QG/2926/2025':undefined})),
       settings:{...defaultData(name).settings,name,businessMode:s.vatNumber?'vat':'cooperative',vatNumber:s.vatNumber||'',radioTaxi:Array.isArray(s.radioTaxi)?s.radioTaxi:[],license:s.license||'',licenseType:'ordinary',shiftMode:s.bypassShifts?(fixed.includes('pomerig')?'afternoon':'morning'):'official',secondDriver:!!s.secondDriver,secondDriverAmount:Number(s.secondDriverTaxable||0),secondDriverAssignments:assignments,fiscalRegime:'flat',taxRateFirst:5,taxRateAfter:15,inpsManagement:'artisan',inpsReduction35:true}
    };
  }
  function normalizeRevenue(item) {
    const r={...item};
    if(r.shift) return r;
    const legacy=String(r.note||'').trim(), legacyMap={'Turno mattina':'Mattina','Turno pomeriggio':'Pomeriggio'};
    if(legacyMap[legacy]) return {...r,shift:legacyMap[legacy],note:''};
    if(revenueShiftOptions.includes(legacy)) return {...r,shift:legacy,note:''};
    return {...r,shift:'',note:legacy};
  }
  function normalizeExpense(item) {
    return {...item,status:expenseStatus(item?.status)};
  }
  function normalizeData(data, name = '') {
    const base = defaultData(name);
    const incomingSettings=data?.settings||{};
    const assignments=incomingSettings.secondDriverAssignments && typeof incomingSettings.secondDriverAssignments==='object' && !Array.isArray(incomingSettings.secondDriverAssignments) ? incomingSettings.secondDriverAssignments : {};
    const rawRevenues=data?.revenues||data?.income||data?.incomes;
    const legacyCash=Number.parseInt(String(data?.version||'0').split('.')[0],10)<4;
    return {
      ...base, ...data, version:APP_VERSION,
      revenues: Array.isArray(rawRevenues) ? rawRevenues.map(x=>{const revenue=normalizeRevenue(x.type?migrateV30Data({income:[x]},name).revenues[0]:x);return legacyCash&&revenue.method==='cash'?{...revenue,method:'other'}:revenue;}) : [],
      expenses: Array.isArray(data?.expenses) ? data.expenses.map(normalizeExpense) : [],
      holidays: Array.isArray(data?.holidays) ? data.holidays.map(item=>({...item,type:item.locked?'municipal':item.type==='permission'||/permess/i.test(item.name||'')?'permission':'vacation'})) : [],
      shiftExceptions: Array.isArray(data?.shiftExceptions) ? data.shiftExceptions.map(item=>{
        const normalized=item.kind==='reduction'&&!item.replacementStart?{...item,replacementStart:item.start,replacementEnd:item.end}:{...item};
        if(normalized.kind==='shift')normalized.closed=normalized.closed===true||normalized.closed==='true'||normalized.closed==='1';
        if(normalized.kind==='rest'&&!normalized.absenceType)normalized.absenceType='additionalRest';
        return normalized;
      }) : [],
      monthClosures: data?.monthClosures && typeof data.monthClosures === 'object' && !Array.isArray(data.monthClosures) ? data.monthClosures : {},
      reminderLog: data?.reminderLog && typeof data.reminderLog === 'object' && !Array.isArray(data.reminderLog) ? data.reminderLog : {},
       settings: {...base.settings, ...incomingSettings, businessMode:incomingSettings.businessMode||(incomingSettings.vatNumber?'vat':'cooperative'), radioTaxi:Array.isArray(incomingSettings.radioTaxi)?incomingSettings.radioTaxi:[], fiscalRegime:incomingSettings.fiscalRegime==='ordinary'?'ordinary':'flat', taxRateFirst:5, taxRateAfter:15, secondDriverAssignments:assignments, appUserRole:incomingSettings.appUserRole==='secondDriver'?'secondDriver':'owner', secondDriverDailyLimitHours:Math.max(.5,Number(incomingSettings.secondDriverDailyLimitHours)||4), secondDriverLimitStart:incomingSettings.secondDriverLimitStart||'2026-01-10', secondDriverLimitEnd:incomingSettings.secondDriverLimitEnd||'2026-03-31', inpsManagement:incomingSettings.inpsManagement==='merchant'?'merchant':'artisan', inpsReduction35:incomingSettings.inpsReduction35!==false, secondDriverCashAmount:undefined, name: incomingSettings.name || name || base.settings.name, cardOnly:undefined}
    };
  }
  function isCurrentTestAccount() {
    return !!store.accounts[userEmail]?.isTestAccount;
  }
  function seededTestData() {
    if (!TEST_PROFILE?.data) return null;
    const name = TEST_PROFILE.name || TEST_PROFILE.data.settings?.name || 'Utente di test';
    return removeTestRevenuesDuringAbsences(normalizeData(JSON.parse(JSON.stringify(TEST_PROFILE.data)), name));
  }
  function removeTestRevenuesDuringAbsences(data) {
    if(!data) return data;
    const periods=[...(data.holidays||[])];
    if(shiftRules?.mandatoryRestPeriods) periods.push(...shiftRules.mandatoryRestPeriods(data.settings?.license,data.settings?.licenseType));
    data.revenues=(data.revenues||[]).filter(item=>!periods.some(period=>period.start<=item.date&&period.end>=item.date));
    return data;
  }
  function save() {
    if (!userEmail || !state || !store.accounts[userEmail]) return;
    state.version = APP_VERSION;
    store.accounts[userEmail].data = state;
    store.accounts[userEmail].name = state.settings.name;
    persistStore();
    $('#syncBadge').textContent = '● Salvato sul dispositivo';
  }
  function syncMandatoryHolidays() {
    if (!state || !shiftRules) return;
    const personal = state.holidays.filter(h => h.source !== 'QG/2926/2025');
    const automatic = shiftRules.mandatoryRestPeriods(state.settings.license, state.settings.licenseType).map(h => ({
      id:`system-${h.key}`, ...h, type:'municipal', source:'QG/2926/2025', locked:true
    }));
    state.holidays = [...personal, ...automatic];
  }
  const dateInRange = (dateISO,start,end) => !!start&&!!end&&start<=dateISO&&end>=dateISO;
  function exceptionsForDate(dateISO) {
    return (state?.shiftExceptions||[]).filter(item=>dateInRange(dateISO,item.start,item.end)||(item.kind==='reduction'&&dateInRange(dateISO,item.replacementStart,item.replacementEnd)));
  }
  function scheduleForDate(dateISO) {
    if(!shiftRules||!state) return {shift:null,weeklyRest:null,exceptions:[],forceWork:false,forceRest:false};
    const exceptions=exceptionsForDate(dateISO),shiftException=[...exceptions].reverse().find(item=>item.kind==='shift'&&item.shift);
    let shift=shiftRules.getShift(dateISO,state.settings.license,state.settings.shiftMode);
    if(shiftException) {
      const index=revenueShiftOptions.indexOf(shiftException.shift),turn=index>=0&&index<7?index+1:null;
      shift={...(shift||{}),mode:'exception',turn,name:shiftException.shift,broad:turn&&turn<=3?'Mattina':turn?'Pomeriggio':'Personalizzato',hours:'Modifica calendario'};
    }
    const forceWork=exceptions.some(item=>item.kind==='work'&&dateInRange(dateISO,item.start,item.end));
    const forceRest=exceptions.some(item=>item.kind==='rest'&&dateInRange(dateISO,item.start,item.end)||(item.kind==='reduction'&&dateInRange(dateISO,item.replacementStart,item.replacementEnd)));
    let weeklyRest=shiftRules.weeklyRestForDate?.(dateISO,state.settings.license,state.settings.licenseType,state.settings.shiftMode,shift?.turn,state.settings.appUserRole==='secondDriver')||null;
    if(forceWork) weeklyRest=null;
    return {shift,weeklyRest,exceptions,forceWork,forceRest};
  }
  function shiftForDate(dateISO) { return scheduleForDate(dateISO).shift; }
  function shiftRecordForDate(dateISO) {
    return [...(state?.shiftExceptions||[])].reverse().find(item=>item.kind==='shift'&&dateInRange(dateISO,item.start,item.end))||null;
  }
  function timeToMinutes(value) {
    const match=/^(\d{1,2}):(\d{2})$/.exec(String(value||''));
    if(!match)return null;
    const hours=Number(match[1]),minutes=Number(match[2]);
    if(hours>24||minutes>59||(hours===24&&minutes!==0))return null;
    return (hours%24)*60+minutes;
  }
  function validClock(value) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value||'')); }
  function bypassTimes(mode,settings=state?.settings||{}) {
    const morning=mode==='morning';
    return {start:settings[morning?'bypassMorningStart':'bypassAfternoonStart']||(morning?'07:00':'15:00'),end:settings[morning?'bypassMorningEnd':'bypassAfternoonEnd']||(morning?'15:00':'23:00')};
  }
  function shiftDurationHours(start,end) {
    const from=timeToMinutes(start),to=timeToMinutes(end);if(from===null||to===null)return 0;
    let duration=to-from;if(duration<0)duration+=24*60;return duration/60;
  }
  function addHoursToTime(start,hours) {
    const from=timeToMinutes(start);if(from===null)return '';
    const total=(from+Math.round(Number(hours||0)*60))%(24*60);
    return `${pad(Math.floor(total/60))}:${pad(total%60)}`;
  }
  function defaultShiftTimes(dateISO,shift=shiftForDate(dateISO)) {
    const settings=state?.settings||{};
    const bypassMode=shift?.mode==='morning'||shift?.name==='Mattina fissa'?'morning':shift?.mode==='afternoon'||shift?.name==='Pomeriggio fissa'?'afternoon':null;
    if(bypassMode) {
      const configured=bypassTimes(bypassMode,settings);
      const limited=settings.appUserRole==='secondDriver'&&dateISO>=settings.secondDriverLimitStart&&dateISO<=settings.secondDriverLimitEnd;
      return {...configured,end:limited?addHoursToTime(configured.start,Math.min(shiftDurationHours(configured.start,configured.end),Number(settings.secondDriverDailyLimitHours)||4)):configured.end,limited,limitHours:Number(settings.secondDriverDailyLimitHours)||4};
    }
    let raw=String(shift?.hours||'');
    if(!/(\d{2}:\d{2})-(\d{2}:\d{2})/.test(raw)) {
      const standardTurn=Number(shift?.turn)||((shiftRules?.SHIFT_NAMES||[]).indexOf(shift?.name)+1);
      if(standardTurn>0)raw=String(shiftRules?.hoursForTurn?.(dateISO,standardTurn)||'');
    }
    const match=raw.match(/(\d{2}:\d{2})-(\d{2}:\d{2})/);
    let start=match?match[1]:'',end=match?match[2].replace('24:00','00:00'):'';
    const limited=settings.appUserRole==='secondDriver'&&dateISO>=settings.secondDriverLimitStart&&dateISO<=settings.secondDriverLimitEnd;
    if(limited&&start)end=addHoursToTime(start,settings.secondDriverDailyLimitHours||4);
    return {start,end,limited,limitHours:Number(settings.secondDriverDailyLimitHours)||4};
  }
  function shiftTimeLabel(record,shift,dateISO) {
    const defaults=defaultShiftTimes(dateISO,shift),start=record?.startTime||defaults.start,end=record?.endTime||defaults.end;
    return start&&end?`${start}–${end}`:(shift?.hours||'Orario non indicato');
  }
  function absenceClassificationLabel(item) {
    return ({additionalRest:'Riposo Aggiuntivo',sick:'Malattia',breakdown:'Guasto',other:'Altro'}[item?.absenceType]||'Riposo Aggiuntivo');
  }
  function coherenceReasonsForDate(dateISO) {
    const schedule=scheduleForDate(dateISO);if(schedule.forceWork)return [];
    const holidays=holidaysForDate(dateISO),reasons=[];
    if(schedule.weeklyRest)reasons.push('Riposo Comunale');
    if(schedule.forceRest){const manual=schedule.exceptions.find(item=>item.kind==='rest'&&dateInRange(dateISO,item.start,item.end));reasons.push(manual?absenceClassificationLabel(manual):'Riposo aggiuntivo');}
    holidays.forEach(item=>reasons.push(item.locked?(item.modified?'Ferie comunale sostitutiva':'Ferie Comunale'):(item.type==='permission'?'Permesso':'Ferie personali')));
    return [...new Set(reasons)];
  }
  function monthKeyForDate(dateISO) { return String(dateISO||'').slice(0,7); }
  function isMonthClosed(dateISO) { return !!state?.monthClosures?.[monthKeyForDate(dateISO)]?.closed; }
  function revenueCoherenceReasonsForDate(dateISO) {
    const reasons=coherenceReasonsForDate(dateISO);
    if(isMonthClosed(dateISO))reasons.push('Mese chiuso');
    if(shiftRecordForDate(dateISO)?.closed===true)reasons.push('Turno chiuso');
    return [...new Set(reasons)];
  }
  function closureTargetsForDate(dateISO) {
    const month=monthKeyForDate(dateISO);
    if(!month||state?.monthClosures?.[month]?.closed||closureCalendarFocus?.month!==month)return [];
    const check=monthClosureChecks(month).checks.find(item=>item.key===closureCalendarFocus.key);
    return (check?.targets||[]).filter(target=>target.date===dateISO).map(target=>({...target,coherenceKey:check.key,focused:true}));
  }
  function periodTouchesClosedMonth(start,end=start) {
    if(!start)return false;
    const last=end||start;for(let date=parseDate(start),stop=parseDate(last);date<=stop;date.setMonth(date.getMonth()+1,1))if(isMonthClosed(localISO(date)))return true;
    return isMonthClosed(last);
  }
  function suggestedRevenueShift(dateISO) {
    const shift=shiftForDate(dateISO);
    return shift ? shift.name : '';
  }
  async function hashPassword(password, salt) {
    const bytes = new TextEncoder().encode(`${salt}:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function newRecoveryCode() {
    const bytes=new Uint8Array(18);
    crypto.getRandomValues(bytes);
    return [...bytes].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  async function setCredentials(account,password,code) {
    account.salt=uuid();
    account.hash=await hashPassword(password,account.salt);
    account.recoverySalt=uuid();
    account.recoveryHash=await hashPassword(code,account.recoverySalt);
    delete account.legacyPassword;
  }
  function showRecoveryCode(code,isRegistration=false) {
    $('#registrationCompleteTitle').textContent=isRegistration?'Registrazione completata':'Password aggiornata';
    $('#registrationRecoveryCode').textContent=code;
    $('#registrationCompleteDialog').showModal();
  }
  $('#copyRecoveryCode').addEventListener('click',async()=>{
    try {await navigator.clipboard.writeText($('#registrationRecoveryCode').textContent);toast('Codice copiato.');}
    catch {toast('Seleziona il codice per copiarlo e conservarlo.');}
  });
  $('#closeRegistrationComplete').addEventListener('click',()=>$('#registrationCompleteDialog').close());
  let recoveryMode='username';
  function openRecovery(mode) {
    recoveryMode=mode;
    $('#recoveryTitle').textContent=mode==='username'?'Recupero nome utente':'Recupero password';
    $('#recoveryIntro').textContent=mode==='username'?'Inserisci i dati anagrafici del profilo presente su questo dispositivo.':'Per impostare una nuova password serve il codice di recupero ottenuto alla registrazione o all’ultimo cambio password. Senza codice non è possibile recuperare la password offline.';
    $('#recoverUsernameFields').classList.toggle('hidden',mode!=='username');
    $('#recoverPasswordFields').classList.toggle('hidden',mode!=='password');
    $('#recoveryResult').textContent='';
    $('#recoveryForm').reset();
    $('#recoverEmail').value=$('#loginEmail').value.trim();
    $('#recoveryDialog').showModal();
  }
  $('#recoverUsernameBtn').addEventListener('click',()=>openRecovery('username'));
  $('#recoverPasswordBtn').addEventListener('click',()=>openRecovery('password'));
  $('#cancelRecovery').addEventListener('click',()=>$('#recoveryDialog').close());
  $('#recoveryForm').addEventListener('submit',async e=>{
    e.preventDefault();
    if(recoveryMode==='username') {
      const first=$('#recoverFirstName').value.trim().toLowerCase(),last=$('#recoverLastName').value.trim().toLowerCase(),tax=$('#recoverTaxCode').value.trim().toUpperCase();
      if(!first||!last||!tax)return toast('Compila tutti i dati per recuperare il nome utente.');
      const found=Object.entries(store.accounts).filter(([,account])=>{
        const settings=account.data?.settings||{};
        return String(settings.firstName||'').trim().toLowerCase()===first && String(settings.lastName||'').trim().toLowerCase()===last && String(settings.taxCode||'').trim().toUpperCase()===tax;
      });
      $('#recoveryResult').textContent=found.length?`Email di accesso: ${found.map(([email])=>email).join(', ')}`:'Nessun profilo locale corrisponde a questi dati.';
      return;
    }
    const email=$('#recoverEmail').value.trim().toLowerCase(),code=$('#recoverCode').value.trim().toUpperCase();
    const password=$('#recoverNewPassword').value,confirmation=$('#recoverConfirmPassword').value;
    if(password.length<6||password!==confirmation)return toast('Le due nuove password devono coincidere (almeno 6 caratteri).');
    const account=store.accounts[email];
    if(!account?.recoveryHash||!account.recoverySalt||account.recoveryHash!==await hashPassword(code,account.recoverySalt))return toast('Codice di recupero non valido o non disponibile per questo profilo.');
    const nextCode=newRecoveryCode();
    await setCredentials(account,password,nextCode);
    persistStore();$('#recoveryDialog').close();
    showRecoveryCode(nextCode);
    toast('Password recuperata. Conserva il nuovo codice.');
  });
  $('#changePasswordForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const account=store.accounts[userEmail];if(!account)return;
    const old=$('#oldPassword').value,password=$('#newPassword').value;
    if(password.length<6||password!==$('#confirmPassword').value)return toast('Le nuove password non coincidono o sono troppo corte.');
    const valid=account.hash ? account.hash===await hashPassword(old,account.salt) : account.legacyPassword===old;
    if(!valid)return toast('Password attuale non corretta.');
    const code=newRecoveryCode();await setCredentials(account,password,code);persistStore();e.target.reset();
    showRecoveryCode(code);toast('Password cambiata. Conserva il nuovo codice.');
  });

  function toast(message) {
    const el = $('#toast'); el.textContent = message; el.classList.add('show');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
  }


  function showAuth() {
    $('#authView').classList.remove('hidden'); $('#appView').classList.add('hidden');
  }
  function enterApp() {
    const account = store.accounts[userEmail];
    if (!account) { localStorage.removeItem(SESSION_KEY); showAuth(); return; }
    state = normalizeData(account.data, account.name);
    syncMandatoryHolidays();
    save();
    $('#authView').classList.add('hidden'); $('#appView').classList.remove('hidden');
    syncIdentity(); populateReportYears(); renderAll(); navigate('dashboard'); refreshShiftPdf(); checkExpenseReminders(); processNotificationExpenseLink();
  }
  function syncIdentity() {
    const name = state.settings.name || store.accounts[userEmail].name || 'Utente';
    $('#sidebarUserName').textContent = name;
    $('#sidebarUserEmail').textContent = userEmail;
    $('#userInitial').textContent = name.charAt(0).toUpperCase();
    $('#welcomeTitle').textContent = `Buon lavoro, ${name.split(' ')[0]}`;
    $('#todayChip').textContent = parseDate(today).toLocaleDateString('it-IT', {weekday:'long', day:'numeric', month:'long'});
  }

  $$('.auth-tab').forEach(btn => btn.addEventListener('click', () => {
    $$('.auth-tab').forEach(x => x.classList.toggle('active', x === btn));
    $('#loginForm').classList.toggle('hidden', btn.dataset.authTab !== 'login');
    $('#registerForm').classList.toggle('hidden', btn.dataset.authTab !== 'register');
    if(btn.dataset.authTab === 'register') setRegistrationStep(1);
  }));
  let registrationStep=1;
  function activityYearFor(year,startYear) {
    return Math.max(1,Number(year)-Number(startYear||year)+1);
  }
  function automaticFlatTaxRate(year,startYear) {
    return activityYearFor(year,startYear)<=5?5:15;
  }
  function fiscalSummary(regime,startYear,year=Number(currentYear)) {
    if(regime==='ordinary') return '<strong>Regime ordinario selezionato</strong><span>Il Consuntivo stima INPS, IRPEF progressiva e addizionali usando costi, oneri, crediti e aliquote configurati. Il risultato deve essere verificato con il commercialista.</span>';
    const activityYear=activityYearFor(year,startYear),rate=automaticFlatTaxRate(year,startYear);
    return `<strong>Forfettario · aliquota automatica ${pct(rate)}</strong><span>Anno ${activityYear} di attività: ${activityYear<=5?'aliquota start-up del 5%':'aliquota ordinaria del 15%'}.</span>`;
  }
  function updateRegistrationFiscalSummary() {
    $('#registerFiscalSummary').innerHTML=fiscalSummary($('#registerFiscalRegime').value,Number($('#registerStartYear').value)||Number(currentYear));
  }
  function setRegistrationStep(step) {
    registrationStep=step;
    $$('[data-register-step]').forEach(el=>el.classList.toggle('hidden',Number(el.dataset.registerStep)!==step));
    const secondStepActive=step===2,thirdStepActive=step===3;
    $$('#registerLicense, #registerStartYear, #registerLicenseType, #registerShiftMode, #registerBusinessMode, #registerSecondDriver, #registerRadioTaxiGrid input').forEach(field=>field.disabled=!secondStepActive);
    $('#registerFiscalRegime').disabled=!thirdStepActive;
    updateRegistrationBusinessFields();
    if(secondStepActive)updateRegistrationSecondDriverFields();
    else $$('#registerSecondDriverYear, #registerSecondDriverMonthGrid input').forEach(field=>field.disabled=true);
    if(thirdStepActive)updateRegistrationFiscalSummary();
    $$('[data-register-indicator]').forEach(el=>{
      const indicator=Number(el.dataset.registerIndicator),active=indicator===step,complete=indicator<step;
      el.classList.toggle('active',active); el.classList.toggle('complete',complete);
      active?el.setAttribute('aria-current','step'):el.removeAttribute('aria-current');
    });
    const target=$(`[data-register-step="${step}"] input:not([type="checkbox"]), [data-register-step="${step}"] select`);
    setTimeout(()=>target?.focus(),0);
  }
  function validateRegistrationStep(step) {
    const fields=$$(`[data-register-step="${step}"] input, [data-register-step="${step}"] select`).filter(field=>!field.disabled);
    for(const field of fields) if(!field.checkValidity()){field.reportValidity();return false;}
    return true;
  }
  function selectedRegistrationSecondDriverMonths() {
    return $$('#registerSecondDriverMonthGrid input:checked').map(input=>input.value).sort();
  }
  function selectedValues(containerSelector) {
    return $$(`${containerSelector} input:checked`).map(input=>input.value);
  }
  function syncChoiceChipState(containerSelector) {
    $$(`${containerSelector} label`).forEach(label=>label.classList.toggle('selected',!!$('input',label)?.checked));
  }
  function updateRegistrationBusinessFields() {
    const usesVat=$('#registerBusinessMode').value==='vat',field=$('#registerVatField'),input=$('#registerVatNumber');
    field.classList.toggle('hidden',!usesVat); input.disabled=registrationStep!==2||!usesVat; input.required=usesVat;
    if(!usesVat)input.value='';
  }
  function renderRegistrationSecondDriverAssignments() {
    const enabled=$('#registerSecondDriver').checked,selected=new Set(selectedRegistrationSecondDriverMonths());
    $('#registerSecondDriverMonthGrid').innerHTML=monthNames.map((name,index)=>{const month=pad(index+1),checked=selected.has(month);return `<label class="month-assignment ${checked?'selected':''}"><input type="checkbox" value="${month}" ${checked?'checked':''} ${enabled?'':'disabled'}><span>${name.slice(0,3)}</span></label>`;}).join('');
    const count=selected.size;
    $('#registerSecondDriverAssignmentSummary').innerHTML=enabled?`<strong>${count} ${count===1?'mese assegnato':'mesi assegnati'} nel ${currentYear}</strong><span>Potrai configurare i compensi della seconda guida nelle Impostazioni.</span>`:'<strong>Seconda guida non attiva</strong><span>Attiva il flag per selezionare i mesi effettivamente assegnati nell’anno in corso.</span>';
  }
  function updateRegistrationSecondDriverFields() {
    const enabled=$('#registerSecondDriver').checked,container=$('#registerSecondDriverFields');
    container.classList.toggle('enabled',enabled); container.setAttribute('aria-disabled',String(!enabled));
    $('#registerSecondDriverYear').disabled=!enabled;
    renderRegistrationSecondDriverAssignments();
  }
  $('#registerStartYear').value=currentYear; $('#registerStartYear').max=currentYear;
  $('#registerSecondDriverYear').value=currentYear;
  renderRegistrationSecondDriverAssignments(); updateRegistrationFiscalSummary();
  $('#registerNext').addEventListener('click',()=>{if(validateRegistrationStep(1))setRegistrationStep(2);});
  $('#registerBack').addEventListener('click',()=>setRegistrationStep(1));
  $('#registerLicenseNext').addEventListener('click',()=>{if(validateRegistrationStep(2))setRegistrationStep(3);});
  $('#registerFiscalBack').addEventListener('click',()=>setRegistrationStep(2));
  $('#registerSecondDriver').addEventListener('change',updateRegistrationSecondDriverFields);
  $('#registerSecondDriverMonthGrid').addEventListener('change',renderRegistrationSecondDriverAssignments);
  $('#registerBusinessMode').addEventListener('change',updateRegistrationBusinessFields);
  $('#registerRadioTaxiGrid').addEventListener('change',()=>syncChoiceChipState('#registerRadioTaxiGrid'));
  $('#registerStartYear').addEventListener('input',updateRegistrationFiscalSummary);
  $('#registerFiscalRegime').addEventListener('change',updateRegistrationFiscalSummary);
  $('#registerTaxCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);});
  $('#registerVatNumber').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,11);});
  $('#registerForm').addEventListener('submit', async e => {
    e.preventDefault();
    if(registrationStep===1){if(validateRegistrationStep(1))setRegistrationStep(2);return;}
    if(registrationStep===2){if(validateRegistrationStep(2))setRegistrationStep(3);return;}
    if(!validateRegistrationStep(3))return;
    const name = $('#registerName').value.trim();
    const firstName=$('#registerFirstName').value.trim(),lastName=$('#registerLastName').value.trim(),taxCode=$('#registerTaxCode').value.trim().toUpperCase(),businessMode=$('#registerBusinessMode').value==='vat'?'vat':'cooperative',vatNumber=businessMode==='vat'?$('#registerVatNumber').value.trim():'';
    const email = $('#registerEmail').value.trim().toLowerCase();
    const password = $('#registerPassword').value;
    if (store.accounts[email]) return toast('Esiste già un profilo con questa email.');
    const data=defaultData(name),secondDriver=$('#registerSecondDriver').checked,assignedMonths=secondDriver?selectedRegistrationSecondDriverMonths():[],startYear=Number($('#registerStartYear').value)||Number(currentYear),fiscalRegime=$('#registerFiscalRegime').value==='ordinary'?'ordinary':'flat';
    data.settings={...data.settings,name,firstName,lastName,taxCode,businessMode,vatNumber,radioTaxi:selectedValues('#registerRadioTaxiGrid'),license:Number.parseInt($('#registerLicense').value,10),startYear,fiscalRegime,taxRateFirst:5,taxRateAfter:15,licenseType:$('#registerLicenseType').value||'ordinary',shiftMode:$('#registerShiftMode').value||'official',secondDriver,secondDriverAssignments:assignedMonths.length?{[currentYear]:assignedMonths}:{}};
    const recoveryCode=newRecoveryCode();
    const account={name, createdAt:new Date().toISOString(),data};
    await setCredentials(account,password,recoveryCode);store.accounts[email]=account;
    persistStore();userEmail=email;localStorage.setItem(SESSION_KEY,email);enterApp();
    showRecoveryCode(recoveryCode,true);toast('Profilo creato. Conserva il codice di recupero.');
  });
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#loginEmail').value.trim().toLowerCase();
    const account = store.accounts[email];
    const entered=$('#loginPassword').value;
    if (!account) return toast('Email o password non corretti.');
    if(account.hash) {
      if(account.hash !== await hashPassword(entered, account.salt)) return toast('Email o password non corretti.');
    } else if(account.legacyPassword===entered) {
      account.hash=await hashPassword(entered,account.salt); delete account.legacyPassword; delete store.migratedSession; persistStore();
    } else return toast('Email o password non corretti.');
    userEmail = email; localStorage.setItem(SESSION_KEY, email); enterApp();
  });
  $('#testLoginBtn').addEventListener('click', () => {
    if (!TEST_PROFILE?.email || !TEST_PROFILE?.data) return toast('Il profilo di test non è disponibile.');
    const email = String(TEST_PROFILE.email).trim().toLowerCase();
    const created = !store.accounts[email];
    let upgraded=false;
    if (!store.accounts[email]) {
      const name = TEST_PROFILE.name || TEST_PROFILE.data.settings?.name || 'Utente di test';
      store.accounts[email] = {
        name,
        salt:'',
        hash:'',
        isTestAccount:true,
        seedVersion:TEST_PROFILE.seedVersion || APP_VERSION,
        createdAt:new Date().toISOString(),
        data:seededTestData()
      };
    } else {
      // Existing demo is never implicitly reset or merged during login.
      // Explicit reset remains available under Impostazioni > Dati.
      upgraded=false;
    }
    persistStore();
    userEmail = email;
    localStorage.setItem(SESSION_KEY, email);
    enterApp();
    toast(created?'Accesso test effettuato: simulazione licenza 4578 caricata.':upgraded?'Profilo test aggiornato alla versione coerente più recente.':'Accesso test effettuato: modifiche locali conservate.');
  });
  function logout() { save(); localStorage.removeItem(SESSION_KEY); userEmail=''; state=null; $('.sidebar').classList.remove('open'); showAuth(); }
  $('#logoutBtn').addEventListener('click',logout);
  $('#mobileLogoutBtn').addEventListener('click',logout);

  const viewInfo = { home:['GESTIONE TURNI','Calendario Turni'], dashboard:['PANORAMICA','Home'], report:['PIANIFICAZIONE','Consuntivo'], settings:['PROFILO','Impostazioni'] };
  function navigate(view,{preserveCalendarFocus=false}={}) {
    if(!preserveCalendarFocus && view!=='home')closureCalendarFocus=null;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
    $$('.nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $('#pageKicker').textContent = viewInfo[view][0]; $('#pageTitle').textContent = viewInfo[view][1];
    window.scrollTo({top:0, behavior:'smooth'});
    if (view === 'home') {renderHomeMonth();renderMonthClosure();} if (view === 'report') { selectOldestOpenMonth(); renderReport(); }
    $('.sidebar').classList.remove('open');
  }
  $$('.nav-item[data-view]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.view)));
  $$('[data-view-link]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.viewLink)));

  // Delegated handler: the reminder banner is re-rendered whenever reminders change.
  document.addEventListener('click', event => {
    const button=event.target.closest('[data-reminder-expense]');
    if(button) {event.preventDefault();openReminderExpense(button.dataset.reminderExpense);}
  });
  function openReminderExpense(id) {
    if(!state)return false;
    const expense=state.expenses.find(item=>String(item.id)===String(id)&&expenseStatus(item.status)==='planned');
    if(!expense){toast('Questa spesa pianificata non è più disponibile.');return false;}
    openEntry('expense',expense.id);
    return true;
  }
  function processNotificationExpenseLink() {
    const params=new URLSearchParams(location.search),id=params.get('expense');
    if(!id||!state)return;
    params.delete('expense');
    if(history.replaceState)history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
    openReminderExpense(id);
  }
  navigator.serviceWorker?.addEventListener('message',event=>{
    if(event.data?.type==='attivitaxi-open-expense'&&event.data.expenseId)openReminderExpense(event.data.expenseId);
  });

  function inPeriod(date, type, value) {
    if (type === 'day') return date === value;
    if (type === 'month') return date.startsWith(value);
    return date.startsWith(String(value));
  }
  function totals(type, value) {
    const revenues = state.revenues.filter(r => inPeriod(r.date, type, value));
    const allExpenses = state.expenses.filter(r => inPeriod(r.date, type, value));
    const expenses = allExpenses.filter(r => expenseStatus(r.status) === 'paid');
    const plannedExpenses = allExpenses.filter(r => expenseStatus(r.status) === 'planned');
    const cancelledExpenses = allExpenses.filter(r => expenseStatus(r.status) === 'cancelled');
    const revenueByMethod=revenues.reduce((amounts,r)=>{const key=revenueMethods[r.method]?r.method:'other';amounts[key]=(amounts[key]||0)+Number(r.amount);return amounts;},{});
    const cash=revenueByMethod.cash||0,other=revenueByMethod.other||0,card=revenueByMethod.card||0,uber=revenueByMethod.uber||0,freenow=revenueByMethod.freenow||0,ittaxi=revenueByMethod.ittaxi||0,wetaxi=revenueByMethod.wetaxi||0,chiamataxi=revenueByMethod.chiamataxi||0,apptaxi=revenueByMethod.apptaxi||0;
    const cardLike=Object.entries(revenueByMethod).filter(([method])=>revenueMethod(method).traced).reduce((sum,[,amount])=>sum+amount,0);
    const taxableRevenue=Object.entries(revenueByMethod).filter(([method])=>revenueMethod(method).taxable).reduce((sum,[,amount])=>sum+amount,0);
    const feeByMethod = revenues.reduce((fees,r) => {
      const method = revenueMethod(r.method), fee = Number(r.amount) * method.fee / 100;
      if (fee > 0) fees[r.method] = (fees[r.method] || 0) + fee;
      return fees;
    }, {});
    const platformFees = Object.values(feeByMethod).reduce((sum,fee) => sum + fee, 0);
    const expenseTotal = expenses.reduce((s,r) => s + Number(r.amount), 0);
    const plannedTotal = plannedExpenses.reduce((s,r) => s + Number(r.amount), 0);
    const cancelledTotal = cancelledExpenses.reduce((s,r) => s + Number(r.amount), 0);
    const revenueTotal = revenues.reduce((sum,r)=>sum+Number(r.amount||0),0);
    const netRevenue = revenueTotal-platformFees;
    const margin = netRevenue - expenseTotal;
    return {revenues, allExpenses, expenses, plannedExpenses, cancelledExpenses, revenueByMethod, cash, other, card, uber, freenow, ittaxi, wetaxi, chiamataxi, apptaxi, cardLike, taxableRevenue, feeByMethod, platformFees, revenueTotal, netRevenue, expenseTotal, plannedTotal, cancelledTotal, margin};
  }
  function holidaySet(start, end) {
    const set = new Set();
    for(let d=parseDate(start),last=parseDate(end);d<=last;d.setDate(d.getDate()+1)) {
      const dateISO=localISO(d),schedule=scheduleForDate(dateISO);
      if(!schedule.forceWork&&(holidaysForDate(dateISO).length||schedule.weeklyRest||schedule.forceRest))set.add(dateISO);
    }
    return set;
  }
  function countWorkingDays(start, end) {
    if (end < start) return 0;
    const off = holidaySet(start, end); let n = 0;
    for (let d = parseDate(start), last = parseDate(end); d <= last; d.setDate(d.getDate()+1)) {
      const iso = localISO(d); if (d.getDay() !== 0 && d.getDay() !== 6 && !off.has(iso)) n++;
    }
    return n;
  }
  function periodBounds(type, value) {
    if (type === 'day') return {start:value,end:value};
    if (type === 'month') {
      const [y,m] = value.split('-').map(Number); return {start:`${value}-01`, end:localISO(new Date(y,m,0,12))};
    }
    return {start:`${value}-01-01`, end:`${value}-12-31`};
  }

  $$('.period-tab').forEach(btn => btn.addEventListener('click', () => {
    moveReferenceToPeriod(dashPeriod,$('#dashboardPicker').value);
    dashPeriod = btn.dataset.period;
    if(dashPeriod!=='month')closureCalendarFocus=null;
    homeEntriesPage = 1;
    $$('.period-tab').forEach(x => x.classList.toggle('active', x === btn));
    setupDashboardPicker(); renderDashboard();
  }));
  function setupDashboardPicker() {
    const picker = $('#dashboardPicker');
    const label=dashPeriod==='day'?'Giorno':dashPeriod==='month'?'Mese':'Anno';
    if (dashPeriod === 'day') { picker.type='date'; picker.min=''; picker.max=''; }
    else if (dashPeriod === 'month') { picker.type='month'; picker.min=''; picker.max=''; }
    else { picker.type='number'; picker.min='2000'; picker.max=''; picker.step='1'; }
    picker.value = dashPeriod==='day'?referenceDay:dashPeriod==='month'?referenceDay.slice(0,7):referenceDay.slice(0,4);
    picker.classList.add('formatted-picker');
    updateReferenceLabel();
    $('#dashPickerLabelText').textContent=label;
    $('#dashboardPrev').setAttribute('aria-label',`${label} precedente`);
    $('#dashboardPrev').title=`${label} precedente`;
    $('#dashboardNext').setAttribute('aria-label',`${label} successivo`);
    $('#dashboardNext').title=`${label} successivo`;
    updateDashboardNavigationState();
  }
  function updateReferenceLabel(){
    const field=$('#dashboardDateDisplay');
    field.classList.remove('hidden');
    const [year,month,day]=referenceDay.split('-').map(Number);
    field.textContent=dashPeriod==='day'?`${pad(day)}/${pad(month)}/${year}`:dashPeriod==='month'?`${pad(month)}/${year}`:String(year);
    $('#dashboardPicker').setAttribute('aria-label',dashPeriod==='day'?`Seleziona il giorno: ${field.textContent}`:dashPeriod==='month'?'Seleziona il mese':'Seleziona l’anno');
  }
  function updateDashboardNavigationState() {
    const picker=$('#dashboardPicker'),value=picker.value;
    if(picker.type==='number') {
      $('#dashboardPrev').disabled=!!picker.min&&Number(value)<=Number(picker.min);
      $('#dashboardNext').disabled=!!picker.max&&Number(value)>=Number(picker.max);
    } else {
      $('#dashboardPrev').disabled=!!picker.min&&value<=picker.min;
      $('#dashboardNext').disabled=!!picker.max&&value>=picker.max;
    }
  }
  function shiftDashboardPeriod(step) {
    const current=homePeriodValue(); let next;
    if(dashPeriod==='day') {
      const date=parseDate(current); date.setDate(date.getDate()+step); next=localISO(date);
    } else if(dashPeriod==='month') {
      const [year,month]=current.split('-').map(Number),date=new Date(year,month-1+step,1,12);
      next=`${date.getFullYear()}-${pad(date.getMonth()+1)}`;
    } else next=String(Number(current)+step);
    const picker=$('#dashboardPicker');
    if((picker.min&&next<picker.min)||(picker.max&&next>picker.max)) return;
    moveReferenceToPeriod(dashPeriod,next); picker.value=next; updateReferenceLabel();homeEntriesPage=1;
    if(closureCalendarFocus&&dashPeriod==='month'&&next!==closureCalendarFocus.month)closureCalendarFocus=null;
    updateDashboardNavigationState(); renderDashboard();
  }
  $('#dashboardPicker').addEventListener('click',event=>{
    if(dashPeriod==='day'&&typeof event.currentTarget.showPicker==='function') {
      try { event.currentTarget.showPicker(); } catch(_) { /* Usa il controllo nativo se showPicker non è disponibile. */ }
    }
  });
  $('#dashboardPrev').addEventListener('click',()=>shiftDashboardPeriod(-1));
  $('#dashboardNext').addEventListener('click',()=>shiftDashboardPeriod(1));
  $('#dashboardPicker').addEventListener('input', e => {
    if(dashPeriod==='year' && /^\d{4}$/.test(e.target.value)) $('#dashboardDateDisplay').textContent=e.target.value;
  });
  $('#dashboardPicker').addEventListener('change', e => { moveReferenceToPeriod(dashPeriod,e.target.value); if(closureCalendarFocus&&(dashPeriod!=='month'||e.target.value!==closureCalendarFocus.month))closureCalendarFocus=null; homeEntriesPage=1; updateReferenceLabel(); updateDashboardNavigationState(); renderDashboard(); });
  function homeWorkStats(type,value) {
    const records=(state.shiftExceptions||[]).filter(item=>item.kind==='shift'&&item.closed===true&&item.start<=today&&inPeriod(item.start,type,value));
    const valid=records.filter(item=>validClock(item.startTime)&&validClock(item.endTime)&&shiftDurationHours(item.startTime,item.endTime)>0);
    const days=new Set(valid.map(item=>item.start)).size;
    const hours=valid.reduce((sum,item)=>sum+shiftDurationHours(item.startTime,item.endTime),0);
    return {days,hours,closed:records.length,incomplete:records.length-valid.length};
  }
  function renderHomeKpis(type,value,data) {
    const work=homeWorkStats(type,value),label=(work.hours.toLocaleString('it-IT',{maximumFractionDigits:2}))+' h';
    const fields=[['homeKpiDays',String(work.days)],['homeKpiHours',label],['homeKpiRevenue',money(data.revenueTotal)],['homeKpiExpenses',money(data.expenseTotal)],['homeKpiBalance',money(data.margin)]];
    fields.forEach(([id,text])=>$('#'+id).textContent=text);
    $('#homeKpiDays').parentElement.title=`${work.closed} turni chiusi; ${work.days} giornate con orari validi`;
    $('#homeKpiHours').parentElement.title=`${work.closed} turni chiusi; ${work.incomplete} senza orari completi o validi`;
    $('#homeKpiRevenue').parentElement.title='Incassi lordi del periodo';
    $('#homeKpiBalance').parentElement.title='Incassi netti da fee meno spese pagate';
    $('#homeKpiBalance').parentElement.classList.toggle('negative',data.margin<0);
  }
  function renderDashboard() {
    const value = homePeriodValue();
    if(closureCalendarFocus&&(dashPeriod!=='month'||value!==closureCalendarFocus.month))closureCalendarFocus=null;
    const d = totals(dashPeriod,value);
    renderHomeKpis(dashPeriod,value,d);
    $('#revenueTotalBadge').textContent = money(d.revenueTotal);
    $('#expenseTotalBadge').textContent = money(d.expenseTotal);
    const revenueCounts=d.revenues.reduce((counts,item)=>{counts[item.method]=(counts[item.method]||0)+1;return counts;},{});
    const revenueTypes=Object.entries(revenueMethods).map(([method,meta])=>[method,meta.label,d.revenueByMethod[method]||0,meta.fee]).filter(x=>x[2]>0);
    const revenueTypeRows=revenueTypes.map(([method,label,amount,fee],index)=>{const share=d.revenueTotal?amount/d.revenueTotal*100:0,count=revenueCounts[method]||0;return `<div class="type-row"><i class="type-dot type-color-${index%8}"></i><span>${label} <em class="type-counter">${count}</em>${fee?` <small>fee ${fee}%</small>`:''}</span><div class="type-track"><i class="type-fill type-color-${index%8}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(amount)}</b></div>`;}).join('');
    const feeTypes=Object.entries(d.feeByMethod).filter(([,amount])=>amount>0).sort((a,b)=>b[1]-a[1]);
    const feeTypeRows=feeTypes.map(([method,amount],index)=>{const meta=revenueMethod(method),share=d.platformFees?amount/d.platformFees*100:0,count=revenueCounts[method]||0;return `<div class="type-row fee-type-row"><i class="type-dot fee-color-${index%4}"></i><span>${esc(meta.label)} <em class="type-counter">${count}</em> <small>fee ${meta.fee}%</small></span><div class="type-track"><i class="type-fill fee-color-${index%4}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(amount)}</b></div>`;}).join('');
    const expenseTypes=new Map(); d.expenses.forEach(x=>{const key=x.category||'Altro',entry=expenseTypes.get(key)||{amount:0,count:0};entry.amount+=Number(x.amount);entry.count+=1;expenseTypes.set(key,entry);});
    const expenseRows=[...expenseTypes.entries()].sort((a,b)=>b[1].amount-a[1].amount).map(([label,entry],index)=>{const share=d.expenseTotal?entry.amount/d.expenseTotal*100:0;return `<div class="type-row"><i class="type-dot expense-color-${index%6}"></i><span>${esc(label)} <em class="type-counter">${entry.count}</em></span><div class="type-track"><i class="type-fill expense-color-${index%6}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(entry.amount)}</b></div>`;}).join('');
    $('#revenueMix').innerHTML = `<div class="mix-section"><span class="mix-section-title">Split incassi per tipologia</span>${revenueTypeRows||'<div class="mix-empty">Nessun incasso nel periodo selezionato.</div>'}</div>`;
    $('#expenseMix').innerHTML = `<div class="mix-section"><span class="mix-section-title">Split spese per tipologia</span>${expenseRows||'<div class="mix-empty">Nessuna spesa pagata nel periodo selezionato.</div>'}</div><div class="mix-section fee-mix-section"><span class="mix-section-title">Split fee per tipologia</span>${feeTypeRows||'<div class="mix-empty">Nessuna fee nel periodo selezionato.</div>'}<div class="fee-summary"><span>Totale fee pagate</span><strong>${money(d.platformFees)}</strong></div></div>`;
    $('#revenueCompositionCard').classList.toggle('hidden',homeTypeFilter==='expenses');
    $('#expenseCompositionCard').classList.toggle('hidden',homeTypeFilter==='revenues');
    $('.dashboard-analysis-grid').classList.toggle('single-composition',homeTypeFilter!=='all');
    renderHomeViews();
    renderHomeEntries();
  }

  function homeIncludes(kind) {
    return homeTypeFilter==='all' || homeTypeFilter===kind;
  }
  function homeTypeLabel() {
    return homeTypeFilter==='revenues'?'Incassi':homeTypeFilter==='expenses'?'Spese':'Incassi e spese';
  }
  function homePeriodValue() {
    return dashPeriod==='day'?referenceDay:dashPeriod==='month'?referenceDay.slice(0,7):referenceDay.slice(0,4);
  }
  function homeRows(type=dashPeriod,value=homePeriodValue()) {
    const rows=[];
    if(homeIncludes('revenues')) state.revenues.filter(x=>inPeriod(x.date,type,value)).forEach(x=>rows.push({...x,kind:'revenue'}));
    if(homeIncludes('expenses')) state.expenses.filter(x=>inPeriod(x.date,type,value)).forEach(x=>rows.push({...x,kind:'expense',status:expenseStatus(x.status)}));
    return rows;
  }
  function homeTransactionTotals(type,value) {
    const revenues=homeIncludes('revenues')?state.revenues.filter(x=>inPeriod(x.date,type,value)):[];
    const expenses=homeIncludes('expenses')?state.expenses.filter(x=>inPeriod(x.date,type,value)):[];
    const revenue=revenues.reduce((sum,x)=>sum+Number(x.amount),0);
    const paid=expenses.filter(x=>expenseStatus(x.status)==='paid').reduce((sum,x)=>sum+Number(x.amount),0);
    const planned=expenses.filter(x=>expenseStatus(x.status)==='planned').reduce((sum,x)=>sum+Number(x.amount),0);
    return {revenues,expenses,revenue,paid,planned,net:revenue-paid};
  }
  function homeTotalLabel(data) {
    if(homeTypeFilter==='revenues') return money(data.revenue);
    if(homeTypeFilter==='expenses') return `${money(data.paid)} pagate`;
    return `${money(data.net)} netto`;
  }
  function homeEntryMarkup(item) {
    if(item.kind==='revenue') {
      const method=revenueMethod(item.method),fee=Number(item.amount)*method.fee/100;
      return `<article class="home-entry revenue"><span class="home-entry-icon">↗</span><div class="home-entry-main"><div><strong>${esc(method.label)}</strong><span class="method ${item.method}">${esc(item.time||'Orario non indicato')}</span></div><p>${esc(item.note||'Nessuna nota')}${fee?` · fee ${money(fee)}`:''}</p></div><strong class="home-entry-amount">+ ${money(item.amount)}</strong><button class="edit-btn" type="button" data-edit="revenue" data-id="${item.id}" aria-label="Modifica incasso">✎</button></article>`;
    }
    const status=expenseStatus(item.status),meta=expenseStatusMeta[status];
    return `<article class="home-entry expense ${status}"><span class="home-entry-icon">↘</span><div class="home-entry-main"><div><strong>${esc(item.category||'Spesa')}</strong><span class="state ${status}">${meta.label}</span></div><p>${esc(item.note||'Nessuna nota')} · ${item.method==='cash'?'Contanti':'Carta'}</p></div><strong class="home-entry-amount">− ${money(item.amount)}</strong><button class="edit-btn" type="button" data-edit="expense" data-id="${item.id}" aria-label="Modifica spesa">✎</button></article>`;
  }
  function renderHomeDay() {
    const value=homePeriodValue(),rows=homeRows('day',value),data=homeTransactionTotals('day',value);
    $('#homeDayTitle').textContent=`${homeTypeLabel()} · ${dateLabel(value)}`;

    const schedule=scheduleForDate(value),shift=schedule.shift,shiftRecord=shiftRecordForDate(value),holidays=holidaysForDate(value),automatic=holidays.filter(h=>h.locked),personal=holidays.filter(h=>!h.locked),calendarExceptions=schedule.exceptions.filter(item=>item.kind!=='reduction');
    const missingActivity=value<today&&!data.revenues.length&&!shift&&!schedule.weeklyRest&&!automatic.length&&!personal.length&&!calendarExceptions.length;
    const hasAbsence=!!(schedule.weeklyRest||schedule.forceRest||automatic.length||personal.length);
    const scheduledWithoutRevenue=value<today&&!data.revenues.length&&!!shift&&!hasAbsence&&!shiftRecord?.closed;
    const context=[];
    if(shift&&!hasAbsence&&!scheduledWithoutRevenue) context.push(`<span class="home-context-chip ${shiftRecord?.closed?'shift-closed':'shift'}"><b>${shiftRecord?.closed?'Turno chiuso':shiftRecord?'Turno aperto':'Turno non specificato'}</b>${esc(shift.turn?`T${shift.turn} · ${shift.name}`:shift.name)} · ${esc(shiftTimeLabel(shiftRecord,shift,value))}</span>`);
    if(scheduledWithoutRevenue) {
      context.push(`<button class="home-context-chip not-worked context-edit" type="button" data-calendar-edit="rest" data-date="${value}"><b>Turno previsto senza incassi</b><span>Registra un'assenza effettiva solo se necessario</span><i aria-hidden="true">✎</i></button>`);
      context.push(`<button class="secondary compact-action" type="button" data-calendar-edit="shift" data-date="${value}" title="Registra le ore realmente lavorate">Registra turno lavorato</button>`);
    }
    if(schedule.weeklyRest)context.push(`<span class="home-context-chip rest"><b>Riposo Comunale</b>${esc(schedule.weeklyRest.band)} · ${esc(schedule.weeklyRest.note)}</span>`);
    automatic.forEach(h=>context.push(`<span class="home-context-chip ${h.modified?'modified':'reduction'}"><b>${h.modified?'Ferie comunale sostitutiva':'Ferie Comunale'}</b>${esc(h.name)}</span>`));
    personal.forEach(h=>context.push(`<span class="home-context-chip personal"><b>${h.type==='permission'?'Permesso':'Ferie personali'}</b>${esc(h.name)}</span>`));
    calendarExceptions.filter(item=>item.kind!=='shift').forEach(item=>context.push(`<span class="home-context-chip modified"><b>${item.kind==='rest'?esc(absenceClassificationLabel(item)):'Modifica calendario'}</b>${esc(item.kind==='rest'?(item.note||'Classificazione manuale'):shiftExceptionLabel(item))}</span>`));
    if(missingActivity)context.push('<span class="home-context-chip missing-activity"><b>Nessuna attività registrata</b>Classifica dal calendario mensile</span>');
    $('#homeDayContext').innerHTML=context.join('')||'<span class="home-context-empty">Nessun turno o periodo di assenza disponibile per questa data.</span>';
    $('#homeDayList').innerHTML=rows.sort((a,b)=>a.kind.localeCompare(b.kind)).map(homeEntryMarkup).join('');
    $('#homeDayEmpty').classList.toggle('hidden',rows.length>0);
    $('#homeDayEmpty').innerHTML=`<strong>Nessuna voce per ${dateLabel(value)}</strong>Il filtro “${homeTypeLabel()}” non restituisce movimenti.`;
  }
  function calendarEventMarkup(label,className,mode,dateISO,{id='',holidayId=''}={}) {
    const attributes=[`data-calendar-edit="${mode}"`,`data-date="${dateISO}"`,id?`data-id="${id}"`:'',holidayId?`data-holiday-id="${holidayId}"`:''].filter(Boolean).join(' ');
    return `<span class="home-calendar-event-row ${className}"><span class="home-calendar-event ${className}">${esc(label)}</span><button class="calendar-edit-btn" type="button" ${attributes} aria-label="Modifica ${esc(label)}" title="Modifica">✎</button></span>`;
  }
  function homeMonthCell(dateISO,day) {
    const data=homeTransactionTotals('day',dateISO),holidays=holidaysForDate(dateISO),schedule=scheduleForDate(dateISO),shift=schedule.shift,shiftRecord=shiftRecordForDate(dateISO),date=parseDate(dateISO);
    const paidCount=data.expenses.filter(x=>expenseStatus(x.status)==='paid').length,plannedCount=data.expenses.filter(x=>expenseStatus(x.status)==='planned').length;
    const classes=['home-calendar-day'];
    const mandatory=holidays.filter(h=>h.locked),personal=holidays.filter(h=>!h.locked);
    if(dateISO===today)classes.push('today');
    if(date.getDay()===0||date.getDay()===6)classes.push('weekend');
    if(isMonthClosed(dateISO))classes.push('closed-month');
    if(holidays.length||schedule.weeklyRest||schedule.forceRest)classes.push('has-holiday');
    if(schedule.weeklyRest)classes.push('has-weekly-rest');
    if(mandatory.some(h=>!h.modified))classes.push('has-mandatory-reduction');
    if(personal.length)classes.push('has-personal-holiday');
    if(shiftRecord?.closed)classes.push('shift-closed');
    const calendarExceptions=schedule.exceptions.filter(item=>item.kind!=='reduction'),nonShiftExceptions=calendarExceptions.filter(item=>item.kind!=='shift');
    if(nonShiftExceptions.length)classes.push('has-exception');
    const coherenceTargets=closureTargetsForDate(dateISO),revenueTarget=coherenceTargets.find(target=>target.type==='revenue'),expenseTarget=coherenceTargets.find(target=>target.type==='expense');
    if(shiftRecord?.closed)classes.push('day-closed');
    if(coherenceTargets.length)classes.push('coherence-highlight');
    if(coherenceTargets.some(target=>target.focused))classes.push('coherence-focus');
    const amounts=[];
    if(homeIncludes('revenues')&&data.revenues.length)amounts.push(revenueTarget?`<button class="home-day-amount revenue coherence-target" type="button" data-edit="revenue" data-id="${revenueTarget.id}">+ ${money(data.revenue)}</button>`:`<span class="home-day-amount revenue">+ ${money(data.revenue)}</span>`);
    if(homeIncludes('expenses')&&paidCount)amounts.push(expenseTarget?`<button class="home-day-amount expense coherence-target" type="button" data-edit="expense" data-id="${expenseTarget.id}">− ${money(data.paid)}</button>`:`<span class="home-day-amount expense">− ${money(data.paid)}</span>`);
    if(homeIncludes('expenses')&&plannedCount)amounts.push(expenseTarget?`<button class="home-day-amount planned coherence-target" type="button" data-edit="expense" data-id="${expenseTarget.id}">◷ ${money(data.planned)}</button>`:`<span class="home-day-amount planned">◷ ${money(data.planned)}</span>`);
    const events=[],shiftChange=schedule.exceptions.find(item=>item.kind==='shift'&&dateInRange(dateISO,item.start,item.end)),workChange=schedule.exceptions.find(item=>item.kind==='work'&&dateInRange(dateISO,item.start,item.end)),restChange=schedule.exceptions.find(item=>item.kind==='rest'&&dateInRange(dateISO,item.start,item.end));
    const missingActivity=dateISO<today&&!data.revenues.length&&!shift&&!schedule.weeklyRest&&!mandatory.length&&!personal.length&&!workChange&&!restChange;
    const hasAbsence=!!(schedule.weeklyRest||schedule.forceRest||mandatory.length||personal.length||restChange);
    const scheduledWithoutRevenue=dateISO<today&&!data.revenues.length&&!!shift&&!hasAbsence&&!shiftRecord?.closed;
    if(workChange)events.push(calendarEventMarkup('Lavoro autorizzato durante il riposo','modified','work',dateISO,{id:workChange.id}));
    else if(schedule.weeklyRest)events.push(calendarEventMarkup('Riposo Comunale','rest','work',dateISO));
    mandatory.forEach(h=>events.push(calendarEventMarkup(h.modified?'Ferie comunale sostitutiva':'Ferie Comunale',h.modified?'modified':'reduction','reduction',dateISO,h.modified?{id:h.exceptionId}:{holidayId:h.id})));
    personal.forEach(h=>events.push(`<span class="home-calendar-event ${h.type==='permission'?'permission':'personal'}">${esc(h.name)}</span>`));
    if(restChange)events.push(calendarEventMarkup(absenceClassificationLabel(restChange),`modified${coherenceTargets.some(target=>target.type==='rest')?' coherence-target':''}`,'rest',dateISO,{id:restChange.id}));
    else if(scheduledWithoutRevenue)events.push(calendarEventMarkup('Turno previsto senza incassi',`not-worked${coherenceTargets.some(target=>target.type==='rest')?' coherence-target':''}`,'rest',dateISO));
    else if(missingActivity)events.push(calendarEventMarkup('Nessuna attività registrata',`missing-activity${coherenceTargets.some(target=>target.type==='rest')?' coherence-target':''}`,'rest',dateISO));
    if(shift&&!hasAbsence&&!scheduledWithoutRevenue){const shiftLabel=`${shiftRecord?.closed?'✓ Chiuso':shiftRecord?'Aperto':'Turno'} · ${shift.turn?`T${shift.turn} · `:''}${shift.name} · ${shiftTimeLabel(shiftRecord,shift,dateISO)}`;events.unshift(calendarEventMarkup(shiftLabel,`${shiftRecord?.closed?'shift-closed':'shift'}${coherenceTargets.some(target=>target.type==='shift')?' coherence-target':''}`,'shift',dateISO,shiftChange?{id:shiftChange.id}:{}));}
    const visibleEvents=events.slice(0,5),extra=events.length>5?`<span class="home-calendar-more">+${events.length-5} dettagli</span>`:'';
    const title=[dateLabel(dateISO),data.revenues.length?`Incassi ${money(data.revenue)}`:'',paidCount?`Spese pagate ${money(data.paid)}`:'',plannedCount?`Spese pianificate ${money(data.planned)}`:'',schedule.weeklyRest?.note||'',...holidays.map(h=>h.name),...nonShiftExceptions.map(shiftExceptionLabel),!hasAbsence&&!scheduledWithoutRevenue?(shift?.name||''):''].filter(Boolean).join(' · ');
    const flags=[schedule.weeklyRest?'<i class="rest" title="Riposo Comunale"></i>':'',mandatory.some(h=>!h.modified)?'<i class="reduction" title="Ferie Comunale"></i>':'',personal.length?'<i class="personal" title="Ferie o permesso personale"></i>':'',shiftRecord?.closed?'<i class="shift-closed" title="Turno chiuso"></i>':'',nonShiftExceptions.length?'<i class="modified" title="Eccezione calendario"></i>':''].join('');
    return `<div class="${classes.join(' ')}" data-home-date="${dateISO}" title="${esc(title)}"><span class="home-calendar-day-heading"><span class="home-calendar-day-number">${day}</span>${shiftRecord?.closed?'<span class="calendar-closed-label">Chiuso</span>':''}<span class="home-calendar-flags" aria-hidden="true">${flags}</span></span><div class="home-day-amounts">${amounts.join('')}</div><div class="home-calendar-events">${visibleEvents.join('')}${extra}</div></div>`;
  }
  $('#calendarMonthPicker').addEventListener('change',event=>{if(/^\d{4}-\d{2}$/.test(event.target.value))openCalendarAt(event.target.value+'-01');});
  function renderHomeMonth() {
    const priorTypeFilter=homeTypeFilter; homeTypeFilter='all';
    const value=referenceDay.slice(0,7),[year,month]=value.split('-').map(Number),first=new Date(year,month-1,1,12),days=new Date(year,month,0,12).getDate(),offset=(first.getDay()+6)%7,cells=[];
    for(let index=0;index<42;index++) {
      const day=index-offset+1;
      cells.push(day<1||day>days?'<div class="home-calendar-day outside" aria-hidden="true"></div>':homeMonthCell(`${year}-${pad(month)}-${pad(day)}`,day));
    }
    const data=homeTransactionTotals('month',value);
    $('#homeMonthTitle').textContent=monthLabel(value).replace(/^./,c=>c.toUpperCase());
    $('#calendarMonthPicker').value=value;

    $('#homeMonthGrid').innerHTML=cells.join(''); dashboardMonthList();
    const legend=[];
    if(homeIncludes('revenues'))legend.push('<span><i class="revenue"></i>Incassi</span>');
    if(homeIncludes('expenses'))legend.push('<span><i class="expense"></i>Spese pagate</span><span><i class="planned"></i>Spese pianificate</span>');
    legend.push('<span><i class="rest"></i>Riposo Comunale</span><span><i class="not-worked"></i>Turno previsto senza incassi</span><span><i class="missing-activity"></i>Nessuna attività registrata</span><span><i class="reduction"></i>Ferie Comunale</span><span><i class="personal"></i>Ferie e permessi</span><span><i class="shift"></i>Turno previsto</span><span><i class="shift-closed"></i>Turno chiuso</span>');
    $('#homeMonthLegend').innerHTML=legend.join(''); homeTypeFilter=priorTypeFilter;
  }
  function homeCalendarSummary(year,monthIndex) {
    const month=monthIndex+1,days=new Date(Number(year),month,0,12).getDate(),summary={worked:0,rest:0,additional:0,reduction:0,personal:0,sick:0};
    for(let day=1;day<=days;day++) {
      const dateISO=`${year}-${pad(month)}-${pad(day)}`,holidays=holidaysForDate(dateISO),schedule=scheduleForDate(dateISO);
      const record=shiftRecordForDate(dateISO);
      if(record?.closed===true&&validClock(record.startTime)&&validClock(record.endTime)&&shiftDurationHours(record.startTime,record.endTime)>0&&dateISO<=today)summary.worked++;
      if(schedule.weeklyRest)summary.rest++;
      if(holidays.some(item=>item.locked))summary.reduction++;
      if(holidays.some(item=>!item.locked&&item.type!=='permission'))summary.personal++;
      if(schedule.exceptions.some(item=>item.kind==='rest'&&item.absenceType==='additionalRest'&&dateInRange(dateISO,item.start,item.end)))summary.additional++;
      if(schedule.exceptions.some(item=>item.kind==='rest'&&item.absenceType==='sick'&&dateInRange(dateISO,item.start,item.end)))summary.sick++;
    }
    return summary;
  }
  function homeYearMonth(year,monthIndex) {
    const value=`${year}-${pad(monthIndex+1)}`,calendar=homeCalendarSummary(year,monthIndex),closed=isMonthClosed(`${value}-01`);
    const summary=[
      `<em class="worked">${calendar.worked} giornate lavorate</em>`,
      calendar.additional?`<em class="additional-rest">${calendar.additional} riposi aggiuntivi</em>`:'',
      calendar.rest?`<em class="rest">${calendar.rest} riposi comunali</em>`:'',
      calendar.personal?`<em class="personal">${calendar.personal} ferie aggiuntive</em>`:'',
      calendar.reduction?`<em class="reduction">${calendar.reduction} ferie comunali</em>`:'',
      calendar.sick?`<em class="sick">${calendar.sick} giorni di malattia</em>`:''
    ].filter(Boolean).join('');
    return `<div class="annual-month-card home-annual-month-card unified-period-card flat-period-row v807-period-row${closed?' closed-month':''}" data-period-month="${value}"><button type="button" class="v807-calendar-block" data-calendar-month="${value}" aria-label="Apri ${monthNames[monthIndex]} nel Calendario Turni"><span class="v807-calendar-icon" aria-hidden="true">▦</span><span class="v807-calendar-details"><span class="v807-date-line"><strong class="period-card-date">${monthNames[monthIndex]}</strong>${closed?'<em class="paid-style-badge">Chiuso</em>':''}</span><span class="v807-status-list annual-absence-summary">${summary}</span></span></button><span class="annual-money period-finance flat-finance-link" data-dashboard-month="${value}"><span class="finance-values"><span class="amount-income">Incassi <b>${money(homeTransactionTotals('month',value).revenues.reduce((s,r)=>s+Number(r.amount||0),0))}</b></span><span class="amount-expense">Spese <b>${money(homeTransactionTotals('month',value).expenses.filter(e=>expenseStatus(e.status)==='paid').reduce((s,e)=>s+Number(e.amount||0),0))}</b></span></span> <span class="pencil-action" title="Apri dettaglio mese">✎</span></span></div>`;
  }
  function renderHomeYear() {
    const priorTypeFilter=homeTypeFilter; homeTypeFilter='all';
    const value=String(homePeriodValue());
    $('#homeYearTitle').textContent=`Riepilogo giornate ${value} per mese`;

    $('#homeYearGrid').innerHTML=monthNames.map((_,index)=>homeYearMonth(value,index)).join(''); homeTypeFilter=priorTypeFilter;
  }
  function renderHomeViews() {
    $('#homeDayView').classList.toggle('hidden',dashPeriod!=='day');
    $('#homeMonthView').classList.toggle('hidden',dashPeriod!=='month');
    $('#homeYearView').classList.toggle('hidden',dashPeriod!=='year');
    $$('.home-type-tab').forEach(button=>button.classList.toggle('active',button.dataset.homeType===homeTypeFilter));
    if(dashPeriod==='day')renderHomeDay(); else if(dashPeriod==='month')renderHomeMonth(); else renderHomeYear();
  }
  function homeEntryFilterKey(item) {
    return item.kind==='revenue'?`revenue:${item.method||'other'}`:`expense:${item.category||'Altro'}`;
  }
  function homeEntryFilterLabel(item) {
    return item.kind==='revenue'?`Incasso · ${revenueMethod(item.method).label}`:`Spesa · ${item.category||'Altro'}`;
  }
  function renderHomeEntryCategoryFilter(rows) {
    const options=new Map();
    rows.forEach(item=>options.set(homeEntryFilterKey(item),homeEntryFilterLabel(item)));
    if(homeEntryCategoryFilter!=='all'&&!options.has(homeEntryCategoryFilter))homeEntryCategoryFilter='all';
    const ordered=[...options.entries()].sort((a,b)=>a[1].localeCompare(b[1],'it'));
    $('#homeAllCategoryFilter').innerHTML='<option value="all">Tutte le tipologie e categorie</option>'+ordered.map(([value,label])=>`<option value="${esc(value)}" ${value===homeEntryCategoryFilter?'selected':''}>${esc(label)}</option>`).join('');
    $('#homeAllCategoryFilter').value=homeEntryCategoryFilter;
  }
  function renderHomeEntries() {
    $('#homeAllCard').classList.toggle('hidden',dashPeriod==='day');
    if(dashPeriod==='day') return;
    const pageSize=50, allRows=homeRows().sort((a,b)=>b.date.localeCompare(a.date)||a.kind.localeCompare(b.kind));
    renderHomeEntryCategoryFilter(allRows);
    const rows=homeEntryCategoryFilter==='all'?allRows:allRows.filter(item=>homeEntryFilterKey(item)===homeEntryCategoryFilter);
    const pages=Math.max(1,Math.ceil(rows.length/pageSize));
    homeEntriesPage=Math.min(Math.max(1,homeEntriesPage),pages);
    const visible=rows.slice((homeEntriesPage-1)*pageSize,homeEntriesPage*pageSize);
    $('#homeAllCount').textContent=`${rows.length} ${rows.length===1?'voce':'voci'}`;
    $('#homeAllList').innerHTML=visible.map(item=>`<div class="home-all-row-date"><span>${dateLabel(item.date)}</span>${homeEntryMarkup(item)}</div>`).join('');
    $('#homeAllEmpty').classList.toggle('hidden',rows.length>0);
    const selectedLabel=$('#homeAllCategoryFilter').selectedOptions[0]?.textContent||homeTypeLabel();
    $('#homeAllEmpty').innerHTML=`<strong>Nessun movimento nel periodo</strong>Il filtro “${esc(selectedLabel)}” non restituisce elementi.`;
    $('#homeAllPagination').classList.toggle('hidden',rows.length<=pageSize);
    $('#homeAllPage').textContent=`Pagina ${homeEntriesPage} di ${pages}`;
    $('#homeAllPrev').disabled=homeEntriesPage===1;
    $('#homeAllNext').disabled=homeEntriesPage===pages;
  }
  function selectHomeDate(dateISO) {
    setReferenceDay(dateISO); dashPeriod='day';
    $$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='day'));
    setupDashboardPicker();renderDashboard();
    $('#homeDayView').scrollIntoView({behavior:'smooth',block:'start'});
  }
  $$('.home-type-tab').forEach(button=>button.addEventListener('click',()=>{homeTypeFilter=button.dataset.homeType;homeEntriesPage=1;renderDashboard();}));
  $('#homeAllToggle').addEventListener('click',()=>{
    const expanded=$('#homeAllToggle').getAttribute('aria-expanded')==='true';
    $('#homeAllToggle').setAttribute('aria-expanded',String(!expanded));
    $('#homeAllToggle b').textContent=expanded?'Espandi':'Comprimi';
    $('#homeAllToggle span').textContent=expanded?'⌄':'⌃';
    $('#homeAllBody').classList.toggle('hidden',expanded);
    $('#homeAllCard').classList.toggle('collapsed',expanded);
  });
  $('#homeAllCategoryFilter').addEventListener('change',event=>{homeEntryCategoryFilter=event.target.value;homeEntriesPage=1;renderHomeEntries();});
  $('#homeAllPrev').addEventListener('click',()=>{homeEntriesPage=Math.max(1,homeEntriesPage-1);renderHomeEntries();$('#homeAllList').scrollIntoView({behavior:'smooth',block:'start'});});
  $('#homeAllNext').addEventListener('click',()=>{homeEntriesPage+=1;renderHomeEntries();$('#homeAllList').scrollIntoView({behavior:'smooth',block:'start'});});
  $('#homeMonthGrid').addEventListener('click',event=>{
    const movement=event.target.closest('[data-edit]');
    if(movement){event.stopPropagation();openEntry(movement.dataset.edit,movement.dataset.id);return;}
    const edit=event.target.closest('[data-calendar-edit]');
    if(edit){event.stopPropagation();openCalendarEdit(edit.dataset.calendarEdit,edit.dataset.date,{id:edit.dataset.id||'',holidayId:edit.dataset.holidayId||''});return;}
    const day=event.target.closest('[data-home-date]');if(day)selectHomeDate(day.dataset.homeDate);
  });
  $('#homeYearGrid').addEventListener('click',event=>{const day=event.target.closest('[data-home-date]');if(day)return selectHomeDate(day.dataset.homeDate);const month=event.target.closest('[data-home-month]');if(month){moveReferenceToPeriod('month',month.dataset.homeMonth);dashPeriod='month';$$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='month'));setupDashboardPicker();renderDashboard();$('#view-home').scrollIntoView({behavior:'smooth',block:'start'});}});
  function daysUntil(dateISO) {
    return Math.round((parseDate(dateISO)-parseDate(localISO()))/86400000);
  }
  function expenseReminderCandidates() {
    if(!state?.settings?.expenseReminders) return [];
    return state.expenses.filter(x=>expenseStatus(x.status)==='planned' && [5,1].includes(daysUntil(x.date))).sort((a,b)=>a.date.localeCompare(b.date));
  }
  function reminderMarkup(items) {
    if(!items.length) return '';
    return `<div class="reminder-content"><span class="reminder-icon">◷</span><div><strong>${items.length===1?'Promemoria spesa pianificata':'Promemoria spese pianificate'}</strong><div class="reminder-expense-list">${items.map(x=>{const days=daysUntil(x.date);return `<div class="reminder-expense-row"><span>${esc(x.category||'Spesa')} · ${money(x.amount)} · ${days===1?'domani':'tra 5 giorni'} (${dateLabel(x.date)})</span><button class="secondary compact-action" type="button" data-reminder-expense="${esc(x.id)}" aria-label="Visualizza spesa ${esc(x.category||'Spesa')} del ${esc(dateLabel(x.date))}">Visualizza</button></div>`;}).join('')}</div></div></div>`;
  }
  function renderExpenseReminders() {
    const items=expenseReminderCandidates(), html=reminderMarkup(items);
    ['expenseReminderBanner','globalReminderBanner'].forEach(id=>{const el=$('#'+id); if(!el)return; el.innerHTML=html; el.classList.toggle('hidden',!items.length);});
  }
  async function showExpenseNotification(item) {
    const days=daysUntil(item.date), title=`Spesa pianificata ${days===1?'domani':'tra 5 giorni'}`;
    const options={body:`${item.category||'Spesa'} · ${money(item.amount)} · ${dateLabel(item.date)}`,tag:`attivitaxi-expense-${item.id}-${days}`,icon:'icon-192.png',badge:'icon-192.png',data:{view:'expense',expenseId:String(item.id)}};
    try {
      if('serviceWorker' in navigator && location.protocol.startsWith('http')) {const registration=await navigator.serviceWorker.ready; await registration.showNotification(title,options);}
      else if('Notification' in window) {const notification=new Notification(title,options);notification.onclick=()=>{window.focus();openReminderExpense(String(item.id));notification.close();};}
      return true;
    } catch { return false; }
  }
  async function checkExpenseReminders({announce=true}={}) {
    if(!state?.settings?.expenseReminders) {renderExpenseReminders();return;}
    const items=expenseReminderCandidates(); renderExpenseReminders();
    if(items.length&&announce) toast(items.length===1?`Promemoria: ${items[0].category} ${money(items[0].amount)} ${daysUntil(items[0].date)===1?'domani':'tra 5 giorni'}.`:`Hai ${items.length} spese pianificate in scadenza.`);
    if(!items.length||!('Notification' in window)||Notification.permission!=='granted') return;
    let changed=false;
    for(const item of items) {
      const days=daysUntil(item.date), key=`${item.id}:${item.date}:${days}`;
      if(state.reminderLog[key]===localISO()) continue;
      if(await showExpenseNotification(item)){state.reminderLog[key]=localISO();changed=true;}
    }
    if(changed) save();
  }
  function updateNotificationStatus() {
    const el=$('#notificationStatus'); if(!el)return;
    if(!('Notification' in window)) el.textContent='Le notifiche di sistema non sono supportate da questo browser; i promemoria restano visibili nell’app.';
    else if(Notification.permission==='granted') el.textContent='Notifiche di sistema attive su questo dispositivo.';
    else if(Notification.permission==='denied') el.textContent='Notifiche bloccate dal browser. Riabilitale dalle impostazioni del sito o dell’iPhone.';
    else el.textContent='Autorizza le notifiche per ricevere il promemoria anche come avviso di sistema mentre l’app è attiva.';
  }
  function holidaysForDate(dateISO) {
    const replacements=(state.shiftExceptions||[]).filter(item=>item.kind==='reduction');
    const hiddenOriginals=new Set(replacements.filter(item=>dateInRange(dateISO,item.start,item.end)).map(item=>item.sourceHolidayId).filter(Boolean));
    const base=state.holidays.filter(h=>h.start<=dateISO&&h.end>=dateISO&&!hiddenOriginals.has(h.id));
    replacements.filter(item=>dateInRange(dateISO,item.replacementStart,item.replacementEnd)).forEach(item=>base.push({
      id:`replacement-${item.id}`,start:item.replacementStart,end:item.replacementEnd,name:'Ferie comunale sostitutiva',type:'municipal',locked:true,modified:true,exceptionId:item.id,source:'Modifica calendario'
    }));
    return base;
  }
  const exceptionKindMeta={
    shift:{label:'Cambio turno',short:'Cambio turno'},
    work:{label:'Lavoro autorizzato durante il riposo',short:'Lavoro autorizzato'},
    rest:{label:'Riposo aggiuntivo',short:'Riposo aggiuntivo'},
    reduction:{label:'Ferie comunale sostitutiva',short:'Ferie comunale sostitutiva'}
  };
  function shiftExceptionShortLabel(item) { return exceptionKindMeta[item.kind]?.short||'Eccezione'; }
  function shiftExceptionLabel(item) {
    const base=exceptionKindMeta[item.kind]?.label||'Eccezione';
    return `${base}${item.kind==='shift'&&item.shift?` · ${item.shift}`:''}${item.note?` · ${item.note}`:''}`;
  }

  function renderHolidaySettings() {
    const personal=[...state.holidays].filter(h=>!h.locked).sort((a,b)=>a.start.localeCompare(b.start));
    let vacationIndex=0,permissionIndex=0;
    $('#holidayList').innerHTML=personal.map(h=>{const isPermission=h.type==='permission',index=isPermission?++permissionIndex:++vacationIndex,label=isPermission?'Permesso':'Ferie';return `<div class="holiday-item"><span class="holiday-icon">${isPermission?'◷':'☀'}</span><div><h4>${esc(h.name)}</h4><p><b>${label} ${index}</b> · ${dateLabel(h.start)} → ${dateLabel(h.end)}${h.note?` · ${esc(h.note)}`:''}</p></div><span class="days-badge">${daysInclusive(h.start,h.end)} giorni</span><button class="edit-btn" type="button" data-edit="holiday" data-id="${h.id}" aria-label="Modifica ${label.toLowerCase()}">✎</button></div>`;}).join('');
    $('#holidayEmpty').classList.toggle('hidden',personal.length>0);
    $('#holidayEmpty').innerHTML='<strong>Nessuna ferie o permesso aggiuntivo</strong>Usa “Aggiungi” per registrare un periodo personale; Riposo Comunale e Ferie Comunali sono gestiti automaticamente.';
    const vacationDays=personalHolidayDays(personal.filter(h=>h.type!=='permission'));
    const permissions=personal.filter(h=>h.type==='permission');
    $('#holidayVacationCounter').textContent=`${vacationDays} / 30 giorni`;
    $('#holidayPermissionCounter').textContent=`${permissions.length} ${permissions.length===1?'permesso':'permessi'} · ${personalHolidayDays(permissions)} giorni`;
  }


  function reportFilter() {
    const year=$('#reportYear').value||currentYear, month=$('#reportMonth').value;
    return month==='all' ? {type:'year',value:year,label:year,months:12} : {type:'month',value:`${year}-${month}`,label:monthLabel(`${year}-${month}`),months:1};
  }
  function assignedSecondDriverMonths(year) {
    const raw=state.settings.secondDriverAssignments?.[String(year)];
    if(!Array.isArray(raw)) return [];
    return [...new Set(raw.map(x=>String(x).padStart(2,'0')).filter(x=>/^(0[1-9]|1[0-2])$/.test(x)))].sort();
  }
  function secondDriverForReport(filter) {
    const year=String(filter.value).slice(0,4), assigned=assignedSecondDriverMonths(year);
    const included=filter.type==='year'?assigned:assigned.filter(month=>month===filter.value.slice(5,7));
    const active=!!state.settings.secondDriver&&state.settings.appUserRole!=='secondDriver';
    const count=active?included.length:0, taxableIncome=count*Number(state.settings.secondDriverAmount||0);
    return {year,assigned,included,count,taxableIncome,income:taxableIncome,excludedByRole:state.settings.appUserRole==='secondDriver'};
  }
  function calculateInps2026(taxableBase,months,settings) {
    const management=settings.inpsManagement==='merchant'?'merchant':'artisan', parameters=INPS_2026[management];
    const annualIncome=Math.max(0,Number(taxableBase)||0)*(12/months);
    let ordinaryAnnual=parameters.minimumContribution;
    if(annualIncome>INPS_2026.minimumIncome) {
      const firstBandExcess=Math.min(annualIncome,INPS_2026.firstBandLimit)-INPS_2026.minimumIncome;
      ordinaryAnnual+=Math.max(0,firstBandExcess)*parameters.rate/100;
      if(annualIncome>INPS_2026.firstBandLimit) ordinaryAnnual+=(annualIncome-INPS_2026.firstBandLimit)*(parameters.rate+1)/100;
    }
    const reduction=settings.inpsReduction35!==false, factor=reduction?INPS_2026.reductionFactor:1;
    return {management,parameters,annualIncome,ordinaryAnnual,factor,reduction,amount:ordinaryAnnual*factor*months/12,belowMinimum:annualIncome<INPS_2026.minimumIncome,aboveFirstBand:annualIncome>INPS_2026.firstBandLimit};
  }
  function calculateIrpef2026(annualTaxableBase) {
    const base=Math.max(0,Number(annualTaxableBase)||0); let tax=0,lower=0;
    IRPEF_2026.forEach(band=>{if(base<=lower)return;const taxable=Math.min(base,band.limit)-lower;tax+=Math.max(0,taxable)*band.rate/100;lower=band.limit;});
    return tax;
  }
  function ordinaryFiscalInputs(data,filter,settings,grossBase) {
    const months=filter.months,periodFactor=months/12,deductibility=Math.min(100,Math.max(0,Number(settings.ordinaryExpenseDeductibility??100)))/100;
    const eligibleRecorded=data.expenses.filter(x=>!['F24 Inps','F24 Irpef'].includes(x.category)).reduce((sum,x)=>sum+Number(x.amount||0),0);
    const deductibleRecorded=eligibleRecorded*deductibility,otherCosts=Math.max(0,Number(settings.ordinaryOtherCosts)||0)*periodFactor;
    const businessIncome=Math.max(0,grossBase-deductibleRecorded-data.platformFees-otherCosts);
    const inpsCalculation=calculateInps2026(businessIncome,months,settings),inps=inpsCalculation.amount;
    const otherDeductions=Math.max(0,Number(settings.ordinaryOtherDeductions)||0)*periodFactor;
    const taxableAfterDeductions=Math.max(0,businessIncome-inps-otherDeductions),annualTaxable=taxableAfterDeductions/periodFactor;
    const grossIrpef=calculateIrpef2026(annualTaxable)*periodFactor,credits=Math.max(0,Number(settings.ordinaryTaxCredits)||0)*periodFactor;
    const netIrpef=Math.max(0,grossIrpef-credits),regionalRate=Math.max(0,Number(settings.regionalSurtaxRate)||0),municipalRate=Math.max(0,Number(settings.municipalSurtaxRate)||0);
    const regional=annualTaxable*regionalRate/100*periodFactor,municipal=annualTaxable*municipalRate/100*periodFactor;
    return {deductibility,eligibleRecorded,deductibleRecorded,otherCosts,businessIncome,inpsCalculation,inps,otherDeductions,taxableAfterDeductions,annualTaxable,grossIrpef,credits,netIrpef,regionalRate,municipalRate,regional,municipal,tax:netIrpef+regional+municipal};
  }
  function populateReportYears() {
    const years = new Set([currentYear]);
    state.revenues.forEach(x=>years.add(x.date.slice(0,4))); state.expenses.forEach(x=>years.add(x.date.slice(0,4)));
    Object.keys(state.settings.secondDriverAssignments||{}).forEach(y=>years.add(String(y)));
    for(let y=Number(currentYear)-3;y<=Number(currentYear);y++) years.add(String(y));
    const current=$('#reportYear').value||currentYear;
    $('#reportYear').innerHTML=[...years].sort((a,b)=>b-a).map(y=>`<option ${y===current?'selected':''}>${y}</option>`).join('');
    selectOldestOpenMonth();
  }
  function previousMonthKey() {
    const date=parseDate(`${currentMonth}-01`);date.setMonth(date.getMonth()-1);return localISO(date).slice(0,7);
  }
  function oldestOpenMonth() {
    const dates=[...state.revenues.map(item=>item.date),...state.expenses.map(item=>item.date),...state.holidays.map(item=>item.start),...state.shiftExceptions.map(item=>item.start)].filter(value=>/^\d{4}-\d{2}-\d{2}$/.test(String(value||''))).sort();
    if(!dates.length)return null;
    let cursor=parseDate(`${dates[0].slice(0,7)}-01`),last=parseDate(`${previousMonthKey()}-01`);
    while(cursor<=last) {
      const month=localISO(cursor).slice(0,7);
      if(!state.monthClosures?.[month]?.closed)return month;
      cursor.setMonth(cursor.getMonth()+1,1);
    }
    return null;
  }
  function selectOldestOpenMonth({force=false}={}) {
    const month=oldestOpenMonth(),monthSelect=$('#reportMonth'),yearSelect=$('#reportYear');
    if(!month||(!force&&monthSelect.value!=='all'))return false;
    const [year,number]=month.split('-');
    if([...yearSelect.options].some(option=>option.value===year))yearSelect.value=year;
    monthSelect.value=number;
    return true;
  }
  function monthClosureChecks(month) {
    const [year,monthNumber]=month.split('-').map(Number),days=new Date(year,monthNumber,0,12).getDate(),lastDay=`${month}-${pad(days)}`;
    const end=lastDay<today?lastDay:today,expected=[],unclosed=[],unclassified=[],durationViolations=[];
    if(`${month}-01`<=today) {
      for(let day=1;day<=days;day++) {
        const dateISO=`${month}-${pad(day)}`;if(dateISO>end)break;
        const schedule=scheduleForDate(dateISO),holidays=holidaysForDate(dateISO),record=shiftRecordForDate(dateISO);
        const absence=coherenceReasonsForDate(dateISO);
        if(schedule.shift&&!absence.length) {
          expected.push(dateISO);
          if(!record?.closed)unclosed.push(dateISO);
          if(record?.startTime&&record?.endTime&&state.settings.appUserRole==='secondDriver'&&dateISO>=state.settings.secondDriverLimitStart&&dateISO<=state.settings.secondDriverLimitEnd&&shiftDurationHours(record.startTime,record.endTime)>Number(state.settings.secondDriverDailyLimitHours||4)+.001)durationViolations.push(dateISO);
           if(dateISO<today&&!state.revenues.some(item=>item.date===dateISO))unclassified.push(dateISO);
        }
      }
    }
    const expenses=state.expenses.filter(item=>item.date?.startsWith(month)),revenues=state.revenues.filter(item=>item.date?.startsWith(month));
    const planned=expenses.filter(item=>expenseStatus(item.status)==='planned');
    const revenuesDuringAbsence=revenues.filter(item=>coherenceReasonsForDate(item.date).length);
    const checks=[
      {key:'unclosed',label:'Turni non chiusi',count:unclosed.length,severity:'blocking',detail:unclosed.length?`Da chiudere: ${unclosed.slice(0,5).map(dateLabel).join(', ')}${unclosed.length>5?'…':''}`:`${expected.length} turni previsti controllati.`,targets:unclosed.map(date=>({type:'shift',date}))},
      {key:'planned',label:'Spese non confermate',count:planned.length,severity:'blocking',detail:planned.length?'Conferma come pagate o annullate le spese pianificate del mese.':'Nessuna spesa pianificata in sospeso.',targets:planned.map(item=>({type:'expense',id:item.id,date:item.date}))},
      {key:'revenueAbsence',label:'Incassi durante ferie o riposi',count:revenuesDuringAbsence.length,severity:'blocking',detail:revenuesDuringAbsence.length?'Correggi gli incassi incompatibili prima della chiusura.':'Nessun incasso incompatibile.',targets:revenuesDuringAbsence.map(item=>({type:'revenue',id:item.id,date:item.date}))},
      {key:'duration',label:'Limite ore seconda guida',count:durationViolations.length,severity:'blocking',detail:durationViolations.length?'Uno o più turni superano il limite configurato.':'Durate dei turni coerenti con i parametri.',targets:durationViolations.map(date=>({type:'shift',date}))},
       {key:'unclassified',label:'Turni previsti senza incassi',count:unclassified.length,severity:'warning',detail:unclassified.length?'Verifica le giornate e registra Riposo Aggiuntivo, Malattia, Guasto o Altro solo quando necessario.':'Nessun turno previsto senza incassi.',targets:unclassified.map(date=>({type:'rest',date}))}
    ];
    return {month,checks,blocking:checks.filter(item=>item.severity==='blocking'&&item.count>0),warnings:checks.filter(item=>item.severity==='warning'&&item.count>0)};
  }
  function renderMonthClosure() {
    const status=$('#monthClosureStatus'),content=$('#monthClosureContent'),button=$('#closeMonthBtn');
    const month=referenceDay.slice(0,7),closure=state.monthClosures?.[month],result=monthClosureChecks(month),closed=!!closure?.closed;
    const current=month===currentMonth,future=month>currentMonth,locked=!closed&&(current||future);
    status.className=`closure-status ${closed?'closed':locked?'locked':result.blocking.length?'blocked':'ready'}`;
    status.textContent=closed?'Mese chiuso':current?'Mese in corso':future?'Mese futuro':result.blocking.length?`${result.blocking.reduce((sum,item)=>sum+item.count,0)} blocchi`:'Pronto per la chiusura';
    content.innerHTML=`${locked?`<div class="month-closure-empty">${current?'Il mese attuale non può essere chiuso. Sarà disponibile dal primo giorno del mese successivo.':'I mesi futuri non possono essere chiusi.'}</div>`:''}<div class="closure-check-list">${result.checks.map(item=>{const actionable=item.count&&item.targets?.length,tag=actionable?'button':'div',attrs=actionable?` type="button" data-closure-action="${item.key}" aria-label="Correggi ${esc(item.label)}"`:'';return `<${tag} class="closure-check ${item.count?item.severity:''}${actionable?' is-action':''}"${attrs}><i>${item.count?'!':'✓'}</i><div><strong>${esc(item.label)}</strong><p>${esc(item.detail)}</p></div><b>${item.count}</b></${tag}>`;}).join('')}</div>${closed?`<p class="muted">Chiuso il ${new Date(closure.closedAt).toLocaleString('it-IT')}. I movimenti e il calendario del mese sono bloccati finché non viene riaperto.</p>`:''}`;
    button.classList.remove('hidden');button.disabled=!closed&&(locked||result.blocking.length>0);
    button.textContent=closed?'Riapri mese':current?'Mese in corso':future?'Mese futuro':'Chiudi mese';button.classList.toggle('danger-action',closed);
    button.dataset.month=month;button.dataset.closed=String(closed);
  }
  function openClosureCorrection(key) {
    const month=$('#closeMonthBtn').dataset.month;if(!month)return;
    const check=monthClosureChecks(month).checks.find(item=>item.key===key);if(!check?.targets?.length)return;
    closureCalendarFocus={key,month};
    moveReferenceToPeriod('month',month);dashPeriod='month';homeEntriesPage=1;
    $$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='month'));
    setupDashboardPicker();navigate('home',{preserveCalendarFocus:true});renderDashboard();
    setTimeout(()=>$('#view-home').scrollIntoView({behavior:'smooth',block:'start'}),80);
    toast(`${check.count} ${check.count===1?'elemento evidenziato':'elementi evidenziati'} in giallo nel calendario.`);
  }
  function renderReport() {
    const f=reportFilter(), d=totals(f.type,f.value), s=state.settings;
    const reportYear=Number(f.value.slice(0,4)), activityYear=activityYearFor(reportYear,s.startYear||reportYear),isFlat=s.fiscalRegime!=='ordinary';
    const effectiveTaxRate=isFlat?automaticFlatTaxRate(reportYear,s.startYear||reportYear):0;
    renderMonthClosure();
    $('#reportBreakdown').classList.toggle('hidden',!isFlat);
    $('#reportFormulaCard').classList.toggle('hidden',!isFlat);
    $('#reportHero').classList.toggle('ordinary-summary-only',!isFlat);
    if(!isFlat) {
      $('#reportHero').innerHTML='<div class="report-regime-banner ordinary"><span>Regime selezionato</span><strong>ORDINARIO · IRPEF PROGRESSIVA</strong></div>';
      $('#reportBreakdown').innerHTML='';
      $('#formulaSteps').innerHTML='';
      return;
    }
    const secondDriver=secondDriverForReport(f), totalIncome=d.netRevenue+secondDriver.income;
    const grossBase=d.taxableRevenue+secondDriver.taxableIncome;
    let taxableBase,inpsCalculation,inps,tax,reserve,net,breakdown,steps,reserveCards;
    if(isFlat) {
      taxableBase=grossBase*Number(s.profitability)/100;
      inpsCalculation=calculateInps2026(taxableBase,f.months,s); inps=inpsCalculation.amount;
      const afterInps=Math.max(0,taxableBase-inps); tax=afterInps*effectiveTaxRate/100; reserve=inps+tax; net=totalIncome-d.expenseTotal-reserve;
      reserveCards=`<div><span>Contributi INPS stimati</span><strong>${money(inps)}</strong><small>${inpsCalculation.parameters.label} · ${pct(inpsCalculation.parameters.rate)}${inpsCalculation.reduction?' · riduzione 35%':''}</small></div><div><span>Imposta sostitutiva stimata</span><strong>${money(tax)}</strong><small>${pct(effectiveTaxRate)} · anno ${activityYear} di attività</small></div>`;
       breakdown=`<div class="report-card"><span>Ricavi totali</span><strong>${money(d.taxableRevenue)}</strong><small>Carta, Contanti e piattaforme; esclusi gli incassi “Altro”</small></div><div class="report-card"><span>Altri ricavi</span><strong>${money(d.other)}</strong><small>Incassi “Altro” esclusi dalla base imponibile</small></div><div class="report-card"><span>Fee piattaforme</span><strong>− ${money(d.platformFees)}</strong><small>Uber 7% · FreeNow 10,4%</small></div><div class="report-card"><span>Seconda guida</span><strong>${money(secondDriver.taxableIncome)}</strong><small>${!s.secondDriver?'Non attiva':secondDriver.excludedByRole?'Utilizzatore: seconda guida · importo escluso dagli incassi':secondDriver.count?`${secondDriver.count} ${secondDriver.count===1?'mese assegnato':'mesi assegnati'} · incluso nella base`:f.type==='month'?'Mese non assegnato':'Nessun mese assegnato'}</small></div>`;
      const inpsFormula=inpsCalculation.belowMinimum?`contributo minimo ${money(inpsCalculation.parameters.minimumContribution)}`:`${money(inpsCalculation.parameters.minimumContribution)} + (reddito INPS − ${money(INPS_2026.minimumIncome)}) × ${pct(inpsCalculation.parameters.rate)}`;
      steps=`<div class="formula-step"><i>1</i><span>Incassi imponibili + seconda guida</span><strong>${money(grossBase)}</strong></div><div class="formula-step"><i>2</i><span>Reddito forfettario: ricavi × coefficiente ${pct(s.profitability)}</span><strong>${money(taxableBase)}</strong></div><div class="formula-step"><i>3</i><span>INPS 2026: ${inpsFormula}${inpsCalculation.reduction?' × 65%':''} · quota del periodo</span><strong>− ${money(inps)}</strong></div><div class="formula-step"><i>4</i><span>Base dopo deduzione INPS</span><strong>${money(afterInps)}</strong></div><div class="formula-step"><i>5</i><span>Imposta sostitutiva ${pct(effectiveTaxRate)} (anno ${activityYear})</span><strong>${money(tax)}</strong></div>`;
    } else {
      const ordinary=ordinaryFiscalInputs(d,f,s,grossBase); taxableBase=ordinary.taxableAfterDeductions; inpsCalculation=ordinary.inpsCalculation; inps=ordinary.inps; tax=ordinary.tax; reserve=inps+tax; net=totalIncome-d.expenseTotal-reserve;
      reserveCards=`<div><span>Contributi INPS stimati</span><strong>${money(inps)}</strong><small>${inpsCalculation.parameters.label} · ${pct(inpsCalculation.parameters.rate)}${inpsCalculation.reduction?' · riduzione 35%':''}</small></div><div><span>IRPEF netta stimata</span><strong>${money(ordinary.netIrpef)}</strong><small>Scaglioni 2026 23% · 33% · 43%; crediti ${money(ordinary.credits)}</small></div><div><span>Addizionali stimate</span><strong>${money(ordinary.regional+ordinary.municipal)}</strong><small>Regionale ${pct(ordinary.regionalRate)} · comunale ${pct(ordinary.municipalRate)}</small></div>`;
      breakdown=`<div class="report-card"><span>Ricavi imponibili</span><strong>${money(grossBase)}</strong><small>Taxi + seconda guida</small></div><div class="report-card"><span>Costi deducibili stimati</span><strong>− ${money(ordinary.deductibleRecorded+d.platformFees+ordinary.otherCosts)}</strong><small>Spese registrate ${pct(ordinary.deductibility*100)} + fee + altri costi</small></div><div class="report-card"><span>Reddito d’impresa stimato</span><strong>${money(ordinary.businessIncome)}</strong><small>Base per la stima INPS</small></div><div class="report-card"><span>Base IRPEF stimata</span><strong>${money(ordinary.taxableAfterDeductions)}</strong><small>Dopo INPS e altri oneri deducibili</small></div>`;
      steps=`<div class="formula-step"><i>1</i><span>Ricavi imponibili + seconda guida</span><strong>${money(grossBase)}</strong></div><div class="formula-step"><i>2</i><span>Spese deducibili registrate (${pct(ordinary.deductibility*100)})</span><strong>− ${money(ordinary.deductibleRecorded)}</strong></div><div class="formula-step"><i>3</i><span>Fee piattaforma + altri costi deducibili del periodo</span><strong>− ${money(d.platformFees+ordinary.otherCosts)}</strong></div><div class="formula-step"><i>4</i><span>Reddito d’impresa stimato</span><strong>${money(ordinary.businessIncome)}</strong></div><div class="formula-step"><i>5</i><span>INPS 2026 deducibile</span><strong>− ${money(inps)}</strong></div><div class="formula-step"><i>6</i><span>Altri oneri deducibili del periodo</span><strong>− ${money(ordinary.otherDeductions)}</strong></div><div class="formula-step"><i>7</i><span>Base IRPEF stimata (annualizzata ${money(ordinary.annualTaxable)})</span><strong>${money(ordinary.taxableAfterDeductions)}</strong></div><div class="formula-step"><i>8</i><span>IRPEF progressiva netta + addizionali</span><strong>${money(tax)}</strong></div>`;
    }
    const regimeLabel=isFlat?`FORFETTARIO · ${pct(effectiveTaxRate)}`:'ORDINARIO · IRPEF PROGRESSIVA';
    $('#reportHero').innerHTML=`<div class="report-regime-banner ${isFlat?'flat':'ordinary'}"><span>Regime selezionato</span><strong>${regimeLabel}</strong></div><div class="report-hero-main"><p class="eyebrow">ACCANTONAMENTO STIMATO · ${esc(f.label).toUpperCase()}</p><h3>${money(reserve)}</h3><p>Stima orientativa da verificare con il commercialista. Disponibile gestionale stimato dopo fee, spese pagate e accantonamento: <strong>${money(net)}</strong>.</p></div><div class="report-reserve-split ${isFlat?'':'ordinary'}">${reserveCards}</div><p class="report-verification-note"><strong>Non usare questo importo come dato fiscale definitivo.</strong> Regime, deducibilità, detrazioni, addizionali, acconti e situazione personale possono modificare il risultato.</p>${inpsCalculation.belowMinimum?'<p class="report-inps-warning">Reddito annualizzato sotto il minimale: la riduzione può incidere sui mesi contributivi accreditati. Verifica la posizione con INPS o commercialista.</p>':''}${inpsCalculation.aboveFirstBand?'<p class="report-inps-warning">Oltre 56.224 € è applicato l’aumento di un punto percentuale previsto per la fascia successiva.</p>':''}`;
    $('#reportBreakdown').innerHTML=breakdown;
    $('#formulaSteps').innerHTML=steps;
  }

  function registerProfileLines() {
    const s=state.settings,name=[s.firstName,s.lastName].filter(Boolean).join(' ')||s.name||'';
    return [name,s.address||'',s.taxCode?`C.F. ${s.taxCode}`:'',s.vatNumber?`P. IVA ${s.vatNumber}`:''].filter(Boolean);
  }
  function registerDayData(year,month,day) {
    const iso=`${year}-${pad(month)}-${pad(day)}`,revenues=state.revenues.filter(x=>x.date===iso),total=revenues.reduce((sum,x)=>sum+Number(x.amount||0),0);
    const absences=holidaysForDate(iso),mandatory=absences.find(x=>x.locked),personal=absences.find(x=>!x.locked),schedule=scheduleForDate(iso);
    let note='';
    const manualAbsence=schedule.exceptions.find(item=>item.kind==='rest'&&dateInRange(iso,item.start,item.end));
    if(!revenues.length&&iso<today) note=mandatory?(mandatory.modified?'Ferie comunale sostitutiva':'Ferie Comunale'):personal?(personal.type==='permission'?'Permesso':'Ferie'):schedule.weeklyRest?'Riposo Comunale':manualAbsence?absenceClassificationLabel(manualAbsence):schedule.shift?'Turno previsto senza incassi':'Nessuna attività registrata';
    return {iso,total,note,hasValue:revenues.length>0||iso<today};
  }
  function registerPageMarkup(year,month,pageNumber) {
    const days=new Date(year,month,0,12).getDate(),rows=[];
    for(let day=1;day<=31;day++) {
      const data=day<=days?registerDayData(year,month,day):null;
      rows.push(`<tr><th scope="row">${day}</th><td class="register-daily-total">${data?.hasValue&&data.total?data.total.toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2}):''}</td>${'<td></td>'.repeat(10)}<td class="register-day-status">${data?esc(data.note):''}</td></tr>`);
    }
    const total=state.revenues.filter(x=>x.date.startsWith(`${year}-${pad(month)}`)).reduce((sum,x)=>sum+Number(x.amount||0),0);
    const identity=registerProfileLines().map(esc).join('<br>');
    return `<section class="register-page"><header class="register-header"><div class="register-identity">${identity||'Dati anagrafici non disponibili'}</div><div class="register-heading"><strong>☑ REGISTRO DEI CORRISPETTIVI CON COPIA</strong><span>☐ PRIMA NOTA DEI CORRISPETTIVI</span><div><b>ANNO</b> ${year} <b>MESE DI</b> ${esc(monthNames[month-1].toUpperCase())}</div></div><strong class="register-page-number">PAG. ${pad(pageNumber)}</strong></header><table class="register-sheet"><colgroup><col class="col-day"><col class="col-total"><col span="6" class="col-small"><col span="2" class="col-medium"><col span="2" class="col-medium"><col class="col-notes"></colgroup><thead><tr><th rowspan="3">GIORNO</th><th rowspan="3">TOTALE<br><small>CORRISPETTIVI<br>GIORNALIERI</small></th><th colspan="6">CORRISPETTIVI</th><th colspan="2">CORRISPETTIVI<br><small>con emissione ricevuta fiscale</small></th><th colspan="2">OPERAZIONI<br><small>esenti o non imponibili</small></th><th rowspan="3">ANNOTAZIONI<br><small>solo riposi e ferie</small></th></tr><tr><th colspan="2">€</th><th>%</th><th colspan="2">€</th><th>%</th><th colspan="2">IMPORTO</th><th colspan="2">IMPORTO</th></tr><tr><th>€</th><th>cent.</th><th></th><th>€</th><th>cent.</th><th></th><th>€</th><th>cent.</th><th>€</th><th>cent.</th></tr></thead><tbody>${rows.join('')}</tbody><tfoot><tr><th>TOT.</th><td>${total.toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2})}</td><td colspan="11"></td></tr></tfoot></table><footer class="register-footer"><section><strong>CALCOLI LIQUIDAZIONE IVA</strong><div>A - I.V.A. relativa alle operazioni attive</div><div>B - I.V.A. non versata nel mese o trimestre precedente</div><div>TOTALE I.V.A. A DEBITO (A+B)</div><div>C - I.V.A. su acquisti e spese</div><div>TOTALE I.V.A. A CREDITO</div></section><section><strong>ESTREMI DEL VERSAMENTO</strong><div>DATA ______________________________</div><div>€ _________________________________</div><div>estremi dell'Uff. I.V.A. __________________</div><div>a mezzo ____________________________</div></section></footer></section>`;
  }
  function exportTurnoverRegister() {
    const filter=reportFilter(),year=Number(String(filter.value).slice(0,4)),months=filter.type==='month'?[Number(filter.value.slice(5,7))]:Array.from({length:12},(_,index)=>index+1),popup=window.open('','_blank');
    if(!popup)return toast('Consenti l’apertura della finestra di esportazione.');
    const pages=months.map((month,index)=>registerPageMarkup(year,month,index+1)).join('');
    const title=filter.type==='month'?`Registro corrispettivi ${filter.label}`:`Registro corrispettivi ${year}`;
    popup.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 portrait;margin:5mm}*{box-sizing:border-box}html,body{margin:0;background:#d9dde4;font-family:Arial,sans-serif;color:#173252}.register-page{width:200mm;min-height:287mm;margin:7mm auto;padding:1.5mm;background:#fff;page-break-after:always}.register-page:last-child{page-break-after:auto}.register-header{height:25mm;display:grid;grid-template-columns:62mm 1fr 25mm;border:1px solid #4b6d8e}.register-identity{padding:2mm;font-size:7pt;line-height:1.35;border-right:1px solid #4b6d8e;overflow:hidden}.register-heading{display:grid;align-content:center;gap:1.2mm;padding:1.5mm 4mm;font-size:8pt}.register-heading strong{font-size:10pt}.register-heading div{display:flex;justify-content:space-around;padding-top:1mm}.register-page-number{align-self:end;padding:2.5mm 2mm;text-align:right;font-size:8pt}.register-sheet{width:100%;height:202mm;border-collapse:collapse;table-layout:fixed;font-size:5.8pt}.register-sheet th,.register-sheet td{border:1px solid #4b6d8e;padding:.45mm;text-align:center;overflow:hidden}.register-sheet thead{height:20mm}.register-sheet thead th{font-size:5.5pt;line-height:1.05}.register-sheet tbody tr{height:5.55mm}.register-sheet tbody th{font-size:6pt}.register-sheet tbody td:nth-child(4n){background:#e7f0f8}.register-sheet .col-day{width:5mm}.register-sheet .col-total{width:18mm}.register-sheet .col-small{width:8mm}.register-sheet .col-medium{width:12mm}.register-sheet .col-notes{width:39mm}.register-daily-total{text-align:right!important;padding-right:1.2mm!important;font-size:6.5pt;font-weight:700;font-variant-numeric:tabular-nums}.register-day-status{text-align:left!important;padding-left:1.2mm!important;font-size:5.8pt;font-weight:700;color:#563574}.register-sheet tfoot{height:6mm;font-weight:800}.register-footer{height:48mm;display:grid;grid-template-columns:1.35fr 1fr;border:1px solid #4b6d8e;border-top:0;font-size:6pt}.register-footer section{display:grid;grid-auto-rows:1fr}.register-footer section+section{border-left:1px solid #4b6d8e}.register-footer strong,.register-footer div{padding:1mm 1.5mm;border-bottom:1px solid #9cb0c2}.register-footer div:last-child{border-bottom:0}@media print{html,body{background:#fff}.register-page{margin:0}.register-export-toolbar{display:none!important}}.register-export-toolbar{position:sticky;top:0;z-index:5;display:flex;justify-content:flex-end;gap:8px;padding:10px 16px;background:#e9eef5;border-bottom:1px solid #bdcad6}.register-export-toolbar button{min-height:40px;padding:9px 20px;border-radius:9px;border:1px solid #496789;background:#fff;color:#173252;font-weight:bold;cursor:pointer}</style></head><body><nav class="register-export-toolbar" aria-label="Azioni registro"><button id="closeRegister" type="button">Chiudi</button></nav>${pages}<script>document.getElementById('closeRegister').addEventListener('click',()=>window.close());window.addEventListener('load',()=>setTimeout(()=>window.print(),350));<\/script></body></html>`);
    popup.document.close(); popup.focus();
    toast(filter.type==='month'?'Registro mensile pronto per il salvataggio in PDF.':'Registro annuale pronto: una pagina per ogni mese.');
  }
  $('#reportYear').addEventListener('change',renderReport); $('#reportMonth').addEventListener('change',renderReport);
  $('#exportTurnoverRegister').addEventListener('click',exportTurnoverRegister);
  $('#monthClosureContent').addEventListener('click',event=>{const action=event.target.closest('[data-closure-action]');if(action)openClosureCorrection(action.dataset.closureAction);});
  $('#closeMonthBtn').addEventListener('click',()=>{
    const button=$('#closeMonthBtn'),month=button.dataset.month;if(!month)return;
    state.monthClosures=state.monthClosures||{};
    if(button.dataset.closed==='true') {
      if(!confirm(`Riaprire ${monthLabel(month)}? I dati del mese torneranno modificabili.`))return;
      state.monthClosures[month]={closed:false,reopenedAt:new Date().toISOString()};
      save();renderAll();toast('Mese riaperto.');return;
    }
    if(month>=currentMonth)return toast(month===currentMonth?'Il mese attuale non può essere chiuso.':'Un mese futuro non può essere chiuso.');
    const result=monthClosureChecks(month);if(result.blocking.length)return toast('Risolvi prima tutti gli alert bloccanti.');
    if(!confirm(`Chiudere ${monthLabel(month)}? Movimenti e calendario non saranno più modificabili finché il mese non verrà riaperto.`))return;
    state.monthClosures[month]={closed:true,closedAt:new Date().toISOString(),warnings:result.warnings.map(item=>({key:item.key,count:item.count}))};
    save();selectOldestOpenMonth({force:true});renderAll();toast('Mese chiuso. È stato selezionato il mese aperto più vecchio.');
  });

  function shiftPdfDb() {
    return new Promise((resolve,reject)=>{
      if(!('indexedDB' in window)) return reject(new Error('IndexedDB non disponibile'));
      const request=indexedDB.open('attivitaxi.documents.v1',1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('shiftPdfs'))request.result.createObjectStore('shiftPdfs');};
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
    });
  }
  async function shiftPdfRecord(mode='get',value) {
    const db=await shiftPdfDb();
    return new Promise((resolve,reject)=>{
      const transaction=db.transaction('shiftPdfs',mode==='get'?'readonly':'readwrite'),store=transaction.objectStore('shiftPdfs'),key=`profile:${userEmail}`;
      const request=mode==='put'?store.put(value,key):mode==='delete'?store.delete(key):store.get(key);
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
      transaction.oncomplete=()=>db.close();
    });
  }
  async function refreshShiftPdf() {
    try { currentShiftPdf=await shiftPdfRecord('get')||null; } catch { currentShiftPdf=null; }
    const meta=$('#shiftPdfMeta'),reset=$('#resetShiftPdf'); if(!meta||!reset)return;
    if(currentShiftPdf){const date=new Date(currentShiftPdf.updatedAt).toLocaleDateString('it-IT');meta.textContent=`${currentShiftPdf.name} · caricato il ${date}`;reset.classList.remove('hidden');}
    else {meta.textContent='Documento ufficiale Roma Capitale QG/2926/2025 · turni 10 gennaio 2026 - 15 gennaio 2027';reset.classList.add('hidden');}
  }
  $('#viewShiftPdf').addEventListener('click',()=>{
    if(currentShiftPdf?.blob){if(currentShiftPdfUrl)URL.revokeObjectURL(currentShiftPdfUrl);currentShiftPdfUrl=URL.createObjectURL(currentShiftPdf.blob);window.open(currentShiftPdfUrl,'_blank','noopener');return;}
    window.open(window.TAXI_DEFAULT_SHIFT_PDF_DATA||'turni-ufficiali-2026.pdf','_blank','noopener');
  });
  $('#uploadShiftPdf').addEventListener('change',async event=>{
    const file=event.target.files?.[0]; if(!file)return;
    if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf')){event.target.value='';return toast('Seleziona un file PDF valido.');}
    if(file.size>20*1024*1024){event.target.value='';return toast('Il PDF non può superare 20 MB.');}
    try {await shiftPdfRecord('put',{name:file.name,updatedAt:new Date().toISOString(),blob:file.slice(0,file.size,'application/pdf')});await refreshShiftPdf();toast('PDF dei turni aggiornato.');}
    catch {toast('Impossibile salvare il PDF su questo dispositivo.');}
    event.target.value='';
  });
  $('#resetShiftPdf').addEventListener('click',async()=>{
    if(!confirm('Ripristinare il PDF ufficiale dei turni?'))return;
    try {await shiftPdfRecord('delete');await refreshShiftPdf();toast('PDF ufficiale ripristinato.');} catch {toast('Impossibile ripristinare il PDF.');}
  });

  function populateSecondDriverYears() {
    const years=new Set([currentYear,selectedSecondDriverYear]);
    Object.keys(state.settings.secondDriverAssignments||{}).forEach(y=>years.add(String(y)));
    state.revenues.forEach(x=>years.add(x.date.slice(0,4))); state.expenses.forEach(x=>years.add(x.date.slice(0,4)));
    for(let y=Number(currentYear)-3;y<=Number(currentYear)+3;y++) years.add(String(y));
    if(!years.has(selectedSecondDriverYear)) selectedSecondDriverYear=currentYear;
    $('#settingsSecondDriverYear').innerHTML=[...years].sort((a,b)=>b-a).map(y=>`<option value="${y}" ${y===selectedSecondDriverYear?'selected':''}>${y}</option>`).join('');
  }
  function renderSecondDriverAssignments() {
    const enabled=$('#settingsSecondDriver').checked,role=$('#settingsAppUserRole').value,assigned=assignedSecondDriverMonths(selectedSecondDriverYear), amount=Number($('#settingsSecondDriverAmount').value)||0;
    $('#secondDriverMonthGrid').innerHTML=monthNames.map((name,index)=>{
      const month=pad(index+1), checked=assigned.includes(month);
      return `<label class="month-assignment ${checked?'selected':''}"><input type="checkbox" value="${month}" ${checked?'checked':''} ${enabled?'':'disabled'}><span>${name.slice(0,3)}</span></label>`;
    }).join('');
    $('#secondDriverAssignmentSummary').innerHTML=`<strong>${assigned.length} ${assigned.length===1?'mese assegnato':'mesi assegnati'} nel ${selectedSecondDriverYear}</strong><span>${role==='secondDriver'?`Compenso ${money(assigned.length*amount)} non conteggiato tra gli incassi del profilo`:`Compenso imponibile ${money(assigned.length*amount)}`}</span>`;
  }
  function updateSettingsSecondDriverFields() {
    const enabled=$('#settingsSecondDriver').checked,role=$('#settingsAppUserRole').value,container=$('#settingsSecondDriverFields');
    container.classList.toggle('enabled',enabled); container.setAttribute('aria-disabled',String(!enabled));
    $$('#settingsSecondDriverAmount, #settingsSecondDriverYear, #settingsAppUserRole, #settingsSecondDriverLimitStart, #settingsSecondDriverLimitEnd, #settingsSecondDriverDailyLimitHours').forEach(field=>field.disabled=!enabled);
    $('#secondDriverLimits').classList.toggle('hidden',!enabled||role!=='secondDriver');
    renderSecondDriverAssignments();
  }
  $('#settingsSecondDriver').addEventListener('change',updateSettingsSecondDriverFields);
  $('#settingsAppUserRole').addEventListener('change',updateSettingsSecondDriverFields);
  $('#settingsSecondDriverYear').addEventListener('change',e=>{selectedSecondDriverYear=e.target.value; renderSecondDriverAssignments();});
  $('#settingsSecondDriverAmount').addEventListener('input',renderSecondDriverAssignments);
  $('#secondDriverMonthGrid').addEventListener('change',e=>{
    if(!e.target.matches('input[type="checkbox"]')) return;
    const month=e.target.value, assigned=new Set(assignedSecondDriverMonths(selectedSecondDriverYear));
    e.target.checked?assigned.add(month):assigned.delete(month);
    state.settings.secondDriverAssignments={...(state.settings.secondDriverAssignments||{}),[selectedSecondDriverYear]:[...assigned].sort()};
    renderSecondDriverAssignments();
  });

  function settingsToForm() {
    const s=state.settings;
    $('#settingsName').value=s.name||''; $('#settingsFirstName').value=s.firstName||''; $('#settingsLastName').value=s.lastName||''; $('#settingsTaxCode').value=(s.taxCode||'').toUpperCase(); $('#settingsVatNumber').value=s.vatNumber||''; $('#settingsAddress').value=s.address||'';
    const selectedRadioTaxi=new Set(Array.isArray(s.radioTaxi)?s.radioTaxi:[]); $$('#settingsRadioTaxiGrid input').forEach(input=>{input.checked=selectedRadioTaxi.has(input.value);}); syncChoiceChipState('#settingsRadioTaxiGrid');
    $('#settingsLicense').value=s.license||''; $('#settingsLicenseType').value=s.licenseType||'ordinary'; $('#settingsShiftMode').value=s.shiftMode||'official';
    ['bypassMorningStart','bypassMorningEnd','bypassAfternoonStart','bypassAfternoonEnd'].forEach((key,index)=>$('#settings'+key[0].toUpperCase()+key.slice(1)).value=s[key]||['07:00','15:00','15:00','23:00'][index]);
    updateBypassSettingsVisibility();
    $('#settingsSecondDriver').checked=!!s.secondDriver; $('#settingsAppUserRole').value=s.appUserRole==='secondDriver'?'secondDriver':'owner'; $('#settingsSecondDriverAmount').value=s.secondDriverAmount||0; $('#settingsSecondDriverLimitStart').value=s.secondDriverLimitStart||'2026-01-10'; $('#settingsSecondDriverLimitEnd').value=s.secondDriverLimitEnd||'2026-03-31'; $('#settingsSecondDriverDailyLimitHours').value=s.secondDriverDailyLimitHours||4;
    $('#settingsStartYear').value=s.startYear||currentYear; $('#settingsStartYear').max=currentYear; $('#settingsFiscalRegime').value=s.fiscalRegime==='ordinary'?'ordinary':'flat'; $('#settingsProfitability').value=s.profitability; $('#settingsInpsManagement').value=s.inpsManagement==='merchant'?'merchant':'artisan'; $('#settingsInpsReduction35').checked=s.inpsReduction35!==false;
    $('#settingsExpenseReminders').checked=s.expenseReminders!==false; updateNotificationStatus();
    $('#resetDemoProfile').classList.toggle('hidden',!isCurrentTestAccount());
    populateSecondDriverYears(); updateSettingsSecondDriverFields(); updateSettingsFiscalSummary();
  }
  function updateBypassSettingsVisibility() {
    const mode=$('#settingsShiftMode').value;
    $('#bypassMorningSettings').classList.toggle('hidden',mode!=='morning');
    $('#bypassAfternoonSettings').classList.toggle('hidden',mode!=='afternoon');
  }
  $('#settingsShiftMode').addEventListener('change',updateBypassSettingsVisibility);
  function updateSettingsFiscalSummary() {
    const ordinary=$('#settingsFiscalRegime').value==='ordinary';
    $('#settingsFiscalSummary').innerHTML=fiscalSummary(ordinary?'ordinary':'flat',Number($('#settingsStartYear').value)||Number(currentYear));
    $('#settingsFiscalSummary').classList.toggle('ordinary',ordinary);
    $('#fiscalAdvancedSettings').classList.toggle('hidden',ordinary);
  }
  $('#settingsFiscalRegime').addEventListener('change',updateSettingsFiscalSummary);
  $('#settingsStartYear').addEventListener('input',updateSettingsFiscalSummary);
  $('#settingsTaxCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);});
  $('#settingsVatNumber').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,11);});
  $('#settingsRadioTaxiGrid').addEventListener('change',()=>syncChoiceChipState('#settingsRadioTaxiGrid'));
  $('#saveSettings').addEventListener('click',()=>{
    const name=$('#settingsName').value.trim(); if(!name) return toast('Inserisci un nome visualizzato.');
    const taxCode=$('#settingsTaxCode').value.trim().toUpperCase(); if(taxCode&&!/^[A-Z0-9]{16}$/.test(taxCode))return toast('Il codice fiscale deve contenere 16 caratteri alfanumerici.');
    const license=Number.parseInt($('#settingsLicense').value,10)||'';
    const vatNumber=$('#settingsVatNumber').value.trim(); if(vatNumber&&!/^[0-9]{11}$/.test(vatNumber))return toast('La partita IVA deve contenere 11 cifre.');
    const configured={};
    for(const key of ['bypassMorningStart','bypassMorningEnd','bypassAfternoonStart','bypassAfternoonEnd']) {
      const value=$('#settings'+key[0].toUpperCase()+key.slice(1)).value;
      if(!validClock(value))return toast('Orario bypass non valido: usa HH:mm.');configured[key]=value;
    }
    if(!shiftDurationHours(configured.bypassMorningStart,configured.bypassMorningEnd)||!shiftDurationHours(configured.bypassAfternoonStart,configured.bypassAfternoonEnd))return toast('Gli orari bypass devono avere una durata valida.');
    const limitStart=$('#settingsSecondDriverLimitStart').value,limitEnd=$('#settingsSecondDriverLimitEnd').value;if(limitStart&&limitEnd&&limitEnd<limitStart)return toast('Il periodo del limite seconda guida non è valido.');
    state.settings={...state.settings,name,firstName:$('#settingsFirstName').value.trim(),lastName:$('#settingsLastName').value.trim(),taxCode,businessMode:vatNumber?'vat':'cooperative',vatNumber,radioTaxi:selectedValues('#settingsRadioTaxiGrid'),address:$('#settingsAddress').value.trim(),license,licenseType:$('#settingsLicenseType').value,shiftMode:$('#settingsShiftMode').value,...configured,secondDriver:$('#settingsSecondDriver').checked,appUserRole:$('#settingsAppUserRole').value==='secondDriver'?'secondDriver':'owner',secondDriverAmount:Number($('#settingsSecondDriverAmount').value)||0,secondDriverLimitStart:limitStart||'2026-01-10',secondDriverLimitEnd:limitEnd||'2026-03-31',secondDriverDailyLimitHours:Math.max(.5,Number($('#settingsSecondDriverDailyLimitHours').value)||4),startYear:Number($('#settingsStartYear').value)||Number(currentYear),fiscalRegime:$('#settingsFiscalRegime').value==='ordinary'?'ordinary':'flat',taxRateFirst:5,taxRateAfter:15,profitability:Number($('#settingsProfitability').value),inpsManagement:$('#settingsInpsManagement').value==='merchant'?'merchant':'artisan',inpsReduction35:$('#settingsInpsReduction35').checked,expenseReminders:$('#settingsExpenseReminders').checked};
    delete state.settings.secondDriverCashAmount; delete state.settings.inpsRate; delete state.settings.inpsFixed;
    delete state.settings.cardOnly;
    syncMandatoryHolidays();
    save(); syncIdentity(); renderAll(); checkExpenseReminders({announce:false}); toast('Impostazioni aggiornate.');
  });
  $('#enableExpenseNotifications').addEventListener('click',async()=>{
    if(!('Notification' in window)){updateNotificationStatus();return toast('Notifiche di sistema non supportate da questo browser.');}
    const permission=await Notification.requestPermission(); updateNotificationStatus();
    if(permission==='granted'){state.settings.expenseReminders=true;$('#settingsExpenseReminders').checked=true;save();await checkExpenseReminders({announce:false});toast('Notifiche per le spese pianificate attivate.');}
    else toast('Permesso notifiche non concesso. I promemoria restano visibili nell’app.');
  });
  $('#exportData').addEventListener('click',()=>{
    const blob=new Blob([JSON.stringify({app:'AttiviTaxi',version:APP_VERSION,exportedAt:new Date().toISOString(),data:state},null,2)],{type:'application/json'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`attivtaxi-backup-${today}.json`; a.click(); URL.revokeObjectURL(a.href);
  });
  $('#importData').addEventListener('change', async e=>{
    const file=e.target.files[0]; if(!file)return;
    try { const parsed=JSON.parse(await file.text()); let incoming=parsed.profile?.data||parsed.data||parsed; if(!Array.isArray(incoming.revenues)&&Array.isArray(incoming.income)) incoming=migrateV30Data(incoming,state.settings.name); if(!Array.isArray(incoming.revenues)||!Array.isArray(incoming.expenses)) throw new Error(); if(!confirm('Sostituire i dati di questo profilo con il backup selezionato?')) return; state=normalizeData(incoming,state.settings.name); syncMandatoryHolidays(); save(); populateReportYears(); renderAll(); toast('Backup importato.'); }
    catch { toast('Il file non è un backup AttiviTaxi valido.'); }
    e.target.value='';
  });
  $('#deleteProfile').addEventListener('click',async()=>{
    if(!confirm(`Eliminare definitivamente il profilo ${userEmail} e tutti i suoi dati?`)) return;
    try { await shiftPdfRecord('delete'); } catch {}
    delete store.accounts[userEmail]; persistStore(); localStorage.removeItem(SESSION_KEY); userEmail=''; state=null; showAuth(); toast('Profilo eliminato.');
  });
  $('#resetDemoProfile').addEventListener('click',()=>{
    if(!isCurrentTestAccount()||!TEST_PROFILE?.data) return toast('Il ripristino è disponibile solo per il profilo di test.');
    if(!confirm('Ripristinare il profilo demo licenza 4578? Tutte le modifiche effettuate durante i test saranno eliminate.')) return;
    const account=store.accounts[userEmail],name=TEST_PROFILE.name||TEST_PROFILE.data.settings?.name||'Utente di test';
    state=seededTestData();
    account.name=name;
    account.data=state;
    account.seedVersion=TEST_PROFILE.seedVersion||APP_VERSION;
    syncMandatoryHolidays();
    save(); populateReportYears(); renderAll();
    toast('Profilo demo ripristinato ai dati iniziali.');
  });

  function normalizedVoiceText(value) {
    return String(value||'').toLocaleLowerCase('it-IT').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/\s+/g,' ').trim();
  }
  const italianUnits={zero:0,un:1,uno:1,una:1,due:2,tre:3,quattro:4,cinque:5,sei:6,sette:7,otto:8,nove:9,dieci:10,undici:11,dodici:12,tredici:13,quattordici:14,quindici:15,sedici:16,diciassette:17,diciotto:18,diciannove:19};
  const italianTens=[['novant','novanta',90],['ottant','ottanta',80],['settant','settanta',70],['sessant','sessanta',60],['cinquant','cinquanta',50],['quarant','quaranta',40],['trent','trenta',30],['vent','venti',20]];
  function italianNumberWord(word) {
    if(Object.prototype.hasOwnProperty.call(italianUnits,word))return italianUnits[word];
    for(const [root,full,value] of italianTens) {
      if(word===full)return value;
      if(word.startsWith(root)) {
        const suffix=word.startsWith(full)?word.slice(full.length):word.slice(root.length);
        if(Object.prototype.hasOwnProperty.call(italianUnits,suffix))return value+italianUnits[suffix];
      }
    }
    const hundred=word.match(/^(?:(un|uno|due|tre|quattro|cinque|sei|sette|otto|nove))?cento(.+)?$/);
    if(hundred) {
      const multiplier=hundred[1]?italianUnits[hundred[1]]:1,remainder=hundred[2]?italianNumberWord(hundred[2]):0;
      return remainder===null?null:multiplier*100+remainder;
    }
    if(word==='mille')return 1000;
    return null;
  }
  function italianNumberPhrase(words) {
    const tokens=Array.isArray(words)?words:normalizedVoiceText(words).split(' ');
    let whole=0,decimal='',seen=false,afterComma=false;
    for(const token of tokens) {
      if(token==='e'&&!afterComma)continue;
      if(token==='virgola'||token==='punto'){afterComma=true;continue;}
      if(/^\d+(?:[.,]\d+)?$/.test(token)) {
        const numeric=Number(token.replace(',','.'));if(!Number.isFinite(numeric))continue;
        if(afterComma)decimal+=String(token).replace(/\D/g,'');else whole+=numeric;
        seen=true;continue;
      }
      const value=italianNumberWord(token);if(value===null)continue;
      if(afterComma)decimal+=String(value).padStart(value<10?1:2,'0');else whole+=value;
      seen=true;
    }
    return seen?whole+(decimal?Number(`0.${decimal}`):0):null;
  }
  function parseVoiceNumericAmount(value) {
    let token=String(value||'').trim().replace(/\s+/g,'');
    if(!/^\d{1,9}(?:[.,]\d{1,3})*(?:[.,]\d{1,2})?$/.test(token))return null;
    const comma=token.lastIndexOf(','),dot=token.lastIndexOf('.');
    if(comma>=0&&dot>=0) {
      const decimalSeparator=comma>dot?',':'.',thousandsSeparator=decimalSeparator===','?'.':',';
      token=token.split(thousandsSeparator).join('').replace(decimalSeparator,'.');
    } else if(comma>=0) {
      const decimals=token.length-comma-1;
      token=decimals<=2?token.replace(/\./g,'').replace(',','.'):token.replace(/,/g,'');
    } else if(dot>=0) {
      const parts=token.split('.'),decimals=parts.at(-1).length;
      token=parts.length===2&&decimals<=2?token:token.replace(/\./g,'');
    }
    const amount=Number(token);
    return Number.isFinite(amount)?amount:null;
  }
  function extractVoiceAmount(text) {
    const normalized=normalizedVoiceText(text).replace(/€/g,' € ').replace(/\s+/g,' ').trim();
    const numeric='(\\d{1,3}(?:[. ]\\d{3})+(?:,\\d{1,2})?|\\d{1,6}(?:[.,]\\d{1,2})?)';
    let match=normalized.match(new RegExp(`${numeric}\\s*(?:€|euro|eur)(?=\\s|$|[.,;:!?])`));
    if(!match)match=normalized.match(new RegExp(`(?:€|euro|eur)\\s*${numeric}`));
    let amount=match?parseVoiceNumericAmount(match[1]):null;
    const tokens=normalized.replace(/[,;:!?]/g,' ').split(/\s+/),euroIndex=tokens.findIndex(token=>['euro','eur','€'].includes(token));
    if(amount===null&&euroIndex>0) {
      const sequence=[];
      for(let index=euroIndex-1;index>=0;index--) {
        const token=tokens[index],numberLike=italianNumberWord(token)!==null||/^\d+(?:[.,]\d+)?$/.test(token)||['e','virgola','punto'].includes(token);
        if(!numberLike)break;sequence.unshift(token);
      }
      amount=italianNumberPhrase(sequence);
    }
    if(amount===null) {
      match=normalized.match(new RegExp(`\\b(?:incasso|spesa|importo|totale|ricavo|costo)(?:\\s+(?:di|da|pari\\s+a))?\\s*(?:€\\s*)?${numeric}`));
      if(match)amount=parseVoiceNumericAmount(match[1]);
    }
    if(amount===null) {
      match=normalized.match(/\b(?:incasso|spesa|importo|totale|ricavo|costo)(?:\s+(?:di|da|pari\s+a))?\s+([a-z]+(?:\s+(?:e|virgola|punto|[a-z]+)){0,5})/);
      if(match) {
        const sequence=[];
        for(const token of match[1].split(/\s+/)) {
          if(italianNumberWord(token)!==null||['e','virgola','punto'].includes(token))sequence.push(token);else break;
        }
        amount=italianNumberPhrase(sequence);
      }
    }
    if(amount===null) {
      match=normalized.match(new RegExp(`\\b(\\d{1,6})\\s+e\\s+(\\d{1,2})(?:\\s*(?:€|euro|eur))?(?=\\s|$|[.,;:!?])`));
      if(match)amount=Number(match[1])+Number(match[2])/100;
    }
    if(amount===null) {
      const withoutDates=normalized.replace(/\b\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?\b/g,' ');
      const candidates=[...withoutDates.matchAll(new RegExp(numeric,'g'))].filter(candidate=>{
        const before=withoutDates.slice(Math.max(0,candidate.index-14),candidate.index);
        return !/(?:turno|mattina|pomeriggio|\bt)\s*$/i.test(before);
      });
      if(candidates.length===1||(/\b(?:incasso|spesa|importo|totale|ricavo|costo|pagato|pagata)\b/.test(normalized)&&candidates.length))amount=parseVoiceNumericAmount(candidates[0][1]);
    }
    if(amount!==null&&euroIndex>=0) {
      const centsIndex=tokens.findIndex((token,index)=>index>euroIndex&&/^centesim/.test(token));
      if(centsIndex>euroIndex+1) {
        const cents=italianNumberPhrase(tokens.slice(euroIndex+1,centsIndex).filter(token=>token!=='e'));
        if(cents!==null&&cents>=0&&cents<100)amount=Math.floor(amount)+cents/100;
      }
    }
    return Number.isFinite(amount)&&amount>0?Math.round(amount*100)/100:null;
  }
  function validVoiceDate(year,month,day) {
    const date=new Date(year,month-1,day,12);
    return date.getFullYear()===year&&date.getMonth()===month-1&&date.getDate()===day?localISO(date):null;
  }
  function extractVoiceDate(text) {
    const normalized=normalizedVoiceText(text),base=parseDate(today);
    if(/\bl altro ieri\b/.test(normalized)){base.setDate(base.getDate()-2);return localISO(base);}
    if(/\bieri\b/.test(normalized)){base.setDate(base.getDate()-1);return localISO(base);}
    if(/\bdomani\b/.test(normalized)){base.setDate(base.getDate()+1);return localISO(base);}
    if(/\boggi\b/.test(normalized))return today;
    let match=normalized.match(/\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{2,4}))?\b/);
    if(match){let year=match[3]?Number(match[3]):Number(currentYear);if(year<100)year+=2000;return validVoiceDate(year,Number(match[2]),Number(match[1]));}
    const months={gennaio:1,febbraio:2,marzo:3,aprile:4,maggio:5,giugno:6,luglio:7,agosto:8,settembre:9,ottobre:10,novembre:11,dicembre:12};
    match=normalized.match(/\b(?:il\s+)?(\d{1,2})\s+(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?\b/);
    return match?validVoiceDate(Number(match[3]||currentYear),months[match[2]],Number(match[1])):null;
  }
  function extractVoiceRevenueMethod(text) {
    const value=normalizedVoiceText(text),matches=[['freenow',/\bfree\s*now\b/],['ittaxi',/\bit\s*taxi\b/],['wetaxi',/\bwe\s*taxi\b/],['chiamataxi',/\bchiama\s*taxi\b/],['apptaxi',/\bapp\s*taxi\b/],['uber',/\buber\b/],['cash',/\b(contanti|cash)\b/],['card',/\b(carta|bancomat|pos|credito|debito)\b/],['other',/\baltro\b/]];
    return matches.find(([,pattern])=>pattern.test(value))?.[0]||null;
  }
  function extractVoiceExpenseCategory(text) {
    const value=normalizedVoiceText(text),matches=[['F24 Inps',/\bf\s*24\s+inps\b/],['F24 Irpef',/\bf\s*24\s+irpef\b/],['F24 Inail',/\bf\s*24\s+inail\b/],['Carburante',/\b(carburante|benzina|diesel|gasolio|gpl|metano|rifornimento)\b/],['Canone',/\b(canone|abbonamento)\b/],['Manutenzione',/\b(manutenzione|tagliando|riparazione|officina)\b/],['Gomme',/\b(gomme|pneumatici)\b/],['Assicurazione',/\b(assicurazione|polizza|rc auto)\b/],['Lavaggio',/\b(lavaggio|autolavaggio)\b/],['Pedaggi',/\b(pedaggio|pedaggi|autostrada|telepass)\b/],['Commercialista',/\b(commercialista|contabilita)\b/],['Revisione',/\b(revisione|collaudo)\b/],['Altro',/\baltro\b/]];
    return matches.find(([,pattern])=>pattern.test(value))?.[0]||null;
  }
  function extractVoiceExpenseStatus(text) {
    const value=normalizedVoiceText(text);
    if(/\b(annullata|annullato|cancellata|cancellato)\b/.test(value))return 'cancelled';
    if(/\b(pianificata|pianificato|da pagare|scadenza)\b/.test(value))return 'planned';
    if(/\b(pagata|pagato|saldato|saldata)\b/.test(value))return 'paid';
    return null;
  }
  function extractVoiceRevenueTime(text) {
    const m=String(text||'').toLowerCase().match(/(?:alle|ore|verso le)\s*(\d{1,2})(?:[:.,](\d{2})|\s+e\s+(\d{1,2}))?(?!\d)/);
    if(!m)return null;
    const hour=Number(m[1]),minute=Number(m[2]||m[3]||0);
    return hour<24&&minute<60?`${pad(hour)}:${pad(minute)}`:null;
  }
  function extractVoiceShift(text) {
    const value=normalizedVoiceText(text),matches=[['Mattina 1',/\bmattina\s*(1|uno|prima)\b/],['Mattina 2',/\bmattina\s*(2|due|seconda)\b/],['Pomeriggio 1',/\bpomeriggio\s*(1|uno|primo)\b/],['Pomeriggio 2',/\bpomeriggio\s*(2|due|secondo)\b/],['Seminotte',/\bseminotte\b/],['Notte',/\bnotte\b/],['Intermedio',/\bintermedio\b/],['Mattina fissa',/\bmattina\s+fissa\b/],['Pomeriggio fissa',/\bpomeriggio\s+fissa\b/],['Turno rosa',/\bturno\s+rosa\b/],['Turno spezzato',/\bturno\s+spezzato\b/],['Mattina',/\bmattina\b/],['Pomeriggio',/\bpomeriggio\b/]];
    return matches.find(([,pattern])=>pattern.test(value))?.[0]||null;
  }
  function extractVoiceNote(text) {
    const match=String(text||'').match(/\b(?:nota|note|descrizione)\s*[:\-]?\s*(.+)$/i);
    return match?match[1].trim().slice(0,100):'';
  }
  function setVoiceField(name,value) {
    if(value===null||value===undefined||value==='')return false;
    const field=$(`#entryFields [name="${name}"]`);if(!field)return false;
    field.value=String(value);field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));return true;
  }
  function resetVoicePanel(type,id='') {
    const panel=$('#voiceEntryPanel'),enabled=!id&&(type==='revenue'||type==='expense');
    panel.classList.toggle('hidden',!enabled);panel.classList.remove('voice-ok','voice-warning');
    $('#voiceEntryEditor').classList.add('hidden');$('#voiceEntryTranscript').value='';
    $('#voiceEntryStart').classList.remove('listening');$('#voiceEntryStart').disabled=false;$('#voiceEntryStart').innerHTML='<span aria-hidden="true">🎙</span> Compila con voce';
    $('#voiceEntryStatus').textContent='Pronuncia importo, data, tipologia e metodo. L’importo funziona con “euro”, “€” o senza valuta.';
  }
  function applyVoiceTranscript() {
    const text=$('#voiceEntryTranscript').value.trim(),type=$('#entryType').value,panel=$('#voiceEntryPanel'),status=$('#voiceEntryStatus');
    panel.classList.remove('voice-ok','voice-warning');
    if(!text){panel.classList.add('voice-warning');status.textContent='Inserisci o detta una frase prima di interpretarla.';return false;}
    const amount=extractVoiceAmount(text),date=extractVoiceDate(text),note=extractVoiceNote(text),updated=[];
    if(date&&setVoiceField('date',date))updated.push(`data ${dateLabel(date)}`);
    if(amount&&setVoiceField('amount',amount))updated.push(`importo ${money(amount)}`);
    if(type==='revenue') {
      const method=extractVoiceRevenueMethod(text),time=extractVoiceRevenueTime(text);
      if(method&&setVoiceField('method',method))updated.push(`tipologia ${revenueMethod(method).label}`);
      if(time&&setVoiceField('time',time))updated.push(`orario ${time}`);
    } else if(type==='expense') {
      const category=extractVoiceExpenseCategory(text),method=extractVoiceRevenueMethod(text),expenseMethod=method==='cash'?'cash':method==='card'?'card':null,statusValue=extractVoiceExpenseStatus(text);
      if(category&&setVoiceField('category',category))updated.push(`categoria ${category}`);
      if(expenseMethod&&setVoiceField('method',expenseMethod))updated.push(`metodo ${expenseMethod==='cash'?'Contanti':'Carta'}`);
      if(statusValue&&setVoiceField('status',statusValue))updated.push(`stato ${expenseStatusMeta[statusValue].label}`);
    }
    if(note&&setVoiceField('note',note))updated.push('nota');
    if(updated.length){panel.classList.add('voice-ok');status.textContent=`Compilati: ${updated.join(', ')}. Controlla i campi e premi Salva per confermare.`;return true;}
    panel.classList.add('voice-warning');status.textContent='Non ho riconosciuto dati utilizzabili. Modifica il testo e premi “Interpreta testo”.';return false;
  }
  function stopVoiceRecognition() {
    if(!voiceRecognition)return;
    try{voiceRecognition.abort();}catch{}
    voiceRecognition=null;
    $('#voiceEntryStart')?.classList.remove('listening');
  }
  function beginVoiceEntry() {
    const editor=$('#voiceEntryEditor'),status=$('#voiceEntryStatus'),start=$('#voiceEntryStart'),panel=$('#voiceEntryPanel');
    editor.classList.remove('hidden');panel.classList.remove('voice-ok','voice-warning');
    if(!SpeechRecognitionApi) {
      panel.classList.add('voice-warning');status.textContent='Riconoscimento vocale diretto non disponibile: tocca il campo, usa il microfono della tastiera e poi premi “Interpreta testo”.';
      $('#voiceEntryTranscript').focus();return;
    }
    stopVoiceRecognition();
    const recognition=new SpeechRecognitionApi();voiceRecognition=recognition;recognition.lang='it-IT';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
    recognition.onstart=()=>{start.disabled=true;start.classList.add('listening');start.innerHTML='<span aria-hidden="true">●</span> In ascolto…';status.textContent='Parla ora. Esempio: “Incasso 35,50 con Uber oggi”.';};
    recognition.onresult=event=>{const transcript=[...event.results].map(result=>result[0]?.transcript||'').join(' ').trim();$('#voiceEntryTranscript').value=transcript;applyVoiceTranscript();};
    recognition.onerror=event=>{const messages={'not-allowed':'Permesso microfono negato.','service-not-allowed':'Servizio vocale non consentito.','no-speech':'Non ho rilevato la voce. Riprova o usa la dettatura della tastiera.','audio-capture':'Microfono non disponibile.',network:'Riconoscimento vocale non raggiungibile.'};panel.classList.add('voice-warning');status.textContent=messages[event.error]||'Dettatura non riuscita. Riprova o usa il campo di testo.';};
    recognition.onend=()=>{if(voiceRecognition===recognition)voiceRecognition=null;start.disabled=false;start.classList.remove('listening');start.innerHTML='<span aria-hidden="true">🎙</span> Riprova';};
    try{recognition.start();}catch{panel.classList.add('voice-warning');status.textContent='Impossibile avviare il microfono. Usa la dettatura della tastiera nel campo di testo.';}
  }

  const fieldTemplates={
    revenue:item=>{const suggested=item.id?(item.shift||''):suggestedRevenueShift(item.date||today),method=item.method||'card'; return `<label>Data<input name="date" type="date" required value="${item.date||today}"></label><label>Importo lordo (€)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal" value="${item.amount||''}"></label><label>Tipologia incasso<select name="method" required>${Object.entries(revenueMethods).map(([key,meta])=>`<option value="${key}" ${method===key?'selected':''}>${meta.label}${meta.fee?` - fee ${meta.fee}%`:''}</option>`).join('')}</select></label><label class="revenue-time-label">Orario incasso (facoltativo)<input name="time" type="time" value="${esc(item.id ? (item.time||'') : (()=>{const now=new Date();return String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')})())}" aria-label="Orario dell’incasso"></label><div class="full coherence-hint" id="revenueCoherenceHint"></div><label class="full">Note (facoltativo)<textarea name="note" maxlength="250" placeholder="Dettagli facoltativi sull'incasso">${esc(item.note||'')}</textarea></label>`;},
    expense:item=>{const date=item.date||today,status=item.id?expenseStatus(item.status):(date>today?'planned':'paid'),categories=item.category&&!expenseCategories.includes(item.category)?[item.category,...expenseCategories]:expenseCategories;return `<label>Data / scadenza<input name="date" type="date" required value="${date}"></label><label>Importo (€)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal" value="${item.amount||''}"></label><label>Categoria<select name="category">${categories.map(x=>`<option ${item.category===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label>Stato<select name="status"><option value="planned" ${status==='planned'?'selected':''}>Pianificata</option><option value="paid" ${status==='paid'?'selected':''}>Pagata</option><option value="cancelled" ${status==='cancelled'?'selected':''}>Annullata</option></select><small id="expenseStatusHint" hidden></small></label><label>Metodo<select name="method" required><option value="card" ${item.method==='card'?'selected':''}>Carta</option><option value="cash" ${item.method==='cash'?'selected':''}>Contanti</option></select></label><label class="full">Nota<input name="note" maxlength="100" value="${esc(item.note||'')}" placeholder="Dettaglio facoltativo"></label>`;},
    holiday:item=>`<label>Tipo<select name="type"><option value="vacation" ${item.type!=='permission'?'selected':''}>Ferie</option><option value="permission" ${item.type==='permission'?'selected':''}>Permesso</option></select></label><label>Dal<input name="start" type="date" required value="${item.start||today}"></label><label>Al<input name="end" type="date" required value="${item.end||today}"></label><label class="full">Nome periodo<input name="name" required maxlength="80" value="${esc(item.name||(item.type==='permission'?'Permesso':'Ferie'))}" placeholder="Es. Ferie estive o permesso personale"></label><label class="full">Nota<input name="note" maxlength="120" value="${esc(item.note||'')}" placeholder="Facoltativa"></label>`,
    exception:item=>{const kind=item.kind||'shift';return `<label>Dal<input name="start" type="date" required value="${item.start||today}"></label><label>Al<input name="end" type="date" required value="${item.end||today}"></label><label class="full">Tipo di eccezione<select name="kind"><option value="shift" ${kind==='shift'?'selected':''}>Cambio turno</option><option value="work" ${kind==='work'?'selected':''}>Lavoro autorizzato durante il riposo</option><option value="rest" ${kind==='rest'?'selected':''}>Riposo aggiuntivo</option><option value="reduction" ${kind==='reduction'?'selected':''}>Periodo di riduzione sostitutivo</option></select><small class="field-hint">L'eccezione prevale sulla turnazione automatica nelle date indicate.</small></label><label class="full" id="exceptionShiftField">Turno sostitutivo<select name="shift">${revenueShiftOptions.map(value=>`<option value="${esc(value)}" ${item.shift===value?'selected':''}>${esc(value)}</option>`).join('')}</select></label><label class="full">Nota<input name="note" maxlength="160" value="${esc(item.note||'')}" placeholder="Es. cambio autorizzato con licenza 1234"></label>`;}
  };
  function openCalendarEdit(mode,dateISO,{id='',holidayId=''}={}) {
    if(isMonthClosed(dateISO))return toast('Il mese è chiuso. Riaprilo dal Consuntivo per modificare il calendario.');
    const existing=id?(state.shiftExceptions||[]).find(item=>item.id===id):(mode==='shift'?shiftRecordForDate(dateISO):null);
    let item=existing?{...existing}:{id:'',kind:mode,start:dateISO,end:dateISO,note:''};
    if(mode==='shift'&&!existing) {
      const planned=shiftForDate(dateISO),times=defaultShiftTimes(dateISO,planned);
      item={...item,shift:planned?.name||'',startTime:times.start,endTime:times.end,closed:false};
    }
    if(mode==='rest'&&!item.absenceType)item.absenceType='additionalRest';
    if(mode==='reduction'&&!existing) {
      const holiday=state.holidays.find(entry=>entry.id===holidayId)||(state.holidays.find(entry=>entry.locked&&dateInRange(dateISO,entry.start,entry.end)));
      if(!holiday)return toast('Periodo di Ferie Comunali non disponibile.');
      const length=daysInclusive(holiday.start,holiday.end),replacementStartDate=parseDate(holiday.end),replacementEndDate=parseDate(holiday.end);
      replacementStartDate.setDate(replacementStartDate.getDate()+1);replacementEndDate.setDate(replacementEndDate.getDate()+length);
      const replacementStart=localISO(replacementStartDate),replacementEnd=localISO(replacementEndDate);
      item={id:'',kind:'reduction',start:holiday.start,end:holiday.end,sourceHolidayId:holiday.id,replacementStart,replacementEnd,note:''};
    }
    const hidden=`<input name="kind" type="hidden" value="${esc(item.kind)}"><input name="start" type="hidden" value="${esc(item.start)}"><input name="end" type="hidden" value="${esc(item.end)}">${item.sourceHolidayId?`<input name="sourceHolidayId" type="hidden" value="${esc(item.sourceHolidayId)}">`:''}`;
    let fields='';
    if(mode==='shift') {
      const planned=shiftForDate(dateISO),selected=item.shift||planned?.name,selectedShift={name:selected,turn:(shiftRules?.SHIFT_NAMES||[]).indexOf(selected)+1},times=defaultShiftTimes(dateISO,selectedShift),start=item.startTime??times.start,end=item.endTime??times.end,closed=!!item.closed;
      const status=item.id?(closed?'Chiuso':'Aperto'):'Non specificato';
      fields=`${hidden}<input name="closed" type="hidden" value="${closed?'1':'0'}"><label class="full">Turno<select name="shift" required aria-label="Turno · ${esc(status)} · ${esc(dateLabel(dateISO))}"><option value="" ${!item.shift?'selected':''}>Seleziona turno</option>${revenueShiftOptions.map(value=>`<option value="${esc(value)}" ${item.shift===value?'selected':''}>${esc(value)}</option>`).join('')}</select></label><div class="shift-time-grid full"><label>Ora di inizio<input name="startTime" type="time" required value="${esc(start)}"></label><label>Ora di fine<input name="endTime" type="time" required value="${esc(end)}"></label></div>${times.limited?`<small class="shift-limit-hint full">Seconda guida: massimo ${times.limitHours.toLocaleString('it-IT')} ore in questa giornata.</small>`:''}<small class="field-hint full" id="shiftTimeHint">${start&&end?'Orari proposti modificabili.':'Nessuna fascia disponibile: inserisci gli orari.'}</small><label class="full">Nota<input name="note" maxlength="160" value="${esc(item.note||'')}" placeholder="Facoltativa"></label>`;
    }
    else if(mode==='work') fields=`${hidden}<div class="calendar-edit-summary full"><strong>Lavoro autorizzato durante il riposo</strong><span>${dateLabel(item.start)}${item.end!==item.start?` → ${dateLabel(item.end)}`:''}. Salvando, il Riposo Comunale sarà derogato e mostrato in fuxia.</span></div><label class="full">Nota / autorizzazione<input name="note" maxlength="160" value="${esc(item.note||'')}" placeholder="Es. autorizzazione comunale"></label>`;
    else if(mode==='reduction') fields=`${hidden}<div class="calendar-edit-summary full"><strong>Ferie Comunale originaria</strong><span>${dateLabel(item.start)} → ${dateLabel(item.end)}. La modifica si applica in blocco all'intero periodo.</span></div><label>Nuovo periodo dal<input name="replacementStart" type="date" required value="${esc(item.replacementStart||item.start)}"></label><label>Nuovo periodo al<input name="replacementEnd" type="date" required value="${esc(item.replacementEnd||item.end)}"></label><label class="full">Nota<input name="note" maxlength="160" value="${esc(item.note||'')}" placeholder="Facoltativa"></label>`;
    else fields=`${hidden}<label class="full calendar-edit-classification">Stato effettivo della giornata<select name="absenceType"><option value="additionalRest" ${item.absenceType==='additionalRest'?'selected':''}>Riposo Aggiuntivo</option><option value="sick" ${item.absenceType==='sick'?'selected':''}>Malattia</option><option value="breakdown" ${item.absenceType==='breakdown'?'selected':''}>Guasto</option><option value="other" ${item.absenceType==='other'?'selected':''}>Altro</option></select><small class="field-hint">Salvando, “Turno previsto senza incassi” viene sostituito dallo stato effettivo selezionato.</small></label><label class="full">Nota<input name="note" maxlength="160" value="${esc(item.note||'')}" placeholder="Facoltativa"></label>`;
    $('#entryType').value='exception';$('#entryId').value=item.id||'';$('#entryFields').innerHTML=fields;
    resetVoicePanel('exception',item.id||'calendar');
    $('#modalKicker').textContent='CALENDARIO';
    $('#modalTitle').textContent=mode==='shift'?'Scheda turno':mode==='work'?'Lavoro autorizzato durante il riposo':mode==='reduction'?'Ferie comunale sostitutiva':'Turno previsto senza incassi';
    $('#deleteEntry').classList.toggle('hidden',mode==='shift'||!item.id);
    const statusAction=$('#shiftStatusAction');statusAction.classList.toggle('hidden',mode!=='shift');
    if(mode==='shift') {
      const shiftField=$('#entryFields [name="shift"]'),startField=$('#entryFields [name="startTime"]'),endField=$('#entryFields [name="endTime"]');
      let timesEdited=!!existing;
      const applySuggested=()=>{
        const suggested=defaultShiftTimes(dateISO,{name:shiftField.value,turn:(shiftRules?.SHIFT_NAMES||[]).indexOf(shiftField.value)+1});
        startField.value=suggested.start;endField.value=suggested.end;
        $('#shiftTimeHint').textContent=suggested.start&&suggested.end?'Orari proposti modificabili.':'Nessuna fascia disponibile: inserisci gli orari.';
      };
      startField.addEventListener('input',()=>{timesEdited=true;});endField.addEventListener('input',()=>{timesEdited=true;});
      shiftField.addEventListener('change',()=>{
        if(timesEdited)return;
        applySuggested();
      });
      statusAction.textContent=item.closed?'Riapri turno':'✓ Chiudi turno';
      statusAction.classList.toggle('primary',!item.closed);statusAction.classList.toggle('secondary',!!item.closed);
      statusAction.onclick=()=>{const closedField=$('#entryFields [name="closed"]');closedField.value=item.closed?'0':'1';$('#entryForm').requestSubmit();};
    } else statusAction.onclick=null;
    $('#entryDialog').showModal();
  }
  function openEntry(type,id='') {
    const list=type==='revenue'?state.revenues:type==='expense'?state.expenses:type==='holiday'?state.holidays:state.shiftExceptions;
    const item=id?list.find(x=>x.id===id)||{}:{};
    if(id&&periodTouchesClosedMonth(item.date||item.start,item.date||item.end||item.start))return toast('Il mese è chiuso. Riaprilo dal Consuntivo per modificare questo elemento.');
    $('#entryType').value=type; $('#entryId').value=id; $('#entryFields').innerHTML=fieldTemplates[type](item);
    resetVoicePanel(type,id);
    $('#modalKicker').textContent=type==='holiday'||type==='exception'?'CALENDARIO':'MOVIMENTO';
    const names={revenue:'incasso',expense:'spesa',holiday:'periodo di ferie',exception:'eccezione'};
    const newLabels={revenue:'Nuovo incasso',expense:'Nuova spesa',holiday:'Nuovo periodo di ferie',exception:'Nuova eccezione'};
    $('#modalTitle').textContent=id?`Modifica ${names[type]}`:newLabels[type];
    $('#deleteEntry').classList.toggle('hidden',!id); $('#shiftStatusAction').classList.add('hidden'); $('#shiftStatusAction').onclick=null; $('#entryDialog').showModal();
    if(type==='revenue') {
      const dateField=$('#entryFields [name="date"]'), methodField=$('#entryFields [name="method"]'), amountField=$('#entryFields [name="amount"]');
      const updateHint=()=>{
        const coherence=$('#revenueCoherenceHint'),reasons=revenueCoherenceReasonsForDate(dateField.value);
        coherence.classList.toggle('ok',!reasons.length);
        coherence.textContent=reasons.length?`Incasso non consentito: ${reasons.join(', ')}. Verifica riposi/ferie o riapri il mese/turno prima di inserire l’incasso.`:'Controllo coerenza superato: nessuna ferie o riposo incompatibile; mese e turno aperti.';
      };
      dateField.addEventListener('change',updateHint);
      const updateMethodHint=()=>{const meta=revenueMethod(methodField.value),amount=Number(amountField.value)||0,fee=amount*meta.fee/100;void (meta.fee?`Fee ${meta.fee}%: ${money(fee)} · netto previsto ${money(amount-fee)}.`:meta.taxable?'Sempre incluso nella base imponibile.':'Sempre escluso dalla base imponibile.');};
      methodField.addEventListener('change',updateMethodHint); amountField.addEventListener('input',updateMethodHint);
      updateHint();
      updateMethodHint();
    }
    if(type==='expense'&&!id) {
      const dateField=$('#entryFields [name="date"]'),statusField=$('#entryFields [name="status"]'),hint=$('#expenseStatusHint'); let automatic=true;
      const suggest=()=>{const future=dateField.value>today;statusField.value=future?'planned':'paid';hint.textContent=`${future?'Data futura: proposta Pianificata.':'Data odierna o passata: proposta Pagata.'} Solo le spese pagate riducono il margine.`;};
      dateField.addEventListener('change',()=>{if(automatic)suggest();});
      statusField.addEventListener('change',()=>{automatic=false;hint.textContent='Stato modificato manualmente. Solo le spese pagate riducono il margine.';});
    }
    if(type==='exception') {
      const kindField=$('#entryFields [name="kind"]'),shiftField=$('#exceptionShiftField');
      const update=()=>shiftField.classList.toggle('hidden',kindField.value!=='shift');
      kindField.addEventListener('change',update);update();
    }
  }
  $('#quickRevenue').addEventListener('click',()=>openEntry('revenue')); $('#quickExpense').addEventListener('click',()=>openEntry('expense')); $('#addHoliday').addEventListener('click',()=>openEntry('holiday'));
  $$('[data-voice-entry]').forEach(button=>button.addEventListener('click',()=>{openEntry(button.dataset.voiceEntry);beginVoiceEntry();}));
  $('#voiceEntryStart').addEventListener('click',beginVoiceEntry);$('#voiceEntryApply').addEventListener('click',applyVoiceTranscript);
  const closeEntryDialog=()=>{stopVoiceRecognition();$('#entryDialog').close();};
  $('#closeModal').addEventListener('click',closeEntryDialog); $('#cancelModal').addEventListener('click',closeEntryDialog);$('#entryDialog').addEventListener('close',stopVoiceRecognition);
  document.addEventListener('click',e=>{const calendarEdit=e.target.closest('[data-calendar-edit]');if(calendarEdit&&!calendarEdit.closest('#homeMonthGrid'))openCalendarEdit(calendarEdit.dataset.calendarEdit,calendarEdit.dataset.date,{id:calendarEdit.dataset.id||'',holidayId:calendarEdit.dataset.holidayId||''});const btn=e.target.closest('[data-edit]'); if(btn&&!btn.closest('#homeMonthGrid')) openEntry(btn.dataset.edit,btn.dataset.id); const link=e.target.closest('[data-view-link]'); if(link) navigate(link.dataset.viewLink);});
  $('#entryForm').addEventListener('submit',e=>{
    e.preventDefault(); const type=$('#entryType').value,id=$('#entryId').value; const fd=Object.fromEntries(new FormData(e.currentTarget));
    const affectedStart=fd.date||fd.start,affectedEnd=fd.date||fd.end||fd.start;
    if(periodTouchesClosedMonth(affectedStart,affectedEnd))return toast('Il mese è chiuso. Riaprilo dal Consuntivo prima di salvare modifiche.');
    if((type==='holiday'||type==='exception')&&fd.end<fd.start) return toast('La data finale deve essere successiva a quella iniziale.');
    if(type==='exception'&&fd.kind==='reduction'&&fd.replacementEnd<fd.replacementStart)return toast('Il nuovo periodo delle Ferie Comunali non è valido.');
    if(type==='revenue') {
      const reasons=revenueCoherenceReasonsForDate(fd.date);if(reasons.length)return toast(`Incasso bloccato: ${reasons.join(', ')}.`);
    }
    if(type==='exception'&&fd.kind==='shift') {
      const hours=shiftDurationHours(fd.startTime,fd.endTime);if(!hours)return toast('Inserisci un orario di inizio e fine valido.');
      const settings=state.settings,limited=settings.appUserRole==='secondDriver'&&fd.start>=settings.secondDriverLimitStart&&fd.start<=settings.secondDriverLimitEnd,limit=Number(settings.secondDriverDailyLimitHours)||4;
      if(limited&&hours>limit+.001)return toast(`La seconda guida può registrare al massimo ${limit.toLocaleString('it-IT')} ore in questa giornata.`);
    }
    const list=type==='revenue'?state.revenues:type==='expense'?state.expenses:type==='holiday'?state.holidays:state.shiftExceptions;
    const obj={id:id||uuid(),...fd}; if(type==='revenue'&&id){const previous=list.find(x=>x.id===id);if(previous?.shift)obj.shift=previous.shift;} if(fd.amount)obj.amount=Number(fd.amount);
    if(type==='holiday') {
      obj.type=obj.type==='permission'?'permission':'vacation';
      const proposed=list.filter(item=>!item.locked&&item.id!==id&&item.type!=='permission');
      if(obj.type==='vacation')proposed.push(obj);
      const usedDays=personalHolidayDays(proposed);
      if(usedDays>30)return toast(`Limite superato: ${usedDays} giorni di ferie aggiuntive su 30 disponibili.`);
    }
    if(type==='exception'&&obj.kind==='shift') {
      obj.closed=fd.closed==='1'||fd.closed==='true';
      if(obj.closed)obj.closedAt=(id&&list.find(item=>item.id===id)?.closed&&list.find(item=>item.id===id)?.closedAt)||new Date().toISOString();else delete obj.closedAt;
    }
    if(type==='exception'&&obj.kind==='rest')obj.absenceType=['additionalRest','sick','breakdown','other'].includes(fd.absenceType)?fd.absenceType:'additionalRest';
    if(type==='exception'&&obj.kind!=='shift')delete obj.shift;
    const index=list.findIndex(x=>x.id===id); if(index>=0)list[index]=obj; else list.push(obj);
    if(type==='revenue'||type==='expense') {
      dashPeriod='day'; setReferenceDay(fd.date); homeTypeFilter='all';
      $$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='day'));
    }
    save(); populateReportYears(); renderAll(); checkExpenseReminders({announce:false}); stopVoiceRecognition(); $('#entryDialog').close();
    if(type==='revenue'||type==='expense') navigate('dashboard');
    toast(id?'Modifica salvata.':'Elemento aggiunto.');
  });
  $('#deleteEntry').addEventListener('click',()=>{
    const type=$('#entryType').value,id=$('#entryId').value,key=type==='revenue'?'revenues':type==='expense'?'expenses':type==='holiday'?'holidays':'shiftExceptions',item=state[key].find(x=>x.id===id);
    if(type==='exception'&&item?.kind==='shift')return toast('I turni non si eliminano: puoi lasciarli aperti, chiuderli o riaprirli.');
    if(item&&periodTouchesClosedMonth(item.date||item.start,item.date||item.end||item.start))return toast('Il mese è chiuso. Riaprilo dal Consuntivo prima di eliminare elementi.');
    if(!confirm('Eliminare definitivamente questo elemento?'))return;
    state[key]=state[key].filter(x=>x.id!==id); save(); renderAll(); $('#entryDialog').close(); toast('Elemento eliminato.');
  });


  function changeCalendarMonth(delta) {
    const [y,m]=referenceDay.slice(0,7).split('-').map(Number);
    const next=new Date(y,m-1+delta,1,12);
    moveReferenceToPeriod('month',`${next.getFullYear()}-${pad(next.getMonth()+1)}`);
    closureCalendarFocus=null;setupDashboardPicker();renderDashboard();renderHomeMonth();renderMonthClosure();
  }
  $('#calendarPrev').addEventListener('click',()=>changeCalendarMonth(-1));
  $('#calendarNext').addEventListener('click',()=>changeCalendarMonth(1));
  $('#view-home').addEventListener('click',event=>{
    const edit=event.target.closest('[data-calendar-edit]');
    if(edit){event.stopPropagation();openCalendarEdit(edit.dataset.calendarEdit,edit.dataset.date,{id:edit.dataset.id||'',holidayId:edit.dataset.holidayId||''});return;}
    const day=event.target.closest('[data-home-date]');if(day){setReferenceDay(day.dataset.homeDate);setupDashboardPicker();renderDashboard();navigate('home');}
  });
  function openCalendarAt(dateISO) {setReferenceDay(dateISO);setupDashboardPicker();renderDashboard();navigate('home');}
  function dashboardMonthList() {
    const month=referenceDay.slice(0,7),[y,m]=month.split('-').map(Number),days=new Date(y,m,0,12).getDate();
    $('#dashboardMonthList').innerHTML=Array.from({length:days},(_,i)=>{
      const day=`${month}-${pad(i+1)}`,data=homeTransactionTotals('day',day),schedule=scheduleForDate(day),holidays=holidaysForDate(day),record=shiftRecordForDate(day);
      const extraRest=schedule.exceptions.find(e=>e.kind==='rest'&&dateInRange(day,e.start,e.end));
      const personalHoliday=holidays.find(h=>!h.locked),communalHoliday=holidays.find(h=>h.locked);
      const rest=extraRest?absenceClassificationLabel(extraRest):schedule.weeklyRest?'Riposo comunale':communalHoliday?'Ferie comunali':personalHoliday?'Ferie aggiuntive':record?.closed?`Turno chiuso · ${record.shift||''}`:schedule.shift?.name||'Nessun turno';
      const statusClass=extraRest?(extraRest.absenceType==='sick'?'status-sick':'status-rest-extra'):schedule.weeklyRest?'status-rest-communal':communalHoliday?'status-vacation-communal':personalHoliday?'status-vacation-extra':'status-work';
      const paid=data.expenses.filter(e=>expenseStatus(e.status)==='paid').reduce((sum,e)=>sum+Number(e.amount||0),0);
      return `<article class="period-list-row unified-period-card flat-period-row v807-period-row"><button type="button" data-calendar-go="${day}" class="v807-calendar-block" aria-label="Apri ${dateLabel(day)} nel Calendario Turni"><span class="v807-calendar-icon" aria-hidden="true">▦</span><span class="v807-calendar-details"><span class="v807-date-line"><strong class="period-card-date">${dateLabel(day)}</strong>${record?.closed?'<span class="paid-style-badge">Chiuso</span>':''}</span><span class="v807-status-list"><span class="calendar-status-pill ${statusClass}">${esc(rest)}</span></span></span></button><button type="button" data-dashboard-day="${day}" class="period-link period-finance flat-finance-link"><span class="finance-values"><span class="amount-income">Incassi <b>${money(data.revenues.reduce((s,r)=>s+Number(r.amount||0),0))}</b></span><span class="amount-expense">Spese <b>${money(paid)}</b></span></span><span class="pencil-action" aria-label="Apri dettaglio giorno" title="Apri dettaglio giorno">✎</span></button></article>`;
    }).join('');
  }
  $('#dashboardMonthList').addEventListener('click',event=>{
    const cal=event.target.closest('[data-calendar-go]');if(cal){openCalendarAt(cal.dataset.calendarGo);return;}
    const day=event.target.closest('[data-dashboard-day]');if(day){setReferenceDay(day.dataset.dashboardDay);dashPeriod='day';$$('.period-tab').forEach(b=>b.classList.toggle('active',b.dataset.period==='day'));setupDashboardPicker();renderDashboard();}
  });
  $('#homeYearGrid').addEventListener('click',event=>{
    const cal=event.target.closest('[data-calendar-month]');if(cal){event.stopImmediatePropagation();openCalendarAt(cal.dataset.calendarMonth+'-01');return;}
    const month=event.target.closest('[data-dashboard-month]');if(month){event.stopImmediatePropagation();moveReferenceToPeriod('month',month.dataset.dashboardMonth);dashPeriod='month';$$('.period-tab').forEach(b=>b.classList.toggle('active',b.dataset.period==='month'));setupDashboardPicker();renderDashboard();}
  },true);

  function renderAll() { setupDashboardPicker(); renderDashboard(); renderHomeMonth(); renderMonthClosure(); renderHolidaySettings(); renderReport(); settingsToForm(); $('#settingsAppVersion').textContent=APP_VERSION; }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&state)checkExpenseReminders({announce:false});});
  setInterval(()=>{if(state)checkExpenseReminders({announce:false});},60*60*1000);
  if (userEmail && store.accounts[userEmail]) enterApp(); else showAuth();
})();

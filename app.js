(() => {
  'use strict';

  const STORAGE_KEY = 'taxiLedger.accounts.v2';
  const SESSION_KEY = 'taxiLedger.session.v2';
  const APP_VERSION = '4.6.0';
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
  const revenueShiftOptions = ['Mattina 1','Mattina 2','Intermedio','Pomeriggio 1','Pomeriggio 2','Seminotte','Notte','Mattina fissa','Pomeriggio fissa','Turno rosa','Turno spezzato','Mattina','Pomeriggio','Altro'];
  const revenueMethods = {
    card:{label:'Carta',fee:0,traced:true,taxable:true},
    cash:{label:'Contanti',fee:0,traced:false,taxable:true},
    uber:{label:'Uber',fee:7,traced:true,taxable:true},
    freenow:{label:'FreeNow',fee:10.4,traced:true,taxable:true},
    ittaxi:{label:'ITTaxi',fee:0,traced:true,taxable:true},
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

  let store = loadStore();
  let userEmail = localStorage.getItem(SESSION_KEY) || store.migratedSession || '';
  if(userEmail&&!localStorage.getItem(SESSION_KEY)) localStorage.setItem(SESSION_KEY,userEmail);
  let state = null;
  let dashPeriod = 'day';
  const dashValues = {day: today, month: currentMonth, year: currentYear};
  let homeTypeFilter = 'all';
  let homeEntriesPage = 1;
  let selectedSecondDriverYear = currentYear;
  let currentShiftPdf = null;
  let currentShiftPdfUrl = '';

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
      revenues: [], expenses: [], holidays: [], reminderLog:{},
       settings: {name, firstName:'', lastName:'', taxCode:'', business:'', currency:'EUR', license:'', licenseType:'ordinary', shiftMode:'official', secondDriver:false, secondDriverAmount:0, secondDriverAssignments:{}, startYear:Number(currentYear), fiscalRegime:'flat', taxRateFirst:5, taxRateAfter:15, profitability:67, inpsManagement:'artisan', inpsReduction35:true, expenseReminders:true}
    };
  }
  function migrateV30Data(data,name='') {
    const methodMap={Carta:'card',Contanti:'other',Altro:'other',Uber:'uber',FreeNow:'freenow',ITTaxi:'ittaxi'};
    const s=data.settings||{}, assignments={};
    Object.entries(s.secondDriverMonths||{}).forEach(([key,enabled])=>{if(!enabled||!/^\d{4}-\d{2}$/.test(key))return;const [year,month]=key.split('-');(assignments[year]||(assignments[year]=[])).push(month);});
    const fixed=String(s.fixedShift||'').toLowerCase();
    return {
      ...defaultData(name),
      revenues:(data.income||data.incomes||data.revenues||[]).map(x=>({id:x.id||uuid(),date:x.date,amount:Number(x.amount)||0,method:methodMap[x.type]||x.method||'other',shift:x.shift||'',note:x.notes??x.note??''})),
      expenses:(data.expenses||data.costs||[]).map(x=>({id:x.id||uuid(),date:x.date,amount:Number(x.amount)||0,category:x.category||'Altro',status:expenseStatus(x.status),method:x.method||'card',note:x.notes??x.note??''})),
      holidays:(data.holidays||data.vacations||[]).map(x=>({id:x.id||uuid(),start:x.start,end:x.end,name:x.label||x.name||'Ferie',note:x.note||'',locked:x.kind==='forced',source:x.kind==='forced'?'QG/2926/2025':undefined})),
       settings:{...defaultData(name).settings,name,license:s.license||'',licenseType:'ordinary',shiftMode:s.bypassShifts?(fixed.includes('pomerig')?'afternoon':'morning'):'official',secondDriver:!!s.secondDriver,secondDriverAmount:Number(s.secondDriverTaxable||0),secondDriverAssignments:assignments,fiscalRegime:'flat',taxRateFirst:5,taxRateAfter:15,inpsManagement:'artisan',inpsReduction35:true}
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
      holidays: Array.isArray(data?.holidays) ? data.holidays : [],
      reminderLog: data?.reminderLog && typeof data.reminderLog === 'object' && !Array.isArray(data.reminderLog) ? data.reminderLog : {},
       settings: {...base.settings, ...incomingSettings, fiscalRegime:incomingSettings.fiscalRegime==='ordinary'?'ordinary':'flat', taxRateFirst:5, taxRateAfter:15, secondDriverAssignments:assignments, inpsManagement:incomingSettings.inpsManagement==='merchant'?'merchant':'artisan', inpsReduction35:incomingSettings.inpsReduction35!==false, secondDriverCashAmount:undefined, name: incomingSettings.name || name || base.settings.name, cardOnly:undefined}
    };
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
      id:`system-${h.key}`, ...h, source:'QG/2926/2025', locked:true
    }));
    state.holidays = [...personal, ...automatic];
  }
  function shiftForDate(dateISO) {
    if (!shiftRules || !state) return null;
    return shiftRules.getShift(dateISO, state.settings.license, state.settings.shiftMode);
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
    syncIdentity(); populateReportYears(); renderAll(); refreshShiftPdf(); checkExpenseReminders();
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
    if(regime==='ordinary') return '<strong>Regime ordinario</strong><span>Il Consuntivo calcola l’INPS ma non applica automaticamente l’IRPEF, che dipende dalla situazione fiscale complessiva.</span>';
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
    $$('#registerLicense, #registerStartYear, #registerLicenseType, #registerShiftMode, #registerSecondDriver').forEach(field=>field.disabled=!secondStepActive);
    $('#registerFiscalRegime').disabled=!thirdStepActive;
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
  $('#registerStartYear').addEventListener('input',updateRegistrationFiscalSummary);
  $('#registerFiscalRegime').addEventListener('change',updateRegistrationFiscalSummary);
  $('#registerTaxCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);});
  $('#registerForm').addEventListener('submit', async e => {
    e.preventDefault();
    if(registrationStep===1){if(validateRegistrationStep(1))setRegistrationStep(2);return;}
    if(registrationStep===2){if(validateRegistrationStep(2))setRegistrationStep(3);return;}
    if(!validateRegistrationStep(3))return;
    const name = $('#registerName').value.trim();
    const firstName=$('#registerFirstName').value.trim(),lastName=$('#registerLastName').value.trim(),taxCode=$('#registerTaxCode').value.trim().toUpperCase();
    const email = $('#registerEmail').value.trim().toLowerCase();
    const password = $('#registerPassword').value;
    if (store.accounts[email]) return toast('Esiste già un profilo con questa email.');
    const salt = uuid();
    const data=defaultData(name),secondDriver=$('#registerSecondDriver').checked,assignedMonths=secondDriver?selectedRegistrationSecondDriverMonths():[],startYear=Number($('#registerStartYear').value)||Number(currentYear),fiscalRegime=$('#registerFiscalRegime').value==='ordinary'?'ordinary':'flat';
    data.settings={...data.settings,name,firstName,lastName,taxCode,license:Number.parseInt($('#registerLicense').value,10),startYear,fiscalRegime,taxRateFirst:5,taxRateAfter:15,licenseType:$('#registerLicenseType').value||'ordinary',shiftMode:$('#registerShiftMode').value||'official',secondDriver,secondDriverAssignments:assignedMonths.length?{[currentYear]:assignedMonths}:{}};
    store.accounts[email] = {name, salt, hash:await hashPassword(password, salt), createdAt:new Date().toISOString(), data};
    persistStore(); userEmail = email; localStorage.setItem(SESSION_KEY, email); enterApp(); toast('Profilo creato. Benvenuto!');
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
    if (!store.accounts[email]) {
      const name = TEST_PROFILE.name || TEST_PROFILE.data.settings?.name || 'Utente di test';
      const testData = JSON.parse(JSON.stringify(TEST_PROFILE.data));
      store.accounts[email] = {
        name,
        salt:'',
        hash:'',
        isTestAccount:true,
        seedVersion:TEST_PROFILE.seedVersion || APP_VERSION,
        createdAt:new Date().toISOString(),
        data:normalizeData(testData, name)
      };
      persistStore();
    }
    userEmail = email;
    localStorage.setItem(SESSION_KEY, email);
    enterApp();
    toast('Accesso test effettuato: dati gennaio–novembre 2026 caricati.');
  });
  $('#logoutBtn').addEventListener('click', () => { save(); localStorage.removeItem(SESSION_KEY); userEmail=''; state=null; showAuth(); });

  const viewInfo = { dashboard:['PANORAMICA','Home'], report:['PIANIFICAZIONE','Consuntivo'], settings:['PROFILO','Impostazioni'] };
  function navigate(view) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${view}`));
    $$('.nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $('#pageKicker').textContent = viewInfo[view][0]; $('#pageTitle').textContent = viewInfo[view][1];
    window.scrollTo({top:0, behavior:'smooth'});
    if (view === 'report') renderReport();
    $('.sidebar').classList.remove('open');
  }
  $$('.nav-item[data-view]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.view)));
  $$('[data-view-link]').forEach(btn => btn.addEventListener('click', () => navigate(btn.dataset.viewLink)));
  $('#menuBtn').addEventListener('click',()=>$('.sidebar').classList.toggle('open'));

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
    const cash = revenues.filter(r => r.method === 'cash').reduce((s,r) => s + Number(r.amount), 0);
    const other = revenues.filter(r => r.method === 'other').reduce((s,r) => s + Number(r.amount), 0);
    const card = revenues.filter(r => r.method === 'card').reduce((s,r) => s + Number(r.amount), 0);
    const uber = revenues.filter(r => r.method === 'uber').reduce((s,r) => s + Number(r.amount), 0);
    const freenow = revenues.filter(r => r.method === 'freenow').reduce((s,r) => s + Number(r.amount), 0);
    const ittaxi = revenues.filter(r => r.method === 'ittaxi').reduce((s,r) => s + Number(r.amount), 0);
    const cardLike = card + uber + freenow + ittaxi;
    const taxableRevenue = cardLike + cash;
    const feeByMethod = revenues.reduce((fees,r) => {
      const method = revenueMethod(r.method), fee = Number(r.amount) * method.fee / 100;
      if (fee > 0) fees[r.method] = (fees[r.method] || 0) + fee;
      return fees;
    }, {});
    const platformFees = Object.values(feeByMethod).reduce((sum,fee) => sum + fee, 0);
    const expenseTotal = expenses.reduce((s,r) => s + Number(r.amount), 0);
    const plannedTotal = plannedExpenses.reduce((s,r) => s + Number(r.amount), 0);
    const cancelledTotal = cancelledExpenses.reduce((s,r) => s + Number(r.amount), 0);
    const revenueTotal = other + cash + cardLike;
    const netRevenue = revenueTotal-platformFees;
    const margin = netRevenue - expenseTotal;
    return {revenues, allExpenses, expenses, plannedExpenses, cancelledExpenses, cash, other, card, uber, freenow, ittaxi, cardLike, taxableRevenue, feeByMethod, platformFees, revenueTotal, netRevenue, expenseTotal, plannedTotal, cancelledTotal, margin};
  }
  function holidaySet(start, end) {
    const set = new Set();
    state.holidays.forEach(h => {
      const a = parseDate(h.start > start ? h.start : start), b = parseDate(h.end < end ? h.end : end);
      for (let d = a; d <= b; d.setDate(d.getDate()+1)) set.add(localISO(d));
    });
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
    dashValues[dashPeriod] = $('#dashboardPicker').value;
    dashPeriod = btn.dataset.period;
    homeEntriesPage = 1;
    $$('.period-tab').forEach(x => x.classList.toggle('active', x === btn));
    setupDashboardPicker(); renderDashboard();
  }));
  function setupDashboardPicker() {
    const picker = $('#dashboardPicker');
    if (dashPeriod === 'day') { picker.type='date'; picker.min=''; picker.max=''; $('#dashPickerLabel').childNodes[0].textContent='Data'; }
    else if (dashPeriod === 'month') { picker.type='month'; picker.min=''; picker.max=currentMonth; $('#dashPickerLabel').childNodes[0].textContent='Mese'; }
    else { picker.type='number'; picker.min='2000'; picker.max=currentYear; picker.step='1'; $('#dashPickerLabel').childNodes[0].textContent='Anno'; }
    picker.value = dashValues[dashPeriod];
  }
  $('#dashboardPicker').addEventListener('change', e => { dashValues[dashPeriod] = e.target.value; homeEntriesPage=1; renderDashboard(); });
  function renderDashboard() {
    const value = dashValues[dashPeriod] || (dashPeriod==='day'?today:dashPeriod==='month'?currentMonth:currentYear);
    const d = totals(dashPeriod,value);
    $('#revenueTotalBadge').textContent = money(d.revenueTotal);
    $('#expenseTotalBadge').textContent = money(d.expenseTotal);
    const revenueTypes=[['Carta',d.card,0],['Contanti',d.cash,0],['Uber',d.uber,7],['FreeNow',d.freenow,10.4],['ITTaxi',d.ittaxi,0],['Altro',d.other,0]].filter(x=>x[1]>0);
    const revenueTypeRows=revenueTypes.map(([label,amount,fee],index)=>{const share=d.revenueTotal?amount/d.revenueTotal*100:0;return `<div class="type-row"><i class="type-dot type-color-${index%8}"></i><span>${label}${fee?` <small>fee ${fee}%</small>`:''}</span><div class="type-track"><i class="type-fill type-color-${index%8}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(amount)}</b></div>`;}).join('');
    const feeTypes=Object.entries(d.feeByMethod).filter(([,amount])=>amount>0).sort((a,b)=>b[1]-a[1]);
    const feeTypeRows=feeTypes.map(([method,amount],index)=>{const meta=revenueMethod(method),share=d.platformFees?amount/d.platformFees*100:0;return `<div class="type-row fee-type-row"><i class="type-dot fee-color-${index%4}"></i><span>${esc(meta.label)} <small>fee ${meta.fee}%</small></span><div class="type-track"><i class="type-fill fee-color-${index%4}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(amount)}</b></div>`;}).join('');
    const expenseTypes=new Map(); d.expenses.forEach(x=>expenseTypes.set(x.category||'Altro',(expenseTypes.get(x.category||'Altro')||0)+Number(x.amount)));
    const expenseRows=[...expenseTypes.entries()].sort((a,b)=>b[1]-a[1]).map(([label,amount],index)=>{const share=d.expenseTotal?amount/d.expenseTotal*100:0;return `<div class="type-row"><i class="type-dot expense-color-${index%6}"></i><span>${esc(label)}</span><div class="type-track"><i class="type-fill expense-color-${index%6}" style="width:${share}%"></i></div><strong>${pct(share)}</strong><b>${money(amount)}</b></div>`;}).join('');
    $('#revenueMix').innerHTML = `<div class="mix-section"><span class="mix-section-title">Split incassi per tipologia</span>${revenueTypeRows||'<div class="mix-empty">Nessun incasso nel periodo selezionato.</div>'}</div><div class="mix-section fee-mix-section"><span class="mix-section-title">Split fee per tipologia</span>${feeTypeRows||'<div class="mix-empty">Nessuna fee nel periodo selezionato.</div>'}<div class="fee-summary"><span>Totale fee pagate</span><strong>${money(d.platformFees)}</strong></div></div>`;
    $('#expenseMix').innerHTML = `<div class="mix-section">${expenseRows||'<div class="mix-empty">Nessuna spesa pagata nel periodo selezionato.</div>'}</div>`;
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
    return dashValues[dashPeriod] || (dashPeriod==='day'?today:dashPeriod==='month'?currentMonth:currentYear);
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
      return `<article class="home-entry revenue"><span class="home-entry-icon">↗</span><div class="home-entry-main"><div><strong>${esc(method.label)}</strong><span class="method ${item.method}">${esc(item.shift||'Turno non indicato')}</span></div><p>${esc(item.note||'Nessuna nota')}${fee?` · fee ${money(fee)}`:''}</p></div><strong class="home-entry-amount">+ ${money(item.amount)}</strong><button class="edit-btn" type="button" data-edit="revenue" data-id="${item.id}" aria-label="Modifica incasso">✎</button></article>`;
    }
    const status=expenseStatus(item.status),meta=expenseStatusMeta[status];
    return `<article class="home-entry expense ${status}"><span class="home-entry-icon">↘</span><div class="home-entry-main"><div><strong>${esc(item.category||'Spesa')}</strong><span class="state ${status}">${meta.label}</span></div><p>${esc(item.note||'Nessuna nota')} · ${item.method==='cash'?'Contanti':'Carta'}</p></div><strong class="home-entry-amount">− ${money(item.amount)}</strong><button class="edit-btn" type="button" data-edit="expense" data-id="${item.id}" aria-label="Modifica spesa">✎</button></article>`;
  }
  function renderHomeDay() {
    const value=homePeriodValue(),rows=homeRows('day',value),data=homeTransactionTotals('day',value);
    $('#homeDayTitle').textContent=`${homeTypeLabel()} · ${dateLabel(value)}`;
    $('#homeDayCount').textContent=`${rows.length} ${rows.length===1?'voce':'voci'} · ${homeTotalLabel(data)}`;
    const shift=shiftForDate(value),holidays=holidaysForDate(value);
    const context=[];
    if(shift) context.push(`<span class="home-context-chip shift"><b>Turno</b>${esc(shift.turn?`T${shift.turn} · ${shift.name}`:shift.name)} · ${esc(shift.hours)}</span>`);
    holidays.forEach(h=>context.push(`<span class="home-context-chip ${h.locked?'mandatory':'personal'}"><b>${h.locked?'Riposo imposto':'Ferie'}</b>${esc(h.name)}</span>`));
    $('#homeDayContext').innerHTML=context.join('')||'<span class="home-context-empty">Nessun turno o periodo di assenza disponibile per questa data.</span>';
    $('#homeDayList').innerHTML=rows.sort((a,b)=>a.kind.localeCompare(b.kind)).map(homeEntryMarkup).join('');
    $('#homeDayEmpty').classList.toggle('hidden',rows.length>0);
    $('#homeDayEmpty').innerHTML=`<strong>Nessuna voce per ${dateLabel(value)}</strong>Il filtro “${homeTypeLabel()}” non restituisce movimenti.`;
  }
  function homeMonthCell(dateISO,day) {
    const data=homeTransactionTotals('day',dateISO),holidays=holidaysForDate(dateISO),shift=shiftForDate(dateISO),date=parseDate(dateISO);
    const paidCount=data.expenses.filter(x=>expenseStatus(x.status)==='paid').length,plannedCount=data.expenses.filter(x=>expenseStatus(x.status)==='planned').length;
    const classes=['home-calendar-day'];
    if(dateISO===today)classes.push('today'); if(date.getDay()===0||date.getDay()===6)classes.push('weekend'); if(holidays.length)classes.push('has-holiday');
    const amounts=[];
    if(homeIncludes('revenues')&&data.revenues.length)amounts.push(`<span class="home-day-amount revenue">+ ${money(data.revenue)}</span>`);
    if(homeIncludes('expenses')&&paidCount)amounts.push(`<span class="home-day-amount expense">− ${money(data.paid)}</span>`);
    if(homeIncludes('expenses')&&plannedCount)amounts.push(`<span class="home-day-amount planned">◷ ${money(data.planned)}</span>`);
    const events=[];
    holidays.slice(0,1).forEach(h=>events.push(`<span class="home-calendar-event ${h.locked?'mandatory':'personal'}">${h.locked?'Riposo imposto':esc(h.name)}</span>`));
    if(shift)events.push(`<span class="home-calendar-event shift">${shift.turn?`T${shift.turn} · `:''}${esc(shift.name)}</span>`);
    const extra=holidays.length>1?`<span class="home-calendar-more">+${holidays.length-1} assenza</span>`:'';
    const title=[dateLabel(dateISO),data.revenues.length?`Incassi ${money(data.revenue)}`:'',paidCount?`Spese pagate ${money(data.paid)}`:'',plannedCount?`Spese pianificate ${money(data.planned)}`:'',...holidays.map(h=>h.name),shift?.name||''].filter(Boolean).join(' · ');
    return `<button class="${classes.join(' ')}" type="button" data-home-date="${dateISO}" title="${esc(title)}"><span class="home-calendar-day-number">${day}</span><div class="home-day-amounts">${amounts.join('')}</div><div class="home-calendar-events">${events.join('')}${extra}</div></button>`;
  }
  function renderHomeMonth() {
    const value=homePeriodValue(),[year,month]=value.split('-').map(Number),first=new Date(year,month-1,1,12),days=new Date(year,month,0,12).getDate(),offset=(first.getDay()+6)%7,cells=[];
    for(let index=0;index<42;index++) {
      const day=index-offset+1;
      cells.push(day<1||day>days?'<div class="home-calendar-day outside" aria-hidden="true"></div>':homeMonthCell(`${year}-${pad(month)}-${pad(day)}`,day));
    }
    const data=homeTransactionTotals('month',value);
    $('#homeMonthTitle').textContent=`${monthLabel(value).replace(/^./,c=>c.toUpperCase())} · ${homeTypeLabel()}`;
    $('#homeMonthTotal').textContent=homeTotalLabel(data);
    $('#homeMonthGrid').innerHTML=cells.join('');
    const legend=[];
    if(homeIncludes('revenues'))legend.push('<span><i class="revenue"></i>Incassi</span>');
    if(homeIncludes('expenses'))legend.push('<span><i class="expense"></i>Spese pagate</span><span><i class="planned"></i>Spese pianificate</span>');
    legend.push('<span><i class="mandatory"></i>Riposo imposto</span><span><i class="personal"></i>Ferie personali</span><span><i class="shift"></i>Turno previsto</span>');
    $('#homeMonthLegend').innerHTML=legend.join('');
  }
  function homeYearMonth(year,monthIndex,maxPrimary) {
    const value=`${year}-${pad(monthIndex+1)}`,data=homeTransactionTotals('month',value);
    const paid=data.expenses.filter(x=>expenseStatus(x.status)==='paid');
    const planned=data.expenses.filter(x=>expenseStatus(x.status)==='planned');
    let primary,details;
    if(homeTypeFilter==='revenues') {
      primary=data.revenue;
      details=`${data.revenues.length} ${data.revenues.length===1?'movimento':'movimenti'}`;
    } else if(homeTypeFilter==='expenses') {
      primary=data.paid;
      details=`${paid.length} ${paid.length===1?'pagata':'pagate'}${planned.length?` · ${planned.length} ${planned.length===1?'pianificata':'pianificate'}`:''}`;
    } else {
      primary=data.net;
      details=`${data.revenues.length} incassi · ${paid.length} spese`;
    }
    const width=maxPrimary?Math.min(100,Math.abs(primary)/maxPrimary*100):0;
    return `<button class="annual-month-card home-annual-month-card" type="button" data-home-month="${value}"><span>${monthNames[monthIndex]}</span><strong>${money(primary)}</strong><small>${details}</small><i aria-hidden="true"><b style="width:${width}%"></b></i></button>`;
  }
  function renderHomeYear() {
    const value=String(homePeriodValue()),data=homeTransactionTotals('year',value);
    const title=homeTypeFilter==='revenues'?'Incassi':homeTypeFilter==='expenses'?'Spese':'Saldo operativo';
    $('#homeYearTitle').textContent=`${title} ${value} per mese`;
    $('#homeYearTotal').textContent=homeTotalLabel(data);
    const monthly=monthNames.map((_,index)=>{
      const monthData=homeTransactionTotals('month',`${value}-${pad(index+1)}`);
      return homeTypeFilter==='revenues'?monthData.revenue:homeTypeFilter==='expenses'?monthData.paid:monthData.net;
    });
    const maxPrimary=Math.max(0,...monthly.map(x=>Math.abs(x)));
    $('#homeYearGrid').innerHTML=monthNames.map((_,index)=>homeYearMonth(value,index,maxPrimary)).join('');
  }
  function renderHomeViews() {
    $('#homeDayView').classList.toggle('hidden',dashPeriod!=='day');
    $('#homeMonthView').classList.toggle('hidden',dashPeriod!=='month');
    $('#homeYearView').classList.toggle('hidden',dashPeriod!=='year');
    $$('.home-type-tab').forEach(button=>button.classList.toggle('active',button.dataset.homeType===homeTypeFilter));
    if(dashPeriod==='day')renderHomeDay(); else if(dashPeriod==='month')renderHomeMonth(); else renderHomeYear();
  }
  function renderHomeEntries() {
    const pageSize=8, rows=homeRows().sort((a,b)=>b.date.localeCompare(a.date)||a.kind.localeCompare(b.kind));
    const pages=Math.max(1,Math.ceil(rows.length/pageSize));
    homeEntriesPage=Math.min(Math.max(1,homeEntriesPage),pages);
    const visible=rows.slice((homeEntriesPage-1)*pageSize,homeEntriesPage*pageSize);
    $('#homeAllTitle').textContent=homeTypeFilter==='revenues'?'Tutti gli incassi':homeTypeFilter==='expenses'?'Tutte le spese':'Tutti gli incassi e le spese';
    $('#homeAllCount').textContent=`${rows.length} ${rows.length===1?'voce':'voci'}`;
    $('#homeAllList').innerHTML=visible.map(item=>`<div class="home-all-row-date"><span>${dateLabel(item.date)}</span>${homeEntryMarkup(item)}</div>`).join('');
    $('#homeAllEmpty').classList.toggle('hidden',rows.length>0);
    $('#homeAllEmpty').innerHTML=`<strong>Nessun movimento nel periodo</strong>Il filtro “${homeTypeLabel()}” non restituisce elementi.`;
    $('#homeAllPagination').classList.toggle('hidden',rows.length<=pageSize);
    $('#homeAllPage').textContent=`Pagina ${homeEntriesPage} di ${pages}`;
    $('#homeAllPrev').disabled=homeEntriesPage===1;
    $('#homeAllNext').disabled=homeEntriesPage===pages;
  }
  function selectHomeDate(dateISO) {
    dashValues.day=dateISO; dashPeriod='day';
    $$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='day'));
    setupDashboardPicker();renderDashboard();
    $('#homeDayView').scrollIntoView({behavior:'smooth',block:'start'});
  }
  $$('.home-type-tab').forEach(button=>button.addEventListener('click',()=>{homeTypeFilter=button.dataset.homeType;homeEntriesPage=1;renderDashboard();}));
  $('#homeAllPrev').addEventListener('click',()=>{homeEntriesPage=Math.max(1,homeEntriesPage-1);renderHomeEntries();$('#homeAllList').scrollIntoView({behavior:'smooth',block:'start'});});
  $('#homeAllNext').addEventListener('click',()=>{homeEntriesPage+=1;renderHomeEntries();$('#homeAllList').scrollIntoView({behavior:'smooth',block:'start'});});
  $('#homeMonthGrid').addEventListener('click',event=>{const day=event.target.closest('[data-home-date]');if(day)selectHomeDate(day.dataset.homeDate);});
  $('#homeYearGrid').addEventListener('click',event=>{const day=event.target.closest('[data-home-date]');if(day)return selectHomeDate(day.dataset.homeDate);const month=event.target.closest('[data-home-month]');if(month){dashValues.month=month.dataset.homeMonth;dashPeriod='month';$$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='month'));setupDashboardPicker();renderDashboard();$('#homeMonthView').scrollIntoView({behavior:'smooth',block:'start'});}});
  function daysUntil(dateISO) {
    return Math.round((parseDate(dateISO)-parseDate(localISO()))/86400000);
  }
  function expenseReminderCandidates() {
    if(!state?.settings?.expenseReminders) return [];
    return state.expenses.filter(x=>expenseStatus(x.status)==='planned' && [5,1].includes(daysUntil(x.date))).sort((a,b)=>a.date.localeCompare(b.date));
  }
  function reminderMarkup(items) {
    if(!items.length) return '';
    return `<div class="reminder-content"><span class="reminder-icon">◷</span><div><strong>${items.length===1?'Promemoria spesa pianificata':'Promemoria spese pianificate'}</strong>${items.map(x=>{const days=daysUntil(x.date);return `<span>${esc(x.category||'Spesa')} · ${money(x.amount)} · ${days===1?'domani':'tra 5 giorni'} (${dateLabel(x.date)})</span>`;}).join('')}</div></div><button class="text-btn" type="button" data-view-link="dashboard">Apri Home</button>`;
  }
  function renderExpenseReminders() {
    const items=expenseReminderCandidates(), html=reminderMarkup(items);
    ['expenseReminderBanner','globalReminderBanner'].forEach(id=>{const el=$('#'+id); if(!el)return; el.innerHTML=html; el.classList.toggle('hidden',!items.length);});
  }
  async function showExpenseNotification(item) {
    const days=daysUntil(item.date), title=`Spesa pianificata ${days===1?'domani':'tra 5 giorni'}`;
    const options={body:`${item.category||'Spesa'} · ${money(item.amount)} · ${dateLabel(item.date)}`,tag:`attivitaxi-expense-${item.id}-${days}`,icon:'icon-192.png',badge:'icon-192.png',data:{view:'dashboard'}};
    try {
      if('serviceWorker' in navigator && location.protocol.startsWith('http')) {const registration=await navigator.serviceWorker.ready; await registration.showNotification(title,options);}
      else if('Notification' in window) new Notification(title,options);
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
    return state.holidays.filter(h=>h.start<=dateISO&&h.end>=dateISO);
  }

  function renderHolidaySettings() {
    const personal=[...state.holidays].filter(h=>!h.locked).sort((a,b)=>a.start.localeCompare(b.start));
    $('#holidayList').innerHTML=personal.map(h=>`<div class="holiday-item"><span class="holiday-icon">☀</span><div><h4>${esc(h.name)}</h4><p>${dateLabel(h.start)} → ${dateLabel(h.end)}${h.note?` · ${esc(h.note)}`:''}</p></div><span class="days-badge">${daysInclusive(h.start,h.end)} giorni</span><button class="edit-btn" type="button" data-edit="holiday" data-id="${h.id}" aria-label="Modifica ferie">✎</button></div>`).join('');
    $('#holidayEmpty').classList.toggle('hidden',personal.length>0);
    $('#holidayEmpty').innerHTML='<strong>Nessuna ferie aggiuntiva</strong>Usa “Aggiungi” per registrare un periodo personale; i riposi obbligatori sono gestiti automaticamente.';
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
    const active=!!state.settings.secondDriver;
    const count=active?included.length:0, taxableIncome=count*Number(state.settings.secondDriverAmount||0);
    return {year,assigned,included,count,taxableIncome,income:taxableIncome};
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
  function populateReportYears() {
    const years = new Set([currentYear]);
    state.revenues.forEach(x=>years.add(x.date.slice(0,4))); state.expenses.forEach(x=>years.add(x.date.slice(0,4)));
    Object.keys(state.settings.secondDriverAssignments||{}).forEach(y=>years.add(String(y)));
    for(let y=Number(currentYear)-3;y<=Number(currentYear);y++) years.add(String(y));
    const current=$('#reportYear').value||currentYear;
    $('#reportYear').innerHTML=[...years].sort((a,b)=>b-a).map(y=>`<option ${y===current?'selected':''}>${y}</option>`).join('');
  }
  function renderReport() {
    const f=reportFilter(), d=totals(f.type,f.value), s=state.settings;
    const reportYear=Number(f.value.slice(0,4)), activityYear=activityYearFor(reportYear,s.startYear||reportYear),isFlat=s.fiscalRegime!=='ordinary';
    const effectiveTaxRate=isFlat?automaticFlatTaxRate(reportYear,s.startYear||reportYear):0;
    const secondDriver=secondDriverForReport(f), totalIncome=d.netRevenue+secondDriver.income;
    const grossBase=d.taxableRevenue+secondDriver.taxableIncome;
    const taxableBase=isFlat?grossBase*Number(s.profitability)/100:Math.max(0,grossBase-d.expenseTotal);
    const inpsCalculation=calculateInps2026(taxableBase,f.months,s), inps=inpsCalculation.amount;
    const afterInps=Math.max(0,taxableBase-inps);
    const tax=isFlat?afterInps*effectiveTaxRate/100:0;
    const reserve=inps+tax, net=totalIncome-d.expenseTotal-reserve;
    const fiscalCopy=isFlat?'INPS e imposta sostitutiva calcolati sul reddito d’impresa forfettario.':'Regime ordinario: l’accantonamento include solo l’INPS; IRPEF, addizionali e deduzioni non sono stimate automaticamente.';
    const inpsStatus=`${inpsCalculation.parameters.label} · ${pct(inpsCalculation.parameters.rate)}${inpsCalculation.reduction?' · riduzione 35%':''}`;
    $('#reportHero').innerHTML=`<div class="report-hero-main"><p class="eyebrow">ACCANTONAMENTO STIMATO · ${esc(f.label).toUpperCase()}</p><h3>${money(reserve)}</h3><p>${fiscalCopy} Disponibile stimato ${isFlat?'dopo fee, costi e accantonamento':'prima dell’IRPEF'}: <strong>${money(net)}</strong>.</p></div><div class="report-reserve-split"><div><span>Costo INPS</span><strong>${money(inps)}</strong><small>${inpsStatus}</small></div><div><span>${isFlat?'Imposta sostitutiva':'IRPEF e addizionali'}</span><strong>${isFlat?money(tax):'Da calcolare'}</strong><small>${isFlat?`${pct(effectiveTaxRate)} · anno ${activityYear} di attività`:'Non incluse nella stima'}</small></div></div>${inpsCalculation.belowMinimum?'<p class="report-inps-warning">Reddito annualizzato sotto il minimale: la riduzione può incidere sui mesi contributivi accreditati. Verifica la posizione con INPS o consulente.</p>':''}${inpsCalculation.aboveFirstBand?'<p class="report-inps-warning">Oltre 56.224 € è applicato l’aumento di un punto percentuale previsto per la fascia successiva.</p>':''}`;
    const assignmentText=!s.secondDriver?'Non attiva nelle impostazioni':secondDriver.count?`${secondDriver.count} ${secondDriver.count===1?'mese assegnato':'mesi assegnati'}`:f.type==='month'?'Mese non assegnato':'Nessun mese assegnato nell’anno';
    $('#reportBreakdown').innerHTML=`<div class="report-card"><span>Ricavi Totali</span><strong>${money(d.taxableRevenue)}</strong><small>Tutti i ricavi eccetto “Altro”</small></div><div class="report-card"><span>Altri Ricavi</span><strong>${money(d.other)}</strong><small>Esclusi dalla base imponibile</small></div><div class="report-card"><span>Fee Piattaforme</span><strong>− ${money(d.platformFees)}</strong><small>Uber 7% · FreeNow 10,4%</small></div><div class="report-card"><span>Seconda guida</span><strong>${money(secondDriver.taxableIncome)}</strong><small>${assignmentText}${secondDriver.count?' · incluso nella base':''}</small></div>`;
    const inpsFormula=inpsCalculation.belowMinimum?`contributo minimo ${money(inpsCalculation.parameters.minimumContribution)}`:`${money(inpsCalculation.parameters.minimumContribution)} + (reddito INPS − ${money(INPS_2026.minimumIncome)}) × ${pct(inpsCalculation.parameters.rate)}`;
    $('#formulaSteps').innerHTML=isFlat?`<div class="formula-step"><i>1</i><span>Ricavi imponibili (tutti eccetto “Altro” + seconda guida)</span><strong>${money(grossBase)}</strong></div><div class="formula-step"><i>2</i><span>Reddito INPS: ricavi × coefficiente ${pct(s.profitability)}</span><strong>${money(taxableBase)}</strong></div><div class="formula-step"><i>3</i><span>INPS 2026: ${inpsFormula}${inpsCalculation.reduction?' × 65%':''} · quota del periodo</span><strong>− ${money(inps)}</strong></div><div class="formula-step"><i>4</i><span>Base dopo deduzione INPS</span><strong>${money(afterInps)}</strong></div><div class="formula-step"><i>5</i><span>Imposta sostitutiva ${pct(effectiveTaxRate)} (anno ${activityYear})</span><strong>${money(tax)}</strong></div>`:`<div class="formula-step"><i>1</i><span>Ricavi imponibili</span><strong>${money(grossBase)}</strong></div><div class="formula-step"><i>2</i><span>Base INPS provvisoria (ricavi − spese registrate)</span><strong>${money(taxableBase)}</strong></div><div class="formula-step"><i>3</i><span>INPS 2026 · ${inpsStatus}</span><strong>− ${money(inps)}</strong></div><div class="formula-step"><i>4</i><span>IRPEF e addizionali</span><strong>Non stimate</strong></div><div class="formula-step"><i>5</i><span>Disponibile prima dell’IRPEF</span><strong>${money(net)}</strong></div>`;
    renderReportDetail(f,d,secondDriver,reserve,net,isFlat);
  }
  function renderReportDetail(filter,data,secondDriver,reserve,net,isFlat) {
    const revenues=[...data.revenues].sort((a,b)=>a.date.localeCompare(b.date));
    const expenses=[...data.expenses].sort((a,b)=>a.date.localeCompare(b.date));
    $('#reportDetailTitle').textContent=filter.type==='month'?`Movimenti di ${filter.label}`:'Seleziona un mese per l’esportazione dettagliata';
    $('#reportDetailCount').textContent=`${revenues.length+expenses.length} movimenti`;
    const revenueRows=revenues.length?revenues.map(r=>{const method=revenueMethod(r.method),fee=Number(r.amount)*method.fee/100;return `<tr><td>${dateLabel(r.date)}</td><td>${esc(r.shift||'Non indicato')}</td><td>${esc(r.note||'—')}</td><td>${method.label}${fee?` · fee ${money(fee)}`:''}</td><td class="num">${money(r.amount)}</td></tr>`;}).join(''):'<tr><td colspan="5" class="muted">Nessun incasso nel mese.</td></tr>';
    const expenseRows=expenses.length?expenses.map(x=>`<tr><td>${dateLabel(x.date)}</td><td>${esc(x.category||'Spesa')}</td><td>${esc(x.note||'—')}</td><td>${x.status==='planned'?'Pianificata':'Pagata'} · ${x.method==='card'?'Carta':'Contanti'}</td><td class="num">${money(x.amount)}</td></tr>`).join(''):'<tr><td colspan="5" class="muted">Nessuna spesa pagata nel mese.</td></tr>';
    $('#reportDetailBody').innerHTML=`<div class="detail-summary"><div><span>Incassi taxi lordi</span><strong>${money(data.revenueTotal)}</strong><small>Fee ${money(data.platformFees)}</small></div><div><span>Seconda guida</span><strong>${money(secondDriver.taxableIncome)}</strong></div><div><span>Spese pagate</span><strong>${money(data.expenseTotal)}</strong></div><div><span>Accantonamento</span><strong>${money(reserve)}</strong></div><div><span>${isFlat?'Disponibile stimato':'Disponibile prima IRPEF'}</span><strong>${money(net)}</strong></div></div><div class="detail-table-block"><h4>Incassi</h4><div class="table-wrap"><table><thead><tr><th>Data</th><th>Turno</th><th>Note</th><th>Tipologia</th><th class="num">Importo lordo</th></tr></thead><tbody>${revenueRows}</tbody></table></div></div><div class="detail-table-block"><h4>Spese pagate</h4><div class="table-wrap"><table><thead><tr><th>Data</th><th>Categoria</th><th>Note</th><th>Stato e metodo</th><th class="num">Importo</th></tr></thead><tbody>${expenseRows}</tbody></table></div></div>`;
  }
  $('#reportYear').addEventListener('change',renderReport); $('#reportMonth').addEventListener('change',renderReport);
  function printMonthlyReport(mode) {
    const filter=reportFilter();
    if(filter.type!=='month') return toast('Seleziona un mese prima di esportare il consuntivo.');
    const old=document.title; document.title=`AttiviTaxi - Consuntivo ${mode==='detail'?'dettagliato':'sintetico'} - ${filter.label}`;
    document.body.classList.remove('print-summary','print-detail'); document.body.classList.add(mode==='detail'?'print-detail':'print-summary');
    window.print();
    setTimeout(()=>{document.title=old;document.body.classList.remove('print-summary','print-detail');},700);
  }
  $('#printSummaryReport').addEventListener('click',()=>printMonthlyReport('summary'));
  $('#printDetailedReport').addEventListener('click',()=>printMonthlyReport('detail'));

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
    const enabled=$('#settingsSecondDriver').checked,assigned=assignedSecondDriverMonths(selectedSecondDriverYear), amount=Number($('#settingsSecondDriverAmount').value)||0;
    $('#secondDriverMonthGrid').innerHTML=monthNames.map((name,index)=>{
      const month=pad(index+1), checked=assigned.includes(month);
      return `<label class="month-assignment ${checked?'selected':''}"><input type="checkbox" value="${month}" ${checked?'checked':''} ${enabled?'':'disabled'}><span>${name.slice(0,3)}</span></label>`;
    }).join('');
    $('#secondDriverAssignmentSummary').innerHTML=`<strong>${assigned.length} ${assigned.length===1?'mese assegnato':'mesi assegnati'} nel ${selectedSecondDriverYear}</strong><span>Compenso imponibile ${money(assigned.length*amount)}</span>`;
  }
  function updateSettingsSecondDriverFields() {
    const enabled=$('#settingsSecondDriver').checked,container=$('#settingsSecondDriverFields');
    container.classList.toggle('enabled',enabled); container.setAttribute('aria-disabled',String(!enabled));
    $$('#settingsSecondDriverAmount, #settingsSecondDriverYear').forEach(field=>field.disabled=!enabled);
    renderSecondDriverAssignments();
  }
  $('#settingsSecondDriver').addEventListener('change',updateSettingsSecondDriverFields);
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
    $('#settingsName').value=s.name||''; $('#settingsFirstName').value=s.firstName||''; $('#settingsLastName').value=s.lastName||''; $('#settingsTaxCode').value=(s.taxCode||'').toUpperCase(); $('#settingsBusiness').value=s.business||''; $('#settingsCurrency').value=s.currency||'EUR';
    $('#settingsLicense').value=s.license||''; $('#settingsLicenseType').value=s.licenseType||'ordinary'; $('#settingsShiftMode').value=s.shiftMode||'official';
    $('#settingsSecondDriver').checked=!!s.secondDriver; $('#settingsSecondDriverAmount').value=s.secondDriverAmount||0;
    $('#settingsStartYear').value=s.startYear||currentYear; $('#settingsStartYear').max=currentYear; $('#settingsFiscalRegime').value=s.fiscalRegime==='ordinary'?'ordinary':'flat'; $('#settingsProfitability').value=s.profitability; $('#settingsInpsManagement').value=s.inpsManagement==='merchant'?'merchant':'artisan'; $('#settingsInpsReduction35').checked=s.inpsReduction35!==false;
    $('#settingsExpenseReminders').checked=s.expenseReminders!==false; updateNotificationStatus();
    populateSecondDriverYears(); updateSettingsSecondDriverFields(); updateSettingsFiscalSummary();
  }
  function updateSettingsFiscalSummary() {
    $('#settingsFiscalSummary').innerHTML=fiscalSummary($('#settingsFiscalRegime').value,Number($('#settingsStartYear').value)||Number(currentYear));
  }
  $('#settingsFiscalRegime').addEventListener('change',updateSettingsFiscalSummary);
  $('#settingsStartYear').addEventListener('input',updateSettingsFiscalSummary);
  $('#settingsTaxCode').addEventListener('input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);});
  $('#saveSettings').addEventListener('click',()=>{
    const name=$('#settingsName').value.trim(); if(!name) return toast('Inserisci un nome visualizzato.');
    const taxCode=$('#settingsTaxCode').value.trim().toUpperCase(); if(taxCode&&!/^[A-Z0-9]{16}$/.test(taxCode))return toast('Il codice fiscale deve contenere 16 caratteri alfanumerici.');
    const license=Number.parseInt($('#settingsLicense').value,10)||'';
    state.settings={...state.settings,name,firstName:$('#settingsFirstName').value.trim(),lastName:$('#settingsLastName').value.trim(),taxCode,business:$('#settingsBusiness').value.trim(),currency:$('#settingsCurrency').value,license,licenseType:$('#settingsLicenseType').value,shiftMode:$('#settingsShiftMode').value,secondDriver:$('#settingsSecondDriver').checked,secondDriverAmount:Number($('#settingsSecondDriverAmount').value)||0,startYear:Number($('#settingsStartYear').value)||Number(currentYear),fiscalRegime:$('#settingsFiscalRegime').value==='ordinary'?'ordinary':'flat',taxRateFirst:5,taxRateAfter:15,profitability:Number($('#settingsProfitability').value),inpsManagement:$('#settingsInpsManagement').value==='merchant'?'merchant':'artisan',inpsReduction35:$('#settingsInpsReduction35').checked,expenseReminders:$('#settingsExpenseReminders').checked};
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
  $('#loadDemo').addEventListener('click',()=>{
    if((state.revenues.length||state.expenses.length) && !confirm('Aggiungere i dati dimostrativi a quelli esistenti?')) return;
    const day=n=>{const d=new Date(); d.setDate(d.getDate()-n); return localISO(d)};
    state.revenues.push({id:uuid(),date:day(0),amount:145,method:'card',shift:'Mattina 1',note:'Servizi in città'},{id:uuid(),date:day(0),amount:82,method:'cash',shift:'Pomeriggio 1',note:''},{id:uuid(),date:day(1),amount:196,method:'card',shift:'Mattina 2',note:'Servizi aeroporto'},{id:uuid(),date:day(2),amount:114,method:'other',shift:'Intermedio',note:''});
    state.expenses.push({id:uuid(),date:day(1),amount:48,category:'Carburante',status:'paid',method:'card',note:'Rifornimento'},{id:uuid(),date:day(5),amount:220,category:'Manutenzione',status:'planned',method:'card',note:'Tagliando'});
    save(); populateReportYears(); renderAll(); toast('Dati dimostrativi caricati.');
  });

  const fieldTemplates={
    revenue:item=>{const suggested=item.id?(item.shift||''):suggestedRevenueShift(item.date||today),method=item.method||'card'; return `<label>Data<input name="date" type="date" required value="${item.date||today}"></label><label>Importo lordo (€)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal" value="${item.amount||''}"></label><label>Tipologia incasso<select name="method">${Object.entries(revenueMethods).map(([key,meta])=>`<option value="${key}" ${method===key?'selected':''}>${meta.label}${meta.fee?` - fee ${meta.fee}%`:''}</option>`).join('')}</select><small id="revenueMethodHint" class="field-hint"></small></label><label>Turno<select name="shift" required><option value="">Seleziona turno</option>${revenueShiftOptions.map(x=>`<option value="${esc(x)}" ${suggested===x?'selected':''}>${esc(x)}</option>`).join('')}</select><small id="revenueShiftHint" class="field-hint"></small></label><label class="full">Note<textarea name="note" maxlength="250" placeholder="Dettagli facoltativi sull'incasso">${esc(item.note||'')}</textarea></label>`;},
    expense:item=>{const date=item.date||today,status=item.id?expenseStatus(item.status):(date>today?'planned':'paid'),categories=item.category&&!expenseCategories.includes(item.category)?[item.category,...expenseCategories]:expenseCategories;return `<label>Data / scadenza<input name="date" type="date" required value="${date}"></label><label>Importo (€)<input name="amount" type="number" min="0.01" step="0.01" required inputmode="decimal" value="${item.amount||''}"></label><label>Categoria<select name="category">${categories.map(x=>`<option ${item.category===x?'selected':''}>${esc(x)}</option>`).join('')}</select><small class="field-hint">Seleziona la tipologia di costo per il riepilogo e il Consuntivo.</small></label><label>Stato<select name="status"><option value="planned" ${status==='planned'?'selected':''}>Pianificata</option><option value="paid" ${status==='paid'?'selected':''}>Pagata</option><option value="cancelled" ${status==='cancelled'?'selected':''}>Annullata</option></select><small id="expenseStatusHint" class="field-hint">${item.id?'Stato salvato: modificabile.':date>today?'Data futura: proposta Pianificata.':'Data odierna o passata: proposta Pagata.'} Solo le spese pagate riducono il margine.</small></label><label>Metodo<select name="method"><option value="card" ${item.method==='card'?'selected':''}>Carta</option><option value="cash" ${item.method==='cash'?'selected':''}>Contanti</option></select></label><label class="full">Nota<input name="note" maxlength="100" value="${esc(item.note||'')}" placeholder="Dettaglio facoltativo"></label>`;},
    holiday:item=>`<label>Dal<input name="start" type="date" required value="${item.start||today}"></label><label>Al<input name="end" type="date" required value="${item.end||today}"></label><label class="full">Nome periodo<input name="name" required maxlength="80" value="${esc(item.name||'Ferie')}" placeholder="Es. Ferie estive"></label><label class="full">Nota<input name="note" maxlength="120" value="${esc(item.note||'')}" placeholder="Facoltativa"></label>`
  };
  function openEntry(type,id='') {
    const list=type==='revenue'?state.revenues:type==='expense'?state.expenses:state.holidays;
    const item=id?list.find(x=>x.id===id)||{}:{};
    $('#entryType').value=type; $('#entryId').value=id; $('#entryFields').innerHTML=fieldTemplates[type](item);
    $('#modalKicker').textContent=type==='holiday'?'CALENDARIO':'MOVIMENTO';
    const names={revenue:'incasso',expense:'spesa',holiday:'periodo di ferie'};
    const newLabels={revenue:'Nuovo incasso',expense:'Nuova spesa',holiday:'Nuovo periodo di ferie'};
    $('#modalTitle').textContent=id?`Modifica ${names[type]}`:newLabels[type];
    $('#deleteEntry').classList.toggle('hidden',!id); $('#entryDialog').showModal();
    if(type==='revenue') {
      const dateField=$('#entryFields [name="date"]'), shiftField=$('#entryFields [name="shift"]'), methodField=$('#entryFields [name="method"]'), amountField=$('#entryFields [name="amount"]');
      let autoShift=id?'':suggestedRevenueShift(dateField.value);
      const updateHint=()=>{
        const shift=shiftForDate(dateField.value), hint=$('#revenueShiftHint');
        hint.textContent=shift?(shift.turn?`Proposta da turnazione: T${shift.turn} ${shift.name}, gruppo ${pad(shift.group)}. Puoi scegliere un altro turno.`:`Proposta: ${shift.name}. Puoi scegliere un altro turno.`):'Nessun turno ufficiale disponibile: seleziona il turno dalla lista.';
      };
      dateField.addEventListener('change',()=>{const next=suggestedRevenueShift(dateField.value); if(!id&&(shiftField.value===''||shiftField.value===autoShift)) shiftField.value=next; autoShift=next; updateHint();});
      const updateMethodHint=()=>{const meta=revenueMethod(methodField.value),amount=Number(amountField.value)||0,fee=amount*meta.fee/100;$('#revenueMethodHint').textContent=meta.fee?`Fee ${meta.fee}%: ${money(fee)} · netto previsto ${money(amount-fee)}.`:meta.taxable?'Sempre incluso nella base imponibile.':'Sempre escluso dalla base imponibile.';};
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
  }
  $('#quickRevenue').addEventListener('click',()=>openEntry('revenue')); $('#quickExpense').addEventListener('click',()=>openEntry('expense')); $('#mobileQuickRevenue').addEventListener('click',()=>openEntry('revenue')); $('#mobileQuickExpense').addEventListener('click',()=>openEntry('expense')); $('#addHoliday').addEventListener('click',()=>openEntry('holiday'));
  $('#closeModal').addEventListener('click',()=>$('#entryDialog').close()); $('#cancelModal').addEventListener('click',()=>$('#entryDialog').close());
  document.addEventListener('click',e=>{const btn=e.target.closest('[data-edit]'); if(btn) openEntry(btn.dataset.edit,btn.dataset.id); const link=e.target.closest('[data-view-link]'); if(link) navigate(link.dataset.viewLink);});
  $('#entryForm').addEventListener('submit',e=>{
    e.preventDefault(); const type=$('#entryType').value,id=$('#entryId').value; const fd=Object.fromEntries(new FormData(e.currentTarget));
    if(type==='holiday'&&fd.end<fd.start) return toast('La data finale deve essere successiva a quella iniziale.');
    const list=type==='revenue'?state.revenues:type==='expense'?state.expenses:state.holidays;
    const obj={id:id||uuid(),...fd}; if(fd.amount)obj.amount=Number(fd.amount);
    const index=list.findIndex(x=>x.id===id); if(index>=0)list[index]=obj; else list.push(obj);
    if(type!=='holiday') {
      dashPeriod='day'; dashValues.day=fd.date; homeTypeFilter='all';
      $$('.period-tab').forEach(button=>button.classList.toggle('active',button.dataset.period==='day'));
    }
    save(); populateReportYears(); renderAll(); checkExpenseReminders({announce:false}); $('#entryDialog').close();
    if(type!=='holiday') navigate('dashboard');
    toast(id?'Modifica salvata.':'Elemento aggiunto.');
  });
  $('#deleteEntry').addEventListener('click',()=>{
    const type=$('#entryType').value,id=$('#entryId').value; if(!confirm('Eliminare definitivamente questo elemento?'))return;
    const key=type==='revenue'?'revenues':type==='expense'?'expenses':'holidays'; state[key]=state[key].filter(x=>x.id!==id); save(); renderAll(); $('#entryDialog').close(); toast('Elemento eliminato.');
  });

  function renderAll() { setupDashboardPicker(); renderDashboard(); renderHolidaySettings(); renderReport(); settingsToForm(); }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&state)checkExpenseReminders({announce:false});});
  setInterval(()=>{if(state)checkExpenseReminders({announce:false});},60*60*1000);
  if (userEmail && store.accounts[userEmail]) enterApp(); else showAuth();
})();

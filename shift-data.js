
(() => {
  'use strict';

  /* Dati trascritti dagli allegati alla D.D. Roma Capitale QG/2926/2025.
     Le 53 tabelle settimanali del PDF ripetono questa matrice di 20 settimane. */

  const SCHEDULE_START = '2026-01-10';
  const SCHEDULE_END = '2027-01-15';
  const ROTATION = [[7,5,1,5,3,6,1,5,1,5,7,4,2,4,2,6,2,4,2,4],[5,2,5,2,5,7,5,2,6,2,4,1,4,3,4,7,4,1,6,1],[2,4,2,6,2,4,2,4,7,4,1,5,3,6,1,5,1,5,7,5],[4,1,4,7,4,3,6,1,4,1,5,2,5,7,5,2,6,2,5,2],[3,6,1,5,1,5,7,5,1,5,2,6,2,4,2,4,7,4,2,4],[5,7,5,2,6,2,5,2,5,2,4,7,4,1,6,1,4,3,4,1],[2,4,2,4,7,4,2,4,2,6,1,5,1,5,7,5,3,5,1,6],[4,1,6,3,4,1,4,1,4,7,5,2,6,2,5,2,5,2,5,7],[1,5,7,5,1,5,1,6,3,5,2,4,7,4,2,4,2,6,2,4],[6,2,5,2,5,2,5,7,5,2,6,1,4,1,4,3,4,7,4,1],[7,4,2,4,2,6,2,4,2,4,7,5,1,5,3,6,1,5,1,5],[4,1,4,1,4,7,4,3,6,1,5,2,5,2,5,7,5,2,6,2],[1,5,1,6,1,5,3,5,7,5,2,4,2,6,2,4,2,4,7,4],[5,2,5,7,5,2,6,2,5,2,4,1,4,7,4,1,6,1,4,3],[2,6,2,4,2,4,7,4,2,4,1,6,1,5,1,5,7,5,3,5],[4,7,4,1,6,1,4,1,4,3,5,7,5,2,6,2,5,2,5,2],[1,5,3,5,7,5,1,5,1,6,2,4,2,4,7,4,2,4,2,6],[5,2,6,2,5,2,5,2,5,7,4,3,6,1,4,1,4,1,4,7],[2,4,7,4,2,4,2,6,2,4,3,5,7,5,1,5,1,6,1,5],[6,3,4,1,4,1,4,7,4,1,6,2,5,2,5,2,5,7,5,2]];
  const SHIFT_NAMES = ['Mattina 1','Mattina 2','Intermedio','Pomeriggio 1','Pomeriggio 2','Seminotte','Notte'];
  const WEEKDAY_HOURS = ['06:00-15:00','07:00-16:00','08:30-17:30','14:00-23:00','15:00-24:00','17:00-02:00','20:00-06:00'];
  const WEEKEND_HOURS = ['06:00-16:00','07:00-17:00','10:00-20:00','14:00-24:00','15:00-01:00','17:00-03:00','20:00-06:00'];
  const REDUCTION_HOURS = ['06:00-16:00','06:00-16:00','10:00-20:00','14:00-24:00','14:00-24:00','17:00-03:00','20:00-06:00'];

  const parse = iso => new Date(`${iso}T12:00:00`);
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  const dayNumber = value => Math.floor(Date.UTC(parse(value).getFullYear(), parse(value).getMonth(), parse(value).getDate()) / 86400000);
  const addDays = (value, days) => { const d = parse(value); d.setDate(d.getDate()+days); return iso(d); };
  const groupForLicense = license => { const n = Number.parseInt(license,10); return Number.isFinite(n) && n > 0 ? ((n-1)%20)+1 : null; };
  const saturdayFor = dateISO => { const d=parse(dateISO); d.setDate(d.getDate()-((d.getDay()+1)%7)); return iso(d); };
  const isReductionPeriod = dateISO => (dateISO >= '2026-08-01' && dateISO <= '2026-08-28') || (dateISO >= '2026-12-24' && dateISO <= '2027-01-12');

  function hoursForTurn(dateISO, turn) {
    const index=Number(turn)-1;
    if(index<0||index>=SHIFT_NAMES.length)return '';
    const day=parse(dateISO).getDay();
    const hours=(isReductionPeriod(dateISO)?REDUCTION_HOURS:(day===0||day===6?WEEKEND_HOURS:WEEKDAY_HOURS))[index];
    return Number(turn)===6&&day===5&&!isReductionPeriod(dateISO)?'17:00-03:00':hours;
  }

  function getShift(dateISO, license, mode='official') {
    if (mode === 'morning') return {mode, broad:'Mattina', name:'Mattina fissa', turn:null, group:groupForLicense(license), hours:'Personalizzato'};
    if (mode === 'afternoon') return {mode, broad:'Pomeriggio', name:'Pomeriggio fisso', turn:null, group:groupForLicense(license), hours:'Personalizzato'};
    const group=groupForLicense(license);
    if (!group || dateISO < SCHEDULE_START || dateISO > SCHEDULE_END) return null;
    const weekStart=saturdayFor(dateISO);
    const weekIndex=Math.floor((dayNumber(weekStart)-dayNumber(SCHEDULE_START))/7);
    if (weekIndex < 0 || weekIndex > 52) return null;
    const turn=ROTATION[weekIndex%ROTATION.length][group-1];
    /* Il PDF stabilisce per il T6 17:00-02:00 lun-gio e 17:00-03:00 il venerdì e nel fine settimana. */
    return {mode, turn, group, weekIndex, weekStart, weekEnd:addDays(weekStart,6), name:SHIFT_NAMES[turn-1], broad:turn<=3?'Mattina':'Pomeriggio', hours:hoursForTurn(dateISO,turn)};
  }

  function mandatoryRestPeriods(license, type='ordinary') {
    const n=Number.parseInt(license,10); if (!Number.isFinite(n) || n<=0) return [];
    let period=null;
    if (type==='mu') {
      if (n<=50) period='A'; else if(n<=100) period='B'; else if(n<=150) period='C'; else if(n<=200) period='D';
    } else {
      if(n<=2162) period='A'; else if(n<=4326) period='B'; else if(n<=6488) period='C'; else period='D';
    }
    if(!period) return [];
    const august={A:['2026-08-01','2026-08-07'],B:['2026-08-08','2026-08-14'],C:['2026-08-15','2026-08-21'],D:['2026-08-22','2026-08-28']}[period];
    const winter={A:['2026-12-24','2026-12-28'],B:['2026-12-29','2027-01-02'],C:['2027-01-03','2027-01-07'],D:['2027-01-08','2027-01-12']}[period];
    return [
      {key:`qg2926-aug-${period}`,name:`Ferie Comunale agosto - periodo ${period}`,start:august[0],end:august[1],note:'Ferie Comunale - D.D. QG/2926/2025'},
      {key:`qg2926-winter-${period}`,name:`Ferie Comunale dicembre/gennaio - periodo ${period}`,start:winter[0],end:winter[1],note:'Ferie Comunale - D.D. QG/2926/2025'}
    ];
  }

  function weeklyRestRegime(weekStart) {
    /* Il PDF alterna riduzioni del 33% (3 fasce) e del 25% (4 fasce).
       Ogni cambio di percentuale riavvia la sequenza dalla prima fascia. */
    const regimes = [
      {start:'2026-01-10',end:'2026-04-18',bands:3},
      {start:'2026-04-25',end:'2026-10-31',bands:4},
      {start:'2026-11-07',end:'2026-11-21',bands:3},
      {start:'2026-11-28',end:'2026-12-19',bands:4}
    ];
    const regime=regimes.find(item=>weekStart>=item.start&&weekStart<=item.end);
    if(!regime) return null;
    const weekOffset=Math.floor((dayNumber(weekStart)-dayNumber(regime.start))/7);
    return {...regime,band:weekOffset%regime.bands};
  }

  function weeklyRestBand(license, type='ordinary', bands=3) {
    const n=Number.parseInt(license,10); if (!Number.isFinite(n) || n<=0) return null;
    if(bands===4) {
      if(type==='mu') {
        if(n<=50) return 0;
        if(n<=100) return 1;
        if(n<=150) return 2;
        if(n<=200) return 3;
        return null;
      }
      if(n<=2162) return 0;
      if(n<=4326) return 1;
      if(n<=6488) return 2;
      return 3;
    }
    if(type==='mu') {
      if(n<=66) return 0;
      if(n<=134) return 1;
      if(n<=200) return 2;
      return null;
    }
    if(n<=2882) return 0;
    if(n<=5766) return 1;
    return 2;
  }

  /* La colonna "Licenze non in servizio" ruota su tre o quattro settimane,
     secondo la percentuale indicata dal PDF: sabato T1-T5, domenica tutti i
     turni, lunedi T6-T7. */
  function weeklyRestForDate(dateISO, license, type='ordinary', mode='official', turnOverride=null, secondDriver=false) {
    if(dateISO<SCHEDULE_START || dateISO>SCHEDULE_END || isReductionPeriod(dateISO)) return null;
    const weekStart=saturdayFor(dateISO);
    const weekIndex=Math.floor((dayNumber(weekStart)-dayNumber(SCHEDULE_START))/7);
    const regime=weeklyRestRegime(weekStart);
    const band=regime?weeklyRestBand(license,type,regime.bands):null;
    if(weekIndex<0 || weekIndex>52 || !regime || band===null || regime.band!==band) return null;
    const shift=getShift(dateISO,license,mode),turn=Number(turnOverride)||(shift?.turn||null),day=parse(dateISO).getDay();
    const lateTurn=!secondDriver&&(turn===6||turn===7);
    const isRest=day===0 || (lateTurn?day===1:day===6);
    if(!isRest) return null;
    const bandLabels=regime.bands===4
      ? (type==='mu'?['MU 1-50','MU 51-100','MU 101-150','MU 151-200']:['Licenze 1-2162','Licenze 2163-4326','Licenze 4327-6488','Licenze 6489-fine numerazione'])
      : (type==='mu'?['MU 1-66','MU 67-134','MU 135-200']:['Licenze 1-2882','Licenze 2883-5766','Licenze 5767-fine numerazione']);
    return {
      key:`weekly-${weekStart}-${band}`,
      name:'Riposo Comunale',
      date:dateISO,
      weekStart,
      weekEnd:addDays(weekStart,6),
      band:bandLabels[band],
      note:`Licenza non in servizio - ${lateTurn?'T6/T7 domenica e lunedi':secondDriver?'seconda guida: riposo con T1-T5 sabato e domenica':'T1-T5 sabato e domenica'}`
    };
  }

  window.TAXI_SHIFT_RULES={SCHEDULE_START,SCHEDULE_END,ROTATION,SHIFT_NAMES,WEEKDAY_HOURS,WEEKEND_HOURS,REDUCTION_HOURS,groupForLicense,getShift,hoursForTurn,mandatoryRestPeriods,weeklyRestRegime,weeklyRestBand,weeklyRestForDate,addDays,saturdayFor};
})();


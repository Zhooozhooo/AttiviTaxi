#!/usr/bin/env python3
"""Riproducibile: dati sintetici demo, senza modificare le altre categorie di spesa."""
import json, random, collections, pathlib
ROOT=pathlib.Path(__file__).resolve().parent
path=ROOT/'test-data.js'
profile=json.loads(path.read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
data=profile['data']
methods=['cash','card','uber','freenow','ittaxi','wetaxi','chiamataxi','apptaxi','other']
worked=sorted({x['start'] for x in data['shiftExceptions'] if x['kind']=='shift' and x.get('closed') is True and x['start']==x['end']})
# Other expenses are intentionally retained byte-for-byte at the record level.
other_expenses=[x for x in data['expenses'] if x['category']!='Carburante']
revs=[]; fuel=[]
for day in worked:
    rng=random.Random('AttiviTaxi-7.0.3/'+day)
    count=rng.randint(7,10)
    target=rng.randint(25000,30000)
    remaining=target
    amounts=[]
    for n in range(count,0,-1):
        low=max(2000,remaining-(n-1)*5000)
        high=min(5000,remaining-(n-1)*2000)
        assert low<=high,(day,n,remaining)
        amount=rng.randint(low,high)
        amounts.append(amount)
        remaining-=amount
    assert remaining==0
    options=methods.copy()
    rng.shuffle(options)
    shift=next(x['shift'] for x in data['shiftExceptions'] if x['kind']=='shift' and x['start']==day)
    for i,cents in enumerate(amounts,1):
        if (i-1)%len(options)==0 and i>1: rng.shuffle(options)
        revs.append({'id':f'demo4578-v703-rev-{day.replace("-","")}-{i:02d}',
                     'date':day,'amount':round(cents/100,2),'method':options[(i-1)%len(options)],
                     'shift':shift,'note':'Movimento dimostrativo simulato'})
    fuel.append({'id':f'demo4578-v703-fuel-{day.replace("-","")}',
                 'date':day,'amount':round(rng.randint(2000,3500)/100,2),'category':'Carburante',
                 'status':'paid','method':'card','note':'Rifornimento simulato · giornata lavorata'})
# Keep the preexisting order of all other expense items. Add only new fuel entries.
data['revenues']=revs
data['expenses']=other_expenses+fuel
data['version']='7.0.3'
profile['seedVersion']='demo-licenza-4578-2026-v7.0.3'
profile['sourceFile']='AttiviTaxi 7.0.3 · dati sintetici deterministici, non dati reali'
path.write_text('window.TAXI_TEST_PROFILE='+json.dumps(profile,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
byday=collections.defaultdict(list)
for r in revs:byday[r['date']].append(r)
report={'seedVersion':profile['seedVersion'],'workedDays':len(worked),'revenueItems':len(revs),
        'fuelExpenses':len(fuel),'otherExpensesPreserved':len(other_expenses),
        'revenueDayTotals':{'minimum':round(min(sum(r['amount'] for r in l) for l in byday.values()),2),'maximum':round(max(sum(r['amount'] for r in l) for l in byday.values()),2)},
        'individualRevenue':{'minimum':min(r['amount'] for r in revs),'maximum':max(r['amount'] for r in revs)},
        'fuelAmounts':{'minimum':min(r['amount'] for r in fuel),'maximum':max(r['amount'] for r in fuel)},
        'methods':dict(sorted(collections.Counter(r['method'] for r in revs).items())),
        'nonFuelCategories':dict(sorted(collections.Counter(e['category'] for e in other_expenses).items())),
        'revenueSum':round(sum(r['amount'] for r in revs),2),
        'workDaysWithRevenueAndFuel':sum(bool(byday[day]) and len([f for f in fuel if f['date']==day])==1 for day in worked),
        'closedMonths':sum(v.get('closed') is True for v in data['monthClosures'].values())}
(ROOT/'DEMO-VALIDATION-v7.0.3.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))

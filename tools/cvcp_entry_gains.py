"""Observation-only consecutive daily-list entry returns; never changes orders."""
import json
import math

def positive(x):
    return isinstance(x, (int,float)) and not isinstance(x,bool) and math.isfinite(x) and x > 0

def bars(row, day):
    result = {}
    for b in row.get('k') or []:
        if len(b)<6 or not isinstance(b[0],str) or not all(positive(x) for x in b[1:6]):
            continue
        md=b[0]
        if len(md)!=5: continue
        date=str(int(day[:4])-(md>day[5:]))+'-'+md
        if date<=day and b[3]>=max(b[1:3]) and b[4]<=min(b[1:3]):
            result[date]=b[1:5]
    return result

def build(daily, v, replay, previous=None, early=None):
    day=daily['asof']
    # Preserve the exact daily order rather than the five/20-day display window.
    archive=(previous or {}).get('rankHistory',{})
    dates=sorted({x['date'] for x in v['nav'] if x['date']<=day}|{d for d in archive.get('dates',[]) if d<=day})
    assert dates[-1]==day
    formal={d:[x[0] for x in frame['rows']] for d,frame in replay.get('days',{}).items() if d<=daily['formalThrough']}
    ranks={**(early or {}).get('ranks',{}),**formal,**daily['history'],**archive.get('ranks',{})}
    # The exact current publication has priority, prior visible daily orders are retained.
    ranks[day]=daily['history'][day]
    members={d:ids for d,ids in (early or {}).get('history',{}).items() if d not in ranks}
    members={**archive.get('membersOnly',{}),**members}
    members={d:ids for d,ids in members.items() if d not in ranks}
    pending={**archive.get('pending',{}),day:daily.get('pending',[])}
    hist={**members,**ranks}
    books={d:set(ids) for d,ids in hist.items()}
    originals={r['code']:r for r in v['tiers']['list']}
    prev=previous if previous and len(dates)>1 and previous.get('asof')==dates[-2] else {}
    prior_rows=prev.get('rows',{})
    result={}
    for r in daily['rows']:
        code=r['code']
        # Reuse verified candles on the exact current price basis; never mix nominal and adjusted prices.
        orig=originals.get(code,{})
        source=r if r.get('k') else orig if orig.get('date')==day and orig.get('close')==r.get('close') else {}
        chart=bars(source,day)
        close=r.get('close')
        last=chart.get(day)
        cur={'status':'history','entry':None,'gain':None}
        i=len(dates)-1
        while i>0 and dates[i-1] in books and code in books[dates[i-1]]:
            i-=1
        known=(i>0 and dates[i-1] in books and code not in books[dates[i-1]] and code not in pending.get(dates[i-1],[])) or (i==0 and dates[0]==(early or {}).get('initialDate'))
        old=prior_rows.get(code,{})
        if code in prev.get('pending',[]): known=False
        # When the rolling rank history begins mid-spell, keep the prior confirmed entry.
        if old.get('entry') and len(dates)>1 and code in books.get(dates[-2],set()) and (not known or old['entry']<=dates[i]):
            entry=old['entry']
        elif old and old.get('entry') is None and len(dates)>1 and code in books.get(dates[-2],set()): entry=None
        elif known: entry=dates[i]
        else: entry=None
        if entry:
            cur['entry']=entry
            if entry==day:
                cur['status']='pending'
            else:
                start=dates[dates.index(entry)+1] if entry in dates else old.get('start'); cur['start']=start
                opening=chart.get(start,[None])[0]
                if not positive(opening) and old.get('entry')==entry and positive(old.get('open')):
                    # For a long continuous run, bridge only across the prior day's
                    # identical OHLC (scaled for a split/adjustment), not across a gap.
                    before=old.get('lastBar'); after=chart.get(prev.get('asof'))
                    if isinstance(before,list) and len(before)==4 and after and all(map(positive,before)):
                        ratio=after[1]/before[1]
                        if all(abs(x*ratio-y)<=0.011 for x,y in zip(before,after)):
                            opening=old['open']*ratio
                if positive(opening):
                    cur['open']=opening
                    if last and positive(close) and abs(last[1]-close)<=0.011:
                        cur.update(status='valid',gain=round((last[1]/opening-1)*100,2),lastBar=last)
                    else: cur['status']='price'
                else: cur['status']='price'
        result[code]=cur
    return {'schema':1,'asof':day,'order':[x['code'] for x in daily['rows']], 'pending':daily.get('pending',[]),'rows':result,
            'rankHistory':{'dates':dates,'ranks':ranks,'membersOnly':members,'pending':pending}}

def payload(v):
    return json.loads(v.decode().strip().split('=',1)[1].rstrip(';'))

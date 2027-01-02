import unittest, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
from cvcp_entry_gains import build

class EntryGains(unittest.TestCase):
    def setUp(self):
        self.days=['2026-12-24','2026-12-25','2026-12-28','2026-12-29','2026-12-30']
        self.code='sh601665'
    def fixture(self, hist, k, day=None, previous=None):
        day=day or self.days[-1]
        row={'code':self.code,'close':k[-1][2], 'k':k,'rank':1}
        d={'asof':day,'formalThrough':self.days[1],'rows':[row],'history':{d:([self.code] if h else []) for d,h in hist.items()},'pending':[]}
        v={'nav':[{'date':d} for d in self.days if d<=day], 'tiers':{'list':[row]}}
        return build(d,v,{},previous)['rows'][self.code]
    def test_reentry(self):
        h=dict(zip(self.days,[False,True,False,True,True]))
        k=[['12-29',8,9,9,8,1],['12-30',10,11,11,9,1]]
        r=self.fixture(h,k)
        self.assertEqual((r['entry'],r['start'],r['gain']),('2026-12-29','2026-12-30',10))
    def test_first_and_missing(self):
        k=[['12-30',10,11,11,9,1]]
        self.assertEqual(self.fixture(dict(zip(self.days,[False,False,False,False,True])),k)['status'],'pending')
        self.assertEqual(self.fixture({self.days[-1]:True},k)['status'],'history')
        self.assertEqual(self.fixture(dict(zip(self.days,[True]*5)),k)['status'],'history')
    def test_weekend(self):
        k=[['12-28',8,9,9,8,1],['12-29',9,10,10,9,1],['12-30',10,12,12,10,1]]
        r=self.fixture(dict(zip(self.days,[False,True,True,True,True])),k)
        self.assertEqual((r['start'],r['gain']),('2026-12-28',50))
    def test_long_spell_and_adjustment(self):
        prev={'asof':self.days[-2],'rows':{self.code:{'entry':self.days[1],'start':self.days[2],'open':20,'lastBar':[22,24,25,21]}}}
        k=[['12-29',11,12,12.5,10.5,1],['12-30',12,13,13,12,1]]
        r=self.fixture({self.days[-2]:True,self.days[-1]:True},k,previous=prev)
        self.assertEqual((r['open'],r['gain']),(10,30))
    def test_initial_observation_pool(self):
        code=self.code
        day=self.days[-1]
        row={'code':code,'close':12,'k':[['12-25',8,9,9,8,1],['12-30',10,12,12,10,1]]}
        daily={'asof':day,'formalThrough':self.days[1],'rows':[row], 'history':{d:[code] for d in self.days[1:]},'pending':[]}
        v={'nav':[{'date':d} for d in self.days],'tiers':{'list':[row]}}
        early={'initialDate':self.days[0],'history':{self.days[0]:[code]}}
        result=build(daily,v,{},early=early)['rows'][code]
        self.assertEqual((result['entry'],result['start'],result['gain']),(self.days[0],self.days[1],50))
    def test_full_archive_keeps_first_entry_and_missing_rank(self):
        code=self.code
        day=self.days[-1]
        row={'code':code,'close':12,'k':[['12-30',10,12,12,10,1]]}
        old={'asof':self.days[-2],'rows':{}, 'rankHistory':{'dates':self.days[:-1],
          'ranks':{self.days[1]:[code],self.days[2]:[],self.days[3]:[]},
          'membersOnly':{self.days[0]:[code]},'pending':{self.days[2]:[]}}}
        daily={'asof':day,'formalThrough':self.days[1],'rows':[row],
          'history':{self.days[-2]:[],day:[code]},'pending':[]}
        v={'nav':[{'date':d} for d in self.days[-2:]],'tiers':{'list':[row]}}
        result=build(daily,v,{},previous=old)
        self.assertEqual(result['rankHistory']['dates'],self.days)
        self.assertEqual(result['rankHistory']['membersOnly'][self.days[0]],[code])
        self.assertEqual(result['rankHistory']['ranks'][self.days[1]],[code])
        self.assertEqual(result['rankHistory']['ranks'][self.days[2]],[])
        self.assertEqual(result['rows'][code]['entry'],day)
    def test_pending_does_not_confirm_exit(self):
        prev={'asof':self.days[-2],'rows':{},'pending':[self.code]}
        k=[['12-30',10,11,11,9,1]]
        self.assertEqual(self.fixture({self.days[-2]:False,self.days[-1]:True},k,previous=prev)['status'],'history')
if __name__=='__main__': unittest.main()

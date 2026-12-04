"""Build minute-level replay datasets (rig local time = UTC+2) from the real Volve F-12 logs."""
import csv, json, statistics
from datetime import datetime, timedelta
V='data/volve_v2/'
def load(f,a,b):
    B={}
    for r in csv.DictReader(open(V+f)):
        d=datetime.fromisoformat(r['INDEX'][:19])
        if a<=d<b: B.setdefault(d.replace(second=0),[]).append(r)
    return B
def med(rs,c,lo=None,hi=None):
    v=[float(r[c]) for r in rs if r.get(c)]
    if lo is not None: v=[x for x in v if lo<=x<=hi]
    return round(statistics.median(v),4) if v else None
def build(f,a,b,name):
    B=load(f,a,b); out=[]
    t=a
    while t<b:
        rs=B.get(t,[])
        out.append({'t':(t+timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M'),
          'hole':med(rs,'HOLE_DEPTH'),'bit':med(rs,'BIT_DEPTH'),
          'ecd':med(rs,'ECD',1.0,2.0),'gr':med(rs,'GR',10,300),
          'hl':med(rs,'HOOKLOAD'),'tq':med(rs,'TORQUE',-5,60),
          'spp':(lambda v:round(v/100,1) if v is not None else None)(med(rs,'SPP')),
          'flow':med(rs,'FLOW_IN'),'rpm':med(rs,'RPM'),'rop':med(rs,'ROP',0,200),'wob':med(rs,'WOB',0,100),'mw':med(rs,'MW_IN',1.0,2.0),
          'dh':sum(1 for r in rs if (r['GR'] and 10<=float(r['GR'])<=300) or (r['ECD'] and 1<=float(r['ECD'])<=2))})
        t+=timedelta(minutes=1)
    # forward-fill surface channels over 1-2 min holes
    for k in ['hole','bit','hl','spp','flow','rpm']:
        last=None;gap=0
        for o in out:
            if o[k] is None and last is not None and gap<3: o[k]=last;gap+=1
            elif o[k] is not None: last=o[k];gap=0
    json.dump(out,open(name,'w'),separators=(',',':'))
    print(name,len(out),sum(o['ecd'] is not None for o in out),sum(o['gr'] is not None for o in out))
    return out
S=build('HIRES__F-12__time__Real_Time_MWD_LWD_Mudlog_data_17_5in_sec_21.csv',datetime(2007,7,27,21,30),datetime(2007,7,28,7,0),'scene_S.json')
I=build('HIRES__F-12__time__Real_Time_MWD_LWD_Mudlog_data_12_25in_Ti_20.csv',datetime(2007,8,12,2,0),datetime(2007,8,12,6,30),'scene_I.json')
# Strive (v4): F-14 drilling 17½" ahead (real daily report: 01:30 "Reamed full stand due to increasing ECD 1,22 => 1,25 sg")
S14=build('F-14__time__17_1_2in_Section_Time_Log_46.csv',datetime(2008,5,11,18,30),datetime(2008,5,12,2,0),'scene_S14.json')

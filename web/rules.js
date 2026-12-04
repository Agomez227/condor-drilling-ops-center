// Cóndor Drilling Watch — detection rules. Mirrors backend/drilling_watch/rules.py 1:1
// (checked by backend/drilling_watch/tests/test_rules_parity.py).
const R = {ECD_LIMIT:1.40, ECD_WIN:10, ECD_SLOPE_WIN:20, ECD_SLOPE_MIN:0.002, ECD_CLEAR:0.005, COOLDOWN:60,
           SIG_FLOW_MIN:1000, SIG_LOST_MIN:5, SIG_BACK_MIN:2, FC_WIN:20, FC_HORIZON:20, FC_HOLD:3};
const median = a => { const s=[...a].sort((x,y)=>x-y), m=s.length>>1; return s.length%2 ? s[m] : (s[m-1]+s[m])/2; };
const r4 = x => Math.round(x*1e4)/1e4;
class EcdDetector {
  constructor(limit=R.ECD_LIMIT){ this.limit=limit; this.buf=[]; this.active=false; this.n=0; this.last=-1e9; }
  smooth(end){ const v=this.buf.slice(Math.max(0,end-R.ECD_WIN+1),end+1).filter(x=>x!==null&&x!==undefined); return v.length>=3?median(v):null; }
  step(t,ecd){
    this.buf.push(ecd===undefined?null:ecd); if(this.buf.length>R.ECD_WIN+R.ECD_SLOPE_WIN) this.buf=this.buf.slice(-(R.ECD_WIN+R.ECD_SLOPE_WIN));
    const i=this.n++, end=this.buf.length-1, s=this.smooth(end), p=i>=R.ECD_SLOPE_WIN?this.smooth(end-R.ECD_SLOPE_WIN):null;
    if(s===null) return null;
    if(!this.active && s>this.limit && p!==null && s-p>R.ECD_SLOPE_MIN && i-this.last>=R.COOLDOWN){ this.active=true; this.last=i; return {type:'ECD_RISING',t,ecd:r4(s),rise:r4(s-p)}; }
    if(this.active && s<this.limit-R.ECD_CLEAR){ this.active=false; return {type:'ECD_CLEARED',t,ecd:r4(s)}; }
    return null;
  }
}
class SignalDetector {
  constructor(){ this.lost=false; this.quiet=0; this.back=0; this.since=null; }
  step(t,present,flow){
    const pumping=(flow||0)>R.SIG_FLOW_MIN;
    if(!present && pumping){ if(this.quiet===0) this.since=t; this.quiet++; } else if(present) this.quiet=0;
    if(!this.lost && this.quiet>=R.SIG_LOST_MIN){ this.lost=true; this.back=0; return {type:'DOWNHOLE_SIGNAL_LOST',t,since:this.since}; }
    if(this.lost){ this.back=present?this.back+1:0; if(this.back>=R.SIG_BACK_MIN){ this.lost=false; return {type:'DOWNHOLE_SIGNAL_RESTORED',t}; } }
    return null;
  }
}
class ForecastDetector {
  constructor(limit=R.ECD_LIMIT){ this.limit=limit; this.buf=[]; this.raw=[]; this.run=0; this.armed=true; this.n=0; this.last=-1e9; }
  step(t,ecd){
    this.raw=this.raw.concat([ecd===undefined?null:ecd]).slice(-R.ECD_WIN);
    const v=this.raw.filter(x=>x!==null&&x!==undefined), s=v.length>=3?median(v):null;
    this.buf=this.buf.concat([s]).slice(-R.FC_WIN);
    const i=this.n++, pts=[]; this.buf.forEach((x,k)=>{ if(x!==null) pts.push([k,x]); });
    if(s===null||pts.length<8){ this.run=0; return null; }
    const mx=pts.reduce((a,p)=>a+p[0],0)/pts.length, my=pts.reduce((a,p)=>a+p[1],0)/pts.length;
    const sxx=pts.reduce((a,p)=>a+(p[0]-mx)**2,0), b=sxx?pts.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/sxx:0;
    if(s<this.limit-R.ECD_CLEAR) this.armed=true;
    const ok=s<this.limit&&b>0&&(this.limit-s)/b<=R.FC_HORIZON;
    this.run=ok?this.run+1:0;
    if(this.run>=R.FC_HOLD&&this.armed&&i-this.last>=R.COOLDOWN){ this.armed=false; this.last=i; return {type:'ECD_FORECAST',t,ecd:r4(s),eta:Math.round((this.limit-s)/b)}; }
    return null;
  }
}
function runScene(rows,limit=R.ECD_LIMIT){
  const f=new ForecastDetector(limit), e=new EcdDetector(limit), s=new SignalDetector(), out=[];
  for(const r of rows){ for(const ev of [f.step(r.t,r.ecd), e.step(r.t,r.ecd), s.step(r.t, r.ecd!=null||r.gr!=null, r.flow)]) if(ev) out.push(ev); }
  return out;
}
if(typeof module!=='undefined') module.exports={R,EcdDetector,ForecastDetector,SignalDetector,runScene};

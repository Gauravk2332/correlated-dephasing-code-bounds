"""Build the read-only demo dataset from the audited code and result tables."""
import csv,json,sys
from fractions import Fraction as F
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
import study as s
def rows(name):
    with (ROOT/'results'/name).open(newline='',encoding='utf-8') as f:return list(csv.DictReader(f))
def render(data):return 'window.ETH_DATA = '+json.dumps(data,separators=(',',':'))+';\n'
def coeff(cols,r,p):
    n=len(cols);syn=s.syndromes(cols,r);w,den=s.numerator_distribution(n,p)
    largest=[0]*(1<<r)
    for e,a in enumerate(syn):largest[a]=max(largest[a],w[e])
    U=F(sum(largest),den);g=F(sum(largest)-largest[syn[-1]]+w[-1],den) if syn[-1] else None
    return {'u':str(U),'g':None if g is None else str(g),'cols':cols}
def success(c,p,l):
    u=F(c['u']);g=F(c['g']) if c['g'] else None
    return max((1-l)*u+l*(1-p), (1-l)*g+l if g is not None else 0)
def build():
    family=[]
    for r in (2,3,4):
        n=(1<<r)-1
        for p in s.PS:
            h=coeff(s.hamming(r),r,p);m=coeff(s.hamming(r,n-1),r,p)
            family.append(dict(n=n,k=n-r,p=str(p),r=r,lam_star=str(s.switch(p,n)),h=h,m=m))
    for row in rows('hamming_grid.csv')+rows('boundary_checks.csv'):
        f=next(x for x in family if x['n']==int(row['n']) and x['p']==row['p'])
        l=F(row['lam']);p=F(row['p']);h=1-success(f['h'],p,l);m=1-success(f['m'],p,l)
        assert h==F(row['hamming_error']) and m==F(row['modified_error']) and min(h,m)==F(row['converse_error'])
    maps=[]
    keys=['n','k','p','matrices','iid_success','high_intercept','converse_iid','converse_high_intercept','breakpoint','switch_encoder','certified_iid','certified_high','certified_all']
    for row in rows('code_map.csv'):
        d={k:row[k] for k in keys}
        for k in ('n','k','matrices'):d[k]=int(d[k])
        for k in ('switch_encoder','certified_iid','certified_high','certified_all'):d[k]=d[k]=='True'
        maps.append(d)
    return {'family':family,'map':maps,'summary':json.loads((ROOT/'results/summary.json').read_text()),'version':'1.2'}
if __name__=='__main__':
    data=build()
    path=ROOT/'docs/data.js'
    path.write_text(render(data),encoding='utf-8',newline='\n')  # same bytes on Windows
    print('Verified 96 audited exact rows and exported',len(data['family']),'family cases and',len(data['map']),'map rows.')

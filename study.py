from __future__ import annotations
import argparse, csv, itertools, json, math
from fractions import Fraction as F
from pathlib import Path
from functools import lru_cache
ROOT=Path(__file__).resolve().parent
PROTOCOL=json.loads((ROOT/'protocol.json').read_text())
PS=tuple(map(F,PROTOCOL['baseline']['p']))
LAMBDAS=tuple(map(F,PROTOCOL['hamming_family']['lambda']))

def rank(cols,r):
    basis=[0]*r
    for v in cols:
        if not isinstance(v,int) or not 0<=v<(1<<r): raise ValueError('column out of range')
        while v:
            i=v.bit_length()-1
            if basis[i]: v^=basis[i]
            else: basis[i]=v; break
    return sum(bool(v) for v in basis)

def systematic(r,A):
    return tuple(1<<j for j in range(r))+tuple(A)

def hamming(r,zero=None):
    if r<2: raise ValueError('r>=2 required')
    cols=list(range(1,1<<r))
    if zero is not None: cols[zero]=0
    if rank(cols,r)!=r: raise ValueError('rank deficient')
    return tuple(cols)

def syndromes(cols,r):
    if rank(cols,r)!=r: raise ValueError('rank deficient')
    out=[0]
    for c in cols: out+= [s^c for s in out]
    return out

def numerator_distribution(n,p,lam=F(0),common=None):
    p,lam=F(p),F(lam)
    if not 0<=p<=1 or not 0<=lam<=1: raise ValueError('probabilities')
    common=p if common is None else F(common)
    if not 0<=common<=1: raise ValueError('common')
    a,b=p.numerator,p.denominator; l,d=lam.numerator,lam.denominator
    q,v=common.numerator,common.denominator
    base=[a**w*(b-a)**(n-w) for w in range(n+1)]
    weights=[(d-l)*v*base[e.bit_count()] for e in range(1<<n)]
    weights[0]+=l*(v-q)*b**n;weights[-1]+=l*q*b**n
    den=d*v*b**n
    assert sum(weights)==den
    return weights,den

def markov_distribution(n,p,mu):
    p,mu=F(p),F(mu)
    vals=[]
    for e in range(1<<n):
        b=e&1; prob=p if b else 1-p
        for j in range(1,n):
            c=(e>>j)&1; prob*= (1-mu)*(p if c else 1-p)+mu*int(c==b);b=c
        vals.append(prob)
    assert sum(vals)==1
    den=math.lcm(*(v.denominator for v in vals))
    return [int(v*den) for v in vals],den

def converse(weights,n,k):
    if not 0<=k<=n or len(weights)!=1<<n:raise ValueError('dimension')
    return sum(sorted(weights,reverse=True)[:1<<(n-k)])

def ml_fidelity(cols,r,weights):
    syn=syndromes(cols,r)
    if len(syn)!=len(weights):raise ValueError('length')
    best=[0]*(1<<r)
    for e,s in enumerate(syn):
        if weights[e]>best[s]:best[s]=weights[e]
    return sum(best)

def leaders(A,r):
    d=tuple(i.bit_count() for i in range(1<<r))
    for c in A:
        d=tuple(min(d[s],d[s^c]+1) for s in range(1<<r))
    return d

def direct_leaders(cols,r):
    d=[len(cols)+1]*(1<<r)
    for e,s in enumerate(syndromes(cols,r)): d[s]=min(d[s],e.bit_count())
    return tuple(d)

def counts(d,n):
    return tuple(d.count(w) for w in range(n+1))

def switch(p,n):
    p=F(p)
    if not 0<=p<=F(1,2):raise ValueError('analytic switch requires p<=1/2')
    d=(1-p)**(n-1)-p**(n-1)
    return d/(1+d)

def greedy_hist(n,k):
    left=1<<(n-k); h=[]
    for w in range(n+1):
        c=min(left,math.comb(n,w));h.append(c);left-=c
    return tuple(h)

@lru_cache(None)
def records(n,k):
    r=n-k; out=[]
    for A in itertools.combinations_with_replacement(range(1<<r),k):
        d=leaders(A,r); full=0
        for c in systematic(r,A): full^=c
        out.append((A,counts(d,n),d[full] if full else None))
    assert len(out)==math.comb((1<<r)+k-1,k)
    return tuple(out)

def envelope(n,k,p):
    # integer numerator over b**n; each code is max of its two affine branches.
    a,b=p.numerator,p.denominator; den=b**n
    B=[a**w*(b-a)**(n-w) for w in range(n+1)]
    rec=records(n,k); scored=[]
    for A,h,w in rec:
        v=sum(x*y for x,y in zip(B,h))
        g=v-B[w]+B[n] if w is not None else None
        scored.append((A,h,v,g,w))
    hi=max(x[2] for x in scored)
    gj=max(x[3] for x in scored if x[3] is not None)
    t0=next(x for x in scored if x[2]==hi); t1=next(x for x in scored if x[3]==gj)
    common=any(x[2]==hi and x[3]==gj for x in scored)
    c0=sum(x*y for x,y in zip(B,greedy_hist(n,k))); cutoff=max(i for i,x in enumerate(greedy_hist(n,k)) if x)
    c1=c0-B[cutoff]+B[n]
    assert hi<=c0 and gj<=c1
    delta=F(hi-gj,den)
    assert delta>=0
    return {'n':n,'k':k,'p':p,'matrices':len(rec),'iid_success':F(hi,den),'high_intercept':F(gj,den),
            'converse_iid':F(c0,den),'converse_high_intercept':F(c1,den),'breakpoint':delta/(p+delta),'switch_encoder':not common,
            'certified_iid':hi==c0,'certified_high':gj==c1,'certified_all':hi==c0 and gj==c1,
            'iid_A':t0[0],'high_A':t1[0],'iid_hist':t0[1],'greedy_hist':greedy_hist(n,k)}

def eval_envelope(row,lam,upper=False):
    p=row['p']; u=row['converse_iid' if upper else 'iid_success']; v=row['converse_high_intercept' if upper else 'high_intercept']
    return max((1-lam)*u+lam*(1-p),(1-lam)*v+lam)

def hamming_case(r,p,lam):
    n=(1<<r)-1;k=n-r
    w,den=numerator_distribution(n,p,lam)
    ub=converse(w,n,k)
    h=ml_fidelity(hamming(r),r,w)
    ad=ml_fidelity(hamming(r,n-1),r,w)
    return F(den-h,den),F(den-ad,den),F(den-ub,den)

def csv_rows(path,rows):
    with open(path,'w',newline='',encoding='utf-8') as f:
        out=csv.DictWriter(f,fieldnames=list(rows[0]));out.writeheader()
        for row in rows:out.writerow({k:str(v) if isinstance(v,(F,tuple)) else v for k,v in row.items()})

def run(out=None):
    out=Path(out) if out is not None else ROOT/'results';out.mkdir(exist_ok=True)
    maps=[envelope(n,k,p) for n in range(2,9) for k in range(1,n) for p in PS]
    csv_rows(out/'code_map.csv',maps)
    concise = [dict(n=x['n'],k=x['k'],iid_converse_error=1-x['converse_iid'],
                    iid_best_linear_error=1-x['iid_success'],iid_gap=x['converse_iid']-x['iid_success'],
                    linear_breakpoint=x['breakpoint'],code_change_required=x['switch_encoder'],
                    certified_every_lambda=x['certified_all']) for x in maps if x['p']==F(1,10)]
    csv_rows(out/'map_p010.csv',concise)
    grids=[]
    for r in (2,3,4):
        n=(1<<r)-1
        for p in PS:
            for lam in LAMBDAS:
                h,a,b=hamming_case(r,p,lam);grids.append(dict(n=n,k=n-r,p=p,lam=lam,threshold=switch(p,n),hamming_error=h,modified_error=a,converse_error=b,ham_cert=h==b,modified_cert=a==b))
    csv_rows(out/'hamming_grid.csv',grids)
    boundaries=[]
    for r in (2,3,4):
        n=(1<<r)-1
        for p in PS:
            t=switch(p,n)
            for label,lam in [('below',t-F(1,10**9)),('at',t),('above',t+F(1,10**9))]:
                h,a,b=hamming_case(r,p,lam);boundaries.append(dict(n=n,p=p,side=label,lam=lam,hamming_error=h,modified_error=a,converse_error=b,ham_cert=h==b,modified_cert=a==b))
    csv_rows(out/'boundary_checks.csv',boundaries)
    curves=[]
    for lam in sorted(set([F(i,200) for i in range(201)]+[switch(F(1,10),7)])):
        h,a,b=hamming_case(3,F(1,10),lam);curves.append(dict(lam=lam,hamming_error=h,modified_error=a,converse_error=b))
    csv_rows(out/'switch_curve.csv',curves)
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    matplotlib.rcdefaults()  # ignore any local matplotlibrc, so fonts match on every machine
    xs=[float(x['lam']) for x in curves]
    fig,ax=plt.subplots(figsize=(8,4.6),layout='constrained')
    ax.plot(xs,[100*float(x['hamming_error']) for x in curves],label='Ordinary phase-only Hamming',lw=2.2,color='#2855a6')
    ax.plot(xs,[100*float(x['modified_error']) for x in curves],label='One zero parity-check column',lw=2.2,color='#cf7133')
    ax.plot(xs,[100*float(x['converse_error']) for x in curves],label='Optimal error (converse attained)',ls='--',lw=2,color='#202733')
    t=float(switch(F(1,10),7));ax.axvline(t,ls=':',color='gray');ax.text(t+.02,18,'Crossover = 0.3470',fontsize=10)
    ax.set(xlabel='Common-shock mixture / pairwise correlation λ',ylabel='Whole-block entanglement infidelity (%)',title='[7,4] phase codes: same 10% marginal flip rate, different optimal code')
    ax.grid(alpha=.2);ax.legend(fontsize=9);fig.savefig(out/'switch_curve.png',dpi=180);plt.close(fig)
    data={'matrices_per_grid':sum(len(records(n,k)) for n in range(2,9) for k in range(1,n)),'baseline_pairs':28,'grid_cases':len(grids),'boundary_cases':len(boundaries),'by_p':{}}
    for p in PS:
        rows=[x for x in maps if x['p']==p]
        data['by_p'][str(p)]={'iid_certified':sum(x['certified_iid'] for x in rows),'all_lambda_certified':sum(x['certified_all'] for x in rows),'encoder_changes':[(x['n'],x['k']) for x in rows if x['switch_encoder']],'certified_encoder_changes':[(x['n'],x['k']) for x in rows if x['switch_encoder'] and x['certified_all']]}
    (out/'summary.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf-8',newline='\n');print(json.dumps(data,indent=2))

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--run',action='store_true');args=parser.parse_args()
    if args.run:run()
    else:parser.print_help()

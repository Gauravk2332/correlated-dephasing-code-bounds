import contextlib, importlib.util, io, itertools, math, tempfile, unittest
from pathlib import Path
from fractions import Fraction as F
import numpy as np
from scipy.optimize import linprog
from study import *

class Core(unittest.TestCase):
    def test_known_errors(self):
        for n,err in [(3,'0.028'),(5,'0.00856'),(7,'0.002728')]:
            r=n-1;cols=systematic(r,[(1<<r)-1]);w,d=numerator_distribution(n,F(1,10))
            self.assertEqual(1-F(ml_fidelity(cols,r,w),d),F(err))
        self.assertEqual(hamming_case(3,F(1,10),F(0))[0],F('0.1496944'))
    def test_perfect_codes(self):
        for p in PS:
            for n in (3,5,7):
                r=n-1;w,d=numerator_distribution(n,p)
                self.assertEqual(ml_fidelity(systematic(r,[(1<<r)-1]),r,w),converse(w,n,1))
            for r in (3,4):
                n=(1<<r)-1;w,d=numerator_distribution(n,p)
                self.assertEqual(ml_fidelity(hamming(r),r,w),converse(w,n,n-r))
    def test_iid_enumeration_all(self):
        checks=0
        for n in range(2,7):
            for k in range(1,n):
                r=n-k
                for A,h,w in records(n,k):
                    self.assertEqual(leaders(A,r),direct_leaders(systematic(r,A),r));checks+=1
        self.assertGreater(checks,100)
        for p in PS:
            rows=[envelope(n,k,p) for n in range(2,9) for k in range(1,n)]
            self.assertEqual(sum(x['certified_iid'] for x in rows),26)
            self.assertEqual([(x['n'],x['k']) for x in rows if not x['certified_iid']],[(7,2),(8,3)])
            for n in (3,4,5,6,8):self.assertTrue(envelope(n,2,p)['certified_iid'])
            self.assertFalse(envelope(7,2,p)['certified_iid'])
            self.assertEqual(envelope(7,2,F(1,10))['converse_iid']-envelope(7,2,F(1,10))['iid_success'],F('0.0157464'))
            self.assertEqual(envelope(8,3,F(1,10))['converse_iid']-envelope(8,3,F(1,10))['iid_success'],F('0.01417176'))
    def test_map_and_counts(self):
        self.assertEqual(sum(len(records(n,k)) for n in range(2,9) for k in range(1,n)),15190)
        targets=[(3,1),(5,1),(6,1),(6,2),(7,1),(7,4),(8,1)]
        for p in PS:
            rows=[envelope(n,k,p) for n in range(2,9) for k in range(1,n)]
            self.assertEqual(sum(x['certified_all'] for x in rows),18)
            self.assertEqual([(x['n'],x['k']) for x in rows if x['switch_encoder']],targets)
            self.assertEqual([(x['n'],x['k']) for x in rows if x['switch_encoder'] and x['certified_all']],[(3,1),(7,4)])
            for x in rows:
                for lam in tuple(map(F,PROTOCOL['map']['lambda_check'])):
                    self.assertLessEqual(eval_envelope(x,lam),eval_envelope(x,lam,True))
    def test_systematic_form_loses_no_code(self):
        # Enumerate every r-dimensional row space of H by reduced row echelon form, with no column
        # permutation or [I|A] assumption, and compare the best two lines with the systematic search.
        spaces=0
        for n in range(2,7):
            for k in range(1,n):
                r=n-k;seen=set()
                for pivots in itertools.combinations(range(n),r):
                    free=[(i,j) for i in range(r) for j in range(pivots[i]+1,n) if j not in pivots]
                    for bits in itertools.product((0,1),repeat=len(free)):
                        cols=[0]*n
                        for i,j in enumerate(pivots):cols[j]=1<<i
                        for (i,j),b in zip(free,bits):cols[j]|=b<<i
                        d=direct_leaders(cols,r);shared=syndromes(cols,r)[-1]
                        seen.add((counts(d,n),d[shared] if shared else None));spaces+=1
                self.assertEqual(seen,{(h,w) for _,h,w in records(n,k)},(n,k))
        self.assertEqual(spaces,3+14+65+372+2823)
    def test_breakpoint_against_direct_search(self):
        # Exhaustively recompute syndrome maxima for all systems and all six lambda values.
        for n in range(2,7):
            for k in range(1,n):
                r=n-k
                for p in PS:
                    row=envelope(n,k,p)
                    for lam in tuple(map(F,PROTOCOL['map']['lambda_check'])):
                        w,d=numerator_distribution(n,p,lam)
                        v=max(ml_fidelity(systematic(r,A),r,w) for A,_,_ in records(n,k))
                        self.assertEqual(F(v,d),eval_envelope(row,lam))
                        self.assertEqual(F(converse(w,n,k),d),eval_envelope(row,lam,True))
    def test_lp(self):
        for n,k,lam in [(4,2,F(0)),(5,2,F(0)),(6,3,F(0))]+[(n,k,l) for n,k in [(3,1),(4,2),(5,2)] for l in [F(1,4),F(3,4)]]:
            w,d=numerator_distribution(n,F(1,10),lam);v=np.array(w,dtype=float)/d
            res=linprog(-v,A_ub=np.ones((1,len(v))),b_ub=[1<<(n-k)],bounds=(0,1),method='highs')
            self.assertTrue(res.success);self.assertAlmostEqual(-res.fun,converse(w,n,k)/d,places=12)
    def test_negative_controls(self):
        with self.assertRaises(ValueError):syndromes((3,3,0),2)
        n,k=7,3;r=n-k;w,d=numerator_distribution(n,F(1,10))
        # Simplex [7,3,4] generator columns enumerate the nonzero 3-bit vectors.
        simplex=[sum(((c>>i)&1)<<j for j,c in enumerate(range(1,8))) for i in range(3)]
        dual=[x for x in range(128) if all((x&g).bit_count()%2==0 for g in simplex)]
        hrows=[];span={0}
        for x in dual:
            if x not in span:hrows.append(x);span|={y^x for y in list(span)}
        cols=tuple(sum(((row>>j)&1)<<i for i,row in enumerate(hrows)) for j in range(n))
        self.assertEqual(1-F(ml_fidelity(cols,r,w),d),F('0.107704'))
        self.assertEqual(1-F(ml_fidelity(systematic(r,[3,5,10]),r,w),d),F('0.1024552'))
        self.assertGreater(ml_fidelity(systematic(r,[3,5,10]),r,w),sum(sorted(w)[:1<<r]))
        hp=F(1,100);cols=hamming(3);rowmasks=[sum(((c>>i)&1)<<j for j,c in enumerate(cols)) for i in range(3)]
        span={0}
        for x in rowmasks:span|={y^x for y in list(span)}
        fx=sum(hp**a.bit_count()*(1-hp)**(7-a.bit_count()) for a in span)
        fz=1-hamming_case(3,F(1,10),F(0))[0]
        self.assertAlmostEqual(float(fz*fx),.7925,places=4)
    def test_iid_endpoints(self):
        for n in range(2,9):
            for k in range(1,n):
                for p,want in [(F(0),F(1)),(F(1,2),F(1,1<<k))]:
                    w,d=numerator_distribution(n,p)
                    for A,_,_ in records(n,k)[:1]:
                        self.assertEqual(F(ml_fidelity(systematic(n-k,A),n-k,w),d),want)

class Correlations(unittest.TestCase):
    def test_noise_moments(self):
        for r in (2,3,4):
            n=(1<<r)-1
            for p in PS:
                for lam in LAMBDAS:
                    w,d=numerator_distribution(n,p,lam)
                    self.assertEqual(sum(w),d)
                    marg=[F(sum(v for e,v in enumerate(w) if e>>i&1),d) for i in range(n)]
                    self.assertEqual(marg,[p]*n)
                    # Distribution exchangeable by Hamming weight; check pairwise moments for all positions.
                    for i,j in itertools.combinations(range(n),2):
                        joint=F(sum(v for e,v in enumerate(w) if e>>i&1 and e>>j&1),d)
                        self.assertEqual(joint-p*p,lam*p*(1-p))
    def test_grid(self):
        for r,p,lam in itertools.product((2,3,4),PS,LAMBDAS):
            n=(1<<r)-1;h,a,b=hamming_case(r,p,lam);t=switch(p,n)
            self.assertEqual(h==b,lam<=t);self.assertEqual(a==b,lam>=t)
    def test_exact_boundary(self):
        for r,p in itertools.product((2,3,4),PS):
            n=(1<<r)-1;t=switch(p,n)
            for delta,expected in [(-F(1,10**9),(True,False)),(F(0),(True,True)),(F(1,10**9),(False,True))]:
                h,a,b=hamming_case(r,p,t+delta);self.assertEqual((h==b,a==b),expected)
    def test_zero_columns(self):
        n=7;r=3
        for lam in LAMBDAS:
            w,d=numerator_distribution(n,F(1,10),lam)
            self.assertEqual(len({ml_fidelity(hamming(r,j),r,w) for j in range(n)}),1)
        # All nonzero column multisets satisfying full rank, canonical column labels not row-basis unique.
        w1,d1=numerator_distribution(n,F(1,10),F(1,4));w2,d2=numerator_distribution(n,F(1,10),F(1,2))
        b1,b2=converse(w1,n,4),converse(w2,n,4)
        low=[];high=[]
        for cols in itertools.combinations_with_replacement(range(8),7):
            if rank(cols,r)!=r:continue
            if ml_fidelity(cols,r,w1)==b1:low.append(cols)
            if ml_fidelity(cols,r,w2)==b2:high.append(cols)
        self.assertEqual((len(low),len(high)),(1,7));self.assertFalse(set(low)&set(high))
    def test_correlation_endpoints(self):
        for r in (2,3,4):
            for lam in LAMBDAS:
                self.assertEqual(hamming_case(r,F(0),lam),(F(0),F(0),F(0)))
                h,a,b=hamming_case(r,F(1,2),lam);self.assertEqual(a,b)
            self.assertEqual(switch(F(1,2),(1<<r)-1),0)
            for p in PS:self.assertEqual(hamming_case(r,p,F(1)),(p,F(0),F(0)))
    def test_model_mismatch(self):
        p=F(3,5)
        h,a,b=hamming_case(3,p,F(0))
        self.assertEqual((h,a),(F('0.8413696'),F('0.8475904')))
        with self.assertRaises(ValueError):switch(p,7)
        p=F(1,10);c=1-(1-p)**7
        diff=p*(1-p)**6-p**7;t=diff/(c+diff)
        self.assertAlmostEqual(float(t),.0924489,places=7)
        for l,expected in [(t-F(1,10**9),(True,False)),(t,(True,True)),(t+F(1,10**9),(False,True))]:
            w,d=numerator_distribution(7,p,l,common=c);b=converse(w,7,4)
            self.assertEqual((ml_fidelity(hamming(3),3,w)==b,ml_fidelity(hamming(3,6),3,w)==b),expected)
        for m,expected in [(F(4,9),True),(F(4,9)+F(1,1000),False),(F(1,2),False)]:
            w,d=markov_distribution(7,p,m);b=converse(w,7,4)
            self.assertEqual(ml_fidelity(hamming(3),3,w)==b,expected)
            if m==F(1,2):self.assertNotEqual(ml_fidelity(hamming(3,6),3,w),b)

def explicit_bell_fidelity(cols,r,w,den):
    # Work in the physical X basis: each Pauli Z acts as a permutation;
    # the logical reference is explicit, and syndrome projection and correction act on amplitudes.
    n=len(cols);N=1<<n
    syn=[]
    for x in range(N):
        bits=[(x>>j)&1 for j in range(n)]
        s=0
        for i in range(r):s|=(sum(bits[j]*((cols[j]>>i)&1) for j in range(n))%2)<<i
        syn.append(s)
    code=[x for x in range(N) if syn[x]==0];M=len(code);target=np.zeros((M,N),complex)
    target[np.arange(M),code]=1/np.sqrt(M)
    leaders={s:max((e for e in range(N) if syn[e]==s),key=lambda e:w[e]) for s in range(1<<r)}
    ans=0.
    for e in range(N):
        if not w[e]:continue
        changed=target[:,np.arange(N)^e]
        s=syn[e];projected=changed*np.array([i==s for i in syn])
        corrected=projected[:,np.arange(N)^leaders[s]]
        ans+=float(F(w[e],den))*abs(np.vdot(target,corrected))**2
    return ans

class SavedResults(unittest.TestCase):
    def test_saved_files_match_a_fresh_run(self):
        # The published tables must be exactly what the code produces. The plot is drawn but not compared:
        # its bytes can depend on the platform.
        names=('code_map.csv','map_p010.csv','hamming_grid.csv','boundary_checks.csv','switch_curve.csv','summary.json')
        with tempfile.TemporaryDirectory() as tmp:
            with contextlib.redirect_stdout(io.StringIO()):run(tmp)
            for name in names:
                self.assertEqual((Path(tmp)/name).read_bytes(),(ROOT/'results'/name).read_bytes(),name)

    def test_demo_data_matches_the_tables(self):
        spec=importlib.util.spec_from_file_location('build_data',ROOT/'docs'/'build_data.py')
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
        self.assertEqual(module.render(module.build()).encode(),(ROOT/'docs'/'data.js').read_bytes())

class QuantumCheck(unittest.TestCase):
    def test_bell_state(self):
        for r in (2,3):
            n=(1<<r)-1
            for lam in (F(0),F(1,4),F(1,2),F(3,4)):
                w,d=numerator_distribution(n,F(1,10),lam)
                for cols in (hamming(r),hamming(r,n-1)):
                    self.assertAlmostEqual(explicit_bell_fidelity(cols,r,w,d),ml_fidelity(cols,r,w)/d,places=12)
        cols=systematic(4,[15]);w,d=numerator_distribution(5,F(1,10))
        self.assertAlmostEqual(explicit_bell_fidelity(cols,4,w,d),.99144,places=12)
if __name__=='__main__':unittest.main()

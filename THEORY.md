# A worked finite-resource example of correlation-dependent optimality

## Noise and resource model

Let e in {0,1}^n label a stochastic Pauli Z pattern. With probability 1-lambda its bits are independent Bernoulli(p). With probability lambda they are all the same Bernoulli(p) variable. Thus
```
P(e) = (1-lambda) p^wt(e) (1-p)^(n-wt(e))
       + lambda [(1-p) 1(e=0) + p 1(e=all-ones)].
```
Every marginal is p and pairwise covariance is lambda*p*(1-p); for 0<p<1, the correlation coefficient is lambda. This represents stochastic shared flips, NOT arbitrary correlated phase rotations, physical device noise, or independent X/Y errors.

One use of the block; a fixed k-logical-qubit message, entanglement fidelity (squared overlap), perfect encoding/syndrome measurement/recovery, and no preshared entanglement. Classical post-processing without shared entanglement is compatible with the converse. The code and recovery can depend on the distribution. No claim about worst-logical-qubit performance.

## Converse: top-probability bound

Fix any protocol, and write f(e) in [0,1] for its entanglement fidelity when the channel is the particular phase pattern e. By linearity F_e(P)=sum_e P(e) f(e). With every phase pattern equally likely the channel is completely dephasing in the computational basis and entanglement-breaking. Its output, between the reference at the sender and decoded system at the receiver, remains separable even with classical communication. The overlap with a maximally entangled state of Schmidt rank M=2^k is at most 1/M. Hence sum_e f(e) <= 2^(n-k). The maximum weighted sum with f(e) in [0,1] and this budget selects the largest 2^(n-k) probabilities. This proves an upper bound on fidelity for any such quantum code. It is also the elementary form of the hypothesis-testing comparison with the uniform phase distribution. It is NOT an entanglement-assisted converse.

Let H be a full-row-rank r=n-k binary matrix; its rows define X-type stabilizers. For Z errors, syndrome s=He mod 2. Different Z errors in one syndrome differ by nontrivial logical Z (there is no Z stabilizer); with an encoded Bell state the resulting logical Bell labels are orthogonal. Choosing the most probable phase error for each syndrome achieves sum_s max_{e:He=s} P(e). This is optimal for that code: in each syndrome, the conditional phase-Bell mixture rho is bounded above by q_max sum_i |ii><ii| because the Bell basis resolves that diagonal subspace. Under any receiver recovery, the overlap of sum_i |ii><ii| with the final Bell target is <=1. Sum the syndrome-weighted q_max terms. Achieving the top-probability bound proves optimality beyond the linear-code family in this resource regime; a nonzero gap leaves the unrestricted optimum unresolved.

## Hamming-family switching rule

For r>=2, n=2^r-1 and k=n-r, take H with each nonzero r-bit column once. The no-error and n single flips have different syndromes; the all-ones error has syndrome zero (the XOR of the nonzero columns vanishes). Modify H by replacing any one column h by zero. The remaining singletons cover every nonzero syndrome except h. Their XOR is h, so the shared all-ones error has the missing syndrome. No error, the shared flip and n-1 single flips can therefore be corrected exactly by this code.

For 0<p<1/2, no-error is most probable, and among all other patterns except the shared flip, singletons are most probable. The shared flip enters the top 2^r list exactly when
```
(1-lambda) p^n + lambda*p >= (1-lambda) p*(1-p)^(n-1).
D = (1-p)^(n-1) - p^(n-1)
lambda_star = D/(1+D).
```
Before this threshold, the ordinary code reaches the converse; afterwards, the modified code reaches it. Both attain it exactly at the threshold. Strictly below the threshold the code that attains the converse must correct every single flip. For a linear phase code this requires distinct nonzero columns and forces Hamming columns. The shared error then has syndrome zero and cannot be distinguished from no error, so it cannot remain optimal strictly above the threshold, even with a different decoder. For an arbitrary fixed encoder AND decoder the strict top-probability sets also change, so one fixed protocol cannot be optimal on both sides; this does not rule out a nonlinear encoder with two different recoveries.

The modification is not a general-purpose high-distance code. It is one bare qubit together with a shortened Hamming construction. It has Z-distance one, while the original has Z-distance three; both have no general X protection. The model's globally optimal *whole-block* criterion may favor bare qubits when common shocks dominate. At lambda=1 many larger-rate encodings correct both supported errors, so do not claim optimal rate over variable k.

## Exact finite map for n<=8

Every full-rank r x n binary H can be row-reduced and coordinate-permuted to [I|A]. The noise model is permutation invariant, so it suffices to enumerate the multiset of k columns of A. This is not a count of inequivalent codes: some matrices still represent equivalent codes. The number enumerated is binomial(2^r+k-1,k).

Starting from the syndrome's Hamming weight for [I], for each new column c the minimum-weight coset leader updates as min(d[s],d[s XOR c]+1) using the previous array. With B(w)=p^w(1-p)^(n-w), the maximum-iid recovery mass is U=sum_s B(d[s]). If the shared error belongs to a nonzero syndrome with leader weight w1, there is a second candidate line V=U-B(w1)+B(n). The fidelity for that H is the max of (1-lambda)U+lambda*(1-p) and (1-lambda)V+lambda. If its shared syndrome is zero, the second line is omitted since no-error is at least as likely as shared. Over all H take the maximum U and maximum V separately, so at most one crossover suffices. If no H maximizes both, the best encoder must change. For the converse do the same with the iid greedy top-pattern list and replacing one lowest-probability accepted pattern with the all-ones error. Exact arithmetic prevents mistaking differences of rounded decimals for certificates.

In code_map.csv, breakpoint is the point where the best linear value moves from one line to the other. It is a change of code only where switch_encoder is True; elsewhere one code is best throughout and only its recovery changes.

## Source context

- Tomamichel, Berta & Renes, Quantum Coding with Finite Resources (2016), sections IV.1 and V.2, https://arxiv.org/abs/1504.04617 (finite-blocklength hypothesis-testing converse and phase-code reduction).
- Vázquez-Vilar, Guillén i Fàbregas & Verdú, The Error Probability of Generalized Perfect Codes via the Meta-Converse, https://arxiv.org/abs/1805.10025 (general known saturation principle).
- Hamada, A sufficient condition for a code to achieve the minimum decoding error probability - generalization of perfect and quasi-perfect codes, IEICE Trans. Fundamentals E83-A(10), 1870-1877 (2000). Per later papers that cite it, this is the classical form of the certificate used here: a code whose corrected errors are the most likely ones is optimal. We have not read the original.
- Cafaro & Mancini, https://arxiv.org/abs/1006.2051 and https://arxiv.org/abs/0906.3787 (related correlated-error models, repetition and decoherence-free coding). Model II of 1006.2051 is almost the same mixture, with different weights for the shared flip, and that paper already reports correlation thresholds at which the better of its chosen codes changes. It does not prove optimality over all codes.
- Al-Lawati & Alajaji, https://mast.queensu.ca/~communications/Papers/cwit07-MDD-MC.pdf (Markov noise decoding, distinct model). It gives a memory limit (1-2p)/(2(1-p)) for decoding perfect and quasi-perfect codes; at p=0.1 this is 4/9, the value used in our Markov negative control.
- Zen et al., https://arxiv.org/abs/2612.16200 (recent code adaptation to heterogeneous and correlated noise).
- Ostrev, https://arxiv.org/abs/2408.15202 (finite-blocklength stabilizer bounds).
- Dong & Yang, https://arxiv.org/abs/2006.07603 (size-four BSC code optimization).

This is a worked example and exact computational comparison based on known theory. No claim of a new general converse, a new Hamming code family, hardware validation, or priority in the literature. The closely related Model II is already published; no first/novel claim is warranted.

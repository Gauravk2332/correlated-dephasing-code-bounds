# Start here: why the result matters

Imagine seven physical qubits used to protect four logical qubits from phase-only noise. Their three parity checks can distinguish eight syndromes. With independent errors, those eight slots are best used for no error and one error at each of seven qubits.

Now imagine that occasionally all seven qubits suffer the same phase flip. We keep the per-qubit error rate at 10%. The usual Hamming code assigns the all-qubit error the same syndrome as no error; the recovery cannot tell the difference. As correlation grows, giving up one of the seven equally likely single-qubit slots becomes worthwhile. Replacing one parity-check column with zero frees a syndrome to identify the shared flip. This also leaves that qubit individually unprotected, which is an important tradeoff.

At the threshold (approximately 0.347 at 10% marginal noise for seven qubits) the shared flip becomes more probable than any singleton. Below the threshold the independent-noise code is optimal; above it the modified code is optimal for whole-block fidelity. The proof is not a performance comparison alone: any code can allocate at most eight perfectly corrected phase patterns in this fidelity-budget sense, so the two constructions reach an upper bound.

At lambda = 0.75 (a 75% chance that the block is in the shared-flip mode, where the flip itself still happens with probability 10%), standard infidelity is 11.24236% and modified infidelity 5.07096%, a 54.894% relative reduction. At zero correlation the modification is worse. That negative control is essential.
The study is a mathematical exercise involving a specific stochastic noise distribution, not a realistic prediction for a quantum processor.

## Try it

```sh
python -m unittest -v test_study
python study.py --run
```

Look at results/switch_curve.png. The dashed line is the lowest error any code can reach at this block size; it follows the Hamming code up to the crossover and the modified code after it. The small bend in the modified curve near lambda = 0.056 is not the crossover: it is where the modified code's own recovery starts to assign its spare syndrome to the shared flip instead of a two-qubit error. Then inspect results/hamming_grid.csv and results/boundary_checks.csv. Fractions encode exact values. The code_map table contains 112 rows (28 size/rate pairs x four marginal probabilities). Its best_code envelope gives full curves from two affine branches in lambda. The code classes are limited to binary linear phase codes except where an attained converse certifies more.

For personal review, derive the top-probability converse and the threshold; explain why the all-ones pattern has zero syndrome in the original code; run tests and explain the limitations without notes. Record what you yourself verified rather than treating the automated test log as your own work.

# When does correlated dephasing change the optimal phase-error code?

**[Interactive demo](https://gauravk2332.github.io/correlated-dephasing-code-bounds/)** · [Proof](THEORY.md) · [Walkthrough for newcomers](WALKTHROUGH.md) · [Audit record](AUDIT.md)

Quantum error-correcting codes are often compared assuming that qubits fail independently. This small study asks what happens when each qubit's error rate stays the same but the errors become correlated. In one exactly solvable model the best code changes at an exact correlation, and each code is proved optimal on its own side of that point.

It is a portfolio exercise built from known theory, motivated by the QuBriC DC1.2 project at ETH Zurich. It claims no new bound, no new code and nothing about hardware.

![Block error against correlation for the two [7,4] codes and the lower bound](results/switch_curve.png)

## The question
Each block of n qubits suffers phase flips. With probability 1-λ the qubits flip independently, each with probability p. With probability λ they all flip together with probability p, or none do. Every qubit's flip rate is p for every λ, and λ is the correlation between any two flips.

Two codes that protect k logical qubits are compared:
- the **Hamming code**, used against phase flips only, which corrects every single flip;
- a **modified code**, in which one parity-check column is set to zero. It leaves one qubit unprotected but can recognise the flip of all qubits together.

Performance is the entanglement infidelity of the whole block, called block error below.

## Results
For 4 logical qubits in 7 physical qubits at p = 0.1:

| Correlation λ | Hamming code | Modified code | Lowest possible |
|---|---|---|---|
| 0 | **14.97%** | 19.69% | 14.97% |
| 6643/19143 ≈ 0.347 | **13.24%** | **13.24%** | 13.24% |
| 0.75 | 11.24% | **5.07%** | 5.07% |

| Claim | Status |
|---|---|
| No quantum code without preshared entanglement beats the "lowest possible" value | Proved for every phase-flip distribution (a known bound; short proof in [THEORY.md](THEORY.md)) |
| For n = 2^r-1, k = n-r, r ≥ 2 and 0 < p < 1/2 the optimal code changes at λ* = D/(1+D), D = (1-p)^(n-1) - p^(n-1) | Proved for this noise model; also checked exactly in 60 grid cases and 36 cases at and beside λ*, for n = 3, 7, 15 |
| For all 28 sizes with n ≤ 8, the best linear phase code meets the bound at λ = 0 for 26 sizes and at every λ for 18 | Exact computation at p = 0.01, 0.05, 0.1 and 0.2 only |
| The best linear code changes with λ for 7 sizes. Both sides are optimal over all codes for (3,1) and (7,4) | Exact computation at the same four values of p |

## Run
Python 3.12 with the pinned NumPy, SciPy and Matplotlib. Node.js is needed only for the demo test.
```sh
pip install -r requirements.txt
sha256sum -c MANIFEST.sha256          # file integrity, before regenerating anything
python -m unittest -v test_study      # 18 test groups, a few seconds
python study.py --run                 # rewrites results/
python docs/build_data.py             # rewrites docs/data.js from the results
node docs/test_demo.js                # checks the demo against the results
```
The tests also regenerate every table in a temporary folder and compare it with the saved one. The CSV and JSON files should be byte-identical on every platform. The plot shows the same data, but its bytes can differ. Results are exact fractions, except for plot coordinates and the separately labelled linear-program and quantum-state checks.

After an intended change, rebuild the manifest in a Git checkout with
`git ls-files | grep -v '^MANIFEST.sha256$' | LC_ALL=C sort | sed 's|^|./|' | xargs sha256sum > MANIFEST.sha256`.

## Files
- `study.py`: noise model, codes, bound and all result tables. `protocol.json` holds the grid fixed before the packaged run.
- `test_study.py`: tests, including negative controls where the rule must fail (p > 1/2, other shared-flip weights, Markov noise, independent X errors).
- `results/`: exact tables, summary, plot and logs.
- `docs/`: the demo page.

## Limits
- Phase flips only, with a known distribution, perfect operations and no preshared entanglement.
- The rule needs p < 1/2 and this exact mixture. It is not a general rule for correlated noise.
- k is held fixed. When shared flips dominate, codes of higher rate or decoherence-free encodings may be the better choice.
- The modified code leaves one logical qubit bare. A worst-qubit measure could rank the codes differently.
- Where the bound is not attained, the best code over all quantum codes is unknown.
- The protocol was fixed before the packaged run, but the main expected values were already known from the design review. The run is a reproduction, not a blind test.
- Closely related noise models and code comparisons are already published; see the sources in [THEORY.md](THEORY.md).

## Contributions
Gaurav Kumar scoped the application research question. ChatGPT implemented the benchmark, the computational checks and the first interactive page. Claude reviewed the design, audited the package, and in version 1.2 corrected and redesigned the page; details are in [AUDIT.md](AUDIT.md). Gaurav's personal derivation and verification remain pending.

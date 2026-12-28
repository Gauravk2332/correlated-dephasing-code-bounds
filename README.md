# When does correlated dephasing change the optimal phase-error code?

**[Interactive research demo](https://gauravk2332.github.io/correlated-dephasing-code-bounds/)** · [Walkthrough](WALKTHROUGH.md) · [Proof](THEORY.md)

A small mathematical and computational portfolio investigation motivated by QuBriC DC1.2 (ETH Zurich). The question is whether a code that is optimal for independent phase flips remains optimal when individual error probabilities stay fixed but the noise is correlated.

The core comparison uses the ordinary phase-only Hamming construction and an encoding with one parity-check column replaced by zero. The latter deliberately leaves one qubit unencoded. We examine whole-block entanglement fidelity, not protection of every logical qubit; scope is ideal stochastic Z errors with known distribution. No hardware or general Pauli-distance claim.

The locked protocol is in protocol.json. The independent noise enumeration is limited to n<=8 and the analytic Hamming-family checks to n=3,7,15. Prior theory and the nearly equivalent common-shock noise model already exist; this is a worked example, not a novelty claim.

## Run
Python 3.12, NumPy/SciPy/Matplotlib. Run in this folder:
```sh
python -m unittest -v test_study
python study.py --run
```
The first command also regenerates every table in a temporary folder and compares it with the saved one. The second rewrites results/ in place. The CSV and JSON files should be byte-identical on every platform; the plot shows the same data, but its bytes can differ between platforms.

Results are exact rational values except plot coordinates and separately labelled numerical LP/quantum checks. The primary tests verify all fixed grids, threshold, systematic-code enumeration, explicit bounds, noise moments, negative controls and quantum-state overlap.

## Contributions
Gaurav scoped the application research question. ChatGPT implemented the benchmark, computational checks and interactive presentation; Claude independently reviewed the design, then audited the benchmark package and made the corrections in AUDIT.md. Gaurav's personal derivation and verification remain pending.

## Verified findings
- All 15,190 systematic parity-check matrix representatives across 28 size/rate pairs were searched exactly at four p values.
- For every p in the declared grid, 26/28 pairs saturate the independent-noise converse; 18/28 saturate it across the entire common-shock interval. Seven pairs require a different best linear encoding between low- and high-correlation branches; only (3,1) and (7,4) are certified optimal over all codes on both sides of that switch.
- The Hamming-family experiment verifies 60 grid cases and 36 near-threshold cases exactly for n=3,7,15. At n=7 and p=0.1, the code-switch crossover is 6643/19143 (~0.3470198). At lambda=0.75 the whole-block error drops from 0.1124236 to 0.0507096. At lambda=0 the modified code is worse.
- Different common-shock weights change the threshold, Markov noise invalidates the universal switching rule, and independent X errors expose the phase-only limit. No hardware claim.
- All 16 automated test groups passed, including exhaustive verification of the small map against independently computed syndrome probabilities, LP checks of the converse, explicit encoded Bell-state fidelity, probability moments, endpoints, and negative controls.

Read [the mathematical note](THEORY.md) for the proof and prior work, [the newcomer walkthrough](WALKTHROUGH.md) for intuition, [the actual results](results/summary.json), or [the crossover plot](results/switch_curve.png). The audit record is in [AUDIT.md](AUDIT.md).

## Limits
- Phase flips only, with a known distribution, perfect operations and no preshared entanglement.
- The rule needs p<1/2 and this exact mixture. It is not a general rule for correlated noise.
- k is held fixed. When shared flips dominate, codes of higher rate or decoherence-free encodings may be the better choice.
- The modified code leaves one logical qubit bare. A worst-qubit measure could rank the codes differently.
- Where the converse is not attained, the best code over all quantum codes is unknown.
- The protocol was fixed before the packaged run, but the main expected values were already known from the design review. The run is a reproduction, not a blind test.

## Interactive presentation
The static demo is generated from the audited code and stored tables. It evaluates the exact analytic affine envelopes for illustration, with floating-point coordinates for plotting. Run `python docs/build_data.py` to regenerate its data, verifying against the 60 grid checks and 36 boundary rows. The numerical study and locked protocol are unchanged.

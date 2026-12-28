# Independent audit, 28 December 2026 (Claude)

This audit is not Gaurav's personal verification, which is still pending.

## Checked on the v1 archive
- SHA-256 92d1f43d13a67705508a69ae3d036e78afb02f0aff52cd7eb5fc854aba8977c6 matches. All 18 manifest entries and the protocol hash match.
- Clean Python 3.12 environment with the pinned versions: 15 of 15 tests pass. A full rerun reproduces the five CSV files and summary.json byte for byte, and the plot too with stock matplotlib settings.
- Separate code that imports nothing from this package recomputed every number in the five CSV files: 2,227 exact comparisons, no mismatch. This covers all 112 rows of the code map, the 60 grid cases, the 36 cases at and beside the threshold, and the 202 points of the curve.
- The negative controls (p>1/2, other shared-flip weights, Markov noise, independent X errors, code distance) were recomputed separately and agree.
- The converse proof, the recovery formula, the Hamming construction, the threshold and the two-line formula were checked by hand. No error found.

## Changed in v1.1
No number, code construction or protocol entry changed. protocol.json, the five CSV files and summary.json are identical to v1.
- study.py: the plot no longer depends on the reader's local matplotlib settings; summary.json keeps the same line endings on Windows, so its hash still matches there; the figure title names the [7,4] codes.
- test_study.py: a new test regenerates all tables and compares them with the saved files. v1 tests never read the saved files.
- THEORY.md: broken formula markup repaired; Hamada (2000) and the overlap with Cafaro and Mancini stated; the breakpoint column explained.
- WALKTHROUGH.md: meaning of lambda = 0.75 and of the bend in the modified curve explained.
- README.md: limits listed in one place, including that the main expected values were known before the run.
- .gitattributes and .gitignore added so that checkouts keep the file hashes.

## Not settled
- Novelty is not established and is not claimed. Hamada (2000) was not read in the original.
- Whether one nonlinear encoder with two different recoveries could be optimal on both sides of the threshold.
- No licence file is included; that is the owner's choice.

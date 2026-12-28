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

# Second audit and version 1.2, 28 December 2026 (Claude)

A fresh review of the public version 1.1 (commit 76b9c8b), started without the earlier review's code. It is not Gaurav's personal verification, which is still pending. Claude also wrote the page changes in version 1.2, so those were tested but not reviewed by an independent party.

## Reproduction
- All 28 manifest entries match in a fresh clone. The scientific files are identical to the archive audited as v1.1.
- 16 of 16 tests pass. After `study.py --run` and `build_data.py`, every tracked file is byte-identical, including the plot. The demo test passes.

## Independent checks, with separately written code
- Every parity-check row space for n<=8 was enumerated directly, 449,684 in all, without the systematic form or column permutations used in study.py. All 112 rows of the code map agree, including the counts 26, 18, 7 and 2.
- All 60 grid rows, 36 threshold rows and 202 curve points agree exactly. The switching rule also holds at random p for r=2 to 8. Together these made 11,466 exact comparisons with no mismatch.
- A numerical search over general encoders and recoveries, not only stabilizer codes, for (3,1), (4,2) and (4,1) at four values of lambda never exceeded the converse.
- The converse, recovery formula, Hamming construction, threshold and two-line formula were derived again by hand. No error found.

## Problems found and fixed in v1.2
No scientific number, table, code construction or protocol entry changed.
- Demo: some charts had wrong axis labels, because tick values such as 4.5% and 1.5% were printed as 5% and 2%. The curves and the displayed error values were correct. Ticks are now at round values and a test covers them.
- Demo: chart text shrank to about 5 pixels on phones, and the page used technical terms before explaining them. The page was redesigned, with motivation, method, finding and limits first, and with keyboard, screen-reader and phone support.
- THEORY.md: the threshold between two chosen codes was credited to arXiv:1006.2051; it is in arXiv:0906.3787, for Markov noise. The Al-Lawati and Alajaji condition was described too broadly. Both are corrected. The recovery proof is spelled out, and proved and computed claims are listed separately.
- Tests: two were added. One compares the systematic search with a direct enumeration of all row spaces for n<=6; the other compares docs/data.js with the stored tables.
- build_data.py writes the same bytes on Windows.

## Not settled
- Novelty is not established and is not claimed. Of Hamada (2000), only the abstract was read.
- The optimum over all codes where the converse is not attained, and whether one nonlinear encoder with two recoveries could be optimal on both sides of the threshold.
- The page was tested in Chromium only, with automated accessibility checks but no human screen-reader user.
- No licence file is included; that is the owner's choice.

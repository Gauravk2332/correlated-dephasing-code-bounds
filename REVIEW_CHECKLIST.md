# Review checklist

- [x] Locked scope and probability grid before running (protocol hash in results).
- [x] Core i.i.d. and correlated exact maps, independent direct-search comparison at n<=6.
- [x] 60 Hamming-family grid, 36 exact near-threshold cases, zero-column invariance, linear-program upper bound and explicit Bell-state calculations.
- [x] Negative controls: p>1/2, alternate mixture weights, Markov noise, independent X errors, bad rank, wrong-order bound, larger distance not enough.
- [x] Fifteen test groups pass (sixteen in v1.1, which adds a check of the saved tables). Initial negative-control check used Claude's rounded 0.102455 as exact rather than the computed 0.1024552; corrected expected precision without altering numerical algorithm. All other test values agreed.
- [x] Claude independently audits packaged implementation, mathematical derivation, files and claims (28 December 2026, see AUDIT.md).
- [ ] Gaurav independently runs commands and explains the proof and model limitations. Personal verification remains pending.
- [x] Gaurav approved public release of audited version 1.1 on 28 December 2026. Personal verification remains pending.
- [x] Second full run: all 6 CSV/JSON outputs and the plot were byte-identical; automated tests passed again (15/15). The manifest and protocol hash are regenerated/verified before packaging.
- [x] Second audit of the public version, page redesign and two more test groups (18 in v1.2), 28 December 2026. See AUDIT.md.

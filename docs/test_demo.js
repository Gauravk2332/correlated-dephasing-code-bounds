// Run from the repository root: node docs/test_demo.js
// Checks the page's calculations, axes and quoted numbers against the stored exact tables.
"use strict";
const fs = require("fs"), vm = require("vm"), assert = require("assert");
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync("docs/data.js", "utf8"), context);
const code = fs.readFileSync("docs/app.js", "utf8"), marker = code.indexOf("// ---- page ----");
assert(marker > 0);
vm.runInContext(code.slice(0, marker), context);
const { family, map, summary } = context.window.ETH_DATA;
const fraction = s => { const [a, b] = s.split("/").map(Number); return b === undefined ? a : a / b; };
const table = name => {
  const [head, ...lines] = fs.readFileSync("results/" + name, "utf8").trim().split(/\r?\n/), keys = head.split(",");
  return lines.map(line => Object.fromEntries(line.split(",").map((v, i) => [keys[i], v])));
};
const pct = vm.runInContext("pct", context);
let checks = 0;
const close = (a, b) => { assert(Math.abs(a - b) < 2e-12, `${a} vs ${b}`); checks++; };

// Hamming family: every stored grid, boundary and curve row.
const find = (n, p) => family.find(x => x.n === +n && x.p === p);
for (const r of [...table("hamming_grid.csv"), ...table("boundary_checks.csv"), ...table("switch_curve.csv").map(r => ({ n: 7, p: "1/10", ...r }))]) {
  const v = context.hamErrors(find(r.n, r.p), fraction(r.lam));
  close(v.h, fraction(r.hamming_error)); close(v.m, fraction(r.modified_error)); close(v.b, fraction(r.converse_error));
}
// Pattern probabilities: they sum to one and the last two rows of the error table tie at the crossover.
for (const f of family) {
  const p = fraction(f.p), t = fraction(f.lam_star);
  for (const l of [0, .3, t, 1]) {
    let sum = 0, c = 1;
    for (let w = 0; w <= f.n; w++) { sum += c * context.pattern(f.n, p, l, w); c = c * (f.n - w) / (w + 1); }
    close(sum, 1);
  }
  close(context.pattern(f.n, p, t, 1), context.pattern(f.n, p, t, f.n));
}
assert.deepEqual([0, 1e-17, 1e-7, .0005, .149694, 1].map(v => pct(v)), ["0.00%", "0.00%", "<0.0001%", "0.0500%", "14.97%", "100.00%"]);
// Code map: the converse is never beaten, certificates hold, and maxGap is the maximum.
for (const row of map) {
  const v0 = context.mapErrors(row, 0), top = context.maxGap(row);
  close(v0.v, 1 - fraction(row.iid_success)); close(v0.b, 1 - fraction(row.converse_iid));
  assert.equal(top > 1e-12, !row.certified_all);
  for (let i = 0; i <= 100; i++) {
    const v = context.mapErrors(row, i / 100);
    assert(v.v + 2e-12 >= v.b && v.v - v.b <= top + 2e-12);
    if (row.certified_all) close(v.v, v.b);
    checks++;
  }
}
// Axis labels must equal the tick positions. Version 1.1 rounded 4.5% to 5% and 1.5% to 2%.
for (const max of [...Array.from({ length: 999 }, (_, i) => (i + 1) / 1000), 1e-6, 3.3e-5, .00098, .0298]) {
  const a = context.axis(max);
  assert(a.max >= max * (1 - 1e-8) && a.ticks.length >= 3 && a.ticks.length <= 6, String(max));
  for (const t of a.ticks) assert(Math.abs(Number((100 * t).toFixed(a.decimals)) - 100 * t) < 1e-9, `${max}: ${t}`);
  checks++;
}
assert.equal(family.length, 12); assert.equal(map.length, 112); assert.equal(summary.matrices_per_grid, 15190);

// Numbers written into the page text.
const html = fs.readFileSync("docs/index.html", "utf8"), f7 = find(7, "1/10"), at = l => context.hamErrors(f7, l);
const [ham, mod] = ["Hamming code", "Modified code"].map(name => html.match(new RegExp(name + "</th>(.*?)</tr>"))[1].match(/[\d.]+%/g));
assert.deepEqual(ham, [pct(at(0).h), pct(at(.75).h)]);
assert.deepEqual(mod, [pct(at(0).m), pct(at(.75).m)]);
assert(html.includes("λ* ≈ " + fraction(f7.lam_star).toFixed(3)));
assert(html.includes(summary.matrices_per_grid.toLocaleString("en-US") + " parity-check matrices"));
for (const p of Object.values(summary.by_p)) {
  assert(html.includes(`<b>${p.iid_certified} of 28</b>`) && html.includes(`<b>${p.all_lambda_certified} of 28</b>`) && html.includes(`<b>${p.encoder_changes.length} of 28</b>`));
  assert.deepEqual(p.certified_encoder_changes.map(x => `(${x})`), ["(3,1)", "(7,4)"]);
}
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(x => x[1]);
assert.equal(ids.length, new Set(ids).size);
for (const [, id] of code.matchAll(/\$\("([^"]+)"\)/g)) assert(ids.includes(id), id);
for (const [, id] of html.matchAll(/(?:href="#|for="|aria-labelledby="|aria-describedby=")([^"]+)"/g)) assert(ids.includes(id), id);
console.log(checks + " numerical checks passed; quoted numbers, axis labels and page links agree.");

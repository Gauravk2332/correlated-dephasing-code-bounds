"use strict";
// Pure functions first (tested by test_demo.js), page code after the marker line.
const DATA = window.ETH_DATA;
const frac = s => { if (s == null) return null; const [a, b] = String(s).split("/").map(Number); return b === undefined ? a : a / b; };
const clamp = v => Math.max(0, Math.min(1, v));
const round = (v, d) => Number(v).toFixed(d);
// Two decimals, or four for block errors below 1% so that small values stay readable.
const pct = (v, d) => {
  const text = (100 * v).toFixed(d ?? (v > 1e-12 && v < .01 ? 4 : 2));
  return (v > 1e-12 && Number(text) === 0 ? "<" + text.slice(0, -1) + "1" : text) + "%";
};

// A code's fidelity is the larger of two straight lines in lambda (THEORY.md, "Exact finite map").
function success(c, p, l) {
  const u = frac(c.u), g = frac(c.g);
  return Math.max((1 - l) * u + l * (1 - p), g === null ? 0 : (1 - l) * g + l);
}
function hamErrors(f, l) {
  const p = frac(f.p), h = clamp(1 - success(f.h, p, l)), m = clamp(1 - success(f.m, p, l));
  return { h, m, b: Math.min(h, m) };
}
function mapErrors(f, l) {
  const p = frac(f.p);
  return {
    v: clamp(1 - success({ u: f.iid_success, g: f.high_intercept }, p, l)),
    b: clamp(1 - success({ u: f.converse_iid, g: f.converse_high_intercept }, p, l))
  };
}
// Lambda at which the two lines (u, g) meet.
function bend(u, g, p) { const d = frac(u) - frac(g); return d / (p + d); }
// The gap is piecewise linear, so its maximum is at an end point or a bend of either curve.
function maxGap(f) {
  if (f.certified_all) return 0;
  const p = frac(f.p);
  const at = [0, 1, bend(f.iid_success, f.high_intercept, p), bend(f.converse_iid, f.converse_high_intercept, p)];
  return Math.max(...at.map(l => { const e = mapErrors(f, l); return e.v - e.b; }));
}
// Probability of one given error pattern, by how many qubits it flips.
function pattern(n, p, l, w) {
  return (1 - l) * p ** w * (1 - p) ** (n - w) + (w === 0 ? l * (1 - p) : 0) + (w === n ? l * p : 0);
}
// Axis ticks at round steps, with enough decimals to print every tick exactly.
function axis(max) {
  const top = Math.max(max, 1e-6), base = 10 ** Math.floor(Math.log10(top / 5));
  const step = [1, 2, 2.5, 5, 10].map(x => x * base).find(x => x >= top / 5 * (1 - 1e-9));
  const count = Math.ceil(top / step - 1e-9);
  let decimals = 0;
  while (Math.abs(+(100 * step).toFixed(decimals) - 100 * step) > 1e-9 * step) decimals++;
  return { max: count * step, ticks: Array.from({ length: count + 1 }, (_, i) => i * step), decimals };
}
// ---- page ----
const $ = id => document.getElementById(id);
const EPS = 1e-12, HAM = "#1f6fb2", MOD = "#c2570c", INK = "#1d2733";
let lambda = .75, picked = { n: 7, k: 4 };

function chart(svg, series, opts = {}) {
  // Drawn at the real pixel width, so text keeps its size on phones.
  const W = Math.max(260, Math.round(svg.parentNode.clientWidth)), H = Math.round(Math.min(opts.height || 380, Math.max(230, W * .72)));
  const y = axis(Math.max(...series.flatMap(s => s.points.map(q => q[1]))));
  const left = 52, right = W - 14, top = 26, bottom = H - 44;
  const X = v => left + v * (right - left), Y = v => bottom - v / y.max * (bottom - top);
  let s = "";
  for (const v of y.ticks) s += `<line class="grid" x1="${left}" x2="${right}" y1="${Y(v)}" y2="${Y(v)}"/><text text-anchor="end" x="${left - 8}" y="${Y(v) + 4}">${(100 * v).toFixed(y.decimals)}%</text>`;
  for (let i = 0; i <= 5; i++) s += `<line class="tick" x1="${X(i / 5)}" x2="${X(i / 5)}" y1="${bottom}" y2="${bottom + 5}"/><text text-anchor="middle" x="${X(i / 5)}" y="${bottom + 19}">${(i / 5).toFixed(1)}</text>`;
  s += `<text text-anchor="middle" x="${(left + right) / 2}" y="${H - 6}">Correlation λ</text>`;
  if (opts.threshold !== undefined) s += `<line class="cross" x1="${X(opts.threshold)}" x2="${X(opts.threshold)}" y1="${top}" y2="${bottom}"/><text x="${X(opts.threshold) + 6}" y="${top - 10}">crossover λ* = ${round(opts.threshold, 3)}</text>`;
  for (const q of series) s += `<polyline points="${q.points.map(r => X(r[0]).toFixed(2) + "," + Y(r[1]).toFixed(2)).join(" ")}" fill="none" stroke="${q.color}" stroke-width="${q.dash ? 2 : q.wide ? 5 : 3}" stroke-linejoin="round" ${q.dash ? 'stroke-dasharray="6 6"' : ""}/>`;
  s += '<g class="mark"></g>';
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("height", H); svg.innerHTML = s;
  const mark = l => {
    const g = svg.querySelector(".mark");
    g.innerHTML = l === null ? "" : `<line x1="${X(l)}" x2="${X(l)}" y1="${top}" y2="${bottom}"/>` +
      series.filter(q => !q.dash).map(q => `<circle cx="${X(l)}" cy="${Y(q.at(l))}" r="5.5" fill="${q.color}"/>`).join("");
  };
  const lambdaAt = e => { const r = svg.getBoundingClientRect(); return clamp(((e.clientX - r.left) * W / r.width - left) / (right - left)); };
  return { mark, lambdaAt };
}
const grid = (t, m = 200) => [...new Set([...Array.from({ length: m + 1 }, (_, i) => i / m), ...t])].sort((a, b) => a - b);

function family() { return DATA.family.find(x => x.n === Number($("size").value) && x.p === $("noise").value); }
let mainChart, announceTimer;
function drawMain() {
  const f = family(), t = frac(f.lam_star), p = frac(f.p), xs = grid([t, bend(f.m.u, f.m.g, p)]);
  const line = (key, color, extra) => ({ color, at: l => hamErrors(f, l)[key], points: xs.map(l => [l, hamErrors(f, l)[key]]), ...extra });
  mainChart = chart($("plot"), [line("h", HAM, { wide: true }), line("m", MOD, { wide: true }), line("b", INK, { dash: true })], { threshold: t });
  mainChart.mark(lambda);
}
function columns(id, cols, r) {
  $(id).innerHTML = cols.map((c, i) => `<li class="${c ? "" : "bare"}"><span>qubit ${i + 1}</span><code>${c.toString(2).padStart(r, "0")}</code></li>`).join("");
}
// Everything that depends on the code size or p.
function renderFamily() {
  const f = family(), p = frac(f.p), t = frac(f.lam_star), bits = c => c.toString(2).padStart(f.r, "0"), xor = c => bits(c.reduce((a, b) => a ^ b, 0));
  $("threshold").textContent = round(t, 4);
  $("threshold-note").textContent = f.lam_star.length < 14 ? "exactly " + f.lam_star : "exact fraction in the results";
  $("plotLabel").textContent = `${f.n} physical, ${f.k} logical, p = ${pct(p, 0)}`;
  $("label-count").textContent = `${f.r} parity checks there are ${1 << f.r} labels`;
  columns("ordinary-columns", f.h.cols, f.r); columns("modified-columns", f.m.cols, f.r);
  document.querySelectorAll("code.zero").forEach(x => x.textContent = bits(0));
  $("last-h").textContent = bits(f.h.cols[f.n - 1]); $("ordinary-syn").textContent = xor(f.h.cols); $("modified-syn").textContent = xor(f.m.cols);
  $("row-single").textContent = `One flip, given qubit from 1 to ${f.n - 1}`; $("row-last").textContent = `One flip, qubit ${f.n}`; $("bar-label").textContent = `Flip of qubit ${f.n} alone`;
  $("table-cap").textContent = `Block error, ${f.n} physical and ${f.k} logical qubits, p = ${pct(p, 0)}`;
  $("curve-table").innerHTML = grid([.25, .5, .75, t], 1).map(l => { const e = hamErrors(f, l); return `<tr><th scope="row">${l === t ? round(t, 4) + " (λ*)" : l}</th><td>${pct(e.h, 4)}</td><td>${pct(e.m, 4)}</td><td>${pct(e.b, 4)}</td></tr>`; }).join("");
  drawMain(); renderLambda();
}
// Everything that also depends on lambda.
function renderLambda() {
  const f = family(), p = frac(f.p), t = frac(f.lam_star), e = hamErrors(f, lambda), equal = Math.abs(lambda - t) < EPS, low = lambda < t;
  const shown = equal ? round(lambda, 4) : round(lambda, 3);
  $("corrValue").textContent = shown;
  $("hError").textContent = pct(e.h); $("mError").textContent = pct(e.m); $("optError").textContent = pct(e.b);
  $("winner").textContent = equal ? "reached by both codes" : low ? "reached by the ordinary Hamming code" : "reached by the modified code";
  $("comparison-title").textContent = equal ? "Both codes are optimal here" : low ? "The ordinary Hamming code is optimal here" : "The modified code is optimal here";
  const [best, other, bn, on] = low ? [e.h, e.m, "Hamming", "modified"] : [e.m, e.h, "modified", "Hamming"];
  $("comparison-copy").textContent = equal
    ? "A flip of the last qubit alone and a flip of all qubits are equally likely, so it does not matter which one the code can correct."
    : `Its block error is ${pct(best)}, against ${pct(other)} for the ${on} code. No code with ${f.k} logical qubits in ${f.n} physical qubits can do better in this noise model. ` +
      (low ? "Correcting every single flip is still the best use of the labels." : "Recognising the shared flip is worth more than protecting the last qubit.");
  $("plot-desc").textContent = `At λ = ${shown} the Hamming code has block error ${pct(e.h, 4)}, the modified code ${pct(e.m, 4)}, and the lowest possible value is ${pct(e.b, 4)}. You can also click or drag on the chart to set λ.`;
  $("corr").setAttribute("aria-valuetext", `${shown}. Hamming ${pct(e.h)}, modified ${pct(e.m)}`);
  document.querySelectorAll("[data-lambda]").forEach(x => x.setAttribute("aria-pressed", Math.abs(lambda - Number(x.dataset.lambda)) < EPS));
  $("at-threshold").setAttribute("aria-pressed", equal);
  const one = pattern(f.n, p, lambda, 1), all = pattern(f.n, p, lambda, f.n), top = Math.max(one, all);
  $("p-none").textContent = pct(pattern(f.n, p, lambda, 0)); $("p-single").textContent = $("p-last").textContent = pct(one, 4); $("p-all").textContent = pct(all, 4);
  $("singleProb").textContent = pct(one, 4); $("sharedProb").textContent = pct(all, 4);
  $("singleBar").style.width = 100 * one / top + "%"; $("sharedBar").style.width = 100 * all / top + "%";
  // Below its own bend the modified code's decoder uses the spare label for a two-qubit error instead.
  const uses = lambda >= bend(f.m.u, f.m.g, p);
  $("modified-shared").textContent = uses ? "corrected" : "label used for a likelier two-qubit error"; $("modified-shared").className = uses ? "ok" : "no";
  $("likelihood-note").textContent = (equal ? "Equally likely at the crossover." : low ? "The single flip is more likely, so the Hamming code is better." : "The shared flip is more likely, so the modified code is better.") + ` Shown for λ = ${shown}; the bars are scaled to the larger value.`;
  mainChart.mark(lambda);
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => { $("announce").textContent = `λ ${shown}. ${$("comparison-title").textContent}. Hamming ${pct(e.h)}, modified ${pct(e.m)}.`; }, 700);
}
function setLambda(l) { lambda = clamp(l); $("corr").value = String(lambda); renderLambda(); }
$("corr").addEventListener("input", () => { lambda = Number($("corr").value); renderLambda(); });
// If the crossover is selected, stay on it when the code size or p changes.
for (const id of ["size", "noise"]) $(id).addEventListener("change", () => {
  const follow = $("at-threshold").getAttribute("aria-pressed") === "true";
  if (follow) { lambda = frac(family().lam_star); $("corr").value = String(lambda); }
  renderFamily();
});
document.querySelectorAll("[data-lambda]").forEach(x => x.addEventListener("click", () => setLambda(Number(x.dataset.lambda))));
$("at-threshold").addEventListener("click", () => setLambda(frac(family().lam_star)));
const drag = e => setLambda(Math.round(mainChart.lambdaAt(e) * 1000) / 1000);
$("plot").addEventListener("pointerdown", e => { $("plot").setPointerCapture(e.pointerId); drag(e); });
$("plot").addEventListener("pointermove", e => { if (e.buttons) drag(e); });

const mapRow = (n, k) => DATA.map.find(x => x.n === n && x.k === k && x.p === $("map-noise").value);
const kind = r => r.certified_all ? "cert" : r.certified_iid ? "partial" : "gap";
const SIGN = { cert: '<span class="dot full"></span>', partial: '<span class="dot half"></span>', gap: '<span class="dot"></span>' };
const WORDS = { cert: "Limit reached at every λ", partial: "Limit reached at λ = 0, not at every λ", gap: "Gap to the limit already at λ = 0" };
function renderMatrix() {
  let html = '<span class="axis" aria-hidden="true">n \\ k</span>';
  for (let k = 1; k <= 7; k++) html += `<span class="axis" aria-hidden="true">${k}</span>`;
  for (let n = 2; n <= 8; n++) {
    html += `<span class="axis" aria-hidden="true">${n}</span>`;
    for (let k = 1; k <= 7; k++) {
      if (k >= n) { html += "<span></span>"; continue; }
      const r = mapRow(n, k), on = n === picked.n && k === picked.k;
      html += `<button type="button" class="${kind(r)}" data-n="${n}" data-k="${k}" tabindex="${on ? 0 : -1}" aria-pressed="${on}" aria-label="${n} physical, ${k} logical. ${WORDS[kind(r)]}${r.switch_encoder ? ". Best linear code changes" : ""}">${SIGN[kind(r)]}${r.switch_encoder ? "<b>⇄</b>" : ""}</button>`;
    }
  }
  $("matrix").innerHTML = html;
}
let mapChart, mapText;
function renderDetail() {
  const f = mapRow(picked.n, picked.k), p = frac(f.p), t = frac(f.breakpoint), e = mapErrors(f, 0), pp = v => (100 * v).toFixed(4) + " points";
  $("map-pair").textContent = `n = ${f.n} physical, k = ${f.k} logical, p = ${pct(p, 0)}`;
  $("map-badge").innerHTML = `${SIGN[kind(f)]} ${WORDS[kind(f)]}`; $("map-badge").className = "badge " + kind(f);
  $("map-break-label").textContent = f.switch_encoder ? "Best linear code changes at λ" : "Same code; decoder changes at λ";
  $("map-break").textContent = round(t, 4); $("map-gap").textContent = f.certified_iid ? "none" : pp(e.v - e.b);
  $("map-maxgap").textContent = f.certified_all ? "none" : pp(maxGap(f)); $("map-count").textContent = f.matrices.toLocaleString("en-US");
  const xs = grid([t, bend(f.converse_iid, f.converse_high_intercept, p)], 100);
  mapChart = chart($("mapplot"), [
    { color: HAM, wide: true, at: l => mapErrors(f, l).v, points: xs.map(l => [l, mapErrors(f, l).v]) },
    { color: INK, dash: true, at: l => mapErrors(f, l).b, points: xs.map(l => [l, mapErrors(f, l).b]) }], { height: 270 });
  mapText = f.certified_all
    ? "The best linear code has the lowest block error of any code, at every correlation."
    : "Where the lines separate, the best linear code is known but the best possible code is not: the true optimum lies between them.";
  $("map-caption").textContent = mapText;
}
function pick(n, k, focus) {
  picked = { n, k };
  $("matrix").querySelectorAll("button").forEach(b => { const on = +b.dataset.n === n && +b.dataset.k === k; b.setAttribute("aria-pressed", on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
  renderDetail();
}
$("matrix").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(+b.dataset.n, +b.dataset.k, true); });
$("matrix").addEventListener("keydown", e => {
  const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (!step) return;
  e.preventDefault();
  const n = picked.n + step[0], k = picked.k + step[1];
  if (n >= 2 && n <= 8 && k >= 1 && k < n) pick(n, k, true);
});
$("map-noise").addEventListener("change", () => { renderMatrix(); renderDetail(); });
$("mapplot").addEventListener("pointermove", e => {
  const l = Math.round(mapChart.lambdaAt(e) * 100) / 100, v = mapErrors(mapRow(picked.n, picked.k), l);
  mapChart.mark(l); $("map-caption").textContent = `At λ = ${l.toFixed(2)}: best linear code ${pct(v.v, 4)}, lowest possible ${pct(v.b, 4)}.`;
});
$("mapplot").addEventListener("pointerleave", () => { mapChart.mark(null); $("map-caption").textContent = mapText; });

let width = 0;
window.addEventListener("resize", () => { if (innerWidth !== width) { width = innerWidth; drawMain(); renderDetail(); } });
renderMatrix(); renderFamily(); renderDetail();

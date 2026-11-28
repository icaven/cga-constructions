// Runs every polygon construction in CGA2d/GAC and in ℝ(2,0,2) and compares
// all labelled points, V1, V(n-1) and the rotor- and compass-stepped vertices.
// Also checks that no recorded ℝ(2,0,2) operation mentions CGA.
//
//   node verification/compare_models.js
const { execFileSync } = require('child_process'), path = require('path');
const dump = model => JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'dump_constructions.js'), model],
  { maxBuffer: 1 << 26, env: process.env }));
const r = dump('r202'), ref = { ...dump('cga'), ...dump('gac') };
let worst = 0, count = 0;
const problems = [];
const cmp = (a, b, where) => {
  const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
  count++;
  worst = Math.max(worst, d);
  if (!(d < 1e-7)) problems.push(where + ": " + JSON.stringify(a) + " vs " + JSON.stringify(b));
};
for (const n of Object.keys(ref).sort((a, b) => a - b)) {
  const A = r[n], B = ref[n];
  if (!A) { problems.push("missing n = " + n); continue; }
  if (A.steps.length !== B.steps.length) problems.push(n + ": " + A.steps.length + " steps vs " + B.steps.length);
  cmp(A.V1, B.V1, n + " V1");
  cmp(A.Vlast, B.Vlast, n + " Vlast");
  A.rotor.forEach((p, i) => cmp(p, B.rotor[i], n + " rotor " + i));
  A.compass.forEach((p, i) => cmp(p, B.compass[i], n + " compass " + i));
  A.steps.forEach((s, i) => s.points.forEach((p, j) => {
    const q = B.steps[i].points[j];
    if (!q || p[0] !== q[0]) problems.push(n + " step " + i + ": label " + p[0] + " vs " + (q && q[0]));
    else cmp(p.slice(1), q.slice(1), n + " step " + i + " " + p[0]);
  }));
}
const ops = Object.values(r).flatMap(c => c.steps.flatMap(s => s.ops));
const cgaOps = ops.filter(o => /CGA|n_\\infty|\\iota|\\kappa/.test(o));
console.log(Object.keys(r).length + " polygons, " + count + " points compared, worst deviation " + worst.toExponential(2));
console.log(ops.length + " ℝ(2,0,2) operations, " + cgaOps.length + " mentioning CGA");
cgaOps.forEach(o => problems.push("CGA in ℝ(2,0,2) trace: " + o));
console.log(problems.length ? problems.join("\n") : "all match");
process.exitCode = problems.length ? 1 : 0;

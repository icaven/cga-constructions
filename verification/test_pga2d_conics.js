// Unit tests of circle_division/pga2d_conics.js, including a cross-check of
// conicThrough and conicFromDual against GAC (gac2d.js).
//
//   node verification/test_pga2d_conics.js
const fs = require('fs'), path = require('path'), vm = require('vm');
// The repository root (default: the parent of this folder), and ganja.js
// (default: verification/ganja.js; see README.md).
const repo = process.env.REPO || path.join(__dirname, '..');
const Algebra = require(process.env.GANJA || path.join(__dirname, 'ganja.js'));
global.window = global;
for (const f of ['numeric', 'gac2d', 'pga2d_conics'])
  vm.runInThisContext(fs.readFileSync(path.join(repo, 'circle_division', f + '.js'), 'utf8'));
const CD = window.CircleDivision, N = CD.numeric;
const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
const G = PC.inline(CD.pgaConics)();
const GA = Algebra({ p: 5, q: 3, graded: false, baseType: Float64Array }).inline(CD.gac)();
let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name, extra); if (!cond) fails++; };
const rnd = () => Math.round((Math.random()*8 - 4)*100)/100;
const max = a => Math.max(...a.map(Math.abs));

// 1. up is a 2-blade, equal to the chord, with the PGA point part.
let worst = 0, worstChord = 0;
for (let i = 0; i < 50; i++) {
  const x = rnd(), y = rnd(), P = G.up(x, y);
  worst = Math.max(worst, Math.abs(G.pairing(P, P)));
  const disc = x*x - 4*y;
  if (disc > 0.1) {
    const s = (x - Math.sqrt(disc))/2, t = (x + Math.sqrt(disc))/2;
    const ch = PC.inline((a, b, k) => (a ^ b) * k)(G.cubic(s), G.cubic(t), 1/(t - s));
    worstChord = Math.max(worstChord, max([...ch].map((v, j) => v - P[j])));
  }
  const [cx, cy] = G.coords(P);
  if (Math.abs(cx - x) > 1e-12 || Math.abs(cy - y) > 1e-12) fails++;
}
ok('up ∧ up = 0', worst < 1e-9, worst);
ok('up = c(s)∧c(t)/(t−s)', worstChord < 1e-9, worstChord);

// 2. Incidence of a coefficient conic is the quadratic.
const q = [1.5, -2, 0.25, 3, -1, 0.5];
const Cq = G.conic(...q);
const f = (x, y) => q[0]*x*x + q[1]*x*y + q[2]*y*y + q[3]*x + q[4]*y + q[5];
ok('C ∧ up = Q(x,y)', [[1,2],[-3,0.5],[0.7,-1.1]].every(([x,y]) => Math.abs(G.incidence(Cq)(x,y) - f(x,y)) < 1e-9));
ok('coefficientsOf inverts conic', max(G.coefficientsOf(Cq).map((v,i) => v - q[i])) < 1e-12);

// 3. Five-point conic agrees with GAC's.
for (let trial = 0; trial < 5; trial++) {
  const pts = [...Array(5)].map(() => [rnd(), rnd()]);
  const fp = N.quadraticFit(G.incidence(G.conicThrough(...pts.map(p => G.up(...p)))));
  const fg = N.quadraticFit(GA.incidence(GA.conicThrough(...pts.map(p => GA.up(...p)))));
  const probe = [...Array(8)].map(() => [rnd(), rnd()]);
  // quadraticFit normalizes by the largest coefficient; compare up to sign.
  const d1 = max(probe.map(([x,y]) => fp(x,y) - fg(x,y))), d2 = max(probe.map(([x,y]) => fp(x,y) + fg(x,y)));
  ok('conicThrough matches GAC, trial ' + trial, Math.min(d1, d2) < 1e-8, Math.min(d1, d2));
  ok('  points lie on it', pts.every(p => G.offBy(G.up(...p), G.conicThrough(...pts.map(p => G.up(...p)))) < 1e-10));
}

// 4. A CGA2d circle's dual carried across agrees with GAC's conicFromDual.
const s = [0.3, -1.2, 2.5, -0.7];
const fa = N.quadraticFit(G.incidence(G.conicFromDual(s))), fb = N.quadraticFit(GA.incidence(GA.conicFromDual(s)));
const probe = [...Array(8)].map(() => [rnd(), rnd()]);
ok('conicFromDual matches GAC', Math.min(max(probe.map(([x,y]) => fa(x,y)-fb(x,y))), max(probe.map(([x,y]) => fa(x,y)+fb(x,y)))) < 1e-9);

// 5. toCGA2 gives a null CGA2d point with the right coordinates.
const c = G.toCGA2(G.up(1.5, -2));
ok('toCGA2', Math.abs(c[0]-1.5) < 1e-12 && Math.abs(c[1]+2) < 1e-12 && Math.abs(c[0]**2 + c[1]**2 + c[2]**2 - c[3]**2) < 1e-9);

// 6. Meet: the note's example, circle r=2 and x²+4y²=9.
const M = G.meet(G.conic(1,0,1,0,0,-4), G.conic(1,0,4,0,0,-9));
const want = [(-23 - Math.sqrt(109))/70, (-23 + Math.sqrt(109))/70];
ok('meet λ = (−23 ± √109)/70', M.real && max(M.lambdas.map((l, i) => l - want[i])) < 1e-12, M.lambdas);
ok('  pencil members are 2-blades', M.blades.every(B => Math.abs(G.pairing(B, B)) < 1e-9));
// A line and the parabola y = x²: one finite λ plus the line itself.
const ML = G.meet(G.conic(1,0,0,0,-1,0), G.conic(0,0,0,1,0,-0.5));
ok('y = x² is a 2-blade, so its pencil with a line is all 2-blades', ML.all === true);
const MK = G.meet(G.conic(1,0,0,0,-4,0), G.conic(0,0,0,-0.5,1,-1));   // K: y = x²/4 and y = x/2 + 1
ok('K with a line: λ = ∞ and one more', MK.lambdas[0] === Infinity && Number.isFinite(MK.lambdas[1])
   && MK.blades.every(B => Math.abs(G.pairing(B, B)) < 1e-9), MK.lambdas);
const Ms = G.meet(G.conic(2,0,2,0,0,-8), G.conic(5,0,20,0,0,-45));  // scaled copies: same λ up to scale
ok('meet is scale-consistent', Ms.blades.every(B => Math.abs(G.pairing(B, B)) / (Math.hypot(...B)**2) < 1e-12));
// Lines are 2-blades.
ok('a line is a 2-blade', Math.abs(G.pairing(G.conic(0,0,0,2,-3,1), G.conic(0,0,0,2,-3,1))) < 1e-12);
console.log(fails ? fails + ' FAILED' : 'all passed');

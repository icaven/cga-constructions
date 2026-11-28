// Checks of circle_division/k_conics.js, the geometry of Figures 6 and 8 in r202.html,
// for each choice of K (parabola, unit circle, hyperbola):
//
//   - the touch points lie on K, and each tangent is the polar of its touch point;
//   - σ = (s + t, st) of a point and back, and the real tangents pass through it;
//   - the chord's Plücker formula equals c(s) ∧ c(t)/(t - s), and A + λD meets
//     the cubic at c(s) and c(t);
//   - the chord's shadow is the polar of P, and it crosses the floor on it;
//   - the Möbius maps act on the plane as described, keep the level sets of
//     K's equation, and Λ²G takes P's chord to the chord of the moved point;
//   - points inside K have no real tangents, points outside have two;
//   - a Euclidean circle moved by the maps stays a circle only for the circle K;
//   - for the pencils of Figure 6, the 2-blades m1, m2 and the chords of the
//     common points meeting both (and a chord that does not).
//
//   node verification/check_k_conics.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const repo = process.env.REPO || path.join(__dirname, '..');
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(repo, 'circle_division', 'k_conics.js'), 'utf8'));
const KC = CircleDivision.kConics;

let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name, extra); if (!cond) fails++; };
const quad = (M, [x, y]) => { const v = [x, y, 1]; return v.reduce((acc, a, i) => acc + a*M[i].reduce((s, m, j) => s + m*v[j], 0), 0); };
const onLine = ([a, b, c], [x, y]) => a*x + b*y + c;
const unitDiff = (p, q) => {
  const u = v => { const n = Math.hypot(...v); return v.map(c => c/n); };
  const a = u(p), b = u(q);
  return Math.min(Math.hypot(...a.map((v, i) => v - b[i])), Math.hypot(...a.map((v, i) => v + b[i])));
};
const planeMaps = {
  parabola: (a, [x, y]) => [x + 2*a, y + a*x + a*a],
  circle: (phi, [x, y]) => [x*Math.cos(phi) - y*Math.sin(phi), x*Math.sin(phi) + y*Math.cos(phi)],
  hyperbola: (phi, [x, y]) => [x*Math.cosh(phi) + y*Math.sinh(phi), x*Math.sinh(phi) + y*Math.cosh(phi)]
};

for (const [name, K] of Object.entries(KC.Ks)) {
  const w = { touch: 0, polarT: 0, round: 0, tang: 0, pl: 0, ends: 0, shadow: 0, pierce: 0, map: 0, level: 0, l2: 0 };
  for (let i = 0; i < 40; i++) {
    const t = Math.random()*2.4 - 1.2;
    const k = KC.touch(K, t);
    if (k) {
      w.touch = Math.max(w.touch, Math.abs(quad(K.M, k)));
      const pol = KC.polar(K, k), L = KC.tangent(K, t);
      w.polarT = Math.max(w.polarT, unitDiff(pol, L));
    }
    const P = [Math.random()*3 - 1.5, Math.random()*3 - 1.5];
    const s = KC.sigmaOf(K, P);
    if (s === null) continue;
    const Q = KC.pointOf(K, s);
    w.round = Math.max(w.round, Math.hypot(Q[0] - P[0], Q[1] - P[1]));
    const r = KC.roots(s);
    const pol = KC.polar(K, P);
    for (const lam of [-1.3, 0.2, 0.9]) {
      const c = KC.chordPoint(K, s, lam);
      if (c) w.shadow = Math.max(w.shadow, Math.abs(onLine(pol, c)) / Math.hypot(pol[0], pol[1]));
    }
    const pc = KC.pierce(K, s);
    if (pc) w.pierce = Math.max(w.pierce, Math.abs(onLine(pol, pc)) / Math.hypot(pol[0], pol[1]), Math.abs(pc[2]));
    if (r) {
      // the real tangents through P
      r.forEach(u => { const L = KC.tangent(K, u); w.tang = Math.max(w.tang, Math.abs(onLine(L, P)) / Math.hypot(...L)); });
      // Plücker formula against c(s) ∧ c(t) / (t - s), with c(u) = (1, u, u², u³)
      const [a, b] = r, ca = [1, a, a*a, a**3], cb = [1, b, b*b, b**3];
      const wedge = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => (ca[i]*cb[j] - ca[j]*cb[i])/(b - a));
      w.pl = Math.max(w.pl, unitDiff(wedge, KC.plucker(s)));
      // A + λD is c(s) at λ = (s - t)/2
      const e1 = KC.chordPoint(K, s, (a - b)/2), c1 = KC.cubic(K, a);
      if (e1 && c1) w.ends = Math.max(w.ends, Math.hypot(...e1.map((v, i) => v - c1[i])) / (1 + Math.hypot(...c1)));
    }
    // the group: the plane map, the level sets of K's equation, and Λ²G
    const phi = K.slider[0] + Math.random()*(K.slider[1] - K.slider[0]);
    const m = KC.movePoint(K, phi, P), want = planeMaps[name](phi, P);
    if (m) {
      w.map = Math.max(w.map, Math.hypot(m[0] - want[0], m[1] - want[1]) / (1 + Math.hypot(...want)));
      w.level = Math.max(w.level, Math.abs(quad(K.M, m) - quad(K.M, P)) / (1 + Math.abs(quad(K.M, P))));
      const d = KC.chordCheck(K, phi, P);
      if (d !== null) w.l2 = Math.max(w.l2, d);
    }
  }
  const tol = 1e-8;
  ok(name + ': touch points on K', w.touch < tol, w.touch.toExponential(1));
  ok(name + ': each tangent is the polar of its touch point', w.polarT < tol, w.polarT.toExponential(1));
  ok(name + ': σ of a point and back', w.round < tol, w.round.toExponential(1));
  ok(name + ': the real tangents pass through P', w.tang < tol, w.tang.toExponential(1));
  ok(name + ': Plücker formula = c(s) ∧ c(t)/(t - s)', w.pl < tol, w.pl.toExponential(1));
  ok(name + ': A + λD passes through c(s)', w.ends < tol, w.ends.toExponential(1));
  ok(name + ': the chord\'s shadow is the polar of P', w.shadow < tol, w.shadow.toExponential(1));
  ok(name + ': it crosses the floor on the polar', w.pierce < tol, w.pierce.toExponential(1));
  ok(name + ': the group acts as ' + K.planeMap, w.map < tol, w.map.toExponential(1));
  ok(name + ': it keeps the level sets of K\'s equation', w.level < tol, w.level.toExponential(1));
  ok(name + ': Λ²G takes P\'s chord to the moved chord', w.l2 < tol, w.l2.toExponential(1));
  // A Euclidean circle about the base point, moved by the map: still a circle
  // about the moved point for the circle's rotations, not for the others.
  {
    const base = K.outside, r = 0.4, phi = K.slider[1]*0.8, Pm = KC.movePoint(K, phi, base);
    const ds = [...Array(36)].map((_, i) => { const a = 2*Math.PI*i/36;
      const m = KC.movePoint(K, phi, [base[0] + r*Math.cos(a), base[1] + r*Math.sin(a)]);
      return Math.hypot(m[0] - Pm[0], m[1] - Pm[1]); });
    const spread = Math.max(...ds) - Math.min(...ds);
    ok(name + ': a moved Euclidean circle ' + (name === 'circle' ? 'stays a circle' : 'is no longer a circle'),
       name === 'circle' ? spread < 1e-9 : spread > 0.05, spread.toExponential(1));
  }
  const sIn = KC.sigmaOf(K, K.inside), sOut = KC.sigmaOf(K, K.outside);
  ok(name + ': the inside point has no real tangents, the outside point two', KC.roots(sIn) === null && KC.roots(sOut) !== null);
}
// Pencils (Figure 6): the 2-blades m1, m2 of X + λY, and the chords of the
// common points meeting both, against the chord of a point on neither curve.
const wedge = (u, w) => [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]].map(([i, j]) => u[i]*w[j] - u[j]*w[i]);
for (const [name, pre] of Object.entries(KC.pencilPresets)) {
  const Xc = KC.shapeConic(pre.X), Yc = KC.shapeConic(pre.Y), X = KC.conicBivector(Xc), Y = KC.conicBivector(Yc);
  const pts = KC.circleMeets(pre.X.circle, Yc), pb = KC.pencilBlades(X, Y);
  ok('pencil ' + name + ': real 2-blades and ' + pts.length + ' real common points', pb !== null && pts.length >= 2);
  const scale = Math.hypot(...X) * Math.hypot(...Y);
  ok('pencil ' + name + ': m1, m2 are 2-blades', pb.blades.every(B => Math.abs(KC.pairing(B, B)) < 1e-9*scale));
  let incid = 0, span = 0, meet = 0, line = 0;
  pb.blades.forEach(B => { const [u, w] = KC.bladeLine(B); line = Math.max(line, unitDiff(wedge(u, w), B)); });
  for (const P of pts) {
    const L = KC.liftBivector(P);
    [X, Y, ...pb.blades].forEach(B => { incid = Math.max(incid, Math.abs(KC.pairing(B, L)) / (Math.hypot(...B)*Math.hypot(...L))); });
    const [a, d] = KC.chordSpan(P);
    span = Math.max(span, unitDiff(wedge(a, d), L));
    pb.blades.forEach(B => { const [u, w] = KC.bladeLine(B); meet = Math.max(meet, KC.meetLines(a, d, u, w).residual); });
  }
  ok('pencil ' + name + ': the common points lie on X, Y, m1 and m2', incid < 1e-9, incid.toExponential(1));
  ok('pencil ' + name + ': chordSpan spans the lift', span < 1e-9, span.toExponential(1));
  ok('pencil ' + name + ': bladeLine spans each 2-blade', line < 1e-9, line.toExponential(1));
  ok('pencil ' + name + ': each common point\'s chord meets m1 and m2', meet < 1e-9, meet.toExponential(1));
  const [a, d] = KC.chordSpan([1.9, -1.7]);
  const miss = Math.min(...pb.blades.map(B => { const [u, w] = KC.bladeLine(B); return KC.meetLines(a, d, u, w).residual; }));
  ok('pencil ' + name + ': the chord of a point on neither curve misses them', miss > 1e-3, miss.toExponential(1));
}
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exitCode = fails ? 1 : 0;

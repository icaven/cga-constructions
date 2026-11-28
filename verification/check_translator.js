// What the PGA2d translator T = 1 + ½(d_y e20 - d_x e01) does to ℝ(2,0,2)
// bivectors under the sandwich T X T̃ (the note under "Rotors" in r202.html):
//
//   - the shadow π(T P̂ T̃) is the translated point, but T P̂ T̃ is not the lift
//     of the translated point (its e3 part is wrong); it is the lift built on
//     the translated K;
//   - on the basis bivectors: e01, e02, e03 fixed, e13 → e13 - d_x e03,
//     e23 → e23 - d_y e03, e12 → e12 + d_x e20 + d_y e01, so a conic's
//     polynomial takes x → x - d_x, y → y - d_y, x² → x² - d_y, xy → xy and
//     y² → y² - d_x xy + d_y(x² - y) (x² - y, the monomial of e01, is fixed);
//   - lines ℓ∧e3 are translated correctly; the unit circle is not (it becomes
//     a tilted ellipse), y = x² is fixed, and K only shifts vertically.
//
// And for the other choices of K in Figure 8 (section 8 of r202.html), with the
// lift as the chord of c(t) = L_t + t³ e3 over K's tangents L_t, weighted so
// that its pairings are polynomials in (x, y):
//
//   - the sandwich moves the lifts built on K to those built on the translated K;
//   - the unit circle translates to a different wrong conic for each K;
//   - ⟨ℓ∧e3, P̂⟩ is ℓ times K's tangent at t = ∞: for the unit circle K,
//     4 ℓ(x, y)(x + 1), and the single line x + 2y - 1 = 0 translates to a conic.
//
//   node verification/check_translator.js
const path = require('path');
const Algebra = require(process.env.GANJA || path.join(__dirname, 'ganja.js'));

// ganja evaluates the body below on its own, so the counter is global.
global.fails = 0;
global.ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name, extra); if (!cond) global.fails++; };

Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array }, () => {
  const lift = (x, y) => (1e12 + x*1e20 + y*1e01) + ((y*y)*1e0 - (x*y)*1e1 + (x*x - y)*1e2)^1e3;
  // The lift built on K translated by (a, b): K': y - b = (x - a)²/4.
  const liftK = (a, b, x, y) => { const T = 1 + 0.5*(b*1e20 - a*1e01); return T*lift(x - a, y - b)*~T; };
  const pair = (X, Y) => (X^Y)[15];
  const dist = (X, Y) => Math.hypot(...[5, 6, 7, 8, 9, 10].map(i => X[i] - Y[i]));
  const keys = ['x2', 'xy', 'y2', 'x', 'y', '1'];
  // A bivector's conic polynomial, read off by pairing with lifts.
  const poly = C => {
    const f = (x, y) => pair(C, lift(x, y)), c0 = f(0, 0);
    const cx = (f(1, 0) - f(-1, 0))/2, cxx = (f(1, 0) + f(-1, 0))/2 - c0;
    const cy = (f(0, 1) - f(0, -1))/2, cyy = (f(0, 1) + f(0, -1))/2 - c0;
    return { x2: cxx, xy: f(1, 1) - c0 - cx - cy - cxx - cyy, y2: cyy, x: cx, y: cy, 1: c0 };
  };
  const basis = [1e01, 1e02, 1e03, 1e12, 1e13, 1e23];
  const M = basis.map(poly);
  // The bivector of a conic polynomial (a 6×6 solve).
  const bivector = target => {
    const a = keys.map(k => [...M.map(m => m[k]), target[k] || 0]), n = 6;
    for (let i = 0; i < n; i++) {
      let p = i; for (let j = i; j < n; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j;
      [a[i], a[p]] = [a[p], a[i]];
      for (let j = 0; j < n; j++) if (j != i) { const f = a[j][i]/a[i][i]; for (let k = i; k <= n; k++) a[j][k] -= f*a[i][k]; }
    }
    return basis.reduce((s, b, i) => s + (a[i][n]/a[i][i])*b, 0);
  };
  const same = (p, q) => Math.max(...keys.map(k => Math.abs((p[k] || 0) - (q[k] || 0))));

  let wShadow = 0, wLiftK = 0, wMiss = Infinity, wRule = 0, wLine = 0, wPair = 0;
  for (let i = 0; i < 30; i++) {
    const dx = Math.random()*2 - 1, dy = Math.random()*2 - 1, x = Math.random()*3 - 1.5, y = Math.random()*3 - 1.5;
    const T = 1 + 0.5*(dy*1e20 - dx*1e01), Q = T*lift(x, y)*~T;
    wShadow = Math.max(wShadow, Math.hypot(-Q[6]/Q[8] - (x + dx), Q[5]/Q[8] - (y + dy)));
    wLiftK = Math.max(wLiftK, dist(Q, liftK(dx, dy, x + dx, y + dy)));
    if (Math.hypot(dx, dy) > 0.2) wMiss = Math.min(wMiss, dist(Q, lift(x + dx, y + dy)));
    // The rule on a random conic.
    const c = Object.fromEntries(keys.map(k => [k, Math.random()*2 - 1]));
    const want = { x2: c.x2 + dy*c.y2, xy: c.xy - dx*c.y2, y2: c.y2, x: c.x, y: c.y - dy*c.y2, 1: c['1'] - dx*c.x - dy*c.y - dy*c.x2 };
    const C = bivector(c);
    wRule = Math.max(wRule, same(poly(T*C*~T), want));
    wPair = Math.max(wPair, Math.abs(pair(T*C*~T, Q) - pair(C, lift(x, y))));
    // A line a x + b y + e, translated: a(x - dx) + b(y - dy) + e.
    const line = { x: c.x, y: c.y, 1: c['1'] }, moved = { x: c.x, y: c.y, 1: c['1'] - c.x*dx - c.y*dy };
    wLine = Math.max(wLine, same(poly(T*bivector(line)*~T), moved));
  }
  const tol = 1E-9;
  ok('the shadow of T P̂ T̃ is the translated point', wShadow < tol, wShadow.toExponential(1));
  ok('T P̂ T̃ is the lift built on the translated K', wLiftK < tol, wLiftK.toExponential(1));
  ok('T P̂ T̃ is not the lift of the translated point', wMiss > 1E-2, wMiss.toExponential(1));
  ok('T C T̃: x → x - dx, y → y - dy, x² → x² - dy, y² → y² - dx xy + dy(x² - y)', wRule < tol, wRule.toExponential(1));
  ok('incidence is kept: ⟨T C T̃, T P̂ T̃⟩ = ⟨C, P̂⟩', wPair < tol, wPair.toExponential(1));
  ok('lines are translated correctly', wLine < tol, wLine.toExponential(1));

  // The examples of the note, with d = (0.7, -0.4).
  const dx = 0.7, dy = -0.4, T = 1 + 0.5*(dy*1e20 - dx*1e01);
  const ex = (name, c, want) => { const got = poly(T*bivector(c)*~T);
    ok(name, same(got, want) < tol, JSON.stringify(Object.fromEntries(keys.map(k => [k, +got[k].toFixed(4)])))); };
  ex('unit circle → 0.6x² - 0.7xy + y² + 0.4y - 0.6', { x2: 1, y2: 1, 1: -1 }, { x2: 0.6, xy: -0.7, y2: 1, y: 0.4, 1: -0.6 });
  ex('x + 2y - 1 → x + 2y - 0.9', { x: 1, y: 2, 1: -1 }, { x: 1, y: 2, 1: -0.9 });
  ex('y = x² is fixed', { x2: 1, y: -1 }, { x2: 1, y: -1 });
  ex('K: x² - 4y → x² - 4y - 1.2', { x2: 1, y: -4 }, { x2: 1, y: -4, 1: -1.2 });
});
Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array }, () => {
  // Each K by its tangent L_t = a e1 + b e2 + c e0 (the line ax + by + c = 0), as
  // in circle_division/k_conics.js.
  const Ks = {
    parabola: t => -t*1e1 + 1e2 + (t*t)*1e0,                  // y = x²/4
    circle: t => (1 - t*t)*1e1 + (2*t)*1e2 - (1 + t*t)*1e0,   // x² + y² = 1
    hyperbola: t => (1 + t*t)*1e1 - (2*t)*1e2 - (1 - t*t)*1e0 // x² - y² = 1
  };
  const lin = (L, x, y) => L[2]*x + L[3]*y + L[1];
  // The chord of c(t) = L_t + t³ e3 through the two tangents of K from (x, y),
  // scaled by a², a the t² coefficient of L_t(x, y), so that its coefficients
  // are polynomials in x, y (they are symmetric in the roots s, t).
  const liftOn = (Lf, x, y) => {
    const f = t => lin(Lf(t), x, y), c = f(0), b = (f(1) - f(-1))/2, a = (f(1) + f(-1))/2 - c, d = b*b - 4*a*c;
    if (d <= 0 || Math.abs(a) < 1E-6) return null;
    const s = (-b - Math.sqrt(d))/(2*a), t = (-b + Math.sqrt(d))/(2*a);
    return ((Lf(s) + (s*s*s)*1e3)^(Lf(t) + (t*t*t)*1e3))*(a*a/(t - s));
  };
  const pair = (X, Y) => (X^Y)[15];
  const basis = [1e01, 1e02, 1e03, 1e12, 1e13, 1e23], mono = (x, y) => [x*x, x*y, y*y, x, y, 1];
  const solve = (A, rhs) => { // least squares by the normal equations
    const n = A[0].length, N = [...Array(n)].map((_, i) => [...Array(n)].map((_, j) => A.reduce((s, r) => s + r[i]*r[j], 0))
      .concat(A.reduce((s, r, k) => s + r[i]*rhs[k], 0)));
    for (let i = 0; i < n; i++) {
      let p = i; for (let j = i; j < n; j++) if (Math.abs(N[j][i]) > Math.abs(N[p][i])) p = j;
      [N[i], N[p]] = [N[p], N[i]];
      for (let j = 0; j < n; j++) if (j != i) { const f = N[j][i]/N[i][i]; for (let k = i; k <= n; k++) N[j][k] -= f*N[i][k]; }
    }
    return N.map((r, i) => r[n]/r[i]);
  };
  const dx = 0.7, dy = -0.4, T = 1 + 0.5*(dy*1e20 - dx*1e01), Tv = L => T*L*~T;
  const show = q => '[' + q.map(c => +c.toFixed(4)).join(', ') + ']';
  const close = (q, w) => Math.max(...q.map((c, i) => Math.abs(c - w[i]))) < 1E-9;
  // [x², xy, y², x, y, 1]
  const translated = [1, 0, 1, -1.4, 0.8, -0.35];
  const circleTo = { parabola: [0.6, -0.7, 1, 0, 0.4, -0.6], circle: [1, -0.2, 0.65, -0.7, 0.2, -1.35],
                     hyperbola: [1, -0.2, 0.65, -0.7, 0.2, -2.05] };
  for (const [name, Lf] of Object.entries(Ks)) {
    const pts = [];
    while (pts.length < 60) { const x = Math.random()*8 - 4, y = Math.random()*8 - 4, P = liftOn(Lf, x, y); if (P) pts.push([x, y, P]); }
    const rows = pts.map(([x, y]) => mono(x, y));
    // Each basis bivector's pairing is a quadratic in (x, y): the dictionary for this K.
    let poly = 0;
    const Mb = basis.map(b => { const v = pts.map(p => pair(b, p[2])), c = solve(rows, v);
      poly = Math.max(poly, ...pts.map((p, k) => Math.abs(rows[k].reduce((s, m, i) => s + m*c[i], 0) - v[k]))); return c; });
    ok(name + ' K: the pairings with lifts are quadratics in (x, y)', poly < 1E-9, poly.toExponential(1));
    const conicOf = q => basis.reduce((s, b, i) => s + q[i]*b, 0), dict = Mb[0].map((_, i) => Mb.map(m => m[i]));
    const read = C => { const v = pts.map(p => pair(C, p[2])); return solve(rows, v); };
    // The moved lift is the lift built on the translated K, at the moved point.
    let w = 0;
    for (const [x, y, P] of pts.slice(0, 10)) { const Q = T*P*~T, L = liftOn(t => Tv(Lf(t)), x + dx, y + dy);
      if (L) w = Math.max(w, Math.hypot(...[5, 6, 7, 8, 9, 10].map(i => Q[i] - L[i])) / Math.hypot(...[5, 6, 7, 8, 9, 10].map(i => L[i]))); }
    ok(name + ' K: T P̂ T̃ is the lift built on the translated K', w < 1E-9, w.toExponential(1));
    const C = conicOf(solve(dict, [1, 0, 1, 0, 0, -1])), got = read(T*C*~T);
    ok(name + ' K: the unit circle goes to ' + show(circleTo[name]) + ', not the translate ' + show(translated),
       close(got, circleTo[name]) && !close(got, translated), show(got));
  }
  // Lines: ⟨ℓ∧e3, P̂⟩ = ℓ times K's tangent at t = ∞.
  {
    const ell = 1e1 + 2*1e2 - 1e0; // x + 2y - 1
    let wp = 0, wc = 0;
    for (let k = 0; k < 40; k++) {
      const x = Math.random()*6 - 3, y = Math.random()*6 - 3, P = liftOn(Ks.parabola, x, y), Q = liftOn(Ks.circle, x, y);
      if (P) wp = Math.max(wp, Math.abs(pair(ell^1e3, P) - (x + 2*y - 1)));
      if (Q) wc = Math.max(wc, Math.abs(pair(ell^1e3, Q) - 4*(x + 2*y - 1)*(x + 1)) / (1 + Math.abs(x)**2 + Math.abs(y)**2));
    }
    ok('parabola K: ⟨ℓ∧e3, P̂⟩ = ℓ(x, y), the line', wp < 1E-9, wp.toExponential(1));
    ok('circle K: ⟨ℓ∧e3, P̂⟩ = 4 ℓ(x, y)(x + 1), the line pair with x = -1', wc < 1E-9, wc.toExponential(1));
    const pts = [];
    while (pts.length < 60) { const x = Math.random()*8 - 4, y = Math.random()*8 - 4, P = liftOn(Ks.circle, x, y); if (P) pts.push([x, y, P]); }
    const rows = pts.map(([x, y]) => mono(x, y)), Mb = basis.map(b => solve(rows, pts.map(p => pair(b, p[2]))));
    const C = basis.reduce((s, b, i) => s + solve(Mb[0].map((_, j) => Mb.map(m => m[j])), [0, 0, 0, 1, 2, -1])[i]*b, 0);
    const got = solve(rows, pts.map(p => pair(T*C*~T, p[2])));
    ok('circle K: the line x + 2y - 1 = 0 translates to 0.7y² + 0.4xy + 1.4x + 1.6y - 1.3 = 0',
       close(got, [0, 0.4, 0.7, 1.4, 1.6, -1.3]), show(got));
  }
});
console.log(global.fails ? global.fails + ' FAILED' : 'all passed');
process.exitCode = global.fails ? 1 : 0;

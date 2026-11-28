// The fixed conic K of the ℝ(2,0,2) lift, for three choices of K, and the
// geometry Figure 8 of r202.html draws for each. Plain numbers, no algebra:
// loaded as a plain script, and tested in verification/check_k_conics.js.
//
// A K is given by its tangents, L(t) = b0 + t b1 + t² b2, as coefficients
// (a, b, c) of the lines ax + by + c = 0, and its matrix M (K: Xᵀ M X = 0).
// The tangents lift to the twisted cubic c(t) = L(t) + t³ e3, so in the basis
// (b0, b1, b2, e3) of ℝ⁴ the cubic is (1, t, t², t³).
//
// A point P lies on the tangents with parameters s, t, the roots of
// A0 + A1 u + A2 u² = 0 with Ak = bk·(x, y, 1). With σ1 = s + t, σ2 = st (real
// even when s, t are complex), its lift is the chord of the cubic through c(s)
// and c(t), with Plücker coordinates, for the pairs 01 02 03 12 13 23,
//
//   (1, σ1, σ1² - σ2, σ2, σ1σ2, σ2²),
//
// and P itself is b0×b1 + σ1 b0×b2 + σ2 b1×b2 (the meet of the two tangents).
//
// Chart: a vector of ℝ⁴ with line part ℓ and e3 coefficient h is drawn at the
// pole of ℓ with respect to K, p = M⁻¹ℓ, at height h/p_w (times a factor per
// K): a projective change of coordinates of ℙ³, so lines stay straight, and
// the floor h = 0 is the plane, with each tangent L(t) at its touch point.
//
// The maps of the plane fixing K act on the parameter t by Möbius maps
// t ↦ (αt + β)/(γt + δ); on ℝ⁴ that is the linear map G with
// G(c(t)) ∝ c(m(t)), and its outermorphism Λ²G takes chords to chords.
window.CircleDivision = window.CircleDivision || {};

CircleDivision.kConics = (() => {
  const dot = (p, q) => p[0]*q[0] + p[1]*q[1] + p[2]*q[2];
  const cross = (p, q) => [p[1]*q[2] - p[2]*q[1], p[2]*q[0] - p[0]*q[2], p[0]*q[1] - p[1]*q[0]];
  const apply = (M, v) => M.map(r => dot(r, v));
  const comb = (cs, vs) => [0, 1, 2].map(i => cs.reduce((acc, c, k) => acc + c*vs[k][i], 0));

  // The three choices. group(φ) gives (α, β, γ, δ) for the slider value φ.
  const Ks = {
    parabola: {
      label: "the parabola y = x²/4", equation: "x² − 4y = 0",
      b: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],                // L(t) = (-t, 1, t²): tx - y - t² = 0
      M: [[1, 0, 0], [0, 0, -2], [0, -2, 0]],
      Minv: [[1, 0, 0], [0, 0, -0.5], [0, -0.5, 0]],
      height: -0.5,                                         // so that c(t) is at height t³
      group: a => [1, a, 0, 1], groupLabel: "t ↦ t + a", slider: [-1, 1], sliderLabel: "a",
      planeMap: "(x, y) ↦ (x + 2a, y + ax + a²)",
      tRange: [-1.75, 1.75], frame: [-3.4, 3.4, -1.6, 3.2],
      outside: [0.8, -0.9], inside: [0.3, 1.6]
    },
    circle: {
      label: "the unit circle", equation: "x² + y² − 1 = 0",
      b: [[1, 0, -1], [0, 2, 0], [-1, 0, -1]],              // (1 - t², 2t, -1 - t²): the tangent at ((1 - t²)/(1 + t²), 2t/(1 + t²))
      M: [[1, 0, 0], [0, 1, 0], [0, 0, -1]],
      Minv: [[1, 0, 0], [0, 1, 0], [0, 0, -1]],
      height: 1,
      group: phi => { const k = Math.tan(phi/2); return [1, k, -k, 1]; }, groupLabel: "t ↦ (t + τ)/(1 − τt), τ = tan(φ/2)",
      slider: [-3.1, 3.1], sliderLabel: "φ", planeMap: "rotation by φ about O",
      tRange: [-7, 7], frame: [-2.2, 2.2, -2.2, 2.2],
      outside: [1.5, 0.6], inside: [0.5, 0.2]
    },
    hyperbola: {
      label: "the hyperbola x² − y² = 1", equation: "x² − y² − 1 = 0",
      b: [[1, 0, -1], [0, -2, 0], [1, 0, 1]],               // (1 + t², -2t, -1 + t²): the tangent at ((1 + t²)/(1 - t²), 2t/(1 - t²))
      M: [[1, 0, 0], [0, -1, 0], [0, 0, -1]],
      Minv: [[1, 0, 0], [0, -1, 0], [0, 0, -1]],
      height: 1,
      group: phi => { const k = Math.tanh(phi/2); return [1, k, k, 1]; }, groupLabel: "t ↦ (t + τ)/(1 + τt), τ = tanh(φ/2)",
      slider: [-1, 1], sliderLabel: "φ", planeMap: "the boost by rapidity φ",
      tRange: [-4, 4], frame: [-3.2, 3.2, -3.2, 3.2],
      outside: [0.2, 0.9], inside: [1.4, 0.3]
    }
  };

  // The tangent L(t), and a vector (ℓ, h) of ℝ⁴ in the chart: [u, v, H], or
  // null near the plane at infinity.
  const tangent = (K, t) => comb([1, t, t*t], K.b);
  const chart = (K, l, h) => {
    const p = apply(K.Minv, l);
    if (Math.abs(p[2]) < 1E-9 * Math.max(1, Math.abs(p[0]), Math.abs(p[1]))) return null;
    return [p[0]/p[2], p[1]/p[2], K.height*h/p[2]];
  };
  const cubic = (K, t) => chart(K, tangent(K, t), t*t*t);
  const touch = (K, t) => chart(K, tangent(K, t), 0);

  // σ = (σ1, σ2) of a point, and back.
  const sigmaOf = (K, [x, y]) => {
    const A = K.b.map(bk => dot(bk, [x, y, 1]));
    if (Math.abs(A[2]) < 1E-12) return null;
    return [-A[1]/A[2], A[0]/A[2]];
  };
  const pointOf = (K, [s1, s2]) => {
    const [b0, b1, b2] = K.b;
    const P = comb([1, s1, s2], [cross(b0, b1), cross(b0, b2), cross(b1, b2)]);
    return [P[0]/P[2], P[1]/P[2]];
  };
  // The real tangent parameters s, t, or null when they are complex.
  const roots = ([s1, s2]) => {
    const d = s1*s1 - 4*s2;
    return d < 0 ? null : [(s1 - Math.sqrt(d))/2, (s1 + Math.sqrt(d))/2];
  };

  // The chord: A = (c(s) + c(t))/2 and D = (c(s) - c(t))/(s - t), both real.
  const chordVectors = (K, [s1, s2]) => {
    const [b0, b1, b2] = K.b;
    return {
      Al: comb([1, s1/2, (s1*s1 - 2*s2)/2], [b0, b1, b2]), Ah: (s1*s1*s1 - 3*s1*s2)/2,
      Dl: comb([0, 1, s1], [b0, b1, b2]), Dh: s1*s1 - s2
    };
  };
  const chordPoint = (K, s, lam) => {
    const { Al, Ah, Dl, Dh } = chordVectors(K, s);
    return chart(K, Al.map((v, i) => v + lam*Dl[i]), Ah + lam*Dh);
  };
  // Where the chord crosses the floor.
  const pierce = (K, s) => {
    const { Al, Ah, Dl, Dh } = chordVectors(K, s);
    if (Math.abs(Dh) < 1E-12) return null;
    const lam = -Ah/Dh;
    return chart(K, Al.map((v, i) => v + lam*Dl[i]), 0);
  };
  // The polar of P with respect to K: the chord's shadow, as (a, b, c).
  const polar = (K, [x, y]) => apply(K.M, [x, y, 1]);

  // The Möbius map on σ, and the plane map it gives.
  const moveSigma = ([al, be, ga, de], [s1, s2]) => {
    const den = ga*ga*s2 + ga*de*s1 + de*de;
    return [(2*al*ga*s2 + (al*de + be*ga)*s1 + 2*be*de)/den, (al*al*s2 + al*be*s1 + be*be)/den];
  };
  const movePoint = (K, phi, P) => {
    const s = sigmaOf(K, P);
    return s === null ? null : pointOf(K, moveSigma(K.group(phi), s));
  };

  // Plücker coordinates of the chord, and the 4×4 Möbius matrix G and its
  // action Λ²G on them (pairs 01 02 03 12 13 23).
  const pairs = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
  const plucker = ([s1, s2]) => [1, s1, s1*s1 - s2, s2, s1*s2, s2*s2];
  const polyMul = (p, q) => { const r = Array(p.length + q.length - 1).fill(0); p.forEach((a, i) => q.forEach((b, j) => { r[i + j] += a*b; })); return r; };
  const polyPow = (p, n) => { let r = [1]; for (let i = 0; i < n; i++) r = polyMul(r, p); return r; };
  const mobiusMatrix = ([al, be, ga, de]) => {
    // G[k][j]: the coefficient of t^j in (αt + β)^k (γt + δ)^(3-k).
    const G = [0, 1, 2, 3].map(() => [0, 0, 0, 0]);
    for (let k = 0; k < 4; k++) {
      const p = polyMul(polyPow([be, al], k), polyPow([de, ga], 3 - k));
      for (let j = 0; j < 4; j++) G[k][j] = p[j] || 0;
    }
    return G;
  };
  const lambda2 = (G, p) => pairs.map(([i, j]) => pairs.reduce((acc, [k, l], q) =>
    acc + (G[i][k]*G[j][l] - G[i][l]*G[j][k]) * p[q], 0));
  // How far Λ²G applied to P's chord is from the chord of the moved point
  // (both scaled to unit size, up to sign).
  const chordCheck = (K, phi, P) => {
    const s = sigmaOf(K, P);
    if (s === null) return null;
    const unit = v => { const n = Math.hypot(...v); return v.map(c => c/n); };
    const a = unit(lambda2(mobiusMatrix(K.group(phi)), plucker(s))), b = unit(plucker(moveSigma(K.group(phi), s)));
    return Math.min(Math.hypot(...a.map((v, i) => v - b[i])), Math.hypot(...a.map((v, i) => v + b[i])));
  };

  // ---------------------------------------------------------------------------
  // Pencils in the parabola lift (r202.html's lift and conic map, Figure 6)
  // ---------------------------------------------------------------------------
  //
  // Vectors of ℝ⁴ here are coefficient lists [e0, e1, e2, e3]; the line part
  // a e1 + b e2 + c e0 is the line (a, b, c). Bivectors are
  // [e01, e02, e03, e12, e13, e23].

  // The conic A x² + B xy + C y² + D x + E y + F as a bivector, the pairing
  // X ∧ Y = ⟨X, Y⟩ e0123, and the lift of a point.
  const conicBivector = ([A, B, C, D, E, F]) => [A, B, F, C, D, A + E];
  const pairing = (X, Y) => X[0]*Y[5] - X[1]*Y[4] + X[2]*Y[3] + X[3]*Y[2] - X[4]*Y[1] + X[5]*Y[0];
  const liftBivector = ([x, y]) => [y, -x, y*y, 1, -x*y, x*x - y];

  // The 2-blades of the pencil X + λY: the roots of
  // ⟨X, X⟩ + 2λ⟨X, Y⟩ + λ²⟨Y, Y⟩ = 0 (null when complex).
  const pencilBlades = (X, Y) => {
    const a = pairing(X, X), b = pairing(X, Y), c = pairing(Y, Y), d = b*b - a*c;
    if (d < 0) return null;
    const lambdas = Math.abs(c) < 1E-12 ? [Infinity, -a/(2*b)] : [(-b - Math.sqrt(d))/c, (-b + Math.sqrt(d))/c];
    return { lambdas, blades: lambdas.map(l => l === Infinity ? Y.slice() : X.map((v, i) => v + l*Y[i])) };
  };

  // A 2-blade B = u ∧ w as a line of ℙ³: two vectors spanning it, from the
  // columns of its antisymmetric matrix (each is u (w·f) - w (u·f)).
  const bladeLine = B => {
    const M = [[0, B[0], B[1], B[2]], [-B[0], 0, B[3], B[4]], [-B[1], -B[3], 0, B[5]], [-B[2], -B[4], -B[5], 0]];
    const cols = [0, 1, 2, 3].map(j => M.map(r => r[j]));
    const norm = v => Math.hypot(...v);
    const v1 = cols.reduce((p, q) => norm(q) > norm(p) ? q : p);
    const u1 = v1.map(c => c/norm(v1));
    const rest = cols.map(v => { const k = v.reduce((s, c, i) => s + c*u1[i], 0); return v.map((c, i) => c - k*u1[i]); });
    const v2 = rest.reduce((p, q) => norm(q) > norm(p) ? q : p);
    return [u1, v2.map(c => c/norm(v2))];
  };

  // The chord of a point (the parabola K) as two vectors of ℝ⁴, A and D.
  const chordSpan = P => {
    const s = sigmaOf(Ks.parabola, P);
    if (s === null) return null;
    const { Al, Ah, Dl, Dh } = chordVectors(Ks.parabola, s);
    return [[Al[2], Al[0], Al[1], Ah], [Dl[2], Dl[0], Dl[1], Dh]];
  };
  // A vector of ℝ⁴ in Figure 2's chart (the parabola's): [u, v, H] or null.
  const vectorChart = v => chart(Ks.parabola, [v[1], v[2], v[0]], v[3]);

  // Where the lines spanned by (p, q) and (u, w) meet: α p + β q = γ u + δ w,
  // solved from three of the four equations (the best determined), with the
  // residual of the fourth. Returns the vector and the relative residual.
  const det3 = m => m[0][0]*(m[1][1]*m[2][2] - m[1][2]*m[2][1]) - m[0][1]*(m[1][0]*m[2][2] - m[1][2]*m[2][0])
    + m[0][2]*(m[1][0]*m[2][1] - m[1][1]*m[2][0]);
  const meetLines = (p, q, u, w) => {
    const rows = [0, 1, 2, 3].map(i => [p[i], q[i], -u[i], -w[i]]);
    let best = null;
    for (let skip = 0; skip < 4; skip++) {
      const R = rows.filter((_, i) => i !== skip);
      const x = [0, 1, 2, 3].map(j => (j % 2 ? -1 : 1) * det3(R.map(r => r.filter((_, k) => k !== j))));
      const n = Math.hypot(...x);
      if (n < 1E-14) continue;
      const res = Math.abs(rows[skip].reduce((s, c, k) => s + c*x[k], 0)) / (n * Math.hypot(...rows[skip]) + 1E-300);
      if (best === null || res < best.res) best = { x: x.map(c => c/n), res };
    }
    if (best === null) return null;
    const [al, be] = best.x;
    return { point: p.map((c, i) => al*c + be*q[i]), residual: best.res };
  };

  // The presets of Figure 6: X a circle, Y an ellipse or a circle, each as a
  // shape (for drawing and for the circle's meets) and as coefficients.
  const shapeConic = sh => {
    if (sh.circle) { const [cx, cy, r] = sh.circle; return [1, 0, 1, -2*cx, -2*cy, cx*cx + cy*cy - r*r]; }
    const [cx, cy, a, b] = sh.ellipse;
    return [1/(a*a), 0, 1/(b*b), -2*cx/(a*a), -2*cy/(b*b), cx*cx/(a*a) + cy*cy/(b*b) - 1];
  };
  const shapePoint = (sh, th) => sh.circle
    ? [sh.circle[0] + sh.circle[2]*Math.cos(th), sh.circle[1] + sh.circle[2]*Math.sin(th)]
    : [sh.ellipse[0] + sh.ellipse[2]*Math.cos(th), sh.ellipse[1] + sh.ellipse[3]*Math.sin(th)];
  const pencilPresets = {
    // (Chosen so that every point where a chord meets m1 or m2 is in view.)
    ellipse: { label: "a circle and an ellipse", X: { circle: [-0.05, 0.4, 0.95] }, Y: { ellipse: [-0.3, 0.7, 1.6, 0.45] } },
    circles: { label: "two circles", X: { circle: [0.5, 0, 1.25] }, Y: { circle: [0, 1, 1.3] } }
  };

  // The real points of a circle (cx, cy, r) on the conic Y, by bisection
  // around the circle.
  const circleMeets = ([cx, cy, r], Y) => {
    const at = th => [cx + r*Math.cos(th), cy + r*Math.sin(th)];
    const f = th => { const [x, y] = at(th); return Y[0]*x*x + Y[1]*x*y + Y[2]*y*y + Y[3]*x + Y[4]*y + Y[5]; };
    const out = [];
    for (let i = 0; i < 720; i++) {
      let a = 2*Math.PI*i/720, b = 2*Math.PI*(i + 1)/720;
      if ((f(a) < 0) === (f(b) < 0)) continue;
      for (let k = 0; k < 60; k++) { const m = (a + b)/2; if ((f(a) < 0) === (f(m) < 0)) a = m; else b = m; }
      out.push(at((a + b)/2));
    }
    return out;
  };

  return { Ks, tangent, chart, cubic, touch, sigmaOf, pointOf, roots, chordVectors, chordPoint, pierce, polar,
           moveSigma, movePoint, plucker, mobiusMatrix, lambda2, chordCheck,
           conicBivector, pairing, liftBivector, pencilBlades, bladeLine, chordSpan, vectorChart, meetLines, circleMeets,
           shapeConic, shapePoint, pencilPresets };
})();

// The fixed conic K of the ℝ(2,0,2) lift, for three choices of K, and the
// geometry Figure 7 of r202.html draws for each. Plain numbers, no algebra:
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

  return { Ks, tangent, chart, cubic, touch, sigmaOf, pointOf, roots, chordVectors, chordPoint, pierce, polar,
           moveSigma, movePoint, plucker, mobiusMatrix, lambda2, chordCheck };
})();

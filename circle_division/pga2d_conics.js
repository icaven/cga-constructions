// Conics as bivectors of PGA2d plus one vector, ℝ(2,0,2). See
// r202.html (sections 2 and 3) for the derivation.
//
//   const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
//   const G = PC.inline(CircleDivision.pgaConics)();
//
// e0 and e3 square to 0, e1 and e2 to +1. e0, e1, e2 are PGA2d's: the line
// ax + by + c = 0 is a e1 + b e2 + c e0, and the point (x, y) is
// e12 + x e20 + y e01. Only the outer product and the coefficient of e0123
// are used below, so the metric plays no part; e3 could square to ±1 instead.
//
// Fix the parabola K: y = x²/4. Its tangent at (2t, t²) is the line
// L_t = e2 - t e1 + t² e0, and c(t) = L_t + t³ e3 is a twisted cubic. The
// point (x, y) lies on the two tangents with s + t = x, st = y, and lifts to
// the chord of the cubic through c(s) and c(t):
//
//   P̂(x, y) = c(s) ∧ c(t) / (t - s)
//           = (e12 + x e20 + y e01) + (y² e0 - xy e1 + (x² - y) e2) ∧ e3,
//
// a 2-blade (P̂ ∧ P̂ = 0) whose part without e3 is the PGA2d point (x, y).
// Every bivector is a conic,
//
//   A x² + B xy + C y² + D x + E y + F
//     ↔  A e01 + B e02 + C e12 + F e03 + D e13 + (A + E) e23,
//
// with C ∧ P̂(x, y) = Q(x, y) e0123, so incidence is one outer product. A line
// ℓ of the plane is ℓ ∧ e3.
//
// The conic through five points is the bivector whose pairing with each of
// them is zero: its coefficients are the signed 5×5 minors of the five
// points' pairings with the six basis bivectors (the dual of P̂₁ ∧ … ∧ P̂₅,
// with the bivectors taken as the vectors of ℝ(3,3)).
//
// The meet of two conics X, Y is their pencil X + λY. Its 2-blades are the
// roots of (X + λY) ∧ (X + λY) = 0, a quadratic in λ; a point lies on both
// conics exactly when its chord meets both 2-blades (as lines of ℙ³). A
// line is a 2-blade itself, so its pencil with a conic has one more.
//
// Elements cross to CGA2d as plain coefficient arrays [e1, e2, e3, e4], as in
// gac2d.js, so the towers can use either conic model.

window.CircleDivision = window.CircleDivision || {};

CircleDivision.pgaConics = () => {
  const N = CircleDivision.numeric;

  // The bivector basis in ganja's order, and the indices of the coefficients.
  const basis = [1e01, 1e02, 1e03, 1e12, 1e13, 1e23];
  const at = { e01: 5, e02: 6, e03: 7, e12: 8, e13: 9, e23: 10, e0123: 15 };
  const bivector = c => c[0]*1e01 + c[1]*1e02 + c[2]*1e03 + c[3]*1e12 + c[4]*1e13 + c[5]*1e23;

  // The coefficient of e0123 in X ∧ Y: for bivectors, a symmetric pairing of
  // signature (3, 3).
  const pairing = (X, Y) => (X ^ Y)[at.e0123];

  // The tangent of K at (2t, t²), and the twisted cubic.
  const tangent = t => 1e2 - t*1e1 + (t*t)*1e0;
  const cubic = t => tangent(t) + (t*t*t)*1e3;

  // The lift of (x, y): the PGA2d point plus a line through it, ∧ e3.
  // (Brackets around the ∧: in JavaScript, ^ binds more loosely than +.)
  const up = (x, y) => (1e12 - x*1e02 + y*1e01) + (((y*y)*1e0 - (x*y)*1e1 + (x*x - y)*1e2) ^ 1e3);

  // Scale a point so that its e12 coefficient is 1.
  const normalize = P => P * (1 / P[at.e12]);
  const coords = P => [-P[at.e02] / P[at.e12], P[at.e01] / P[at.e12]];

  // The conic A x² + B xy + C y² + D x + E y + F = 0, and its coefficients.
  const conic = (A, B, C, D, E, F) => bivector([A, B, F, C, D, A + E]);
  const coefficientsOf = X => [X[at.e01], X[at.e02], X[at.e12], X[at.e13], X[at.e23] - X[at.e01], X[at.e03]];

  // The conic through five points.
  const conicThrough = (...points) => bivector(N.cofactorVector(points.map(P => basis.map(b => pairing(P, b)))));

  // A CGA2d circle or line, given by its dual vector's coefficients
  // [s1, s2, s3, s4], as a conic. With n∞ = e3 + e4 and no = ½(e4 - e3),
  // P(x, y)·s = ½(s3 - s4)(x² + y²) + s1 x + s2 y - ½(s3 + s4).
  const conicFromDual = s => conic(0.5*(s[2] - s[3]), 0, 0.5*(s[2] - s[3]), s[0], s[1], -0.5*(s[2] + s[3]));

  // A point to CGA2d coefficients: no + x e1 + y e2 + ½(x² + y²) n∞.
  const toCGA2 = P => {
    const [x, y] = coords(P), r2 = x*x + y*y;
    return [x, y, 0.5*(r2 - 1), 0.5*(r2 + 1)];
  };

  // The size of a bivector: the norm of its coefficients (the metric is
  // degenerate, so ganja's Length would ignore e0 and e3).
  const size = X => Math.hypot(...X);

  // The pencil of X and Y, with the values of λ that make X + λY a 2-blade
  // (λ = ∞ stands for Y itself) and those 2-blades, when real. When X, Y and
  // their pairing are all null, every member is a 2-blade (all: true).
  const meet = (X, Y) => {
    const nx = size(X), ny = size(Y);
    const a = pairing(X, X)/(nx*nx), b = pairing(X, Y)/(nx*ny), c = pairing(Y, Y)/(ny*ny);
    const tol = 1E-12;
    const pencil = [X, Y];
    // λ found for the normalized pencil X/|X| + μ Y/|Y| is μ |X|/|Y|.
    const scaled = mu => mu === Infinity ? mu : mu*nx/ny;
    if (Math.abs(a) < tol && Math.abs(b) < tol && Math.abs(c) < tol) {
      return { pencil, lambdas: [], mus: [], blades: [X, Y], real: true, all: true };
    }
    let mus;
    if (Math.abs(c) < tol) {
      mus = [Infinity, -a/(2*b)];
    } else {
      const disc = b*b - a*c;
      if (disc < 0) {
        return { pencil, lambdas: [scaled(-b/c), Math.sqrt(-disc)/Math.abs(c)*nx/ny], mus: [-b/c, Math.sqrt(-disc)/Math.abs(c)],
                 blades: [], real: false, all: false };
      }
      mus = [(-b - Math.sqrt(disc))/c, (-b + Math.sqrt(disc))/c].sort((p, q) => p - q);
    }
    const lambdas = mus.map(scaled);
    return { pencil, lambdas, mus, blades: lambdas.map(l => l === Infinity ? Y : X + l*Y), real: true, all: false };
  };

  // The pencil's 2-blades other than X and Y themselves (λ = 0 and λ = ∞):
  // further conics through the meet's points.
  const extraBlades = M => M.blades.filter((B, i) => M.all === false
    && Number.isFinite(M.mus[i]) && Math.abs(M.mus[i]) > 1E-9);

  // f(x, y) = (P̂(x, y) ∧ X) / e0123: zero exactly on the conic X; a quadratic.
  const incidence = X => (x, y) => pairing(up(x, y), X);

  // How far P is off the conic X, relative to their sizes.
  const offBy = (P, X) => Math.abs(pairing(P, X)) / (size(P) * size(X));

  // LaTeX for the towers' operation trace, in this model. The values of λ are
  // given for X and Y scaled to unit size (their coefficients' norm), since
  // the conics' own scale is arbitrary.
  const fmt = v => v === Infinity ? "\\infty" : v.toFixed(6);
  const lambdaTex = (M, a, b) => {
    const named = M.mus.filter(mu => Number.isFinite(mu) && Math.abs(mu) >= 1E-9);
    return M.mus.map(mu => mu === Infinity ? "\\infty\\ (" + b + ")"
      : Math.abs(mu) < 1E-9 ? "0\\ (" + a + ")"
      : fmt(mu) + "\\ (m_{" + (named.indexOf(mu) + 1) + "})").join(",\\ ");
  };
  const tex = {
    conicThrough: (lhs, names) => [lhs + " = \\big(" + names.join(" \\wedge ") + "\\big)^{\\star}",
      "\\text{dual in } \\mathbb{R}^{3,3}\\text{: signed 5×5 minors of the pairings}"],
    fromCGA2: (lhs, cgaName) => lhs + " = \\kappa\\big(" + cgaName + "^{*}\\big)",
    meet: (lhs, a, b, M, note) => [
      lhs + " = " + a + " \\vee " + b + " \\qquad \\text{the pencil; " + note + "}",
      "(" + a + " + \\lambda\\, " + b + ") \\wedge (" + a + " + \\lambda\\, " + b + ") = 0 \\iff "
        + (M.all ? "\\text{every } \\lambda"
           : M.real ? "\\lambda = " + lambdaTex(M, a, b)
           : "\\lambda = " + fmt(M.mus[0]) + " \\pm " + fmt(M.mus[1]) + "\\, i"),
      M.all ? "\\text{both are 2-blades, and so is the whole pencil}"
        : M.real ? "\\text{the pencil's 2-blades, for unit-size } " + a + ",\\ " + b
        : "\\text{the pencil's 2-blades are complex}"
    ],
    fourPoints: "four common points"
  };

  return { name: "ℝ(2,0,2)", basis, pairing, tangent, cubic, up, normalize, coords, conic, coefficientsOf,
           conicThrough, conicFromDual, toCGA2, meet, extraBlades, incidence, offBy, tex };
};

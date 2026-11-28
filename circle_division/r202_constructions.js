// Compass and straightedge in ℝ(2,0,2), PGA2d with one more null vector e3,
// with an operation trace. The same helpers as cga2d_constructions.js, so the
// towers (cga2d_towers.js, cubic_towers.js) and the stages
// (construction_core.js) run unchanged on top of it.
//
//   const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
//   const K = PC.inline(CircleDivision.r202)();
//
// See r202.html for the model. In short:
//
//   point   P̂(x, y) = (e12 + x e20 + y e01) + (y² e0 - xy e1 + (x² - y) e2) ∧ e3,
//           a 2-blade whose e3-free part ↓(P̂) is the PGA2d point (x, y);
//   line    L = ℓ ∧ e3, with ℓ = a e1 + b e2 + c e0 the PGA2d line ax + by + c = 0;
//   conic   A x² + B xy + C y² + D x + E y + F
//             ↔ A e01 + B e02 + C e12 + F e03 + D e13 + (A + E) e23,
//   and     X ∧ P̂ = ⟨X, P̂⟩ e0123 = Q(x, y) e0123: incidence is one outer product.
//
// Straightedge: PGA2d, the subalgebra of e0, e1, e2. The line through two
// points is the join of their PGA2d points, ∧ e3; two lines cross at the meet
// ℓ1 ∧ ℓ2 of their PGA2d lines, lifted back to a 2-blade by ↑.
//
// Compass: circles are conics. σ(P̂), the point circle |x - p|² = 0 of a
// point, is linear in P̂ (|p|² is a sum of the lift's coefficients), so
//
//   ⟨σ(P̂1), P̂2⟩ = |p1 - p2|²,  and the circle centred C with radius |P1P2| is
//   σ(Ĉ) - ⟨σ(P̂1), P̂2⟩ e03,
//
// with e03, the constant conic 1, in the part n∞ plays in CGA. σ is where the
// Euclidean metric enters (it is built from x² + y²), as n∞ and no do in CGA.
//
// Meets: two conics meet in the points of their pencil X + λY. A line and a
// circle meet on the line: P̂(p0 + t d) ∧ X = 0 is a quadratic in t, solved
// with a square root as CGA's split(T) is. Two circles have a line in their
// pencil, A_Y X - A_X Y (the radical axis, where the x² + y² terms cancel), so
// their meet is that line's meet with either circle.
//
// Rotors: PGA2d rotors, R = b a for two lines a, b through O. They act on the
// PGA2d point, which is lifted again: R P̂ R̃ itself is not the lift of the
// rotated point, since the lift depends on the parabola y = x²/4, which a
// rotation moves.
//
// Elements are tagged with their kind (point, line, circle) for drawing; a
// point pair is a plain object { pencil, line, points }.

window.CircleDivision = window.CircleDivision || {};

CircleDivision.r202 = () => {
  const { trace, tex, nameOf, named, record, beginOps, endOps, quietly } = CircleDivision.trace();

  // ---------------------------------------------------------------------------
  // The model
  // ---------------------------------------------------------------------------

  // Indices of the bivector coefficients in ganja's basis order.
  const at = { e01: 5, e02: 6, e03: 7, e12: 8, e13: 9, e23: 10, e0123: 15 };
  const bivector = c => c[0]*1e01 + c[1]*1e02 + c[2]*1e03 + c[3]*1e12 + c[4]*1e13 + c[5]*1e23;

  // X ∧ Y = ⟨X, Y⟩ e0123.
  const pairing = (X, Y) => (X ^ Y)[at.e0123];

  // Kinds, for drawing and for telling lines from circles in a meet.
  const kinds = new WeakMap();
  const tagged = (X, kind) => { kinds.set(X, kind); return X; };
  const kindOf = X => (X && X.pencil) ? "pair" : kinds.get(X);
  const copy = X => tagged(X * 1, kindOf(X));

  // The lift of (x, y). (Brackets around the ∧: ^ binds more loosely than +.)
  const point = (x, y) => tagged((1e12 - x*1e02 + y*1e01) + (((y*y)*1e0 - (x*y)*1e1 + (x*x - y)*1e2) ^ 1e3), "point");

  const xOf = P => -P[at.e02] / P[at.e12];
  const yOf = P => P[at.e01] / P[at.e12];
  // A point is always kept as the lift of its coordinates.
  const normalize = P => point(xOf(P), yOf(P));

  // ↓(P̂): the PGA2d point; ↑: back to the 2-blade.
  const pgaPoint = P => P[at.e12]*1e12 + P[at.e02]*1e02 + P[at.e01]*1e01;
  const liftPGA = p => point(-p[at.e02] / p[at.e12], p[at.e01] / p[at.e12]);

  // ℓ(L): the PGA2d line of a line L = ℓ ∧ e3, as [a, b, c] for ax + by + c = 0
  // and as the vector a e1 + b e2 + c e0.
  const lineCoeffs = L => [L[at.e13], L[at.e23], L[at.e03]];
  const pgaLine = L => L[at.e13]*1e1 + L[at.e23]*1e2 + L[at.e03]*1e0;
  const lineFromCoeffs = ([a, b, c]) => tagged(((a*1e1 + b*1e2 + c*1e0) ^ 1e3), "line");

  // σ: the point circle of a point, |x - p|², as a linear map on bivectors.
  // For P̂ with coefficients k: |p|² = k01 + k03 + k23 (y + y² + x² - y).
  const sigma = X => bivector([X[at.e12], 0, X[at.e01] + X[at.e03] + X[at.e23],
                               X[at.e12], 2*X[at.e02], X[at.e12] - 2*X[at.e01]]);
  const distance2 = (P, Q) => pairing(sigma(normalize(P)), normalize(Q));

  // Circle coefficients: centre and radius.
  const centerXY = C => [-C[at.e13] / (2*C[at.e01]), -(C[at.e23] - C[at.e01]) / (2*C[at.e01])];
  const centerOf = C => point(...centerXY(C));
  const radiusOf = C => {
    const [cx, cy] = centerXY(C);
    return Math.sqrt(Math.max(0, cx*cx + cy*cy - C[at.e03] / C[at.e01]));
  };

  // For labels: the unit normal (nx, ny) of a line and its offset δ, with the
  // line n·x = δ.
  const lineNormal = L => {
    const [a, b, c] = lineCoeffs(L), k = Math.hypot(a, b);
    return { nx: a/k, ny: b/k, delta: -c/k };
  };
  // Two points of a line (for drawing).
  const pointsOnLine = L => {
    const { nx, ny, delta } = lineNormal(L);
    return [[delta*nx, delta*ny], [delta*nx - ny, delta*ny + nx]];
  };

  // ---------------------------------------------------------------------------
  // Straightedge and compass
  // ---------------------------------------------------------------------------

  // A given point.
  const given = (x, y, n) => {
    record(tex(n) + " = \\hat P(" + x + ",\\, " + y + ")");
    return named(point(x, y), n);
  };

  // Straightedge: the line through A and B, the PGA2d join of ↓(A) and ↓(B)
  // (the cross product of their homogeneous coordinates), ∧ e3.
  const lineEnds = new WeakMap();

  const join = (A, B) => {
    const p = [xOf(A), yOf(A), 1], q = [xOf(B), yOf(B), 1];
    return [p[1]*q[2] - p[2]*q[1], p[2]*q[0] - p[0]*q[2], p[0]*q[1] - p[1]*q[0]];
  };

  const lineThrough = (A, B, n) => {
    const name = tex(n || ("L_{" + nameOf(A) + nameOf(B) + "}"));
    record(name + " = \\big({\\downarrow}(" + nameOf(A) + ") \\vee {\\downarrow}(" + nameOf(B) + ")\\big) \\wedge e_3");
    const L = named(lineFromCoeffs(join(A, B)), name);
    lineEnds.set(L, [A, B]);
    return L;
  };

  // Compass: the circle centred at C with radius |P1 P2|,
  // σ(Ĉ) - ⟨σ(P̂1), P̂2⟩ e03, the radius carried over by a pairing.
  const circleCenterRadius = (C, P1, P2, n) => {
    const through = P1 === C;
    const radius = "\\lvert " + nameOf(P1) + nameOf(P2) + "\\rvert";
    const name = tex(n || ("C_{" + nameOf(C) + "}(" + (through ? nameOf(P2) : radius) + ")"));
    record(name + " = \\sigma(" + nameOf(C) + ") - \\langle \\sigma(" + nameOf(P1) + "),\\, " + nameOf(P2) + "\\rangle\\, e_{03}"
      + (through ? "" : "\\qquad \\text{radius } " + radius));
    if (through === false && trace.radii
        && trace.radii.some(r => r.ends[0] === P1 && r.ends[1] === P2) === false) {
      trace.radii.push({ ends: [P1, P2], name: radius });
    }
    return named(tagged(sigma(C) - distance2(P1, P2)*1e03, "circle"), name);
  };

  const circleCenterThrough = (C, P, n) => circleCenterRadius(C, C, P, n);

  // The points of a line L on a conic X: P̂(p0 + t d) ∧ X = 0 is a quadratic
  // in t, with p0 the point of L nearest O and d its unit direction.
  const pointsOn = (L, X) => {
    const { nx, ny, delta } = lineNormal(L);
    const at_t = t => point(delta*nx - t*ny, delta*ny + t*nx);
    const q = t => pairing(X, at_t(t));
    const c0 = q(0), c1 = 0.5*(q(1) - q(-1)), c2 = 0.5*(q(1) + q(-1)) - c0;
    const scale = Math.max(Math.abs(c0), Math.abs(c1), Math.abs(c2)) || 1;
    if (Math.abs(c2) < 1E-12*scale) return Math.abs(c1) < 1E-12*scale ? [] : [at_t(-c0/c1)];
    const disc = c1*c1 - 4*c2*c0;
    if (disc < -1E-10*scale*scale) return [];
    const s = Math.sqrt(Math.max(0, disc));
    return [at_t((-c1 + s)/(2*c2)), at_t((-c1 - s)/(2*c2))];
  };

  // The line of the pencil of X and Y: X or Y if one is a line, otherwise the
  // member A_Y X - A_X Y without x² + y² (two circles' radical axis).
  const pencilLine = (X, Y) => kindOf(X) === "line" ? X : kindOf(Y) === "line" ? Y
    : tagged(Y[at.e01]*X - X[at.e01]*Y, "line");

  // The meet X ∨ Y of two lines or circles: their pencil, with its line and
  // the points where that line meets X (or Y, if X is the line).
  const meet = (X, Y, n) => {
    if (n === undefined) trace.pairs = trace.pairs + 1;
    const name = tex(n || ("T_{" + trace.pairs + "}"));
    record(name + " = " + nameOf(X) + " \\vee " + nameOf(Y));
    const line = pencilLine(X, Y);
    const curve = line === X ? Y : X;
    return named({ pencil: [X, Y], line, points: pointsOn(line, curve) }, name);
  };

  const splitPointPair = T => T.points;

  const intersect = (X, Y, n) => {
    const pair = meet(X, Y, n);
    const points = splitPointPair(pair).map(P => named(P, "\\operatorname{split}(" + nameOf(pair) + ")"));
    return { pair, points };
  };

  // The line through the two points of a pair: the line of its pencil.
  const linePairs = new WeakMap();

  const lineThroughPair = (T, n) => {
    record(tex(n) + " = \\operatorname{line}(" + nameOf(T) + ")");
    const L = named(T.line * 1, n);
    tagged(L, "line");
    linePairs.set(L, T);
    return L;
  };

  // The point where two lines cross: the PGA2d meet of their lines, lifted.
  const pointOfLines = (L1, L2, n) => {
    record(tex(n) + " = {\\uparrow}\\big(\\ell(" + nameOf(L1) + ") \\wedge \\ell(" + nameOf(L2) + ")\\big)");
    return named(liftPGA(pgaLine(L1) ^ pgaLine(L2)), n);
  };

  // ---------------------------------------------------------------------------
  // Branch choice
  // ---------------------------------------------------------------------------

  const choose = (points, by, n) => {
    const f = by.endsWith("x") ? xOf : yOf;
    const larger = by.startsWith("larger");
    const P = points.reduce((a, b) => (larger ? f(b) > f(a) : f(b) < f(a)) ? b : a);
    const [word, axis] = by.split(" ");
    if (n) record(tex(n) + " = " + nameOf(P) + "\\qquad \\text{" + word + " } " + axis);
    return named(P, n);
  };

  // The point of a pair farther from P: the larger ⟨σ(P̂), X̂⟩ = |p - x|².
  const fartherFrom = (points, P, n) => {
    const X = points.reduce((a, b) => distance2(P, b) > distance2(P, a) ? b : a);
    if (n) record(tex(n) + " = " + nameOf(X) + "\\qquad \\text{farther from } " + nameOf(P));
    return named(X, n);
  };

  const otherThan = (points, P, n) => {
    const X = points.reduce((a, b) => distance2(P, b) > distance2(P, a) ? b : a);
    if (n) record(tex(n) + " = " + nameOf(X) + "\\qquad \\text{the point that is not } " + nameOf(P));
    return named(X, n);
  };

  // ---------------------------------------------------------------------------
  // Rotors (PGA2d)
  // ---------------------------------------------------------------------------

  // The rotor about O taking V0 to V1: the product of the reflections in the
  // line L = O V0 (a) and in the line through O perpendicular to V0 - V1 (b).
  // ↓(V0) - ↓(V1) is an ideal point, the direction v0 - v1, and its PGA2d
  // dual is b.
  const rotorBetween = (V0, V1, L, n) => {
    record(n + " = \\big({\\downarrow}(" + nameOf(V0) + ") - {\\downarrow}(" + nameOf(V1) + ")\\big)^{*}\\, \\ell(" + nameOf(L) + "),\\qquad "
      + n + " \\leftarrow " + n + " / \\sqrt{" + n + " \\tilde " + n + "}");
    const [a1, a2] = lineCoeffs(L);
    const a = (a1*1e1 + a2*1e2) * (1 / Math.hypot(a1, a2));
    const dx = xOf(V0) - xOf(V1), dy = yOf(V0) - yOf(V1);
    const b = (dx*1e1 + dy*1e2) * (1 / Math.hypot(dx, dy));
    const R0 = b * a;
    return named(R0 * (1 / Math.sqrt((R0 * ~R0)[0])), n);
  };

  // Apply rotor R to the PGA2d point of X, and lift: ↑(R ↓(X̂) R̃).
  const rotate = (R, X, n) => {
    record(tex(n) + " = {\\uparrow}\\big(" + nameOf(R) + "\\, {\\downarrow}(" + nameOf(X) + ")\\, \\tilde " + nameOf(R) + "\\big)");
    return named(liftPGA(R >>> pgaPoint(X)), n);
  };

  // A reflection in a line, as LaTeX (for the towers' notes).
  const reflectionTex = (L, X) => "{\\uparrow}\\big(\\ell(" + L + ")\\, {\\downarrow}(" + X + ")\\, \\ell(" + L + ")\\big)";

  // ---------------------------------------------------------------------------
  // Compound constructions and stages (construction_core.js)
  // ---------------------------------------------------------------------------

  const { bisect, mirror, carlyleRoots } = CircleDivision.compound({
    circleCenterThrough, meet, intersect, lineThroughPair, lineThrough, pointOfLines, fartherFrom, choose, nameOf });

  const { frame, polygonFromCosine, regularPolygonConstruction } = CircleDivision.stages({
    beginOps, endOps, record, quietly, nameOf, tex, given, lineThrough, circleCenterRadius, circleCenterThrough,
    intersect, otherThan, fartherFrom, choose, bisect, rotorBetween, rotate,
    rotationStepTex: "\\hat V_{k+1} = {\\uparrow}\\big(R\\, {\\downarrow}(\\hat V_{k})\\, \\tilde R\\big)" });

  return { name: "ℝ(2,0,2)", point, normalize, trace, tex, nameOf, named, record, beginOps, endOps, quietly, given,
           lineEnds, lineThrough, circleCenterRadius, circleCenterThrough, centerOf, radiusOf, lineNormal,
           pointsOnLine, centerXY, kindOf, tagged, copy, splitPointPair, meet, intersect, linePairs, lineThroughPair,
           pointOfLines, bisect, xOf, yOf, choose, fartherFrom, otherThan, mirror, rotorBetween, rotate,
           reflectionTex, carlyleRoots, frame, polygonFromCosine, regularPolygonConstruction,
           pairing, sigma, distance2, pgaPoint, liftPGA, pgaLine };
};

// The conic interface the cubic towers use (as gac2d.js and pga2d_conics.js
// give), for the ℝ(2,0,2) constructions: the towers' circles and lines are
// already conics here, and the conics' points already the construction's
// points, so nothing crosses between algebras. A plain function (no algebra
// of its own); C is CircleDivision.pgaConics run in the same algebra as K.
//
//   const G = CircleDivision.r202Conics(K, PC.inline(CircleDivision.pgaConics)());
CircleDivision.r202Conics = (K, C) => ({
  ...C,
  // A copy, so that naming the conic does not rename the circle or line.
  fromK: X => K.copy(X),
  toK: P => K.normalize(P),
  tex: { ...C.tex, fromCGA2: (lhs, name) => lhs + " = " + name,
         toK: (lhs, rhs) => lhs + " = " + rhs + " \\qquad \\text{already a point of the construction}" }
});

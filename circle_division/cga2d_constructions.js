// Compass and straightedge in CGA2d, with an operation trace.
//
// Loaded as a plain script; ganja translates the operators when the page runs
// the factory through its algebra:
//
//   const CGA2 = Algebra(3,1);
//   const K = CGA2.inline(CircleDivision.cga2d)();
//
// Every module of a page must be run through the same algebra class (one
// Algebra(3,1) call), since each call creates its own element type.
window.CircleDivision = window.CircleDivision || {};

CircleDivision.cga2d = () => {

  // ---------------------------------------------------------------------------
  // CGA2d model
  // ---------------------------------------------------------------------------
  //
  // We use the conformal model with two null vectors:
  //
  //   n∞ = e4 + e3
  //   no = 1/2(e4 - e3)
  //
  // Euclidean points are embedded as
  //
  //   P(x,y) = no + x e1 + y e2 + 1/2(x²+y²)n∞,
  //
  // so that for normalized points P·Q = -1/2|p - q|².
  //
  // Only O and V0 are given as coordinates. Everything else is constructed
  // from them with CGA joins, meets, and the compass constructions below.
  // Lines and circles are kept in outer (OPNS) form, X ∧ Y ∧ Z, which is what
  // ganja draws and what the meet & expects.

  const ni = 1e4 + 1e3;
  const no = 0.5 * (1e4 - 1e3);

  const point = (x, y) => no + x*1e1 + y*1e2 + 0.5*(x*x + y*y)*ni;

  // Scale a point so that -P·n∞ = 1 (the no coefficient is 1).
  const normalize = P => P * (1 / -(P | ni)[0]);

  // Operation trace: tex, nameOf, named, record, beginOps, endOps, quietly
  // (see construction_core.js). Every helper below records the CGA operation
  // it performs, as LaTeX.
  const { trace, tex, nameOf, named, record, beginOps, endOps, quietly } = CircleDivision.trace();

  // ---------------------------------------------------------------------------
  // Straightedge and compass in CGA
  // ---------------------------------------------------------------------------

  // A given point, P(x, y) = no + x e1 + y e2 + 1/2(x²+y²) n∞.
  const given = (x, y, n) => {
    record(tex(n) + " = P(" + x + ",\\, " + y + ")");
    return named(point(x, y), n);
  };

  // Straightedge: the line through A and B.
  // The two points each line was drawn through (for placing its label).
  const lineEnds = new WeakMap();

  const lineThrough = (A, B, n) => {
    const name = tex(n || ("L_{" + nameOf(A) + nameOf(B) + "}"));
    record(name + " = " + nameOf(A) + " \\wedge " + nameOf(B) + " \\wedge n_\\infty");
    const L = named(A ^ B ^ ni, name);
    lineEnds.set(L, [A, B]);
    return L;
  };

  // Compass: the circle centred at C with radius |P1 P2|.
  //
  // The dual circle with centre C and radius r is C - 1/2 r² n∞, and
  // P1·P2 = -1/2|p1 - p2|², so the radius is carried over by an inner product
  // without ever being measured.
  const circleCenterRadius = (C, P1, P2, n) => {
    const through = P1 === C;
    const radius = "\\lvert " + nameOf(P1) + nameOf(P2) + "\\rvert";
    const name = tex(n || ("C_{" + nameOf(C) + "}(" + (through ? nameOf(P2) : radius) + ")"));
    record(name + " = \\big(" + nameOf(C) + " + (" + nameOf(P1) + " \\cdot " + nameOf(P2) + ")\\, n_\\infty\\big)^{*}"
      + (through ? "" : "\\qquad \\text{radius } " + radius));
    // A radius taken from elsewhere: keep the segment P1 P2 (the compass
    // opening) so the step can draw where the length comes from.
    if (through === false && trace.radii
        && trace.radii.some(r => r.ends[0] === P1 && r.ends[1] === P2) === false) {
      trace.radii.push({ ends: [P1, P2], name: radius });
    }
    return named(!(C + (P1 | P2)[0]*ni), name);
  };

  // Compass: the circle centred at C through P.
  const circleCenterThrough = (C, P, n) => circleCenterRadius(C, C, P, n);

  // Centre of a circle X (outer form): with s = !X its dual vector, the centre
  // is the sandwich s n∞ s, i.e. n∞ reflected in the circle.
  const centerOf = X => {
    const s = !X;
    return normalize(s * ni * s).Grade(1);
  };

  // Radius of a circle X (outer form), from its dual vector s: s·s = r² once
  // normalized.
  const radiusOf = X => {
    const s = normalize(!X);
    return Math.sqrt(Math.max(0, (s | s)[0]));
  };

  // A line L (outer form) as n·x = δ with |n| = 1: its dual is s = n + δ n∞.
  const lineNormal = L => {
    const s = !L;
    const k = Math.hypot(s[1], s[2]);
    return { nx: s[1]/k, ny: s[2]/k, delta: (s[3] + s[4])/2/k };
  };

  // Convert a flat point F = M ∧ n∞ (the meet of two lines) to the point M.
  //
  // no ⌋ (M ∧ n∞) = M - 1/2|m|² n∞ once normalized; call this Y. M is null,
  // so Y·Y = |m|², and M = Y + 1/2(Y·Y) n∞.
  const flatPointToPoint = F => {
    const Y = normalize(no << F);
    return Y + 0.5*(Y | Y)[0]*ni;
  };

  // Split a point pair T into its two normalized points.
  //
  //   P± = (T ± sqrt(T·T)) (n∞ ⌋ T)
  //
  // T·T < 0 means the pair is imaginary (the objects do not meet).
  const splitPointPair = T => {
    const s2 = (T*T)[0];
    if (s2 < -1E-10) return [];
    const s = Math.sqrt(Math.max(0, s2));
    const D = ni << T;
    return [((T + s)*D).Grade(1), ((T - s)*D).Grade(1)].map(normalize);
  };

  // The meet X & Y of two lines or circles: a point pair.
  const meet = (X, Y, n) => {
    if (n === undefined) trace.pairs = trace.pairs + 1;
    const name = tex(n || ("T_{" + trace.pairs + "}"));
    record(name + " = " + nameOf(X) + " \\vee " + nameOf(Y));
    return named(X & Y, name);
  };

  // Intersection of two lines or circles: the pair, for drawing, and its two
  // points (named split(T) until one is chosen).
  const intersect = (X, Y, n) => {
    const pair = meet(X, Y, n);
    const points = splitPointPair(pair).map(P => named(P, "\\operatorname{split}(" + nameOf(pair) + ")"));
    return { pair, points };
  };

  // The line through the two points of a point pair T.
  // (Lines through a pair remember it, for placing their label.)
  const linePairs = new WeakMap();

  const lineThroughPair = (T, n) => {
    record(tex(n) + " = " + nameOf(T) + " \\wedge n_\\infty");
    const L = named(T ^ ni, n);
    linePairs.set(L, T);
    return L;
  };

  // The point where two lines cross (their meet is a flat point).
  const pointOfLines = (L1, L2, n) => {
    record(tex(n) + " = \\operatorname{pt}(" + nameOf(L1) + " \\vee " + nameOf(L2) + ")");
    return named(flatPointToPoint(L1 & L2), n);
  };

  // ---------------------------------------------------------------------------
  // Branch choice
  // ---------------------------------------------------------------------------
  //
  // A meet gives two points; choosing one of them is the only place the
  // construction looks at orientation. For a normalized point, P·e1 and P·e2
  // are its x and y coordinates.

  const xOf = P => (P | 1e1)[0];
  const yOf = P => (P | 1e2)[0];

  // Choose by "larger x", "smaller x", "larger y" or "smaller y", and name
  // the chosen point n (recorded only when n is given).
  const choose = (points, by, n) => {
    const f = by.endsWith("x") ? xOf : yOf;
    const larger = by.startsWith("larger");
    const P = points.reduce((a, b) => (larger ? f(b) > f(a) : f(b) < f(a)) ? b : a);
    const [word, axis] = by.split(" ");
    if (n) record(tex(n) + " = " + nameOf(P) + "\\qquad \\text{" + word + " } " + axis);
    return named(P, n);
  };

  // The point of a pair that is farther from P (larger -X·P).
  const fartherFrom = (points, P, n) => {
    const X = points.reduce((a, b) => -(b | P)[0] > -(a | P)[0] ? b : a);
    if (n) record(tex(n) + " = " + nameOf(X) + "\\qquad \\text{farther from } " + nameOf(P));
    return named(X, n);
  };

  // The point of a pair that is not P (the pair is P and one other point).
  const otherThan = (points, P, n) => {
    const X = points.reduce((a, b) => -(b | P)[0] > -(a | P)[0] ? b : a);
    if (n) record(tex(n) + " = " + nameOf(X) + "\\qquad \\text{the point that is not } " + nameOf(P));
    return named(X, n);
  };

  // ---------------------------------------------------------------------------
  // Rotors
  // ---------------------------------------------------------------------------

  // The rotor about O taking V0 to V1, as the product of two reflections:
  // in the line L = O V0, then in the bisector of V0 V1 (the vector V0 - V1).
  const rotorBetween = (V0, V1, L, n) => {
    record(n + " = (" + nameOf(V0) + " - " + nameOf(V1) + ")\\, " + nameOf(L) + "^{*},\\qquad "
      + n + " \\leftarrow " + n + " / \\sqrt{" + n + " \\tilde " + n + "}");
    const R0 = (V0 - V1) * !L;
    return named(R0 * (1 / Math.sqrt((R0 * ~R0)[0])), n);
  };

  // Apply rotor R to X: R X R̃.
  const rotate = (R, X, n) => {
    record(tex(n) + " = " + nameOf(R) + "\\, " + nameOf(X) + "\\, \\tilde " + nameOf(R));
    return named(R >>> X, n);
  };

  // ---------------------------------------------------------------------------
  // Compound constructions
  // ---------------------------------------------------------------------------
  //
  // Bisection, mirroring and the Carlyle circle are built from the helpers
  // above only, so they are shared with other models (construction_core.js).
  // In CGA2d the line through a pair T is T ∧ n∞, and a midpoint is a flat
  // point M ∧ n∞.
  const { bisect, mirror, carlyleRoots } = CircleDivision.compound({
    circleCenterThrough, meet, intersect, lineThroughPair, lineThrough, pointOfLines, fartherFrom, choose, nameOf });

  // ---------------------------------------------------------------------------
  // Construction stages
  // ---------------------------------------------------------------------------
  //
  // frame(), polygonFromCosine() and regularPolygonConstruction() only use
  // the helpers above, so they are shared with other models
  // (construction_core.js).
  const { frame, polygonFromCosine, regularPolygonConstruction } = CircleDivision.stages({
    beginOps, endOps, record, quietly, nameOf, tex, given, lineThrough, circleCenterRadius, circleCenterThrough,
    intersect, otherThan, fartherFrom, choose, bisect, rotorBetween, rotate });

  return { ni, no, point, normalize, trace, tex, nameOf, named, record, beginOps, endOps, quietly, given, lineEnds, lineThrough, circleCenterRadius, circleCenterThrough, centerOf, radiusOf, lineNormal, flatPointToPoint, splitPointPair, meet, intersect, linePairs, lineThroughPair, pointOfLines, bisect, xOf, yOf, choose, fartherFrom, otherThan, mirror, rotorBetween, rotate, carlyleRoots, frame, polygonFromCosine, regularPolygonConstruction };
};

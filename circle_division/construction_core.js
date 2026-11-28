// The model-neutral part of the circle-division constructions: the
// operation trace, the compound constructions (bisection, mirroring, the
// Carlyle circle) and the three construction stages. A model (CGA2d in
// cga2d_constructions.js, ℝ(2,0,2) in r202_constructions.js) supplies the
// straightedge and compass helpers; these files hold no algebra of their own,
// so they are loaded as plain scripts, not run through Algebra().

window.CircleDivision = window.CircleDivision || {};

// The operation trace.
//
// Every construction helper of a model records the operation it performs,
// as LaTeX that the side panel renders with KaTeX.
//
// Values are named in a WeakMap: given points and chosen points get the
// caller's name (O, Q, A0, ... converted to LaTeX by tex()), other objects
// get a name built from their inputs (C_{O}(V_{0}) is the circle centred at O
// through V0). A step's ops are whatever was recorded between beginOps() and
// endOps().
CircleDivision.trace = () => {
  const trace = { ops: null, uses: null, radii: null, paused: false, names: new WeakMap(), pairs: 0 };

  // LaTeX for a plain name: V16 → V_{16}, Q′ → Q'. LaTeX names pass through.
  const tex = n => n.replace(/^([A-Za-z]+)(\d+)$/, "$1_{$2}").replace(/′/g, "'");

  // Looking up a name during a step also records the value as used by it;
  // every helper names its inputs, so this collects the step's inputs.
  const nameOf = X => {
    if (trace.uses) trace.uses.add(X);
    return trace.names.get(X) || "?";
  };
  const named = (X, n) => {
    if (n) trace.names.set(X, tex(n));
    return X;
  };
  const record = s => {
    if (trace.ops && trace.paused === false) trace.ops.push(s);
  };
  const beginOps = () => {
    trace.ops = [];
    trace.uses = new Set();
    trace.radii = [];
    trace.pairs = 0;
  };
  // A step's recorded ops, the set of values it used, and its radius
  // segments (where a compass took a length from two other points).
  const endOps = () => {
    const recorded = { ops: trace.ops, uses: trace.uses, radii: trace.radii };
    trace.ops = null;
    trace.uses = null;
    trace.radii = null;
    return recorded;
  };

  // Run f without recording (for loops whose first pass has been recorded).
  const quietly = f => {
    trace.paused = true;
    try { return f(); } finally { trace.paused = false; }
  };

  return { trace, tex, nameOf, named, record, beginOps, endOps, quietly };
};

// Compound constructions, from a model's helpers: bisection, mirroring in a
// line, and the Carlyle circle.
//
//   const { bisect, mirror, carlyleRoots } = CircleDivision.compound({
//     circleCenterThrough, meet, intersect, lineThroughPair, lineThrough, pointOfLines,
//     fartherFrom, choose, nameOf });
CircleDivision.compound = K => {
  const { circleCenterThrough, meet, intersect, lineThroughPair, lineThrough, pointOfLines,
          fartherFrom, choose, nameOf } = K;

  // Classical bisection of segment AB with compass and straightedge.
  //
  //   1. circles centred at A through B and centred at B through A;
  //   2. their meet is a point pair T;
  //   3. the perpendicular bisector is the line through T;
  //   4. the midpoint M is where it crosses line AB.
  //
  // names.line names the bisector (default B_AB); the midpoint (and line AB,
  // L_AB, which it is found on) is only constructed when names.midpoint is
  // given. names.on: an existing line through A and B to find it on instead.
  const bisect = (A, B, names) => {
    const ab = nameOf(A) + nameOf(B);
    const circles = [circleCenterThrough(A, B), circleCenterThrough(B, A)];
    const pair = meet(circles[0], circles[1], "T_{" + ab + "}");
    const line = lineThroughPair(pair, (names && names.line) || ("B_{" + ab + "}"));
    // The midpoint is found on line AB: names.on when that line already
    // exists (e.g. the x-axis), otherwise the line through A and B.
    const on = names && names.on;
    const segment = names && names.midpoint ? (on || lineThrough(A, B)) : null;
    const midpoint = segment ? pointOfLines(line, segment, names.midpoint) : null;
    // lines: the bisector, plus line AB when it was constructed here.
    const lines = segment && on == null ? [line, segment] : [line];
    return { circles, pair, line, segment, lines, midpoint };
  };

  // The mirror image of X in the line through A and B, by compass.
  //
  //   1. circles centred at A and at B, both through X;
  //   2. their meet is the pair T = {X, X′}, symmetric about line AB;
  //   3. X′ is the point of T farther from X;
  //   4. the line through the pair is perpendicular to AB.
  //
  // (Algebraically X′ is X reflected in the line AB.)
  // names: { image, pair, line } name X′, T and the perpendicular.
  const mirror = (X, A, B, names) => {
    const circles = [circleCenterThrough(A, X), circleCenterThrough(B, X)];
    const { pair, points } = intersect(circles[0], circles[1], names.pair);
    const image = fartherFrom(points, X, names.image);
    const line = lineThroughPair(pair, names.line);
    return { circles, pair, image, line };
  };

  // The Carlyle circle.
  //
  // For a quadratic
  //
  //   x² - s x + p = 0
  //
  // with roots of sum s and product p, the Carlyle circle has diameter
  // A = (0, 1) to B = (s, p) and meets the x-axis at the two roots.
  //
  // Its centre is
  //
  //   M = (s/2, (1+p)/2) = midpoint of S = (s, 0) and Y = (0, 1+p),
  //
  // so a Carlyle step only needs S on the x-axis and Y on the y-axis. Each
  // quadratic in a Gauss-period tower (17, 257, 65537, ...) is one such step;
  // what differs between divisions is how the S and Y points are obtained from
  // earlier roots. The circle itself is the circle centred at M through A.
  //
  // largerName / smallerName name (and record) the chosen roots.
  const carlyleRoots = (M, A, xAxis, largerName, smallerName) => {
    const m = nameOf(M);
    const circle = circleCenterThrough(M, A, "K_{" + m + "}");
    const roots = intersect(xAxis, circle, "T_{" + m + "}");
    return {
      circle,
      pair: roots.pair,
      larger: choose(roots.points, "larger x", largerName),
      smaller: choose(roots.points, "smaller x", smallerName)
    };
  };

  return { bisect, mirror, carlyleRoots };
};

// The construction stages, from a model's helpers:
//
//   const { frame, polygonFromCosine, regularPolygonConstruction } = CircleDivision.stages({
//     beginOps, endOps, record, quietly, nameOf, tex, given, lineThrough, circleCenterRadius,
//     circleCenterThrough, intersect, otherThan, fartherFrom, choose, bisect, rotorBetween, rotate });
//
  // A division of the circle into n parts is built in three stages:
  //
  //   1. frame(): the shared frame (axes, unit circle, Q, A) from O and V0.
  //   2. a per-n tower of Carlyle steps ending at H = (2cos(2π/n), 0).
  //      Each step solves one quadratic x² - s x + p = 0 of Gauss periods.
  //   3. polygonFromCosine(): from H, the vertices V1 and V(n-1), followed by
  //      rotor stepping and compass chord stepping around the circle.
  //
  // Only stage 2 depends on n. Adding another constructible n (for example
  // 257) means adding another tower to `divisions`.

CircleDivision.stages = K => {
  const { beginOps, endOps, record, quietly, nameOf, tex, given, lineThrough, circleCenterRadius,
          circleCenterThrough, intersect, otherThan, fartherFrom, choose, bisect, rotorBetween, rotate } = K;
  // The repeated rotor step, as LaTeX (a model may word it differently).
  const rotationStepTex = K.rotationStepTex || "\\hat V_{k+1} = R\\, \\hat V_{k}\\, \\tilde R";

  // Stage 1: the frame, shared by every division.
  const frame = () => {
    const steps = [];

    // Frame step 0: given O and V0, the x-axis OV0 and the unit circle
    // centred at O through V0. They meet again at Q = (-1, 0).
    beginOps();
    const O = given(0, 0, "O");
    const V0 = given(1, 0, "V0");
    const xAxis = lineThrough(O, V0, "L_x");
    const unit = circleCenterThrough(O, V0, "C_u");
    const Qmeet = intersect(xAxis, unit);
    const Q = otherThan(Qmeet.points, V0, "Q");

    steps.push({
      title: "Given O and V0: the x-axis and unit circle meet again at Q",
      ...endOps(),
      objects: {
        lines: [xAxis],
        circles: [unit],
        pointPairs: [Qmeet.pair],
        points: [
          { p: O, label: "O" },
          { p: V0, label: "V0" },
          { p: Q, label: "Q" }
        ]
      }
    });

    // Frame step 1: the y-axis is the perpendicular bisector of QV0 (O is
    // the midpoint of QV0). It meets the unit circle at A = (0, 1).
    beginOps();
    const bisQV0 = bisect(Q, V0, { line: "L_y" });
    const yAxis = bisQV0.line;
    const Ameet = intersect(yAxis, unit);
    const A = choose(Ameet.points, "larger y", "A");

    steps.push({
      title: "Bisect QV0 for the y-axis; it meets the unit circle at A",
      ...endOps(),
      objects: {
        lines: [yAxis],
        circles: bisQV0.circles,
        pointPairs: [bisQV0.pair, Ameet.pair],
        points: [{ p: A, label: "A" }]
      }
    });

    return { O, V0, Q, A, xAxis, yAxis, unit, steps };
  };

  // Stage 3: from H = (2cos(2π/n), 0) to the full n-gon.
  //
  // The tower gives H (and optionally hNote, a LaTeX line recorded first, for
  // when H is a point the frame already has). The circle centred at H with
  // radius |OV0| then meets the unit circle in V1 and V(n-1), the points with
  // x = cos(2π/n).
  //
  // When H = O (n = 4) that circle is the unit circle itself and the meet is
  // degenerate, so the tower instead supplies firstVertices(F, last), which
  // returns { V1, Vlast, title, objects } directly.
  //
  // A tower can also supply edge(F, vertexName): an edge it already has,
  // { edgeFrom, edgeTo, edgeIndex, title, objects }, with edgeFrom =
  // V(edgeIndex). The polygon is then stepped from that edge (the 15-gon).
  const polygonFromCosine = (F, tower, n) => {
    const { O, V0, unit, xAxis } = F;
    const last = "V" + (n - 1);
    const vertexName = k => "V" + (((k % n) + n) % n);
    beginOps();

    // The edge the polygon is stepped from: edgeFrom = V(edgeIndex) and
    // edgeTo = V(edgeIndex + 1). Usually V0 V1; the 15-gon uses U1 P2 = V5 V6.
    let edgeFrom, edgeTo, edgeIndex, title, objects, marked;
    if (tower.edge) {
      ({ edgeFrom, edgeTo, edgeIndex, title, objects } = tower.edge(F, vertexName));
      marked = { first: edgeFrom, second: edgeTo,
                 firstLabel: vertexName(edgeIndex), secondLabel: vertexName(edgeIndex + 1) };
    } else {
      let V1, Vlast;
      if (tower.firstVertices) {
        ({ V1, Vlast, title, objects } = tower.firstVertices(F, last));
      } else {
        const H = tower.H;
        if (tower.hNote) record(tower.hNote);
        const circleAtH = circleCenterRadius(H, O, V0);
        const finalMeet = intersect(unit, circleAtH);
        V1 = choose(finalMeet.points, "larger y", "V1");
        Vlast = choose(finalMeet.points, "smaller y", last);
        title = "Unit circle at " + nameOf(H).replace(/[_{}]/g, "") + " locates V1 and " + last;
        objects = {
          lines: [],
          circles: [circleAtH],
          pointPairs: [finalMeet.pair],
          points: [
            { p: V1, label: "V1" },
            { p: Vlast, label: last }
          ]
        };
      }
      edgeFrom = V0;
      edgeTo = V1;
      edgeIndex = 0;
      marked = { first: V1, second: Vlast, firstLabel: "V1", secondLabel: last };
    }

    // Rotor stepping.
    //
    // The rotor R taking edgeFrom to edgeTo about O is a product of two
    // reflections:
    //
    //   a = line O edgeFrom (as a vector)
    //   b = edgeFrom - edgeTo  (perpendicular bisector of the edge, which
    //                           passes through O as both ends lie on the unit
    //                           circle)
    //
    //   R = b a / |b a|,   V(k+1) = R V(k) R̃
    //
    // R is the rotation by 2π/n whichever edge defines it, so the rotor-stepped
    // vertices always start from V0. The first rotation is recorded; the rest
    // repeat it.
    const edgeLine = edgeIndex === 0 ? xAxis : lineThrough(O, edgeFrom);
    const R = rotorBetween(edgeFrom, edgeTo, edgeLine, "R");

    const rotorPoints = [V0];
    rotorPoints.push(rotate(R, V0, "\\hat V_{1}"));
    quietly(() => {
      for (let k = 2; k < n; k++) rotorPoints.push(rotate(R, rotorPoints[k - 1], "\\hat V_{" + k + "}"));
    });
    if (n > 3) record("\\dots\\quad " + rotationStepTex + " \\qquad \\text{for } k = 1, \\dots, " + (n - 2));

    const rotorVertices = rotorPoints.map((p, k) => ({ p, label: "V̂" + k }));
    const rotorEdges = rotorPoints.map((p, k) => [p, rotorPoints[(k + 1) % n]]);

    // Compass chord stepping.
    //
    // Lay off the edge's length around the unit circle, starting from the
    // edge itself. The circle centred at the current vertex with that radius
    // meets the unit circle in the previous vertex and the next one; the next
    // one is the point farther from the previous vertex. The first pass is
    // recorded; the rest repeat it.
    const stepped = [edgeFrom, edgeTo];
    // (For a given edge this circle is the compass opening already recorded.)
    const firstChord = () => circleCenterRadius(edgeFrom, edgeFrom, edgeTo);
    const chordCircles = [tower.edge ? quietly(firstChord) : firstChord()];

    const compassStep = k => {
      const current = stepped[k];
      const chordCircle = circleCenterRadius(current, edgeFrom, edgeTo);
      const candidates = intersect(unit, chordCircle).points;
      stepped.push(fartherFrom(candidates, stepped[k - 1], vertexName(edgeIndex + k + 1)));
      chordCircles.push(chordCircle);
    };

    compassStep(1);
    quietly(() => {
      for (let k = 2; k < n - 1; k++) compassStep(k);
    });
    const third = tex(vertexName(edgeIndex + 3)), lastStepped = tex(vertexName(edgeIndex + n - 1));
    const wraps = edgeIndex + 3 < n && edgeIndex > 0;
    if (n > 4) record("\\dots\\quad \\text{repeated for } " + third + " \\text{ to } " + lastStepped
      + (wraps ? " \\text{ (through } V_{0}\\text{)}" : ""));
    if (n === 4) record("\\dots\\quad \\text{repeated for } " + third);

    // Index the stepped vertices by their place in the polygon (V0 first).
    const compassVertices = [];
    stepped.forEach((p, j) => { compassVertices[(edgeIndex + j) % n] = p; });

    const compassPoints = compassVertices.map((p, i) => ({ p, label: "C" + i }));
    const compassEdges = compassVertices.map((p, k) => [p, compassVertices[(k + 1) % n]]);

    const step = {
      title: title + "; rotor and compass stepping",
      ...endOps(),
      objects
    };

    return {
      step,
      constructed: { V1: marked.first, Vlast: marked.second, firstLabel: marked.firstLabel, lastLabel: marked.secondLabel },
      rotor: { vertices: rotorVertices, edges: rotorEdges },
      compass: { vertices: compassPoints, edges: compassEdges, circles: chordCircles }
    };
  };

  const regularPolygonConstruction = (divisions, n) => {
    const F = frame();
    const tower = divisions[n].tower(F);
    const finish = polygonFromCosine(F, tower, n);

    return {
      n,
      steps: [...F.steps, ...tower.steps, finish.step],
      base: F,
      constructed: finish.constructed,
      rotor: finish.rotor,
      compass: finish.compass
    };
  };

  return { frame, polygonFromCosine, regularPolygonConstruction };
};

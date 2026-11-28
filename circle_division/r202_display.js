// Drawing for the ℝ(2,0,2) constructions. ganja's graph draws conformal
// (CGA2d) elements, so the scene's points, lines, circles and point pairs are
// redrawn as CGA2d elements from their coordinates. This is display only: no
// construction step uses it.
//
//   const display = CGA2.inline(CircleDivision.r202Display)()(K);
//   CGA2.inline(CircleDivision.view)()(K, divisions, { display });
//
// K is CircleDivision.r202; it tags its elements with their kind.
window.CircleDivision = window.CircleDivision || {};

CircleDivision.r202Display = () => K => {
  const ni = 1e4 + 1e3, no = 0.5*(1e4 - 1e3);
  const pt = (x, y) => no + x*1e1 + y*1e2 + 0.5*(x*x + y*y)*ni;

  // One element of the scene; null for a pair without real points.
  const show = X => {
    if (Array.isArray(X)) return X.map(show).filter(Y => Y !== null);
    const kind = K.kindOf(X);
    if (kind === "point") return pt(K.xOf(X), K.yOf(X));
    if (kind === "line") {
      const [p, q] = K.pointsOnLine(X);
      return pt(...p) ^ pt(...q) ^ ni;
    }
    if (kind === "circle") {
      const [cx, cy] = K.centerXY(X), r = K.radiusOf(X);
      return !(pt(cx, cy) - (0.5*r*r)*ni);
    }
    if (kind === "pair") {
      const ps = K.splitPointPair(X).map(P => pt(K.xOf(P), K.yOf(P)));
      return ps.length === 2 ? ps[0] ^ ps[1] : ps.length === 1 ? ps[0] : null;
    }
    // Colours, labels and raw SVG pass through.
    return X;
  };
  return show;
};

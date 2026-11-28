// Headless run of the polygon constructions: every step's title, ops and
// labelled points, and the rotor- and compass-stepped vertices, as JSON.
//
//   node verification/dump_constructions.js <cga|gac|r202> > out.json
//
// cga: the Carlyle towers in CGA2d (polygons.html); gac: the cubic towers
// with GAC (gac-polygons.html); r202: every tower in ℝ(2,0,2)
// (r202-polygons.html). Dumping before and after a change to shared code and
// comparing the files (cmp) shows whether the pages' constructions changed.
const fs = require('fs'), path = require('path'), vm = require('vm');
// The repository root (default: the parent of this folder), and ganja.js
// (default: verification/ganja.js; see README.md).
const repo = process.env.REPO || path.join(__dirname, '..');
const Algebra = require(process.env.GANJA || path.join(__dirname, 'ganja.js'));
const model = process.argv[2];
if (['cga', 'gac', 'r202'].includes(model) === false) throw new Error('usage: dump_constructions.js <cga|gac|r202>');
global.window = global;
for (const f of ['colors', 'numeric', 'construction_core', 'cga2d_constructions', 'gac2d', 'pga2d_conics',
                 'r202_constructions', 'cga2d_towers', 'cubic_towers']) {
  const p = path.join(repo, 'circle_division', f + '.js');
  if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: p });
}
const CD = window.CircleDivision;
let K, divisions;
if (model === 'r202') {
  const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
  K = PC.inline(CD.r202)();
  const G = CD.r202Conics(K, PC.inline(CD.pgaConics)());
  divisions = { ...PC.inline(CD.cga2dTowers)()(K), ...PC.inline(CD.cubicTowers)()(K, G) };
} else {
  const CGA2 = Algebra({ p: 3, q: 1, baseType: Float64Array });
  K = CGA2.inline(CD.cga2d)();
  if (model === 'cga') divisions = CGA2.inline(CD.cga2dTowers)()(K);
  else divisions = CGA2.inline(CD.cubicTowers)()(K, Algebra({ p: 5, q: 3, graded: false, baseType: Float64Array }).inline(CD.gac)());
}
const xy = p => { const q = K.normalize(p); return [+K.xOf(q).toFixed(9), +K.yOf(q).toFixed(9)]; };
const out = {};
for (const n of Object.keys(divisions)) {
  const c = K.regularPolygonConstruction(divisions, Number(n));
  out[n] = { V1: xy(c.constructed.V1), Vlast: xy(c.constructed.Vlast),
             rotor: c.rotor.vertices.map(v => xy(v.p)), compass: c.compass.vertices.map(v => xy(v.p)),
             steps: c.steps.map(s => ({ title: s.title, ops: s.ops,
               points: (s.objects.points || []).map(q => [q.label, ...xy(q.p)]) })) };
}
console.log(JSON.stringify(out, null, 1));

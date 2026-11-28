// Checks of the claims behind circle_division/r202_constructions.js: meet
// points lie on both objects, σ gives squared distances, and R P̂ R̃ is a
// 2-blade but not the lift of the rotated point.
//
//   node verification/check_r202_claims.js
const fs = require('fs'), path = require('path'), vm = require('vm');
// The repository root (default: the parent of this folder), and ganja.js
// (default: verification/ganja.js; see README.md).
const repo = process.env.REPO || path.join(__dirname, '..');
const Algebra = require(process.env.GANJA || path.join(__dirname, 'ganja.js'));
global.window = global;
for (const f of ['numeric', 'construction_core', 'pga2d_conics', 'r202_constructions'])
  vm.runInThisContext(fs.readFileSync(path.join(repo, 'circle_division', f + '.js'), 'utf8'));
const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
const K = PC.inline(CircleDivision.r202)();
// Every split point lies on both objects of its meet.
const O = K.point(0, 0), V0 = K.point(1, 0), M = K.point(-0.5, 2), S = K.point(1, 1);
const cases = [[K.lineThrough(O, V0), K.circleCenterThrough(O, V0)], [K.circleCenterThrough(M, S), K.circleCenterThrough(O, V0)],
               [K.circleCenterThrough(O, S), K.circleCenterThrough(V0, S)], [K.lineThrough(M, S), K.circleCenterRadius(O, M, S)]];
let worst = 0;
for (const [X, Y] of cases) for (const P of K.meet(X, Y).points)
  worst = Math.max(worst, Math.abs(K.pairing(X, P)), Math.abs(K.pairing(Y, P)));
console.log("split points on both objects, worst |X ∧ P|:", worst.toExponential(2));
// σ gives squared distances.
console.log("⟨σ(M), S⟩ =", K.distance2(M, S), " |m - s|² =", 1.5**2 + 1);
// R P̂ R̃ versus the lift of the rotated point.
const Rot = K.rotorBetween(V0, K.point(Math.cos(1), Math.sin(1)), K.lineThrough(O, V0), "R");
const P = K.point(0.3, 0.7), direct = PC.inline((R, X) => R >>> X)(Rot, P), lifted = K.rotate(Rot, P, "x");
console.log("rotated PGA2d point:", K.xOf(lifted).toFixed(6), K.yOf(lifted).toFixed(6),
  " expected", (0.3*Math.cos(1) - 0.7*Math.sin(1)).toFixed(6), (0.3*Math.sin(1) + 0.7*Math.cos(1)).toFixed(6));
console.log("R P̂ R̃ equals the lift?", Math.max(...[...direct].map((v, i) => Math.abs(v - lifted[i]))) < 1e-9,
  "; is it still a 2-blade?", Math.abs(K.pairing(direct, direct)) < 1e-9);

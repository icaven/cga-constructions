// Checks of the point-circle map σ for the metrics of Figure 3 in r202.html
// (Euclidean x² + y², Minkowski x² - y², Galilean x²): for the form
// αx² + βy², the point circle of a lift is linear in the lift's coefficients,
//
//   A = αX12, C = βX12, D = 2αX02, E = -2βX01, F = α(X23 + X01) + βX03,
//
// so that ⟨σ(Â), B̂⟩ = αΔx² + βΔy², and the compass curve σ(Ĉ) - ⟨σ(Â), B̂⟩ e03
// passes through C + (B - A). The Euclidean case must equal the σ of
// circle_division/r202_constructions.js.
//
//   node verification/check_sigma_metrics.js
const fs = require('fs'), path = require('path'), vm = require('vm');
// The repository root (default: the parent of this folder), and ganja.js
// (default: verification/ganja.js; see README.md).
const repo = process.env.REPO || path.join(__dirname, '..');
const Algebra = require(process.env.GANJA || path.join(__dirname, 'ganja.js'));
global.window = global;
for (const f of ['numeric', 'construction_core', 'pga2d_conics', 'r202_constructions'])
  vm.runInThisContext(fs.readFileSync(path.join(repo, 'circle_division', f + '.js'), 'utf8'));
const PC = Algebra({ metric: [0, 1, 1, 0], graded: false, baseType: Float64Array });
const R = PC.inline(CircleDivision.r202)(), G = PC.inline(CircleDivision.pgaConics)();

// σ for the form αx² + βy², as in r202.html's Figure 3 (coefficients A..F).
const sigmaCoeffs = (X, [al, be]) => {
  const k01 = X[5], k02 = X[6], k03 = X[7], k12 = X[8], k23 = X[10];
  return [al*k12, 0, be*k12, 2*al*k02, -2*be*k01, al*(k23 + k01) + be*k03];
};

let fails = 0;
const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name, extra); if (!cond) fails++; };
const rnd = () => Math.random()*4 - 2;

for (const [name, q] of [['Euclidean', [1, 1]], ['Minkowski', [1, -1]], ['Galilean', [1, 0]]]) {
  let worstD = 0, worstCurve = 0;
  for (let i = 0; i < 50; i++) {
    const a = [rnd(), rnd()], b = [rnd(), rnd()], c = [rnd(), rnd()];
    const d2 = R.pairing(G.conic(...sigmaCoeffs(R.point(...a), q)), R.point(...b));
    worstD = Math.max(worstD, Math.abs(d2 - (q[0]*(a[0] - b[0])**2 + q[1]*(a[1] - b[1])**2)));
    const co = sigmaCoeffs(R.point(...c), q);
    co[5] -= d2;
    const p = [c[0] + b[0] - a[0], c[1] + b[1] - a[1]];
    worstCurve = Math.max(worstCurve, Math.abs(co[0]*p[0]**2 + co[2]*p[1]**2 + co[3]*p[0] + co[4]*p[1] + co[5]));
  }
  ok(name + ': ⟨σ(Â), B̂⟩ = αΔx² + βΔy²', worstD < 1e-9, worstD.toExponential(1));
  ok(name + ': the compass curve passes through C + (B - A)', worstCurve < 1e-9, worstCurve.toExponential(1));
}

let worstSigma = 0;
for (let i = 0; i < 20; i++) {
  const X = R.point(rnd(), rnd()), e = G.coefficientsOf(R.sigma(X)), g = sigmaCoeffs(X, [1, 1]);
  worstSigma = Math.max(worstSigma, ...e.map((v, j) => Math.abs(v - g[j])));
}
ok('Euclidean case equals R.sigma', worstSigma < 1e-12, worstSigma.toExponential(1));
console.log(fails ? fails + ' FAILED' : 'all passed');
process.exitCode = fails ? 1 : 0;

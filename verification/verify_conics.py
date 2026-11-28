"""Symbolic checks for the route-B note: conics as bivectors of R^4 = PGA2d + E3."""
import sympy as sp
import random

s, t, x, y, lam = sp.symbols('s t x y lam')
PAIRS = [(0, 1), (0, 2), (0, 3), (1, 2), (1, 3), (2, 3)]   # E01 E02 E03 E12 E13 E23


def wedge(u, v):
    return {p: sp.expand(u[p[0]] * v[p[1]] - u[p[1]] * v[p[0]]) for p in PAIRS}


def pair(B, C):
    """Coefficient of E0123 in B ^ C."""
    return sp.expand(B[(0, 1)] * C[(2, 3)] - B[(0, 2)] * C[(1, 3)] + B[(0, 3)] * C[(1, 2)]
                     + B[(1, 2)] * C[(0, 3)] - B[(1, 3)] * C[(0, 2)] + B[(2, 3)] * C[(0, 1)])


def c(u):  # twisted cubic: tangent line L_u = E2 - u E1 + u^2 E0 of y = x^2/4, plus u^3 E3
    return [u**2, -u, 1, u**3]


# 1. The chord through c(s), c(t) is a polynomial in x = s+t, y = st.
chord = {p: sp.factor(v / (t - s)) for p, v in wedge(c(s), c(t)).items()}
print("chord / (t-s):", chord)

up = {(0, 1): y, (0, 2): -x, (0, 3): y**2, (1, 2): sp.Integer(1), (1, 3): -x * y, (2, 3): x**2 - y}
for p in PAIRS:
    assert sp.expand(chord[p] - up[p].subs({x: s + t, y: s * t})) == 0, p
print("1. up(x,y) equals c(s)^c(t)/(t-s) with x=s+t, y=st")

# 2. up(x,y) is a 2-blade for every (x, y).
assert pair(up, up) == 0
print("2. up ^ up = 0 identically")

# 3. PGA2d reading: point part p = E12 + x E20 + y E01 is the PGA point (x, y)
#    (E20 = -E02, E01 coefficient is y), and the line part l (up = p + l ^ E3) passes through it.
l = [up[(0, 3)], up[(1, 3)], up[(2, 3)]]            # coefficients of E0, E1, E2
assert sp.expand(l[0] + l[1] * x + l[2] * y) == 0
print("3. line part l =", l, "passes through (x, y)")

# 4. Conic coefficients -> bivector, incidence is C ^ up.
A, B, Cc, D, E, F = sp.symbols('A B C D E F')
conic = {(0, 1): -B - 0, (0, 2): 0, (0, 3): 0, (1, 2): 0, (1, 3): 0, (2, 3): 0}
# Solve for the bivector whose pairing with up gives the conic polynomial.
k = sp.symbols('k0:6')
Cv = dict(zip(PAIRS, k))
target = A * x**2 + B * x * y + Cc * y**2 + D * x + E * y + F
eqs = sp.Poly(pair(Cv, up) - target, x, y).coeffs()
sol = sp.solve(eqs, k)
print("4. conic bivector:", {p: sol[kk] for p, kk in zip(PAIRS, k)})
Cv = {p: sol[kk] for p, kk in zip(PAIRS, k)}
assert sp.expand(pair(Cv, up) - target) == 0

# 5. Conic through five points, compared with the direct 6x6 fit.
random.seed(1)
pts = [(sp.Rational(random.randint(-9, 9), random.randint(1, 5)),
        sp.Rational(random.randint(-9, 9), random.randint(1, 5))) for _ in range(5)]
M = sp.Matrix([[pair({p: (1 if p == q else 0) for p in PAIRS}, {p: up[p].subs({x: a, y: b}) for p in PAIRS})
                for q in PAIRS] for a, b in pts])
C5 = dict(zip(PAIRS, M.nullspace()[0]))
mono = sp.Matrix([[a * a, a * b, b * b, a, b, 1] for a, b in pts]).nullspace()[0]
direct = sum(cf * m for cf, m in zip(mono, [x * x, x * y, y * y, x, y, 1]))
ratio = sp.simplify(pair(C5, up) / direct)
assert ratio.free_symbols == set(), ratio
print("5. five-point conic matches direct fit up to scale", ratio)

# 6. Every plane line (A=B=C=0) is a 2-blade; the parabola y = x^2/4 is not.
line = {p: v.subs({A: 0, B: 0, Cc: 0}) for p, v in Cv.items()}
assert pair(line, line) == 0
K = {p: v.subs({A: 1, B: 0, Cc: 0, D: 0, E: -4, F: 0}) for p, v in Cv.items()}
print("6. lines are 2-blades; K^K =", pair(K, K), "; general C^C =", sp.factor(pair(Cv, Cv)))

# 7. Meet: the pencil C1 + lam C2 holds two 2-blades.
C1 = {p: v.subs({A: 1, B: 0, Cc: 1, D: 0, E: 0, F: -4}) for p, v in Cv.items()}     # circle r=2
C2 = {p: v.subs({A: 1, B: 0, Cc: 4, D: 0, E: 0, F: -9}) for p, v in Cv.items()}     # ellipse
Pl = {p: C1[p] + lam * C2[p] for p in PAIRS}
roots = sp.solve(pair(Pl, Pl), lam)
print("7. 2-blades in pencil at lam =", roots)

# 8. Moebius maps of t lift to linear maps of R^4 (outermorphisms) and act on the plane
#    as the projective maps preserving K. Check t -> t + a: (x, y) -> (x + 2a, y + a x + a^2).
a = sp.symbols('a')
g = sp.Matrix(4, 4, lambda i, j: 0)
u = sp.symbols('u')
img = c(u + a)
basis_coeffs = [sp.Poly(sp.expand(comp), u) for comp in img]
# Express c(u+a) as G c(u): c(u) = [u^2, -u, 1, u^3]; columns indexed by these monomials.
mon = [u**2, -u, sp.Integer(1), u**3]
G = sp.Matrix(4, 4, lambda i, j: sp.Poly(sp.expand(img[i]), u).coeff_monomial(
    [u**2, u, 1, u**3][j]) * (-1 if j == 1 else 1))
assert sp.simplify(G * sp.Matrix(c(u)) - sp.Matrix(img)) == sp.zeros(4, 1)
upv = sp.Matrix(4, 4, lambda i, j: 0)
def bv_apply(G, Bd):
    out = {p: 0 for p in PAIRS}
    for (i, j), v in Bd.items():
        gi, gj = list(G[:, i]), list(G[:, j])
        w = wedge(gi, gj)
        for p in PAIRS:
            out[p] += v * w[p]
    return {p: sp.expand(out[p]) for p in PAIRS}
moved = bv_apply(G, up)
target_up = {p: sp.expand(up[p].subs({x: x + 2 * a, y: y + a * x + a**2}, simultaneous=True)) for p in PAIRS}
assert all(sp.expand(moved[p] - target_up[p]) == 0 for p in PAIRS)
print("8. t -> t+a lifts: up(x,y) -> up(x+2a, y+ax+a^2)")

# 9. A Euclidean translation y -> y + 1 does not preserve the Klein form, so it is no outermorphism.
# Its induced map on conic bivectors: C(x,y) -> C(x, y-1). Check pairing of the image with itself.
shifted = {p: v for p, v in Cv.items()}
Ct = dict(zip(PAIRS, [sol[kk] for kk in k]))
tr = {A: A, B: B, Cc: Cc, D: D, E: E - 2 * Cc, F: F - E + Cc}   # y -> y - 1 in the conic polynomial
img_form = sp.expand(pair({p: v.subs(tr, simultaneous=True) for p, v in Cv.items()},
                          {p: v.subs(tr, simultaneous=True) for p, v in Cv.items()}))
print("9. Klein form changes under y-translation:", sp.expand(img_form - pair(Cv, Cv)) != 0)

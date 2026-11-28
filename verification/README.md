# Verification scripts

Checks for the ℝ(2,0,2) model of conics (PGA2d plus one null vector) and the
constructions built on it. None of them is needed to view the pages.

| Script | Checks |
|---|---|
| `verify_conics.py` | Symbolic (sympy): the lift is the chord of the twisted cubic and a 2-blade, the conic ↔ bivector map, the five-point conic, pencils, the Möbius symmetries, and that translations are not outermorphisms |
| `test_pga2d_conics.js` | `circle_division/pga2d_conics.js`: the lift, incidence, `conicThrough` and `conicFromDual` against GAC, meets |
| `check_r202_claims.js` | `circle_division/r202_constructions.js`: meet points lie on both objects, σ gives squared distances, rotors and the lift |
| `check_sigma_span.py` | That σ, the point-circle map, is not in the algebra of maps made from products, grade projections and reversion (the null factor e0 cannot be removed), and that adding the dual makes every linear map expressible |
| `check_sigma_metrics.js` | The point-circle map σ for the Euclidean, Minkowski and Galilean forms of `r202.html`'s Figure 3: squared distances by the pairing, the compass curve, and the Euclidean case against `r202_constructions.js` |
| `check_k_conics.js` | `circle_division/k_conics.js`, the geometry of `r202.html`'s Figures 6 and 8: for each choice of K, touch points and tangents, the chord's Plücker formula and its shadow, and the maps fixing K (Λ²G takes chords to chords); and the pencils' 2-blades with the common points' chords meeting them |
| `check_translator.js` | The PGA2d translator's sandwich on ℝ(2,0,2) bivectors (the note under Rotors in `r202.html`): shadows translate, lines translate, conics do not (the monomial rule and the note's examples), incidence is kept, and the moved lift is the lift built on the translated K; and for each K of Figure 8 (section 8), a different wrong image of the unit circle, and lines ℓ∧e3 as ℓ times K's tangent at t = ∞ |
| `dump_constructions.js` | Dumps every construction (titles, ops, points) for `cga`, `gac` or `r202`, for before/after comparisons of shared code |
| `compare_models.js` | Every point of every ℝ(2,0,2) construction against the CGA2d and GAC ones, and no CGA in the ℝ(2,0,2) trace |

The JavaScript checks run the page modules in Node with ganja.js 1.0.204, the
version the pages load. Download it next to the scripts (it is not part of the
repository):

    curl -o verification/ganja.js https://cdn.jsdelivr.net/npm/ganja.js@1.0.204/ganja.js
    node verification/test_pga2d_conics.js
    node verification/check_r202_claims.js
    node verification/check_sigma_metrics.js
    node verification/check_k_conics.js
    node verification/check_translator.js
    node verification/compare_models.js
    python3 verification/verify_conics.py
    python3 verification/check_sigma_span.py

`GANJA=<path to ganja.js>` and `REPO=<repository root>` override the defaults.

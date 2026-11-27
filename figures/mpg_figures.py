"""Explanatory figures for the MPG repository, drawn from the V5 audit results.

usage (from the repository root): python figures/mpg_figures.py [M]
"""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
M = int(sys.argv[1]) if len(sys.argv) > 1 else 45
audit = json.loads((ROOT / "results" / "v5-coupling-optimization" / f"v5-detailed-audit-m{M}.json").read_text())
OUT = ROOT / "figures"
INK, BLUE, ORANGE, GREY = "#14213D", "#2B5C94", "#D9782F", "#8C95A6"
plt.rcParams.update({"font.size": 12, "axes.titlesize": 14, "axes.titleweight": "bold",
                     "axes.edgecolor": INK, "axes.labelcolor": INK, "xtick.color": INK, "ytick.color": INK})

cases = {c["name"]: c for c in audit["cases"]}
levels = sorted({int(n.rsplit("-m", 1)[1]) for n in cases})
base, v5 = cases[f"rcwa-c5-baseline-p300-m{M}"], cases[f"rcwa-c5-bias-xp05-yp10-m{M}"]
orders = ["(0,+1)", "(+1,0)", "(0,−1)", "(−1,0)"]
spot_xy = [(0, 1), (1, 0), (0, -1), (-1, 0)]


def analyzers(case):
    m = np.array(case["matrix"])
    return m[:, 1:] / m[:, :1]

# ---------------------------------------------------------------- how it works
fig = plt.figure(figsize=(18, 6.4), dpi=150, facecolor="white")
a = fig.add_subplot(1, 3, 1)
a.set_xlim(-1.8, 1.8); a.set_ylim(-1.8, 1.8); a.set_aspect("equal"); a.axis("off")
a.add_patch(plt.Rectangle((-1.75, -1.75), 3.5, 3.5, facecolor="#10141F"))
p = np.array(base["matrix"])[:, 0]
for (x, y), lab, pw in zip(spot_xy, orders, p):
    a.add_patch(plt.Circle((x, y), 0.08 + 0.9 * pw, color="#F0A867", alpha=0.95))
    a.text(x, y - 0.5, f"{lab}  {100 * pw:.1f} %", color="white", ha="center", va="center", fontsize=11)
a.add_patch(plt.Circle((0, 0), 0.05, color="#6B7488"))
a.text(0, 0.22, "zero order", color="#9AA7BD", ha="center", fontsize=9)
a.set_title("1. Camera behind the grating:\nfour spots, one per analyzer")

a = fig.add_subplot(1, 3, 2, projection="3d")
u, v = np.mgrid[0:2 * np.pi:40j, 0:np.pi:20j]
a.plot_wireframe(np.cos(u) * np.sin(v), np.sin(u) * np.sin(v), np.cos(v), color="#C9D3E3", lw=0.4)
tet = np.array([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]) / np.sqrt(3)
for case, col, lab in ((base, BLUE, "original"), (v5, ORANGE, "V5")):
    s = analyzers(case)
    a.scatter(*s.T, s=70, color=col, depthshade=False, label=lab)
    for i in range(4):
        for j in range(i + 1, 4):
            a.plot(*np.c_[s[i], s[j]], color=col, lw=1.2, alpha=0.7)
a.set_xlabel("Q/I"); a.set_ylabel("U/I"); a.set_zlabel("V/I")
a.set_box_aspect((1, 1, 1)); a.view_init(elev=18, azim=35)
a.legend(loc="upper left", fontsize=10)
a.set_title("2. The four analyzer states\non the Poincaré sphere")

a = fig.add_subplot(1, 3, 3)
a.axis("off")
txt = ("3. Recover the polarization\n\n"
       "measured spot powers  P = A · S\n"
       "S = (I, Q, U, V) = A⁻¹ · P\n\n"
       "A is the 4 × 4 instrument matrix.\n"
       "Best case: analyzers form a regular\n"
       "tetrahedron, condition number √3 ≈ 1.73.\n\n"
       f"At M = {M}: original {base['condition']:.3f},  V5 {v5['condition']:.3f}")
a.text(0.02, 0.95, txt, va="top", fontsize=14, color=INK, family="DejaVu Sans")
fig.suptitle("How the metasurface polarization grating measures I, Q, U, V (spot sizes ∝ power, unpolarized input, "
             f"original layout, RCWA M = {M})", fontsize=15, color=INK, y=1.0)
fig.savefig(OUT / "mpg_how_it_works.png", bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- light budget
keys = [("selectedFour", "4 target orders", ORANGE), ("zero", "zero order", INK),
        ("otherTransmission", "other orders", GREY), ("reflection", "reflected", "#C9D3E3")]
fig, a = plt.subplots(figsize=(13, 3.6), dpi=150, facecolor="white")
for row, (case, name) in enumerate(((base, "original"), (v5, "V5"))):
    left = 0
    for k, lab, col in keys:
        w = 100 * case["averages"][k]
        a.barh(row, w, left=left, color=col, edgecolor="white", label=lab if row == 0 else None)
        if w > 2.5:
            a.text(left + w / 2, row, f"{w:.1f} %", ha="center", va="center",
                   color="white" if col in (ORANGE, INK, GREY) else INK, fontsize=11)
        left += w
a.set_yticks([0, 1], ["original", "V5"]); a.invert_yaxis()
a.set_xlim(0, 101); a.set_xlabel("share of incident power (%), unpolarized input, in the glass")
a.legend(ncol=4, loc="upper center", bbox_to_anchor=(0.5, -0.28), frameon=False)
a.set_title(f"Where the light goes (RCWA M = {M}): V5 loses "
            f"{100 * (base['averages']['selectedFour'] - v5['averages']['selectedFour']):.1f} pp from the target orders",
            pad=12)
fig.savefig(OUT / "mpg_light_budget.png", bbox_inches="tight", facecolor="white")
plt.close(fig)

# ---------------------------------------------------------------- convergence
noise = {int(p["original"].rsplit("-m", 1)[1]): p["weakPolarizationShotNoise"]["ratioRange"]
         for p in audit["polarizationRanges"]}
cb = [cases[f"rcwa-c5-baseline-p300-m{m}"]["condition"] for m in levels]
cv = [cases[f"rcwa-c5-bias-xp05-yp10-m{m}"]["condition"] for m in levels]
dl = [100 * (cases[f"rcwa-c5-bias-xp05-yp10-m{m}"]["averages"]["selectedFour"]
             - cases[f"rcwa-c5-baseline-p300-m{m}"]["averages"]["selectedFour"]) for m in levels]
fig, axs = plt.subplots(1, 3, figsize=(18, 5), dpi=150, facecolor="white")
a = axs[0]
a.plot(levels, cb, "o-", color=BLUE, label="original"); a.plot(levels, cv, "o-", color=ORANGE, label="V5")
a.axhline(np.sqrt(3), color=GREY, ls="--"); a.text(levels[0], np.sqrt(3) + 0.005, "ideal √3", color=GREY)
a.set_title("Condition number (lower is better)"); a.legend(); a.set_xlabel("harmonic order M")
a = axs[1]
lo = [noise[m][0] for m in levels]; hi = [noise[m][1] for m in levels]
a.fill_between(levels, lo, hi, color=ORANGE, alpha=0.35, label="range over polarization states")
a.plot(levels, [(x + y) / 2 for x, y in zip(lo, hi)], "o-", color=ORANGE)
a.axhline(1, color=INK, ls="--"); a.text(levels[0], 1.005, "tie", color=INK)
a.set_title("Shot-noise variance V5 ÷ original"); a.set_xlabel("harmonic order M"); a.legend(loc="lower right")
a = axs[2]
a.plot(levels, dl, "o-", color=GREY)
a.set_ylim(min(dl) - 0.5, 0); a.axhline(0, color=INK, lw=0.8)
a.set_title("Light into 4 orders: V5 − original (pp)"); a.set_xlabel("harmonic order M")
for ax in axs:
    ax.set_xticks(levels); ax.grid(alpha=0.3)
fig.suptitle("Resolution check: V5's advantage shrinks with M while its light loss stays", fontsize=15,
             color=INK, y=1.02)
fig.tight_layout()
fig.savefig(OUT / "mpg_convergence.png", bbox_inches="tight", facecolor="white")
plt.close(fig)
print("saved MPG figures to", OUT)

"""Slide-sized, Thai-labelled top view of the original and V5 MPG unit cells."""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager, cm
from matplotlib.colors import Normalize
from matplotlib.patches import Polygon, Rectangle
import numpy as np

for f in ("C:/Windows/Fonts/LeelawUI.ttf", "C:/Windows/Fonts/leelawdb.ttf"):
    font_manager.fontManager.addfont(f)
plt.rcParams["font.family"] = "Leelawadee UI"
plt.rcParams["axes.unicode_minus"] = False

src, out = Path(sys.argv[1]), Path(sys.argv[2])
load = lambda n: json.loads((src / n).read_text(encoding="utf-8"))
base = load("c5-baseline-p300-proposal.json")["sites"]
v5 = load("c5-bias-xp05-yp10-proposal.json")["sites"]
geo = load("c5-bias-xp05-yp10-geometry-checks.json")
P = 3.6
INK, BG, ACC = "#14213D", "#F7F6F2", "#D9782F"
norm, cmap = Normalize(0, 180), cm.twilight


def corners(s):
    t = np.deg2rad(s["thetaDeg"])
    u = np.array([-1, 1, 1, -1]) * s["dxNm"] / 2
    v = np.array([-1, -1, 1, 1]) * s["dyNm"] / 2
    return np.c_[s["xNm"] + u * np.cos(t) - v * np.sin(t), s["yNm"] + u * np.sin(t) + v * np.cos(t)] / 1000


def face(s):
    if abs(s["dxNm"] - s["dyNm"]) < 1e-9:
        return "#B9BEC8"
    return cmap(norm((s["thetaDeg"] + (90 if s["dxNm"] < s["dyNm"] else 0)) % 180))


def style(ax, title):
    ax.set_aspect("equal")
    ax.set_title(title, fontsize=30, weight="bold", color=INK, pad=14)
    ax.tick_params(labelsize=18, colors=INK)
    ax.set_xlabel("x (µm)", fontsize=20, color=INK)
    for sp in ax.spines.values():
        sp.set_color(INK)


def cell(ax, sites, title):
    ax.add_patch(Rectangle((0, 0), P, P, facecolor="#E9ECF2", edgecolor=INK, lw=1.5))
    for s in sites:
        ax.add_patch(Polygon(corners(s), closed=True, facecolor=face(s), edgecolor=INK, lw=0.5))
    ax.set_xlim(-0.05, P + 0.05)
    ax.set_ylim(-0.05, P + 0.05)
    ax.set_xticks([0, 1, 2, 3])
    ax.set_yticks([0, 1, 2, 3])
    style(ax, title)


fig = plt.figure(figsize=(22, 8), dpi=150, facecolor="white")
gs = fig.add_gridspec(1, 4, width_ratios=[1, 1, 1, 0.045], wspace=0.22)
a0, a1, a2, cax = (fig.add_subplot(gs[k]) for k in range(4))
cell(a0, base, "แบบเดิม")
cell(a1, v5, "V5")
a0.set_ylabel("y (µm)", fontsize=20, color=INK)

i, j = (k - 1 for k in geo["closestPair"])  # 1-based site numbers
cx, cy = (v5[i]["xNm"] + v5[j]["xNm"]) / 2000, (v5[i]["yNm"] + v5[j]["yNm"]) / 2000
half = 0.42
for old, new in zip(base, v5):
    a2.add_patch(Polygon(corners(new), closed=True, facecolor=face(new), edgecolor=INK, lw=1))
    a2.add_patch(Polygon(corners(old), closed=True, fill=False, edgecolor=ACC, lw=2.4, ls="--"))
for k in (i, j):
    a2.text(v5[k]["xNm"] / 1000, v5[k]["yNm"] / 1000, str(v5[k]["site"]), color="white",
            ha="center", va="center", fontsize=22, weight="bold")
a2.set_xlim(cx - half, cx + half)
a2.set_ylim(cy - half, cy + half)
a2.set_facecolor("#E9ECF2")
style(a2, f"ซูม: ช่องแคบสุด {geo['minimumPolygonGapNm']:.1f} nm")
a2.plot([], [], color=ACC, ls="--", lw=2.4, label="ขอบเสาเดิม")
a2.legend(loc="lower right", fontsize=18, framealpha=0.95)
for ax in (a0, a1):
    ax.add_patch(Rectangle((cx - half, cy - half), 2 * half, 2 * half, fill=False, edgecolor=ACC, lw=3))

cb = fig.colorbar(cm.ScalarMappable(norm=norm, cmap=cmap), cax=cax)
cb.set_label("ทิศด้านยาว (องศา)", fontsize=20, color=INK)
cb.set_ticks([0, 45, 90, 135, 180])
cb.ax.tick_params(labelsize=16)
fig.savefig(out, bbox_inches="tight", facecolor="white", pad_inches=0.2)
print("saved", out)

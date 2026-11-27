"""Top-view drawings of the original and V5 MPG unit cells (144 TiO2 pillars, 3.6 um period)."""
import json
import sys
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon, Rectangle
from matplotlib.colors import Normalize
from matplotlib import cm
import numpy as np

src = Path(sys.argv[1])
out = Path(sys.argv[2])
base = json.loads((src / "c5-baseline-p300-proposal.json").read_text(encoding="utf-8"))["sites"]
v5 = json.loads((src / "c5-bias-xp05-yp10-proposal.json").read_text(encoding="utf-8"))["sites"]
geo = json.loads((src / "c5-bias-xp05-yp10-geometry-checks.json").read_text(encoding="utf-8"))
P = 3600.0
norm = Normalize(0, 180)
cmap = cm.twilight


def corners(s, dx=0.0, dy=0.0):
    t = np.deg2rad(s["thetaDeg"])
    u = np.array([-1, 1, 1, -1]) * s["dxNm"] / 2
    v = np.array([-1, -1, 1, 1]) * s["dyNm"] / 2
    x = s["xNm"] + dx + u * np.cos(t) - v * np.sin(t)
    y = s["yNm"] + dy + u * np.sin(t) + v * np.cos(t)
    return np.c_[x, y] / 1000.0


def axis_angle(s):
    """Angle of the physical long axis (0-180 deg); None for a square pillar."""
    if abs(s["dxNm"] - s["dyNm"]) < 1e-9:
        return None
    return (s["thetaDeg"] + (90 if s["dxNm"] < s["dyNm"] else 0)) % 180


def face(s):
    a = axis_angle(s)
    return "#B9BEC8" if a is None else cmap(norm(a))


def cell(ax, sites, title):
    ax.add_patch(Rectangle((0, 0), P / 1000, P / 1000, facecolor="#EEF1F6", edgecolor="#14213D", lw=1.2))
    for s in sites:
        ax.add_patch(Polygon(corners(s), closed=True, facecolor=face(s),
                             edgecolor="#14213D", lw=0.4))
    ax.set_xlim(-0.05, 3.65)
    ax.set_ylim(-0.05, 3.65)
    ax.set_aspect("equal")
    ax.set_title(title, fontsize=13)
    ax.set_xlabel("x (µm)")
    ax.set_ylabel("y (µm)")


fig = plt.figure(figsize=(17, 6.2), dpi=160)
gs = fig.add_gridspec(1, 4, width_ratios=[1, 1, 1, 0.05], wspace=0.28)
a0, a1, a2, cax = (fig.add_subplot(gs[i]) for i in range(4))
cell(a0, base, "Original\n(one period 3.6 × 3.6 µm, 144 pillars)")
cell(a1, v5, "V5\n(same positions, +5 nm x / +10 nm y)")

# Zoom on the closest V5 pair, original outline over V5 fill.
i, j = (k - 1 for k in geo["closestPair"])  # closestPair holds 1-based site numbers
cx = (v5[i]["xNm"] + v5[j]["xNm"]) / 2000
cy = (v5[i]["yNm"] + v5[j]["yNm"]) / 2000
for s_old, s_new in zip(base, v5):
    a2.add_patch(Polygon(corners(s_new), closed=True, facecolor=face(s_new),
                         edgecolor="#14213D", lw=0.8))
    a2.add_patch(Polygon(corners(s_old), closed=True, fill=False, edgecolor="#D9782F", lw=1.6, ls="--"))
a2.set_xlim(cx - 0.45, cx + 0.45)
a2.set_ylim(cy - 0.45, cy + 0.45)
a2.set_aspect("equal")
a2.set_facecolor("#EEF1F6")
a2.set_title(f"Zoom: narrowest V5 gap {geo['minimumPolygonGapNm']:.1f} nm\n(sites {v5[i]['site']} & {v5[j]['site']})", fontsize=13)
for k in (i, j):
    a2.annotate(str(v5[k]["site"]), (v5[k]["xNm"] / 1000, v5[k]["yNm"] / 1000), color="white", ha="center", va="center", fontsize=12, weight="bold")
a2.set_xlabel("x (µm)")
a2.plot([], [], color="#D9782F", ls="--", lw=1.6, label="original outline")
a2.legend(loc="upper right", fontsize=10)
a0.add_patch(Rectangle((cx - 0.45, cy - 0.45), 0.9, 0.9, fill=False, edgecolor="#D9782F", lw=1.5))
a1.add_patch(Rectangle((cx - 0.45, cy - 0.45), 0.9, 0.9, fill=False, edgecolor="#D9782F", lw=1.5))

sm = cm.ScalarMappable(norm=norm, cmap=cmap)
cb = fig.colorbar(sm, cax=cax)
cb.set_label("long-axis angle (deg) · grey = square pillar")
fig.suptitle("TiO₂ pillars on silica, height 600 nm, pitch 300 nm · top view (colour = direction of long axis)", fontsize=14)
fig.savefig(out, bbox_inches="tight", facecolor="white")
print("saved", out)

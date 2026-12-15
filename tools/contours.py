"""Generate a nautical-chart style contour SVG (thin lines only) for report covers."""
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

out, color = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "#1F7A8C"
rng = np.random.default_rng(7)
W, H = 210, 297  # A4 in mm
x = np.linspace(0, W, 420); y = np.linspace(0, H, 594)
X, Y = np.meshgrid(x, y)
# a broken coastline running diagonally, plus a few rocky shoals
z = (X * 0.55 + Y * 0.35) / 60
for _ in range(14):
    cx, cy = rng.uniform(0, W), rng.uniform(0, H)
    s, a = rng.uniform(10, 38), rng.uniform(-1.2, 1.2)
    z += a * np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / (2 * s * s))
z += 0.08 * np.sin(X / 7) * np.cos(Y / 11)
fig = plt.figure(figsize=(W / 25.4, H / 25.4))
ax = fig.add_axes([0, 0, 1, 1]); ax.set_axis_off()
ax.contour(X, Y, z, levels=34, colors=color, linewidths=0.35)
ax.set_xlim(0, W); ax.set_ylim(H, 0)
fig.savefig(out, format="svg", transparent=True)

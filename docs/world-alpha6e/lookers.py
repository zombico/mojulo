"""Image-space measurements of the foreground track, platform light and distant town."""
import numpy as np
from scipy.ndimage import gaussian_filter, maximum_filter, map_coordinates

SPECS = [
    dict(id="projected_gauge", title="Rail crown spacing at row 960",
         reason="The apparent track width sets foreground scale even when both rails have the right direction.",
         region=[700, 930, 1300, 991], unit="px",
         prediction="Shifting only the right rail 20 px right increases the spacing by about 20 px.",
         limitation="Assumes the reflective crowns remain visible within the two search strips. A continuous bright sleeper edge could attract the detector."),
    dict(id="amber_footprint", title="Area of the main amber pool on the platform",
         reason="Light should spread across multiple paving stones between the bench and platform edge.",
         region=[330, 710, 555, 850], unit="px²",
         prediction="Broadening the station lamp footprint while keeping peak intensity fixed increases the amber area.",
         limitation="Counts only the portion within the paving crop. Exposure and surface color also influence the threshold."),
    dict(id="high_hamlet_y", title="Height of the uppermost settlement lights",
         reason="The highest cluster of small windows locates the inhabited hillside relative to the ridges above it.",
         region=[1240, 335, 1536, 480], unit="px from top",
         prediction="Moving the uppermost houses down by 20 px increases the row by roughly 20 px.",
         limitation="Uses up to five warm peaks. The bottom of the crop is returned if none survive. Haze can hide the highest windows.")
]


def _crown(luma, start, stop, slope):
    # Align scan lines along the local tangent before combining them.
    dy = np.arange(-30, 31)[:, None]
    x = np.arange(start, stop)
    coords = np.broadcast_arrays(dy + 30, x + dy * slope)
    profile = np.median(map_coordinates(luma, coords, order=1), axis=0)
    # Favor narrow highlights over a broad bright paving surface.
    score = gaussian_filter(profile, 1) - gaussian_filter(profile, 13)
    return int(x[np.argmax(score)])


def measure(image):
    track = image[930:991, 700:1300, :3] @ np.array([.25, .60, .15])
    gauge = _crown(track, 320, 540, 1.68) - _crown(track, 55, 215, .9)
    paving = image[710:850, 330:555, :3].astype(float)
    r, g, b = gaussian_filter(paving, (4, 4, 0)).transpose(2, 0, 1)
    footprint = np.count_nonzero((r - b > 90) & (g > 95))
    r, g, b = image[335:480, 1240:1536, :3].astype(float).transpose(2, 0, 1)
    # Suppress broad warm haze and retain isolated window highlights.
    peaks = (r == maximum_filter(r, 5)) & (r > 130) & (r - b > 25)
    peaks &= r - gaussian_filter(r, 3) > 20
    rows = np.nonzero(peaks)[0]
    height = 335 + np.median(rows[:5]) if rows.size else 480
    return dict(projected_gauge=float(gauge), amber_footprint=float(footprint),
                high_hamlet_y=float(height))

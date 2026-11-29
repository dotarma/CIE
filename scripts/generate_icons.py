"""Generate crisp 4x-supersampled CIE extension icons (16, 32, 48, 128 px).

Visual motif: a clean rounded tile split 50/50 vertically between pure white (#FFFFFF)
and obsidian black (#0D1117), with a sharp Windows pointer arrow straddling the split
and inverting pixel-for-pixel across the seam (true XOR identity).
"""
from pathlib import Path
import numpy as np
from PIL import Image


def point_in_poly(px: np.ndarray, py: np.ndarray, poly: list[tuple[float, float]]) -> np.ndarray:
    inside = np.zeros(px.shape, dtype=bool)
    n = len(poly)
    for i in range(n):
        x1, y1 = poly[i]
        x2, y2 = poly[(i + 1) % n]
        cond = (y1 > py) != (y2 > py)
        x_int = x1 + (py - y1) * (x2 - x1) / (y2 - y1 + 1e-12)
        inside ^= cond & (px < x_int)
    return inside


def render_icon(size: int) -> Image.Image:
    ss = 4
    w = size * ss
    y, x = np.mgrid[0:w, 0:w].astype(np.float32)
    u = (x + 0.5) / w  # 0..1
    v = (y + 0.5) / w  # 0..1

    # Rounded square SDF
    pad = 0.055
    rad = 0.21
    qx = np.abs(u - 0.5) - (0.5 - pad - rad)
    qy = np.abs(v - 0.5) - (0.5 - pad - rad)
    sdf = np.hypot(np.maximum(qx, 0.0), np.maximum(qy, 0.0)) + np.minimum(np.maximum(qx, qy), 0.0) - rad

    aa = 1.0 / w
    tile_alpha = np.clip(0.5 - sdf / (1.4 * aa), 0.0, 1.0)

    # Split background: left pure light (#F8FAFC), right deep obsidian (#0D1117)
    left_half = u < 0.50
    bg_r = np.where(left_half, 248.0, 13.0)
    bg_g = np.where(left_half, 250.0, 17.0)
    bg_b = np.where(left_half, 252.0, 23.0)

    # Subtle outer crisp border for readability on both light & dark browser toolbars
    border_mask = (sdf > -0.028) & (sdf <= 0.002)
    bg_r = np.where(border_mask, np.where(left_half, 200.0, 56.0), bg_r)
    bg_g = np.where(border_mask, np.where(left_half, 208.0, 66.0), bg_g)
    bg_b = np.where(border_mask, np.where(left_half, 220.0, 82.0), bg_b)

    # Crisp Windows arrow straddling the exact 0.50 seam so it splits dark-on-light & light-on-dark
    arrow_poly = [
        (0.28, 0.16),
        (0.28, 0.77),
        (0.43, 0.62),
        (0.54, 0.85),
        (0.635, 0.805),
        (0.525, 0.575),
        (0.75, 0.57),
    ]
    in_arrow = point_in_poly(u, v, arrow_poly)

    # True XOR invert inside the arrow polygon: ~bg
    r = np.where(in_arrow, 255.0 - bg_r, bg_r)
    g = np.where(in_arrow, 255.0 - bg_g, bg_g)
    b = np.where(in_arrow, 255.0 - bg_b, bg_b)

    rgba = np.stack([
        np.clip(r, 0, 255).astype(np.uint8),
        np.clip(g, 0, 255).astype(np.uint8),
        np.clip(b, 0, 255).astype(np.uint8),
        np.clip(tile_alpha * 255.0, 0, 255).astype(np.uint8),
    ], axis=-1)

    img = Image.fromarray(rgba, mode="RGBA")
    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / "src" / "icons"
    out_dir.mkdir(parents=True, exist_ok=True)
    for sz in (16, 32, 48, 128):
        out_path = out_dir / f"icon-{sz}.png"
        render_icon(sz).save(out_path, optimize=True)
        print(f"Generated {out_path.name} ({sz}x{sz})")


if __name__ == "__main__":
    main()

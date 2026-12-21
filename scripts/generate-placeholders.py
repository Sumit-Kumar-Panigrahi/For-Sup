"""
Generate clearly-labelled, DREAMY PEARL editorial SVG placeholders for every
missing medium.

All artwork is original and generated locally. No stock photography is used.
Replace the corresponding files in public/media/ with real photographs or
videos whenever they are ready — component code does not need to change.

Run from the project root:  python scripts/generate-placeholders.py
"""

from __future__ import annotations

from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "media" / "placeholders"

# DREAMY PEARL palette
ROSEGOLD = "#C99583"
ROSEGOLD_DEEP = "#A06B5B"
ROSEGOLD_SOFT = "#E6BEAF"
BLUSH = "#F8DDE7"
ROSE = "#EFB8CA"
LAVENDER = "#E9E3F5"
POWDER = "#DFECF8"
IVORY = "#FFF6EC"
PEARL = "#FFFCFA"
PLUM = "#594354"
PLUM_SOFT = "#8B7283"
DIM = "#9A8590"

SERIF = "Cormorant Garamond, Georgia, 'Times New Roman', serif"
SANS = "Inter, 'Segoe UI', Arial, sans-serif"
DEVANAGARI = "'Noto Serif Devanagari', 'Nirmala UI', serif"


def petal(x: float, y: float, scale: float, rot: float, fill: str, opacity: float) -> str:
    return (
        f'<ellipse cx="0" cy="0" rx="13" ry="21" '
        f'transform="translate({x:.1f} {y:.1f}) rotate({rot:.1f}) scale({scale:.2f})" '
        f'fill="{fill}" fill-opacity="{opacity:.2f}"/>'
    )


def flower(x: float, y: float, r: float, petals: int = 6, fill: str = ROSE, opacity: float = 0.55) -> str:
    out = []
    for i in range(petals):
        angle = (360 / petals) * i
        out.append(
            f'<ellipse cx="0" cy="{-r * 0.62:.1f}" rx="{r * 0.34:.1f}" ry="{r * 0.62:.1f}" '
            f'transform="translate({x:.1f} {y:.1f}) rotate({angle:.1f})" '
            f'fill="{fill}" fill-opacity="{opacity:.2f}" stroke="{ROSEGOLD}" stroke-opacity="0.28" stroke-width="1"/>'
        )
    out.append(
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r * 0.26:.1f}" fill="{ROSEGOLD}" fill-opacity="0.72"/>'
    )
    out.append(
        f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r * 0.12:.1f}" fill="{PEARL}" fill-opacity="0.85"/>'
    )
    return "".join(out)


def bokeh(w: int, h: int) -> str:
    """Soft decorative bubbles and petals so the empty art feels dreamy."""
    return f"""
    <circle cx="{w * 0.1:.0f}" cy="{h * 0.16:.0f}" r="{w * 0.055:.0f}" fill="{ROSE}" fill-opacity="0.2"/>
    <circle cx="{w * 0.9:.0f}" cy="{h * 0.12:.0f}" r="{w * 0.085:.0f}" fill="{LAVENDER}" fill-opacity="0.4"/>
    <circle cx="{w * 0.86:.0f}" cy="{h * 0.84:.0f}" r="{w * 0.1:.0f}" fill="{BLUSH}" fill-opacity="0.38"/>
    <circle cx="{w * 0.12:.0f}" cy="{h * 0.86:.0f}" r="{w * 0.07:.0f}" fill="{POWDER}" fill-opacity="0.45"/>
    <circle cx="{w * 0.78:.0f}" cy="{h * 0.3:.0f}" r="4" fill="{ROSEGOLD}" fill-opacity="0.5"/>
    <circle cx="{w * 0.22:.0f}" cy="{h * 0.34:.0f}" r="3" fill="{ROSEGOLD}" fill-opacity="0.45"/>
    <circle cx="{w * 0.7:.0f}" cy="{h * 0.68:.0f}" r="3" fill="{ROSEGOLD}" fill-opacity="0.4"/>
    {petal(w * 0.16, h * 0.56, 1.1, -32, ROSE, 0.38)}
    {petal(w * 0.84, h * 0.58, 1.3, 28, BLUSH, 0.7)}
    {petal(w * 0.3, h * 0.12, 0.9, 64, ROSE, 0.3)}
    """


def frame(w: int, h: int, inner: str, tint: str = BLUSH, tint2: str = LAVENDER) -> str:
    """Common dreamy-pearl frame with layered washes, gold keylines and corner ticks."""
    m = 34
    corners = []
    for cx, cy, sx, sy in (
        (m, m, 1, 1),
        (w - m, m, -1, 1),
        (m, h - m, 1, -1),
        (w - m, h - m, -1, -1),
    ):
        corners.append(
            f'<path d="M {cx + sx * 48} {cy} L {cx} {cy} L {cx} {cy + sy * 48}" '
            f'fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.85" stroke-width="2.2" stroke-linecap="round"/>'
        )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fffefd"/>
      <stop offset="0.5" stop-color="#fff8f4"/>
      <stop offset="1" stop-color="#fdf0ee"/>
    </linearGradient>
    <radialGradient id="washA" cx="86%" cy="8%" r="70%">
      <stop offset="0" stop-color="{tint}" stop-opacity="0.78"/>
      <stop offset="0.55" stop-color="{tint}" stop-opacity="0.18"/>
      <stop offset="1" stop-color="{tint}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="washB" cx="8%" cy="94%" r="70%">
      <stop offset="0" stop-color="{tint2}" stop-opacity="0.7"/>
      <stop offset="0.55" stop-color="{tint2}" stop-opacity="0.12"/>
      <stop offset="1" stop-color="{tint2}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="52%">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.92"/>
      <stop offset="0.55" stop-color="{ROSEGOLD}" stop-opacity="0.1"/>
      <stop offset="1" stop-color="{ROSEGOLD}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{ROSEGOLD_DEEP}"/>
      <stop offset="0.5" stop-color="{ROSEGOLD}"/>
      <stop offset="1" stop-color="{ROSEGOLD_SOFT}"/>
    </linearGradient>
    <pattern id="dots" width="30" height="30" patternUnits="userSpaceOnUse">
      <circle cx="15" cy="15" r="1.15" fill="{ROSEGOLD}" fill-opacity="0.18"/>
    </pattern>
  </defs>
  <rect width="{w}" height="{h}" fill="url(#bg)"/>
  <rect width="{w}" height="{h}" fill="url(#dots)"/>
  <rect width="{w}" height="{h}" fill="url(#washA)"/>
  <rect width="{w}" height="{h}" fill="url(#washB)"/>
  <rect width="{w}" height="{h}" fill="url(#glow)"/>
  {bokeh(w, h)}
  <rect x="{m}" y="{m}" width="{w - 2 * m}" height="{h - 2 * m}" rx="10" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.62" stroke-width="1.6"/>
  <rect x="{m + 11}" y="{m + 11}" width="{w - 2 * m - 22}" height="{h - 2 * m - 22}" rx="5" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.24" stroke-width="1"/>
  {''.join(corners)}
  <g>{inner}</g>
  <text x="{w / 2}" y="{h - 54}" text-anchor="middle" font-family="{SANS}" font-size="{max(10, round(w * 0.0105))}" letter-spacing="3.2" fill="{DIM}" fill-opacity="0.95">{escape('PLACEHOLDER MEDIA · REPLACE WITH ORIGINAL FILE')}</text>
</svg>
"""


def ring(cx: float, cy: float, r: float, opacity: float = 0.3, dash: str | None = None, width: float = 1.5) -> str:
    dash_attr = f' stroke-dasharray="{dash}"' if dash else ""
    return (
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{ROSEGOLD}" '
        f'stroke-opacity="{opacity}" stroke-width="{width}"{dash_attr}/>'
    )


def story_svg(index: str, label: str, hint: str, motif: str) -> str:
    w, h = 800, 1000
    cx, cy = 400, 438
    inner = f"""
    {ring(cx, cy, 182, 0.46)}
    {ring(cx, cy, 152, 0.3, '3 9')}
    {ring(cx, cy, 214, 0.2)}
    <circle cx="{cx}" cy="{cy}" r="120" fill="#ffffff" fill-opacity="0.58"/>
    <path d="M {cx - 240} {cy + 270} Q {cx} {cy + 236} {cx + 240} {cy + 270}" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.4" stroke-width="1.5"/>
    {flower(cx - 252, cy + 122, 34, 6, ROSE, 0.62)}
    {flower(cx - 214, cy + 172, 20, 5, ROSE, 0.46)}
    {flower(cx + 250, cy - 124, 30, 6, BLUSH, 0.9)}
    {flower(cx + 212, cy - 170, 18, 5, LAVENDER, 0.85)}
    {petal(cx + 248, cy + 148, 1.1, 38, ROSE, 0.5)}
    {petal(cx - 246, cy - 146, 0.95, -40, ROSE, 0.42)}
    {motif}
    <text x="{cx}" y="{cy + 60}" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="38" letter-spacing="2" fill="{ROSEGOLD_DEEP}">{escape('Chapter ' + index)}</text>
    <text x="{cx}" y="118" text-anchor="middle" font-family="{SANS}" font-size="14" font-weight="600" letter-spacing="6" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER PHOTOGRAPH')}</text>
    <text x="{cx}" y="772" text-anchor="middle" font-family="{SERIF}" font-size="52" fill="{PLUM}">{escape(label)}</text>
    <text x="{cx}" y="812" text-anchor="middle" font-family="{SANS}" font-size="14" letter-spacing="1.2" fill="{PLUM_SOFT}">{escape(hint)}</text>
    """
    return frame(w, h, inner, tint=BLUSH, tint2=LAVENDER)


def dashboard_svg(title: str, subtitle: str, motif: str, tint: str = ROSE, tint2: str = LAVENDER) -> str:
    w, h = 1280, 800
    cx, cy = 640, 336
    inner = f"""
    {ring(cx, cy, 158, 0.42)}
    {ring(cx, cy, 196, 0.24, '4 12')}
    {ring(cx, cy + 30, 388, 0.16)}
    <circle cx="{cx}" cy="{cy}" r="112" fill="#ffffff" fill-opacity="0.6"/>
    {flower(168, 214, 46, 6, BLUSH, 0.85)}
    {flower(226, 274, 26, 5, ROSE, 0.55)}
    {flower(1092, 250, 40, 6, LAVENDER, 0.95)}
    {flower(1038, 302, 22, 5, BLUSH, 0.85)}
    {flower(1118, 566, 32, 6, ROSE, 0.42)}
    {petal(204, 560, 1.3, 34, ROSE, 0.42)}
    {petal(1078, 118, 1.05, -34, ROSE, 0.4)}
    {motif}
    <text x="{cx}" y="632" text-anchor="middle" font-family="{SERIF}" font-size="64" fill="{PLUM}">{escape(title)}</text>
    <text x="{cx}" y="676" text-anchor="middle" font-family="{SANS}" font-size="14" letter-spacing="2.2" fill="{PLUM_SOFT}">{escape(subtitle)}</text>
    <rect x="66" y="70" width="168" height="34" rx="17" fill="#ffffff" fill-opacity="0.82" stroke="{ROSEGOLD}" stroke-opacity="0.5"/>
    <text x="150" y="92" text-anchor="middle" font-family="{SANS}" font-size="12" font-weight="600" letter-spacing="4" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER')}</text>
    """
    return frame(w, h, inner, tint=tint, tint2=tint2)


def codextech_svg(index: str, label: str) -> str:
    w, h = 1280, 800
    cx, cy = 640, 330
    inner = f"""
    {ring(cx, cy, 146, 0.42)}
    {ring(cx, cy, 184, 0.24, '3 10')}
    <circle cx="{cx}" cy="{cy}" r="104" fill="#ffffff" fill-opacity="0.62"/>
    <path d="M {cx - 250} {cy + 214} L {cx - 250} {cy + 168} L {cx - 214} {cy + 168}" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.6" stroke-width="2.4"/>
    <path d="M {cx + 250} {cy + 214} L {cx + 250} {cy + 168} L {cx + 214} {cy + 168}" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.6" stroke-width="2.4"/>
    <text x="{cx}" y="{cy + 24}" text-anchor="middle" font-family="{SERIF}" font-style="italic" font-size="82" fill="{ROSEGOLD_DEEP}">{escape(index)}</text>
    {flower(190, 220, 44, 6, LAVENDER, 0.95)}
    {flower(1090, 230, 42, 6, BLUSH, 0.9)}
    {flower(1060, 560, 28, 5, ROSE, 0.5)}
    {petal(250, 570, 1.25, 30, ROSE, 0.42)}
    {petal(1020, 122, 1.0, -36, ROSE, 0.4)}
    <text x="{cx}" y="614" text-anchor="middle" font-family="{SERIF}" font-size="56" fill="{PLUM}">{escape(label)}</text>
    <text x="{cx}" y="660" text-anchor="middle" font-family="{SANS}" font-size="14" letter-spacing="1.6" fill="{PLUM_SOFT}">{escape('CodeXTech archive · add the original to public/media/photos/codextech/')}</text>
    <rect x="66" y="70" width="168" height="34" rx="17" fill="#ffffff" fill-opacity="0.82" stroke="{ROSEGOLD}" stroke-opacity="0.5"/>
    <text x="150" y="92" text-anchor="middle" font-family="{SANS}" font-size="12" font-weight="600" letter-spacing="4" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER')}</text>
    """
    return frame(w, h, inner, tint=BLUSH, tint2=POWDER)


def birthday_portrait_svg() -> str:
    w, h = 800, 1000
    cx, cy = 400, 440
    inner = f"""
    {ring(cx, cy, 186, 0.44)}
    {ring(cx, cy, 152, 0.26, '3 9')}
    <circle cx="{cx}" cy="{cy - 28}" r="54" fill="#ffffff" fill-opacity="0.62" stroke="{ROSEGOLD}" stroke-opacity="0.75" stroke-width="2"/>
    <path d="M {cx - 120} {cy + 140} C {cx - 100} {cy + 58}, {cx + 100} {cy + 58}, {cx + 120} {cy + 140}" fill="#ffffff" fill-opacity="0.42" stroke="{ROSEGOLD}" stroke-opacity="0.75" stroke-width="2"/>
    <path d="M {cx - 58} {cy - 12} Q {cx - 30} {cy + 22} {cx} {cy + 4} Q {cx + 30} {cy + 22} {cx + 58} {cy - 12}" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.85" stroke-width="2"/>
    {flower(cx - 252, cy + 110, 38, 6, ROSE, 0.62)}
    {flower(cx - 208, cy + 168, 22, 5, ROSE, 0.46)}
    {flower(cx + 254, cy - 120, 36, 6, BLUSH, 0.95)}
    {flower(cx + 212, cy - 176, 20, 5, LAVENDER, 0.9)}
    {petal(cx + 250, cy + 140, 1.15, 36, ROSE, 0.5)}
    {petal(cx - 250, cy - 150, 1.0, -38, BLUSH, 0.9)}
    <text x="{cx}" y="118" text-anchor="middle" font-family="{SANS}" font-size="14" font-weight="600" letter-spacing="6" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER PORTRAIT')}</text>
    <text x="{cx}" y="772" text-anchor="middle" font-family="{SERIF}" font-size="56" fill="{PLUM}">Birthday Portrait</text>
    <text x="{cx}" y="812" text-anchor="middle" font-family="{SANS}" font-size="14" letter-spacing="1.2" fill="{PLUM_SOFT}">{escape('Add your portrait to public/media/photos/birthday/')}</text>
    """
    return frame(w, h, inner, tint=BLUSH, tint2=ROSE)


def song_cover_svg() -> str:
    w, h = 1000, 1250
    cx, cy = 500, 500
    notes = f"""
    <g fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.7" stroke-width="3" stroke-linecap="round">
      <path d="M 232 292 L 232 232 L 286 218 L 286 278"/>
      <ellipse cx="216" cy="294" rx="17" ry="12" transform="rotate(-18 216 294)"/>
      <ellipse cx="270" cy="280" rx="17" ry="12" transform="rotate(-18 270 280)"/>
      <path d="M 760 742 L 760 682 L 706 668 L 706 728"/>
      <ellipse cx="744" cy="744" rx="17" ry="12" transform="rotate(-18 744 744)"/>
      <ellipse cx="690" cy="730" rx="17" ry="12" transform="rotate(-18 690 730)"/>
    </g>
    """
    inner = f"""
    <circle cx="{cx}" cy="{cy}" r="248" fill="{LAVENDER}" fill-opacity="0.5"/>
    {ring(cx, cy, 258, 0.46, width=2)}
    {ring(cx, cy, 232, 0.3)}
    {ring(cx, cy, 204, 0.26, '2 8')}
    {ring(cx, cy, 166, 0.3)}
    <circle cx="{cx}" cy="{cy}" r="86" fill="#ffffff" fill-opacity="0.8" stroke="{ROSEGOLD}" stroke-opacity="0.6" stroke-width="1.6"/>
    <circle cx="{cx}" cy="{cy}" r="58" fill="none" stroke="{ROSEGOLD}" stroke-opacity="0.45" stroke-width="1.4" stroke-dasharray="4 8"/>
    <circle cx="{cx}" cy="{cy}" r="16" fill="{ROSEGOLD}" fill-opacity="0.9"/>
    <circle cx="{cx}" cy="{cy}" r="6" fill="#ffffff"/>
    {notes}
    {flower(188, 880, 46, 6, ROSE, 0.55)}
    {flower(818, 214, 40, 6, BLUSH, 0.95)}
    {flower(832, 906, 34, 6, LAVENDER, 0.95)}
    {petal(258, 168, 1.2, -30, ROSE, 0.42)}
    {petal(770, 1010, 1.15, 34, BLUSH, 0.85)}
    <text x="{cx}" y="122" text-anchor="middle" font-family="{SANS}" font-size="15" font-weight="600" letter-spacing="6" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER ALBUM ART')}</text>
    <text x="{cx}" y="930" text-anchor="middle" font-family="{SERIF}" font-size="64" fill="{PLUM}">My Song</text>
    <text x="{cx}" y="972" text-anchor="middle" font-family="{SANS}" font-size="14" letter-spacing="1.6" fill="{PLUM_SOFT}">{escape('Add cover art to public/media/photos/dashboard/')}</text>
    <text x="{cx}" y="1004" text-anchor="middle" font-family="{SANS}" font-size="13" letter-spacing="1.4" fill="{DIM}">{escape('Track: public/media/audio/song/my-song.mp3')}</text>
    """
    return frame(w, h, inner, tint=LAVENDER, tint2=BLUSH)


def final_poster_svg() -> str:
    w, h = 1600, 900
    cx, cy = 800, 368
    inner = f"""
    {ring(cx, cy, 132, 0.46)}
    {ring(cx, cy, 170, 0.26, '4 12')}
    <circle cx="{cx}" cy="{cy}" r="94" fill="#ffffff" fill-opacity="0.75" stroke="{ROSEGOLD}" stroke-opacity="0.55" stroke-width="1.8"/>
    <path d="M {cx - 20} {cy - 34} L {cx + 38} {cy} L {cx - 20} {cy + 34} Z" fill="{ROSEGOLD_DEEP}" fill-opacity="0.88"/>
    {flower(236, 248, 48, 6, BLUSH, 0.9)}
    {flower(1360, 262, 46, 6, LAVENDER, 0.95)}
    {flower(1400, 640, 34, 6, ROSE, 0.5)}
    {flower(286, 664, 30, 6, POWDER, 0.8)}
    {petal(310, 160, 1.2, -32, ROSE, 0.42)}
    {petal(1298, 668, 1.2, 30, ROSE, 0.42)}
    <text x="{cx}" y="118" text-anchor="middle" font-family="{SANS}" font-size="15" font-weight="600" letter-spacing="7" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER POSTER')}</text>
    <text x="{cx}" y="640" text-anchor="middle" font-family="{SERIF}" font-size="66" fill="{PLUM}">A Personal Message</text>
    <text x="{cx}" y="686" text-anchor="middle" font-family="{SANS}" font-size="15" letter-spacing="1.6" fill="{PLUM_SOFT}">{escape('Add the recorded video to public/media/videos/personal-message.mp4')}</text>
    <text x="{cx}" y="726" text-anchor="middle" font-family="{SANS}" font-size="12" letter-spacing="4" fill="{DIM}">{escape('16 : 9 · PERSONAL VIDEO · NOT A TEAM VIDEO')}</text>
    """
    return frame(w, h, inner, tint=LAVENDER, tint2=BLUSH)


def team_svg() -> str:
    w, h = 1600, 900
    cx, cy = 800, 360
    inner = f"""
    {ring(cx, cy, 158, 0.42)}
    {ring(cx, cy, 196, 0.24, '3 10')}
    <circle cx="{cx}" cy="{cy}" r="116" fill="#ffffff" fill-opacity="0.62"/>
    <circle cx="{cx - 48}" cy="{cy - 22}" r="25" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.75" stroke-width="2"/>
    <circle cx="{cx + 48}" cy="{cy - 22}" r="25" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.75" stroke-width="2"/>
    <path d="M {cx - 86} {cy + 52} C {cx - 70} {cy + 6}, {cx - 34} {cy + 6}, {cx - 16} {cy + 52}" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.75" stroke-width="2"/>
    <path d="M {cx + 16} {cy + 52} C {cx + 34} {cy + 6}, {cx + 70} {cy + 6}, {cx + 86} {cy + 52}" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.75" stroke-width="2"/>
    {flower(238, 252, 46, 6, LAVENDER, 0.95)}
    {flower(1358, 260, 46, 6, BLUSH, 0.9)}
    {flower(1404, 640, 34, 6, ROSE, 0.5)}
    {petal(308, 662, 1.2, 32, ROSE, 0.42)}
    {petal(1296, 160, 1.2, -32, ROSE, 0.42)}
    <text x="{cx}" y="118" text-anchor="middle" font-family="{SANS}" font-size="15" font-weight="600" letter-spacing="7" fill="{ROSEGOLD_DEEP}">{escape('PLACEHOLDER TEAM PHOTOGRAPH')}</text>
    <text x="{cx}" y="640" text-anchor="middle" font-family="{SERIF}" font-size="60" fill="{PLUM}">The CodeXTech Team</text>
    <text x="{cx}" y="686" text-anchor="middle" font-family="{SANS}" font-size="15" letter-spacing="1.6" fill="{PLUM_SOFT}">{escape('Add the team photograph to public/media/photos/codextech/')}</text>
    """
    return frame(w, h, inner, tint=POWDER, tint2=LAVENDER)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    files: dict[str, str] = {}

    story = [
        (
            "01",
            "Childhood",
            "Add to public/media/photos/story/chapter-01.jpg",
            f'<path d="M 400 362 L 409 386 L 434 388 L 415 404 L 420 429 L 400 416 L 380 429 L 385 404 L 366 388 L 391 386 Z" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2" stroke-linejoin="round"/>',
        ),
        (
            "02",
            "The Beginning",
            "Add to public/media/photos/story/chapter-02.jpg",
            f'<path d="M 400 368 C 362 330, 318 378, 400 436 C 482 378, 438 330, 400 368 Z" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>',
        ),
        (
            "03",
            "Shared Moments",
            "Add to public/media/photos/story/chapter-03.jpg",
            f'<circle cx="372" cy="396" r="25" fill="#ffffff" fill-opacity="0.5" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/><circle cx="428" cy="396" r="25" fill="#ffffff" fill-opacity="0.5" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>',
        ),
        (
            "04",
            "The Hackathon",
            "Add to public/media/photos/story/chapter-04.jpg",
            f'<rect x="352" y="366" width="96" height="64" rx="6" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/><path d="M 378 390 L 396 378 L 396 402 Z M 422 378 L 440 390 L 422 402 Z" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2"/>',
        ),
        (
            "05",
            "Unspoken Frames",
            "Add to public/media/photos/story/chapter-05.jpg",
            f'<rect x="346" y="362" width="108" height="74" rx="6" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/><circle cx="400" cy="396" r="19" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2"/><path d="M 350 426 L 384 398 M 416 398 L 450 426" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.6" stroke-width="1.8"/>',
        ),
        (
            "06",
            "Ahead",
            "Add to public/media/photos/story/chapter-06.jpg",
            f'<path d="M 350 420 Q 400 364 450 420" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/><path d="M 400 372 L 400 440 M 380 408 L 400 372 L 420 408" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>',
        ),
        (
            "07",
            "The Special Day",
            "Add to public/media/photos/story/chapter-07.jpg",
            f'<path d="M 400 358 L 409 384 L 436 386 L 415 403 L 421 430 L 400 416 L 379 430 L 385 403 L 364 386 L 391 384 Z" fill="#ffffff" fill-opacity="0.6" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.9" stroke-width="2.2" stroke-linejoin="round"/><path d="M 400 444 L 400 468" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/>',
        ),
    ]
    for idx, label, hint, motif in story:
        files[f"story-chapter-{idx}.svg"] = story_svg(idx, label, hint, motif)

    files["birthday-portrait.svg"] = birthday_portrait_svg()
    files["dashboard-poetry.svg"] = dashboard_svg(
        "Poetry",
        "Hindi & English verse · placeholder preview",
        f'<path d="M 640 268 C 604 228 566 302 640 366 C 714 302 676 228 640 268 Z" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>'
        f'<path d="M 640 300 L 640 388" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/>'
        f'<path d="M 640 336 C 616 330 606 318 602 304 C 622 308 634 320 640 336 Z" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.65" stroke-width="2"/>'
        f'<path d="M 640 356 C 664 350 674 338 678 324 C 658 328 646 340 640 356 Z" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.65" stroke-width="2"/>',
        tint=ROSE,
        tint2=LAVENDER,
    )
    files["dashboard-song.svg"] = dashboard_svg(
        "My Song",
        "Original track · placeholder preview",
        f'<circle cx="640" cy="332" r="70" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>'
        f'<circle cx="640" cy="332" r="48" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.5" stroke-width="1.8" stroke-dasharray="4 8"/>'
        f'<circle cx="640" cy="332" r="16" fill="{ROSEGOLD}" fill-opacity="0.9"/>'
        f'<path d="M 578 404 Q 610 380 640 404 T 702 404" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.65" stroke-width="2.2" stroke-linecap="round"/>',
        tint=LAVENDER,
        tint2=POWDER,
    )
    files["dashboard-codextech.svg"] = dashboard_svg(
        "CodeXTech Memories",
        "Team timeline & archive · placeholder preview",
        f'<rect x="566" y="268" width="148" height="102" rx="8" fill="#ffffff" fill-opacity="0.55" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2.2"/>'
        f'<path d="M 596 404 L 596 388 L 684 388 L 684 404" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.65" stroke-width="2.2"/>'
        f'<path d="M 590 326 L 622 304 L 622 348 Z M 658 304 L 690 326 L 658 348 Z" fill="none" stroke="{ROSEGOLD_DEEP}" stroke-opacity="0.85" stroke-width="2"/>',
        tint=POWDER,
        tint2=LAVENDER,
    )
    files["song-cover.svg"] = song_cover_svg()
    files["final-video-poster.svg"] = final_poster_svg()
    files["codextech-team.svg"] = team_svg()

    codex_labels = [
        ("01", "Team photograph"),
        ("02", "Formation day"),
        ("03", "18 July — Supriya joins"),
        ("04", "Everyday moments"),
        ("05", "Tech Zephyr 4.0 — 10 October"),
        ("06", "Grand Finale selection"),
        ("07", "Captured memories"),
    ]
    for idx, label in codex_labels:
        files[f"codextech-{idx}.svg"] = codextech_svg(idx, label)

    for name, content in files.items():
        path = OUT / name
        path.write_text(content, encoding="utf-8")
        print(f"Wrote {path.relative_to(ROOT)} ({path.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()

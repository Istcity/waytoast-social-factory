#!/usr/bin/env python3
"""
Renders crisp, anti-aliased RGBA studio overlay frames & 4:5 Feed Post for Waytoast Daily Social.
Palette: Deep Navy (#0B1622 / #142C43), Turquoise (#29B6A5), Coral (#FF795F), Cream (#F5F2EA).
"""
import argparse
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ICON_DIR = os.path.join(SCRIPT_DIR, "..", "assets")

FONT_BOLD_CANDIDATES = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]
FONT_REG_CANDIDATES = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/System/Library/Fonts/SFNS.ttf",
]
FONT_MONO_CANDIDATES = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf",
    "/System/Library/Fonts/SFNSMono.ttf",
]


def pick_font(candidates):
    for p in candidates:
        if os.path.exists(p):
            return p
    return candidates[-1]


FONT_BOLD = pick_font(FONT_BOLD_CANDIDATES)
FONT_REG = pick_font(FONT_REG_CANDIDATES)
FONT_MONO = pick_font(FONT_MONO_CANDIDATES)


def load_font(path: str, size: int):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def draw_studio_bg(w: int, h: int) -> Image.Image:
    """Deep Waytoast Navy canvas with subtle ambient turquoise & coral radial glows."""
    base = Image.new("RGBA", (w, h), (11, 22, 34, 255))
    draw = ImageDraw.Draw(base)
    # Vertical subtle navy gradient
    for y in range(h):
        t = y / max(1, h - 1)
        r = int(11 + 9 * t)
        g = int(22 + 22 * t)
        b = int(34 + 33 * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b, 255))

    # Ambient top-left turquoise glow
    glow1 = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd1 = ImageDraw.Draw(glow1)
    gd1.ellipse((-220, -180, 620, 660), fill=(41, 182, 165, 42))
    glow1 = glow1.filter(ImageFilter.GaussianBlur(120))
    base = Image.alpha_composite(base, glow1)

    # Ambient bottom-right coral glow
    glow2 = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gd2 = ImageDraw.Draw(glow2)
    gd2.ellipse((w - 560, h - 540, w + 240, h + 260), fill=(255, 121, 95, 34))
    glow2 = glow2.filter(ImageFilter.GaussianBlur(130))
    base = Image.alpha_composite(base, glow2)
    return base


def draw_centered_text(draw, y, text, font, fill, canvas_w):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (canvas_w - tw) // 2
    draw.text((x, y), text, font=font, fill=fill)
    return th


def build_video_frame_overlay(out_path: str, badge: str, hook1: str, hook2: str, sub: str, cta: str, phone_box, is_story: bool):
    """
    Creates a 1080x1920 RGBA overlay with a transparent cutout for the live recorded screen,
    rounded phone bezel, studio top headline, and clean bottom CTA.
    """
    W, H = 1080, 1920
    bg = draw_studio_bg(W, H)

    px, py, pw, ph = phone_box
    radius = 44

    # Punch transparent rounded-rectangle hole for the live screen recording
    mask = Image.new("L", (W, H), 255)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle((px, py, px + pw, py + ph), radius=radius, fill=0)
    bg.putalpha(mask)

    # Draw crisp bezel ring around the phone cutout
    bezel = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bezel)
    bd.rounded_rectangle(
        (px - 6, py - 6, px + pw + 6, py + ph + 6),
        radius=radius + 5,
        outline=(41, 182, 165, 195),
        width=5,
    )
    bd.rounded_rectangle(
        (px - 2, py - 2, px + pw + 2, py + ph + 2),
        radius=radius + 1,
        outline=(255, 255, 255, 70),
        width=2,
    )
    overlay = Image.alpha_composite(bg, bezel)
    draw = ImageDraw.Draw(overlay)

    # Top pill badge
    f_badge = load_font(FONT_MONO, 24)
    bb = draw.textbbox((0, 0), badge, font=f_badge)
    bw = bb[2] - bb[0] + 52
    bh = 48
    bx = (W - bw) // 2
    by = 76
    draw.rounded_rectangle((bx, by, bx + bw, by + bh), radius=24, fill=(41, 182, 165, 42), outline=(41, 182, 165, 180), width=2)
    draw.text((bx + 26, by + 10), badge, font=f_badge, fill=(102, 232, 216, 255))

    # Main 2-line bold editorial hook
    f_h1 = load_font(FONT_BOLD, 56)
    draw_centered_text(draw, 148, hook1, f_h1, (245, 242, 234, 255), W)
    draw_centered_text(draw, 214, hook2, f_h1, (255, 121, 95, 255), W)

    # Subtitle
    f_sub = load_font(FONT_REG, 29)
    draw_centered_text(draw, 292, sub, f_sub, (205, 221, 234, 235), W)

    # Small brand 3D plane icon accent top-right of hook
    plane_path = os.path.join(ICON_DIR, "plane.webp")
    if os.path.exists(plane_path):
        icon = Image.open(plane_path).convert("RGBA").resize((68, 68), Image.Resampling.LANCZOS)
        overlay.alpha_composite(icon, (W - 118, 66))

    # Bottom CTA pill
    if is_story:
        # Leave clean space for Instagram Link / Poll stickers near bottom
        f_cta = load_font(FONT_BOLD, 30)
        draw_centered_text(draw, py + ph + 44, cta, f_cta, (245, 242, 234, 245), W)
        f_small = load_font(FONT_MONO, 22)
        draw_centered_text(draw, py + ph + 94, "TAP LINK BELOW  ·  @WAYTOAST", f_small, (41, 182, 165, 235), W)
    else:
        pill_w, pill_h = 820, 82
        pill_x = (W - pill_w) // 2
        pill_y = py + ph + 46
        draw.rounded_rectangle(
            (pill_x, pill_y, pill_x + pill_w, pill_y + pill_h),
            radius=41,
            fill=(255, 121, 95, 255),
        )
        f_cta = load_font(FONT_BOLD, 31)
        draw_centered_text(draw, pill_y + 22, cta, f_cta, (255, 255, 255, 255), W)
        f_foot = load_font(FONT_MONO, 22)
        draw_centered_text(draw, pill_y + 102, "WAYTOAST.COM  ·  10 LANGUAGES  ·  5,300+ AIRPORTS  ·  TG @WAYTOAST", f_foot, (190, 212, 228, 210), W)

    overlay.save(out_path, "PNG")


def build_feed_post(screenshot_path: str, out_path: str, badge: str, hook1: str, hook2: str, cta: str):
    """Creates a studio 1080x1350 (4:5) Instagram Feed Post featuring the live screenshot."""
    W, H = 1080, 1350
    canvas = draw_studio_bg(W, H)
    draw = ImageDraw.Draw(canvas)

    # Top badge
    f_badge = load_font(FONT_MONO, 22)
    bb = draw.textbbox((0, 0), badge, font=f_badge)
    bw = bb[2] - bb[0] + 48
    bh = 44
    bx = (W - bw) // 2
    by = 48
    draw.rounded_rectangle((bx, by, bx + bw, by + bh), radius=22, fill=(41, 182, 165, 42), outline=(41, 182, 165, 180), width=2)
    draw.text((bx + 24, by + 9), badge, font=f_badge, fill=(102, 232, 216, 255))

    # Bold 2-line title
    f_h1 = load_font(FONT_BOLD, 48)
    draw_centered_text(draw, 112, hook1, f_h1, (245, 242, 234, 255), W)
    draw_centered_text(draw, 168, hook2, f_h1, (255, 121, 95, 255), W)

    # Load and place crisp rounded screenshot card
    shot = Image.open(screenshot_path).convert("RGBA")
    card_w, card_h = 920, 910
    card_x = (W - card_w) // 2
    card_y = 250

    # Fit screenshot width to card_w, crop cleanly from top
    scale = card_w / shot.width
    new_h = int(shot.height * scale)
    resized = shot.resize((card_w, new_h), Image.Resampling.LANCZOS)
    if new_h >= card_h:
        cropped = resized.crop((0, 0, card_w, card_h))
    else:
        cropped = Image.new("RGBA", (card_w, card_h), (245, 242, 234, 255))
        cropped.paste(resized, (0, 0))

    # Rounded mask
    rmask = Image.new("L", (card_w, card_h), 0)
    ImageDraw.Draw(rmask).rounded_rectangle((0, 0, card_w, card_h), radius=34, fill=255)
    rounded_shot = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
    rounded_shot.paste(cropped, (0, 0), rmask)

    # Drop shadow
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        (card_x + 4, card_y + 14, card_x + card_w + 4, card_y + card_h + 14),
        radius=36,
        fill=(0, 0, 0, 120),
    )
    shadow = shadow.filter(ImageFilter.GaussianBlur(24))
    canvas = Image.alpha_composite(canvas, shadow)
    canvas.alpha_composite(rounded_shot, (card_x, card_y))

    # Teal border around card
    draw = ImageDraw.Draw(canvas)
    draw.rounded_rectangle(
        (card_x - 3, card_y - 3, card_x + card_w + 3, card_y + card_h + 3),
        radius=36,
        outline=(41, 182, 165, 195),
        width=4,
    )

    # Bottom bar
    pill_w, pill_h = 760, 68
    pill_x = (W - pill_w) // 2
    pill_y = card_y + card_h + 44
    draw.rounded_rectangle((pill_x, pill_y, pill_x + pill_w, pill_y + pill_h), radius=34, fill=(255, 121, 95, 255))
    f_cta = load_font(FONT_BOLD, 28)
    draw_centered_text(draw, pill_y + 18, cta, f_cta, (255, 255, 255, 255), W)

    f_foot = load_font(FONT_MONO, 20)
    draw_centered_text(draw, pill_y + 82, "WAYTOAST.COM  ·  FREE LIVE GDS RADAR  ·  TELEGRAM @WAYTOAST", f_foot, (190, 212, 228, 215), W)

    canvas.convert("RGB").save(out_path, "JPEG", quality=93, optimize=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["video-overlays", "feed-post"], required=True)
    ap.add_argument("--out-reel-overlay")
    ap.add_argument("--out-story-overlay")
    ap.add_argument("--screenshot")
    ap.add_argument("--out-post")
    ap.add_argument("--badge", required=True)
    ap.add_argument("--hook1", required=True)
    ap.add_argument("--hook2", required=True)
    ap.add_argument("--sub", default="")
    ap.add_argument("--cta", required=True)
    args = ap.parse_args()

    # Phone cutout box on 1080x1920 canvas: 820x1240 centered
    phone_box = (130, 365, 820, 1240)

    if args.mode == "video-overlays":
        build_video_frame_overlay(args.out_reel_overlay, args.badge, args.hook1, args.hook2, args.sub, args.cta, phone_box, is_story=False)
        build_video_frame_overlay(args.out_story_overlay, args.badge, args.hook1, args.hook2, args.sub, args.cta, phone_box, is_story=True)
    else:
        build_feed_post(args.screenshot, args.out_post, args.badge, args.hook1, args.hook2, args.cta)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Waytoast Studio 3D-Typography & Resort-Backdrop Renderer
Produces:
  1) 1080x1920 RGBA foreground overlay (TRUE 3D extruded typography + Waytoast 3D icons + glass feature card)
     for compositing over Ken Burns moving HD resort video (Reels & Story).
  2) 1080x1350 (4:5) studio Feed Post JPG with full-bleed HD resort backdrop + 3D typography + glass card.
  3) 1080x1920 pre-cropped HD resort canvas (1296x2304 oversized for smooth Ken Burns zoompan in FFmpeg).
"""
import argparse
import json
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ASSETS_DIR = os.path.join(SCRIPT_DIR, "..", "assets")
ICON_DIR = os.path.join(ASSETS_DIR, "icons")
RESORT_DIR = os.path.join(ASSETS_DIR, "resorts")

FONT_BLACK_CANDIDATES = [
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/System/Library/Fonts/Supplemental/Arial Black.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
]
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


FONT_BLACK = pick_font(FONT_BLACK_CANDIDATES)
FONT_BOLD = pick_font(FONT_BOLD_CANDIDATES)
FONT_REG = pick_font(FONT_REG_CANDIDATES)
FONT_MONO = pick_font(FONT_MONO_CANDIDATES)


def load_font(path: str, size: int):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


def cover_crop(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    """Resize and center-crop photo to fill target_w x target_h cleanly."""
    sw, sh = img.size
    scale = max(target_w / sw, target_h / sh)
    nw, nh = int(round(sw * scale)), int(round(sh * scale))
    resized = img.resize((nw, nh), Image.Resampling.LANCZOS)
    x0 = (nw - target_w) // 2
    y0 = (nh - target_h) // 2
    return resized.crop((x0, y0, x0 + target_w, y0 + target_h))


def draw_3d_text(
    canvas: Image.Image,
    y: int,
    text: str,
    font,
    face_color,
    extrude_color,
    depth: int = 12,
    outline_color=(8, 18, 30, 220),
):
    """Renders crisp multi-layer 3D extruded typography centered horizontally on canvas."""
    W, H = canvas.size
    tmp_draw = ImageDraw.Draw(canvas)
    bbox = tmp_draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (W - tw) // 2

    # 1. Soft wide ambient drop shadow behind the 3D letters
    shadow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow_layer)
    sd.text((x + depth + 4, y + depth + 10), text, font=font, fill=(5, 12, 22, 185))
    shadow_layer = shadow_layer.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(shadow_layer)

    # 2. 3D extrusion stack (back to front)
    draw = ImageDraw.Draw(canvas)
    for step in range(depth, 0, -1):
        # Slightly darken deeper slices for realistic 3D bevel shading
        shade = 0.65 + 0.35 * (1.0 - step / depth)
        er = int(extrude_color[0] * shade)
        eg = int(extrude_color[1] * shade)
        eb = int(extrude_color[2] * shade)
        dx = int(round(step * 0.45))
        dy = step
        draw.text((x + dx, y + dy), text, font=font, fill=(er, eg, eb, 255))

    # 3. Subtle crisp outline + specular top-left highlight + bright front face
    draw.text((x, y), text, font=font, fill=face_color, stroke_width=2, stroke_fill=outline_color)
    # Thin bright top highlight for 3D glossy pop
    hi_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hi_layer)
    hd.text((x - 1, y - 2), text, font=font, fill=(255, 255, 255, 90))
    canvas.alpha_composite(hi_layer)
    draw = ImageDraw.Draw(canvas)
    draw.text((x, y), text, font=font, fill=face_color)
    return th


def draw_centered(draw, y, text, font, fill, W):
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, y), text, font=font, fill=fill)


def build_vignette_layer(W: int, H: int) -> Image.Image:
    """Smooth top + bottom dark cinema scrim so the resort shines in the middle and text pops 100%."""
    scrim = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(scrim)
    for y in range(H):
        t = y / max(1, H - 1)
        if t < 0.36:
            # Top vignette for 3D headline
            a = int(205 * ((1.0 - t / 0.36) ** 1.35))
        elif t > 0.56:
            # Bottom vignette for glass card + CTA
            a = int(218 * (((t - 0.56) / 0.44) ** 1.25))
        else:
            # Middle window: crisp resort scenery visible!
            a = 28
        draw.line([(0, y), (W, y)], fill=(9, 20, 34, a))
    return scrim


def draw_glass_feature_card(canvas: Image.Image, card_box, spec: dict, compact: bool = False):
    """Draws a frosted-glass Waytoast UI card with official 3D icons and clean metrics."""
    W, H = canvas.size
    cx, cy, cw, ch = card_box

    # Card shadow
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        (cx + 4, cy + 12, cx + cw + 4, cy + ch + 12), radius=36, fill=(4, 10, 20, 150)
    )
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    canvas.alpha_composite(sh)

    # Frosted dark navy glass surface
    glass = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glass)
    gd.rounded_rectangle(
        (cx, cy, cx + cw, cy + ch),
        radius=34,
        fill=(14, 32, 50, 212),
        outline=(41, 182, 165, 210),
        width=3,
    )
    # Subtle inner top glass highlight
    gd.rounded_rectangle(
        (cx + 3, cy + 3, cx + cw - 3, cy + ch - 3),
        radius=31,
        outline=(255, 255, 255, 55),
        width=2,
    )
    canvas.alpha_composite(glass)

    draw = ImageDraw.Draw(canvas)

    # Top row inside card: 3D icon + Route/Feature Title + Live Pill
    icon_name = spec.get("icon", "plane.webp")
    icon_path = os.path.join(ICON_DIR, icon_name)
    icon_sz = 78 if compact else 90
    if os.path.exists(icon_path):
        ic = Image.open(icon_path).convert("RGBA").resize((icon_sz, icon_sz), Image.Resampling.LANCZOS)
        canvas.alpha_composite(ic, (cx + 32, cy + 26))

    f_route = load_font(FONT_BOLD, 34 if compact else 38)
    f_sub = load_font(FONT_REG, 22 if compact else 25)
    f_pill = load_font(FONT_MONO, 19 if compact else 21)

    draw = ImageDraw.Draw(canvas)
    draw.text((cx + 32 + icon_sz + 20, cy + 32), spec["cardTitle"], font=f_route, fill=(245, 242, 234, 255))
    draw.text((cx + 32 + icon_sz + 20, cy + (76 if compact else 82)), spec["cardSub"], font=f_sub, fill=(175, 210, 222, 235))

    # Pill badge top-right (composited cleanly so alpha is never overwritten)
    pill_txt = spec.get("cardTag", "LIVE GDS")
    pb = draw.textbbox((0, 0), pill_txt, font=f_pill)
    pw = pb[2] - pb[0] + 30
    ph = 38
    pill_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pill_layer)
    pd.rounded_rectangle(
        (cx + cw - pw - 28, cy + 34, cx + cw - 28, cy + 34 + ph),
        radius=19,
        fill=(18, 66, 74, 235),
        outline=(41, 182, 165, 235),
        width=2,
    )
    canvas.alpha_composite(pill_layer)
    draw = ImageDraw.Draw(canvas)
    draw.text((cx + cw - pw - 13, cy + 42), pill_txt, font=f_pill, fill=(116, 242, 226, 255))

    # Divider
    div_y = cy + (122 if compact else 136)
    draw.line([(cx + 32, div_y), (cx + cw - 32, div_y)], fill=(255, 255, 255, 55), width=2)

    # 3 crisp highlight chips/rows inside card (composited onto dark frosted layer!)
    rows = spec.get("rows", [])
    row_h = 68 if compact else 78
    row_gap = 14 if compact else 18
    f_row_l = load_font(FONT_BOLD, 24 if compact else 27)
    f_row_r = load_font(FONT_MONO, 24 if compact else 27)

    rows_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    rd = ImageDraw.Draw(rows_layer)
    for idx, row in enumerate(rows[:3]):
        ry = div_y + 20 + idx * (row_h + row_gap)
        is_best = row.get("highlight", False)
        fill_bg = (22, 74, 78, 225) if is_best else (20, 44, 67, 220)
        border_c = (41, 182, 165, 240) if is_best else (255, 255, 255, 65)
        rd.rounded_rectangle(
            (cx + 32, ry, cx + cw - 32, ry + row_h),
            radius=18,
            fill=fill_bg,
            outline=border_c,
            width=2,
        )
    canvas.alpha_composite(rows_layer)

    draw = ImageDraw.Draw(canvas)
    for idx, row in enumerate(rows[:3]):
        ry = div_y + 20 + idx * (row_h + row_gap)
        is_best = row.get("highlight", False)
        text_x = cx + 52
        if row.get("icon"):
            rip = os.path.join(ICON_DIR, row["icon"])
            if os.path.exists(rip):
                ric = Image.open(rip).convert("RGBA").resize((44, 44), Image.Resampling.LANCZOS)
                canvas.alpha_composite(ric, (cx + 46, ry + (row_h - 44) // 2))
                draw = ImageDraw.Draw(canvas)
                text_x = cx + 104

        draw.text((text_x, ry + (row_h - 28) // 2), row["left"], font=f_row_l, fill=(248, 246, 240, 255))
        rb = draw.textbbox((0, 0), row["right"], font=f_row_r)
        rw = rb[2] - rb[0]
        val_color = (255, 146, 118, 255) if is_best else (110, 240, 224, 255)
        draw.text((cx + cw - 52 - rw, ry + (row_h - 28) // 2), row["right"], font=f_row_r, fill=val_color)


def render_vertical_overlay(out_path: str, spec: dict, is_story: bool):
    W, H = 1080, 1920
    canvas = build_vignette_layer(W, H)
    draw = ImageDraw.Draw(canvas)

    # Top glowing brand pill
    badge = spec["badge"]
    f_badge = load_font(FONT_MONO, 24)
    bb = draw.textbbox((0, 0), badge, font=f_badge)
    bw = bb[2] - bb[0] + 54
    bh = 50
    bx = (W - bw) // 2
    by = 110
    draw.rounded_rectangle(
        (bx, by, bx + bw, by + bh),
        radius=25,
        fill=(14, 32, 50, 195),
        outline=(41, 182, 165, 230),
        width=3,
    )
    draw.text((bx + 27, by + 11), badge, font=f_badge, fill=(102, 238, 222, 255))

    # TRUE 3D Extruded 2-line Headline
    f_3d = load_font(FONT_BLACK, 72)
    draw_3d_text(canvas, 195, spec["hook1"], f_3d, (255, 253, 247, 255), (16, 40, 64, 255), depth=13)
    draw_3d_text(canvas, 286, spec["hook2"], f_3d, (255, 132, 104, 255), (118, 30, 18, 255), depth=13)

    # Crisp destination location pill right below headline
    loc_text = spec["locationTag"]
    f_loc = load_font(FONT_BOLD, 28)
    draw = ImageDraw.Draw(canvas)
    draw_centered(draw, 404, loc_text, f_loc, (230, 242, 248, 245), W)

    # Leave glorious middle resort window (y: 470 -> 1060) open so the moving vacation scenery shines!
    # Floating Glassmorphism Waytoast Feature Card (y: 1090 -> 1530)
    card_h = 430
    card_y = 1095 if not is_story else 1060
    draw_glass_feature_card(canvas, (76, card_y, W - 152, card_h), spec, compact=False)

    # Bottom CTA
    draw = ImageDraw.Draw(canvas)
    if is_story:
        f_cta = load_font(FONT_BOLD, 34)
        draw_centered(draw, card_y + card_h + 62, spec["cta"], f_cta, (255, 253, 247, 255), W)
        f_sm = load_font(FONT_MONO, 23)
        draw_centered(draw, card_y + card_h + 118, "TAP LINK BELOW  ·  WAYTOAST.COM  ·  @WAYTOAST", f_sm, (102, 238, 222, 245), W)
    else:
        pill_w, pill_h = 820, 88
        pill_x = (W - pill_w) // 2
        pill_y = card_y + card_h + 64
        draw.rounded_rectangle(
            (pill_x, pill_y, pill_x + pill_w, pill_y + pill_h),
            radius=44,
            fill=(255, 121, 95, 255),
            outline=(255, 215, 200, 180),
            width=2,
        )
        f_cta = load_font(FONT_BOLD, 33)
        draw_centered(draw, pill_y + 24, spec["cta"], f_cta, (255, 255, 255, 255), W)
        f_foot = load_font(FONT_MONO, 22)
        draw_centered(draw, pill_y + 110, "WAYTOAST.COM  ·  10 LANGUAGES  ·  5,300+ AIRPORTS  ·  TG @WAYTOAST", f_foot, (215, 232, 242, 230), W)

    canvas.save(out_path, "PNG")


def render_feed_post(resort_path: str, out_path: str, spec: dict):
    W, H = 1080, 1350
    photo = Image.open(resort_path).convert("RGB")
    photo = ImageEnhance.Color(photo).enhance(1.12)
    photo = ImageEnhance.Contrast(photo).enhance(1.06)
    bg = cover_crop(photo, W, H).convert("RGBA")

    scrim = build_vignette_layer(W, H)
    canvas = Image.alpha_composite(bg, scrim)
    draw = ImageDraw.Draw(canvas)

    # Top pill badge
    badge = spec["badge"]
    f_badge = load_font(FONT_MONO, 22)
    bb = draw.textbbox((0, 0), badge, font=f_badge)
    bw = bb[2] - bb[0] + 48
    bh = 44
    bx = (W - bw) // 2
    by = 54
    draw.rounded_rectangle(
        (bx, by, bx + bw, by + bh),
        radius=22,
        fill=(14, 32, 50, 195),
        outline=(41, 182, 165, 230),
        width=3,
    )
    draw.text((bx + 24, by + 9), badge, font=f_badge, fill=(102, 238, 222, 255))

    # TRUE 3D Extruded Headline
    f_3d = load_font(FONT_BLACK, 64)
    draw_3d_text(canvas, 122, spec["hook1"], f_3d, (255, 253, 247, 255), (16, 40, 64, 255), depth=11)
    draw_3d_text(canvas, 200, spec["hook2"], f_3d, (255, 132, 104, 255), (118, 30, 18, 255), depth=11)

    draw = ImageDraw.Draw(canvas)
    draw_centered(draw, 294, spec["locationTag"], load_font(FONT_BOLD, 25), (235, 245, 250, 245), W)

    # Leave middle vacation view visible (y: 340 -> 720), then Glass Feature Card (y: 740 -> 1125)
    card_y, card_h = 740, 385
    draw_glass_feature_card(canvas, (76, card_y, W - 152, card_h), spec, compact=True)

    # Bottom CTA pill
    draw = ImageDraw.Draw(canvas)
    pill_w, pill_h = 760, 74
    pill_x = (W - pill_w) // 2
    pill_y = card_y + card_h + 44
    draw.rounded_rectangle(
        (pill_x, pill_y, pill_x + pill_w, pill_y + pill_h),
        radius=37,
        fill=(255, 121, 95, 255),
    )
    draw_centered(draw, pill_y + 20, spec["cta"], load_font(FONT_BOLD, 29), (255, 255, 255, 255), W)
    draw_centered(draw, pill_y + 92, "WAYTOAST.COM  ·  FREE LIVE GDS RADAR  ·  TELEGRAM @WAYTOAST", load_font(FONT_MONO, 20), (215, 232, 242, 230), W)

    canvas.convert("RGB").save(out_path, "JPEG", quality=93, optimize=True)


def prepare_ken_burns_bg(resort_path: str, out_path: str):
    """Prepares a vivid 1296x2304 (1.2x oversampled 9:16) resort photo for silky FFmpeg zoompan."""
    photo = Image.open(resort_path).convert("RGB")
    photo = ImageEnhance.Color(photo).enhance(1.12)
    photo = ImageEnhance.Contrast(photo).enhance(1.06)
    cropped = cover_crop(photo, 1296, 2304)
    cropped.save(out_path, "JPEG", quality=92)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--spec-json", required=True)
    ap.add_argument("--out-bg", required=True)
    ap.add_argument("--out-reel-overlay", required=True)
    ap.add_argument("--out-story-overlay", required=True)
    ap.add_argument("--out-post", required=True)
    args = ap.parse_args()

    with open(args.spec_json, "r", encoding="utf-8") as f:
        spec = json.load(f)

    resort_path = os.path.join(RESORT_DIR, spec["resortImage"])
    if not os.path.exists(resort_path):
        raise FileNotFoundError(f"Missing resort photo: {resort_path}")

    prepare_ken_burns_bg(resort_path, args.out_bg)
    render_vertical_overlay(args.out_reel_overlay, spec, is_story=False)
    render_vertical_overlay(args.out_story_overlay, spec, is_story=True)
    render_feed_post(resort_path, args.out_post, spec)


if __name__ == "__main__":
    main()

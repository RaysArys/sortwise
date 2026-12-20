#!/usr/bin/env python3
"""Render SortWise demo frames (PIL mock-UI walkthrough) + subtitles, assemble demo.mp4 via ffmpeg."""
import os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 720
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
os.makedirs(OUT, exist_ok=True)

FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONTB = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

GREEN = (46, 125, 50); DARK = (27, 94, 32); BLUE = (21, 101, 192)
RED = (183, 28, 28); GREY = (97, 97, 97); BG = (244, 247, 244)
TEXT = (26, 43, 26); MUTED = (90, 107, 90); WHITE = (255, 255, 255)
BORDER = (215, 224, 215)

def font(size, bold=False):
    return ImageFont.truetype(FONTB if bold else FONT, size)

def wrap(draw, text, fnt, max_w):
    lines = []
    for para in text.split("\n"):
        words, cur = para.split(), ""
        for w in words:
            t = (cur + " " + w).strip()
            if draw.textlength(t, font=fnt) <= max_w:
                cur = t
            else:
                lines.append(cur); cur = w
        lines.append(cur)
    return lines

def draw_text(draw, xy, text, fnt, fill, max_w=None, line_h=None, align="left"):
    x, y = xy
    lines = wrap(draw, text, fnt, max_w) if max_w else text.split("\n")
    lh = line_h or int(fnt.size * 1.35)
    for ln in lines:
        tx = x
        if align == "center":
            tx = x - draw.textlength(ln, font=fnt) / 2
        draw.text((tx, y), ln, font=fnt, fill=fill)
        y += lh
    return y

def card(draw, box, fill=WHITE, outline=BORDER, radius=16, width=2):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)

def base(subtitle):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    # top bar
    d.rectangle([0, 0, W, 84], fill=GREEN)
    d.text((36, 22), "SortWise", font=font(34, True), fill=WHITE)
    d.text((250, 34), "Pilah sampah rumah tangga, tanpa bingung.", font=font(20), fill=(220, 240, 220))
    # subtitle bar
    d.rectangle([0, H - 118, W, H], fill=(18, 18, 18))
    draw_text(d, (W / 2, H - 104), subtitle, font(24, True), WHITE, max_w=W - 160, align="center", line_h=32)
    return img, d

def chip(d, x, y, label, active=False):
    f = font(19, active)
    w = d.textlength(label, font=f) + 34
    d.rounded_rectangle([x, y, x + w, y + 42], radius=21, fill=GREEN if active else WHITE, outline=GREEN if active else BORDER, width=2)
    d.text((x + 17, y + 9), label, font=f, fill=WHITE if active else TEXT)
    return x + w + 12

def result_row(d, x, y, w, name, sub, color):
    card(d, [x, y, x + w, y + 74])
    d.rectangle([x, y + 6, x + 8, y + 68], fill=color)
    d.text((x + 22, y + 12), name, font=font(22, True), fill=TEXT)
    d.text((x + 22, y + 42), sub, font=font(17), fill=MUTED)

def scene1():
    img, d = base("SortWise — sort household waste in five seconds.")
    d.text((W / 2, 210), "SortWise", font=font(96, True), fill=DARK, anchor="mm")
    d.text((W / 2, 290), "A waste-sorting assistant for Indonesian households", font=font(30), fill=MUTED, anchor="mm")
    d.text((W / 2, 350), "Arbiter Hacks V1 · Theme Track: Rethinking Waste", font=font(24, True), fill=GREEN, anchor="mm")
    cats = [("ORGANIK", GREEN), ("DAUR ULANG", BLUE), ("B3 BERBAHAYA", RED), ("RESIDU", GREY)]
    x = W / 2 - 470
    for label, c in cats:
        card(d, [x, 420, x + 220, 500], outline=c, width=4)
        d.text((x + 110, 460), label, font=font(20, True), fill=c, anchor="mm")
        x += 240
    return img, 12

def scene2():
    img, d = base("Indonesia produces about 68 million tonnes of waste a year. Most reaches landfills unsorted — not from unwillingness, but from five seconds of uncertainty at the bin.")
    d.text((70, 130), "The problem", font=font(42, True), fill=DARK)
    stats = [("~68 jt ton", "sampah Indonesia per tahun"), ("Mayoritas", "berakhir di TPA tanpa dipilah"),
             ("Ditolak", "daur ulang basah/berminyak ditolak bank sampah"), ("B3 tercampur", "baterai & lampu masuk sampah biasa")]
    x = 70
    for big, small in stats:
        card(d, [x, 210, x + 265, 380])
        d.text((x + 132, 270), big, font=font(30, True), fill=RED, anchor="mm")
        draw_text(d, (x + 132, 310), small, font(19), MUTED, max_w=230, align="center")
        x += 285
    draw_text(d, (70, 430), "Titik masalahnya bukan kemauan — tapi kebingungan 5 detik di depan tempat sampah. SortWise menghilangkan kebingungan itu.", font(26), TEXT, max_w=W - 140)
    return img, 18

def scene3():
    img, d = base("Type any item, in Indonesian or English. Fuzzy search tolerates typos, and category filters narrow it down.")
    card(d, [70, 120, W - 70, 570])
    d.text((100, 140), "Cari barang", font=font(30, True), fill=TEXT)
    d.rounded_rectangle([100, 190, W - 100, 250], radius=10, fill=WHITE, outline=BORDER, width=3)
    d.text((120, 205), "botol plastik", font=font(26), fill=TEXT)
    x = 100
    for label, act in [("Semua", True), ("Organik", False), ("Daur Ulang", False), ("B3 Berbahaya", False), ("Residu", False)]:
        x = chip(d, x, 268, label, act)
    d.text((100, 328), "3 barang ditemukan", font=font(19), fill=MUTED)
    result_row(d, 100, 362, 520, "Botol plastik PET (air mineral)", "PET plastic bottle · Daur Ulang", BLUE)
    result_row(d, 100, 448, 520, "Gelas plastik minuman", "Plastic drink cup · Daur Ulang", BLUE)
    result_row(d, 660, 362, 520, "Tutup botol plastik", "Plastic bottle cap · Daur Ulang", BLUE)
    result_row(d, 660, 448, 520, "Botol deterjen/sampo (HDPE)", "Detergent/shampoo bottle · Daur Ulang", BLUE)
    return img, 20

def detail_scene(subtitle, name, en, badge, color, prep, where, impact, tip, dur):
    img, d = base(subtitle)
    card(d, [70, 120, W - 70, 575])
    d.text((100, 142), name, font=font(36, True), fill=TEXT)
    bw = d.textlength(badge, font=font(21, True)) + 36
    d.rounded_rectangle([W - 100 - bw, 140, W - 100, 186], radius=23, fill=color)
    d.text((W - 100 - bw / 2, 163), badge, font=font(21, True), fill=WHITE, anchor="mm")
    d.text((100, 192), en, font=font(21), fill=MUTED)
    rows = [("CARA MENYIAPKAN", prep), ("BUANG / SERAHKAN KE", where), ("ESTIMASI DAMPAK PER ITEM", impact), ("TIPS ANTI-KONTAMINASI", tip)]
    y = 240
    for label, val in rows:
        d.text((100, y), label, font=font(17, True), fill=MUTED)
        y = draw_text(d, (100, y + 24), val, font(23), TEXT, max_w=W - 200) + 12
    d.rounded_rectangle([100, 505, 430, 555], radius=10, fill=GREEN)
    d.text((265, 530), "+ Catat ke log minggu ini", font=font(20, True), fill=WHITE, anchor="mm")
    return img, dur

def scene4():
    return detail_scene(
        "You get the category, how to prepare it, where to take it, and the impact — so recyclables are accepted, not rejected as contaminated.",
        "Botol plastik PET (air mineral)", "PET plastic bottle", "Anorganik (Daur Ulang)", BLUE,
        "Kosongkan, bilas, remas/pipihkan, tutup kembali.",
        "Bank sampah / lapak rongsok / TPS3R",
        "0.03 kg per item · 0.045 kg CO2e dihindari bila dialihkan",
        "Bilas dan keringkan — barang basah/berminyak ditolak bank sampah.",
        22)

def scene5():
    return detail_scene(
        "Hazardous items like batteries get clear B3 guidance: never bin them — hand them to an e-waste drop point.",
        "Baterai bekas (AA/AAA/kancing)", "Used batteries", "B3 (Berbahaya)", RED,
        "Kumpulkan di wadah tertutup; serahkan ke drop point B3/e-waste.",
        "Drop point e-waste / pengumpulan B3 DLH / apotek (obat)",
        "0.03 kg per item · dialihkan demi keamanan",
        "Jangan dibakar/dicampur. Simpan terpisah dalam wadah tertutup.",
        16)

def scene6():
    img, d = base("Log what you sort. The dashboard tracks kilograms diverted, CO2e avoided, and your diversion rate — day by day.")
    card(d, [70, 120, W - 70, 575])
    d.text((100, 140), "Dashboard dampak (minggu ini)", font=font(30, True), fill=TEXT)
    stats = [("4.28 kg", "teralihkan dari TPA"), ("6.91 kg", "CO2e dihindari (est.)"), ("78%", "tingkat pengalihan"), ("132", "item tercatat")]
    x = 100
    for num, label in stats:
        d.rounded_rectangle([x, 195, x + 260, 300], radius=12, fill=BG)
        d.text((x + 130, 232), num, font=font(34, True), fill=DARK, anchor="mm")
        d.text((x + 130, 268), label, font=font(18), fill=MUTED, anchor="mm")
        x += 280
    vals = [0.42, 0.65, 0.38, 0.81, 0.57, 0.94, 0.51]
    days = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
    x = 150
    for v, day in zip(vals, days):
        h = int(v / 0.94 * 130)
        d.rounded_rectangle([x, 490 - h, x + 90, 490], radius=6, fill=GREEN)
        d.text((x + 45, 478 - h), f"{v:.2f}", font=font(17, True), fill=TEXT, anchor="mm")
        d.text((x + 45, 512), day, font=font(18), fill=MUTED, anchor="mm")
        x += 150
    d.text((100, 545), "kg teralihkan per hari — Senin s.d. Minggu", font=font(18), fill=MUTED)
    return img, 20

def scene7():
    img, d = base("Printable, colour-coded bin labels keep the whole family sorting consistently.")
    d.text((70, 130), "Label tempat sampah (siap cetak)", font=font(36, True), fill=DARK)
    labels = [("ORGANIK", GREEN, "Kulit buah · Sisa nasi · Daun kering", "Kompos / bank sampah organik"),
              ("DAUR ULANG", BLUE, "Botol PET · Kardus · Kaleng", "Bank sampah / TPS3R"),
              ("B3 BERBAHAYA", RED, "Baterai · Lampu · Obat", "Drop point e-waste / B3"),
              ("RESIDU", GREY, "Sachet · Styrofoam · Popok", "Tempat sampah residu -> TPA")]
    x = 70
    for name, c, ex, dest in labels:
        card(d, [x, 220, x + 275, 470], outline=c, width=5)
        d.text((x + 137, 290), name, font=font(26, True), fill=c, anchor="mm")
        draw_text(d, (x + 137, 340), ex, font(19), MUTED, max_w=240, align="center")
        draw_text(d, (x + 137, 420), "-> " + dest, font(18), TEXT, max_w=240, align="center")
        x += 295
    return img, 14

def scene8():
    img, d = base("Success is measured in kilograms diverted per household per week. SortWise: remove the uncertainty, measure the habit. Thank you!")
    d.text((70, 130), "How success is measured", font=font(40, True), fill=DARK)
    rows = [("Primary metric", "kg diverted from landfill per household per week (in-app log)"),
            ("Secondary", "diversion rate · CO2e avoided (est.) · fewer contamination rejections"),
            ("Pilot target", ">=50% diversion rate within 4 weeks, from a near-0% unsorted baseline"),
            ("Built with", "Vanilla HTML/CSS/JS · zero dependencies · 20 passing unit tests · offline-ready")]
    y = 200
    for k, v in rows:
        card(d, [70, y, W - 70, y + 78])
        d.text((100, y + 24), k, font=font(23, True), fill=GREEN)
        d.text((380, y + 26), v, font=font(21), fill=TEXT)
        y += 94
    return img, 20

scenes = [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8]
concat = []
total = 0
for i, fn in enumerate(scenes):
    img, dur = fn()
    path = os.path.join(OUT, f"frame{i:02d}.png")
    img.save(path)
    concat.append(f"file '{path}'\nduration {dur}\n")
    total += dur
concat.append(f"file '{os.path.join(OUT, 'frame07.png')}'\n")
list_path = os.path.join(OUT, "concat.txt")
open(list_path, "w").write("".join(concat))

root = os.path.dirname(os.path.abspath(__file__))
out_mp4 = os.path.join(root, "demo.mp4")
cmd = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", list_path,
       "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100",
       "-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", "30",
       "-c:a", "aac", "-shortest", "-movflags", "+faststart", out_mp4]
print("Running:", " ".join(cmd))
subprocess.run(cmd, check=True)
print(f"Total planned duration: {total}s -> {out_mp4}")

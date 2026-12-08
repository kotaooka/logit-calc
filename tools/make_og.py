import math, pathlib, sys
from PIL import Image, ImageDraw, ImageFont

# ---- ツールごとに変えるところ ----
OUT = "og.png"
NAME = ["ロジスティック回帰"]
SUBTITLE = ["合否・発生の有無と", "測定値の関係をロジスティック回帰で"]
CHIPS = [["オッズ比", "尤度比検定", "Firth法"], ["確率の地図", "条件の逆算"]]
FIG_W = 380
EN = "--en" in __import__("sys").argv
if EN:
    __import__("sys").argv.remove("--en")
    OUT = "og-en.png"
    NAME = ["Logistic", "Regression"]
    SUBTITLE = ["Relate pass/fail outcomes to", "measurements with logistic regression"]
    CHIPS = [["Odds ratio", "LR test", "Firth"], ["Probability map", "Inverse prediction"]]


def figure(d, font):
    top, base, mid = 60, 360, FIG_W * 0.48
    p = lambda x: 1 / (1 + math.exp(-(x - mid) / 30))
    for x in range(0, FIG_W, 12):
        d.line([(x * K, top * K), (min(x + 6, FIG_W) * K, top * K)], fill=(255, 255, 255, 110), width=2 * K)
    d.line([(0, base * K), (FIG_W * K, base * K)], fill=(255, 255, 255, 110), width=2 * K)
    ty = base - (base - top) * 0.2
    for x in range(0, FIG_W, 14):
        d.line([(x * K, ty * K), (min(x + 8, FIG_W) * K, ty * K)], fill=(255, 255, 255, 170), width=3 * K)
    d.text(((FIG_W - 8) * K, (ty - 12) * K), "Target probability" if EN else "目標の確率", font=font("Regular", 21), fill=SOFT, anchor="rb")
    curve = [(x * K, (base - (base - top) * p(x)) * K) for x in range(0, FIG_W + 1, 2)]
    d.line(curve, fill=(255, 255, 255), width=7 * K, joint="curve")
    r = 9
    for x in (14, 50, 86, 122, 158, 214):
        y = base + 22
        d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], outline=(255, 255, 255, 200), width=3 * K)
    for x in (188, 248, 278, 308, 338, 366):
        y = top - 22
        d.line([((x - r) * K, (y - r) * K), ((x + r) * K, (y + r) * K)], fill=(255, 255, 255), width=4 * K)
        d.line([((x - r) * K, (y + r) * K), ((x + r) * K, (y - r) * K)], fill=(255, 255, 255), width=4 * K)


# ---- ここから下は QC Workbench の og 画像で共通（qc-workbench-new-tool の references/images.md） ----
REPO = pathlib.Path(__file__).resolve().parent.parent
FONT_DIRS = [pathlib.Path(sys.argv[1])] if len(sys.argv) > 1 else [pathlib.Path("C:/Windows/Fonts"), pathlib.Path.home() / ".fonts"]
FONT_FILES = {"Regular": ["BIZUDPGothic-Regular.ttf", "BIZ-UDGothicR.ttc"], "Bold": ["BIZUDPGothic-Bold.ttf", "BIZ-UDGothicB.ttc"]}
TOP, BOTTOM = (29, 92, 150), (26, 83, 136)
SOFT = (222, 232, 244)
K = 2
MARGIN, GAP = 72, 48


def font(weight, size):
    for d in FONT_DIRS:
        for name in FONT_FILES[weight]:
            path = d / name
            if not path.exists():
                continue
            for index in range(4):
                try:
                    f = ImageFont.truetype(str(path), size * K, index=index)
                except OSError:
                    break
                if f.getname()[0] == "BIZ UDPGothic":
                    return f
    sys.exit(f"BIZ UDPGothic（{weight}）が見つからない。フォントのフォルダを引数で指定する")


def main():
    W, H = 1200 * K, 630 * K
    im = Image.new("RGB", (W, H))
    g = ImageDraw.Draw(im)
    for y in range(H):
        t = y / H
        g.line([(0, y), (W, y)], fill=tuple(round(TOP[i] + (BOTTOM[i] - TOP[i]) * t) for i in range(3)))

    left = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(left)
    d.text((0, 0), "QC Workbench", font=font("Regular", 28), fill=SOFT)
    y = 44
    for line in NAME:
        d.text((-2 * K, y * K), line, font=font("Bold", 66), fill=(255, 255, 255))
        y += 80
    y += 16
    for line in SUBTITLE:
        d.text((0, y * K), line, font=font("Regular", 27), fill=SOFT)
        y += 42
    y += 26
    pf = font("Regular", 22)
    for row in CHIPS:
        x = 0
        for name in row:
            w = d.textlength(name, font=pf) + 40 * K
            d.rounded_rectangle([x, y * K, x + w, (y + 46) * K], radius=23 * K, fill=(255, 255, 255, 28), outline=(255, 255, 255, 110), width=2 * K)
            d.text((x + 20 * K, (y + 9) * K), name, font=pf, fill=(255, 255, 255))
            x += w + 12 * K
        y += 56

    right = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    figure(ImageDraw.Draw(right), font)

    lb, rb = left.getbbox(), right.getbbox()
    M = MARGIN * K
    lx, ly = M - lb[0], (H - (lb[3] - lb[1])) // 2 - lb[1]
    rx, ry = W - M - rb[2], (H - (rb[3] - rb[1])) // 2 - rb[1]
    assert lb[2] + lx + GAP * K <= rb[0] + rx, "左の文字と右の図が近すぎる"
    assert ly + lb[1] >= M // 2, "上下の余白が狭すぎる"
    im.paste(left, (lx, ly), left)
    im.paste(right, (rx, ry), right)
    im.resize((1200, 630), Image.LANCZOS).save(REPO / OUT, optimize=True)
    print(f"{OUT} を書き出した")


if __name__ == "__main__":
    main()

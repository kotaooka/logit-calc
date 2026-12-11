import math
from qcw_og import EN, K, SOFT, render

OUT = "og.png"
NAME = ["ロジスティック回帰"]
SUBTITLE = ["合否・発生の有無と", "測定値の関係をロジスティック回帰で"]
CHIPS = [["オッズ比", "尤度比検定", "Firth法"], ["確率の地図", "条件の逆算"]]
FIG_W = 380
if EN:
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


render(OUT, NAME, SUBTITLE, CHIPS, figure)

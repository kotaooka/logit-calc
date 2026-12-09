# 開発者向け情報（logit-calc）

利用者向けの説明は [README.md](../README.md) にあります。

## ファイル構成

```
index.html             画面（スタイルを含む）。日本語版。解説は docs/explanation.md から埋め込む
en/index.html          英語版の画面。tools/make-en.js が index.html と i18n/en.json から作り、tools/build.py が解説（docs/explanation.en.md）を埋め込む（手で直さない）
i18n/en.json           英語の訳（日本語の文 → 英語の文の辞書）
js/i18n.js             画面の文を <html lang> に合わせて訳す I18N.t()。{0} などに値を差し込む
js/i18n-en.js          英語の辞書（window.I18N_EN）。tools/make-en.js が作る（手で直さない）
js/logit.js            ロジスティック回帰の計算（最尤法・Firth 法・検定・適合度・予測・逆算）。Node でも読み込み可
js/stats.js            分布関数（cpk-calc・msa-calc と同じファイル）
js/table.js            入力表（キー操作・複数セルの貼り付け。msa-calc と同じファイル）
js/xlsx.js             .xlsx の読み書きと CSV の読み込み（cpk-calc と同じファイル）
js/charts.js           SVG のグラフと PNG 保存（cpk-calc と同じファイル）
js/app.js              画面処理
sw.js                  オフライン用のキャッシュ処理（Service Worker）
manifest.webmanifest   アプリとして追加するための設定
en/manifest.webmanifest 英語版をアプリとして追加するための設定。tools/make-en.js が manifest.webmanifest と i18n/en.json から作る（手で直さない）
icons/                 アプリアイコン（tools/make_icons.py で作成）
og.png / og-en.png     SNS 共有用の画像（tools/make_og.py で作成。英語は --en）
docs/explanation.md    「解説」タブの原稿（docs/explanation.en.md は英語版の原稿）
README.en.md           英語の README
docs/screenshots/      README 用のスクリーンショット（tools/screenshots.py で撮影）
tools/build.py         解説を index.html に埋め込み、tools/make-en.js で英語版を作って英語の解説を埋め込む
tools/make-en.js       英語版（en/index.html・en/manifest.webmanifest・js/i18n-en.js）を作る
tools/i18n-scan.js     JS の文字列を集める（訳の漏れのテストで使う）
tools/check-en.js      日本語版と英語版を Playwright で開いて比べる
tools/screenshots.py   docs/screenshots/ を撮り直す
tools/make_og.py       og.png（SNS 共有用の画像）を作る
tests/                 テスト（下記）
.github/workflows/     push 時の自動テスト
docs/development.md    この文書
```

## 更新して公開するとき

- 解説を直すときは `docs/explanation.md`（英語は `docs/explanation.en.md`）を編集し、`python tools/build.py`（Python 3.11 以上で `pip install markdown`、Node が要る）で index.html と en/index.html に埋め込んでください。埋め込み忘れは CI で検出します
- `js/stats.js`・`js/xlsx.js`・`js/charts.js`・`js/table.js` はほかのツールと共通です。直すときは両方に反映してください
- GitHub Pages は main ブランチのルートを公開しています

## 英語版

- 画面の文を変えたら、`i18n/en.json` に訳を足して `python tools/build.py` を実行する（中で `node tools/make-en.js` を呼ぶ）。訳が無い文があると、一覧を出して終了コード 1 で止まる
- `js/` の画面の文は `tx('日本語の文')`（`I18N.t`）で囲む。値は `tx('{0}行 × {1}列を読み取りました', r, c)` のように `{0}` で差し込む（テンプレート文字列に日本語を直接書かない）。`js/logit.js`・`js/table.js`・`js/xlsx.js` は Node でも動くように、`I18N` が無ければ原文に差し込む
- 英語は数値と単位の間を空け（`95 %`）、生成のときに改行しない空白（U+00A0）に置き換える。`pct()` などコードで作る `%` も英語版では U+00A0 をはさむ
- 読み込むデータを解釈する文字列（結果の列名・事象の値・番号の列名の正規表現、Shift_JIS の CSV の読み込み）は訳さない
- `js/stats.js` の日本語の文は工程能力の関数（このツールでは使わない）の中だけなので、訳の漏れの検査（`tools/i18n-scan.js`）の対象にしない
- `node tests/test.js` が、訳の漏れ・使っていない訳・生成したファイルの食い違い・英語版に残った日本語・`{0}` の不一致・計算の注意が英語になることを確かめる
- 画面の動作は `node tools/check-en.js`（Playwright）で確かめる。日本語版と英語版でサンプルデータに同じ設定（推定方法・有意水準・目標・しきい値・2乗項・交互作用・基準の水準・使う変数・予測の条件）を入れて表の数値が一致すること、不正な入力・解説タブ・ボタン・確認の文のあとで英語版に日本語が残らないこと、言語のリンク。また、JS を 400 ms 遅らせて開いたときの画面のずれ（CLS）が日英 × 390・1280 px で 0.02 以下であることと、HTML に書いた最初の表示が JS の入れる中身と同じであること（「実装のメモ」の「最初の表示」）

## テスト

```
node tests/test.js                 # 不一致があれば終了コード 1
python tests/make_reference.py     # 参照値 tests/reference.json を作り直す（numpy・scipy・pandas・statsmodels・scikit-learn）
```

- 参照値は js/logit.js と別の方法で計算しています（README の「計算の検証」）
- テストが計算の誤りを検出できることは、式を一部変えて失敗することで確かめています（Firth 法の修正スコア、罰則の尺度の補正、Hosmer-Lemeshow、AUC の同順位、信頼帯、元の尺度への変換）

## 実装のメモ

- **当てはめ**：切片以外の列を平均 0・標準偏差 1 にしてからニュートン法（歩幅の半減つき）で解き、β = T b、Cov = T C Tᵀ で元の尺度に戻します（Z = X T）
- **Firth 法**：修正スコア U* = Xᵀ(y − π + h(1/2 − π))（h はハット行列の対角）をニュートン法で 0 にします。U* は罰則つき対数尤度 l + ½ log|I| の勾配です。罰則の値は尺度に依存するので、元の尺度の値に直します：log|I_X| = log|I_Z| + 2 Σ log s
- **尤度比検定**：検定する係数を 0 に固定して当てはめ直します。Firth 法では罰則の情報行列を常に全列で計算します（Heinze & Schemper 2002 の罰則つき尤度比検定）
- **分離の判定**（自動のとき）：最尤法が収束しない、情報行列が特異になる、または標準化した係数の絶対値が 12 を超えて予測確率が 0・1 に張り付く
- **Hosmer-Lemeshow**：予測確率の小さい順（同じ値は行の順）に並べ、組 = floor(順位 × g / n)、g = min(10, floor(n/5))、自由度 g − 2
- **逆算**：その変数をデータの範囲の両側に範囲の幅だけ広げた区間を 600 分割し、符号が変わる区間を二分法で解きます。安全側は信頼帯の上限が目標になる値のうち、推定値から確率が下がる向きにある最も近い値
- **区分の水準**：文字コード順。基準の既定は先頭
- **最初の表示**：JS が届く前から最終の高さを取り、開いた直後に画面がずれないようにしています。`index.html` の `#varBody`・`#eventSel`・`#methodSeg`・`#out` には、保存した入力が無いときに JS が入れる中身をそのまま書いてあり、JS は同じ中身で置き換えます。データの表（`#grid`）は空の間 `.grid-wrap:empty` で、30 行のときの高さ（`max-height` と同じ 520px）を取ります。画面の出し方や既定の値を変えたら、保存した入力を消して開いたページのこれらの要素を `index.html` に写し、新しい日本語の文を `i18n/en.json` に足してください（違っていれば `node tools/check-en.js` が知らせます）
- **入力の保存**：ブラウザの localStorage（キー `logit-calc-v1`）に表と設定を保存します

## ツールの使い方

Python 3.11 以上で動かします（`tools/build.py` が使う markdown の最新版（CI が入れるもの）が 3.10 以下では入らないため、ほかのスクリプトもそろえています）。スクリーンショットと og 画像の作り方は、QC Workbench のほかのツールと共通です（qc-workbench-new-tool スキルの `references/images.md`）。

### `tools/screenshots.py`

- README 用のスクリーンショットを撮り直す（`docs/screenshots/` に保存）。例題を読み込んだ結果・確率の地図・変数の設定を PC 幅（1280）で撮る。英語版も `en-*.png` として撮る
- スクリプトが自分で一時的な HTTP サーバーを立てて `index.html` を開く（別のウィンドウで `python -m http.server` を起動しなくてよい）。Service Worker は止めて撮る
- 画面と同じ字体（BIZ UDPゴシック・IBM Plex Mono）で撮るため、Google Fonts への要求を FONT_DIR の字体で返す。字体が読めていなければ中断する

```
pip install playwright pillow && python -m playwright install chromium
npm pack @fontsource/biz-udpgothic @fontsource/ibm-plex-mono  → 展開した fontsource-biz-udpgothic-*/package と fontsource-ibm-plex-mono-*/package を 1 つのフォルダ（FONT_DIR）に置く
python tools/screenshots.py FONT_DIR
```

### `tools/make_og.py`

- SNS 共有用の og 画像（`og.png`、1200×630）を作り直す。ツール名・説明・札を変えたら走らせ直す
- 字体は BIZ UDPゴシック。`BIZUDPGothic-Regular.ttf`・`BIZUDPGothic-Bold.ttf`（Google Fonts の `ofl/bizudpgothic`）を置いたフォルダを引数で渡す。Windows に BIZ UDPゴシックが入っていれば引数は要らない
- 文言と右の図はファイルの上の「ツールごとに変えるところ」で変える。下の共通部分は QC Workbench のほかのツールと同じなので、このリポジトリだけで直さない（直すときは references/images.md を先に直す）

```
pip install pillow
python tools/make_og.py [TTF のフォルダ]
python tools/make_og.py --en [TTF のフォルダ]   # og-en.png
```

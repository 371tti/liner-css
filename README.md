# Liner CSS

[デザイン規則](DESIGN_RULES.md) と [余白の実例](layout.html#spacing) に、情報のまとめ方とクラスの選び方を載せています。Codex ではこのリポジトリの [`$liner-css`](.agents/skills/liner-css/SKILL.md) を使えます。

## スキル単体で使う

[スキル単体の ZIP](liner-css-skill.zip) を対象プロジェクトの `.agents/skills/` に展開します。`.agents/skills/liner-css/SKILL.md` があれば、例えば「`$liner-css` でスマートフォンでも使える貸出一覧を作って」と依頼できます。配信用 CSS、フォント、Tabler アイコン、日付と色のピッカー、ライセンスは `assets/liner-css/` に同封しています。

既存のクラスで足りない部分は、利用先でページ専用の CSS に分けます。例えば `css/loans.css` は貸出一覧だけで共通 CSS の後に読み込みます。スキルの同封物と Liner CSS 本体はそのまま使います。

本体の保守時は、配布ファイルやスキルの更新後にリポジトリのルートで `python3 scripts/package_skill.py` を実行します。同封物と ZIP が同時に更新されます。

## レイアウト

`style.css` の後に `layout.css` を読み込みます。[クラス一覧](layout.html)では、[画面幅別の指定](layout.html#responsive)と [CSS 変数](layout.html#variables)も確認できます。

Grid と Flex の基本クラスは外側に余白を追加しません。入れ子にした場合も、各親の `gap` で間隔を調整できます。次の例は 1 列の最小幅を 12rem にして、親の幅に合わせて折り返します。最後の行の項目を横幅いっぱいに広げたい場合は `grid-auto` を `layout-switcher` に替えます。

```html
<div class="grid-auto" style="--layout-min: 12rem">
    <div class="layout-stack gap-half"><strong>下書き</strong><span>3 件</span></div>
    <div class="layout-stack gap-half"><strong>公開中</strong><span>12 件</span></div>
    <div class="layout-stack gap-half"><strong>予約済み</strong><span>2 件</span></div>
</div>
```

## 標準のフォーム要素

[HTML 要素のフォーム](component.html#form)は `style.css` だけで入力欄、ボタン、選択欄、スライダー、進捗バーを整えます。`label` の直下に `span` と入力欄を並べると、ラベルが枠の上に移動します。空欄のときにラベルを欄内に表示するには `placeholder` を指定します。入力例が不要な場合は `placeholder=" "` とします。

### カラーピッカー

[標準の色入力](component.html#color)に `style.css` と `color-picker.js` を読み込むと、[UI コンポーネント集のカラーピッカー](ui.html#colors)を使えます。JavaScript を読み込まない場合と、`alpha` または `colorspace="display-p3"` を指定した場合は、ブラウザーの色選択画面を使います。

```html
<link rel="stylesheet" href="style.css">
<script src="color-picker.js" defer></script>
<label>アクセント色 <input type="color" name="color" value="#8c99bc"></label>
```

上の色面は横方向が彩度、縦方向が明度です。下の選択欄で形式を切り替えると、3 本のスライダーとその下の入力欄が連動します。各バーは、ほかの 2 成分を固定してノブを動かしたときの色を示します。HEX では RGB のスライダーで調整するか、1 つの欄に色コードをまとめて入力できます。

右上の見本は左が元の色、右が選択中の色です。OK で変更を確定すると `input` と `change` が発火します。キャンセルまたは Esc で変更を破棄できます。

OK で確定すると、選択した形式と補正前の各成分をブラウザの `localStorage` に最大 8 件保存します。入力欄の下にある履歴を選ぶと、元の形式と数値で編集を再開できます。形式と数値がすべて一致する履歴は先頭に移動し、見本が同じ色でも形式や数値が異なる履歴は別々に残ります。

数値欄では HEX、RGB、HSL、HSV、OKLCH、OKLab、YCbCr を切り替えて編集・コピーできます。`#8C99BC` や `oklch(68.5% 0.054 269)` などのコードを欄に貼り付けても形式が切り替わります。変換結果だけが必要なときはコピーしてからキャンセルできます。

- OKLCH と OKLab の L は 0〜1 です。sRGB 色域外では警告を表示し、プレビューと標準の `input[type=color]` に渡す値だけを 8 ビット sRGB の `#rrggbb` に補正します。同じ入力欄を開き直したときも、ページを再読み込みするまでは確定時の形式と数値を復元します。
- YCbCr は [JPEG / JFIF](https://www.w3.org/Graphics/JPEG/jfif3.pdf) のフルレンジ（0〜255）です。`hsv(...)` と `ycbcr(...)` はこのピッカーで値を受け渡すための表記です。

### 日付と時刻のピッカー

[標準の入力欄](component.html#date)にピッカーを付けるには、基本 CSS に加えて `date-picker.js` をページで一度読み込みます。後から追加した入力欄にも適用されます。[UI コンポーネント集](ui.html#dates)で初期値、最小値、最大値を編集できます。

```html
<link rel="stylesheet" href="style.css">
<script src="date-picker.js" defer></script>

<label>
    <span>予定日</span>
    <input type="date" name="date">
</label>
```

| type | 選び方 | 値の例 |
| --- | --- | --- |
| `date` | 月間カレンダーから日付を選択 | `2026-12-19` |
| `time` | 24 時間の時計盤で時、分の順に選択 | `17:30` |
| `datetime-local` | 日付を選んで「時刻へ」で時計盤に移動 | `2026-12-19T17:30` |
| `month` | 年を切り替えて 12 か月から選択 | `2026-12` |
| `week` | 月曜から日曜までの 1 行を選択（ISO 週） | `2026-W51` |

カレンダー上部の年を押すと、年の一覧をスクロールできます。`min`・`max` の指定がなければ 0001〜9999 年が対象です。矢印キーで移動し、Home・End で先頭・末尾に移動できます。「年を入力」を押すと、選択中の値の年 4 桁だけを打ち替えられます。月は上部の月を押して一覧から選べます。

「数字入力」では `20281209` を `2028-12-09`、`0930` を `09:30` と表示します。任意の項目は数字入力欄を空にして確定するとクリアできます。

時計盤はタップ、ドラッグ、矢印キーで操作できます。時刻の数字を押すと修正する単位を選べます。OK で確定し、Esc で変更を破棄します。

入力欄の `min`、`max`、`step` を使い、値が変わったときに `input` と `change` イベントを発行します。スクリプトを読み込まない場合はブラウザー標準の入力欄を使います。

#### 期間と時間帯

HTML 標準の `<input type="range">` は数値を 1 つ選ぶスライダーです。日付や時刻の開始と終了をまとめて選ぶ入力型はありません。

[入力範囲の指定](component.html#ranges)には HTML 標準の `min`、`max`、`step` を使います。時刻の `step` は秒単位で、`900` は 15 分刻みです。

[期間と時間帯の例](ui.html#ranges)では、開始と終了に同じ型の入力欄を 2 つ使います。`fieldset` に Liner CSS 独自の `data-range` を付けると、`date-picker.js` がそれぞれの `min`・`max` を連動させます。

```html
<fieldset data-range>
    <legend>時間帯</legend>
    <label><span>開始</span><input type="time" name="start" min="09:00" max="18:00" step="900"></label>
    <label><span>終了</span><input type="time" name="end" min="09:00" max="18:00" step="900"></label>
</fieldset>
```

## UI コンポーネント

[UIコンポーネント集](ui.html)では、見本を選び、「表示と内容」でラベルや表示項目、初期値などを編集できます。変更は見本とコピー用 HTML に反映され、ページを再読み込みすると初期値に戻ります。

塗りつぶし入力欄やボタンのバリエーションには、基本 CSS の後に `ui.css` を読み込みます。

```html
<label class="ui-field">
    <span>表示名</span>
    <input type="text" placeholder="山田 花子">
</label>
<label class="ui-field ui-field--filled">
    <span>メールアドレス</span>
    <input type="email" placeholder="name@example.com">
</label>
<button class="ui-button-primary" type="button">保存</button>
```

### アコーディオン

[単独の開閉欄](component.html#interactive)は `style.css` と標準の `details`、`summary` だけで使えます。[複数の項目](ui.html#accordion)をまとめるときは `ui.css` を読み込み、`ui-accordion` で囲みます。

同じグループの `details` に共通の `name` を付けると、一度に 1 項目だけ開きます。別のグループには別の名前を使います。複数を同時に開けるようにするには `name` を省略します。

```html
<div class="ui-accordion">
    <details name="sharing" open>
        <summary>閲覧できる人</summary>
        <p>招待したメンバーだけが閲覧できます。</p>
    </details>
    <details name="sharing">
        <summary>共有の停止</summary>
        <p>共有設定からメンバーのアクセス権を削除します。</p>
    </details>
</div>
```

### アイコン

`<input type="search" aria-label="検索">` には基本 CSS が虫眼鏡を表示します。ナビゲーションやアイコンボタンでは `data-icon` で種類を選べます。アイコンは [Tabler Icons](https://github.com/tabler/tabler-icons/tree/main/icons/outline) の SVG を `static/icons/` から読み込みます。

```html
<button class="ui-icon-button" type="button" data-icon="settings" aria-label="設定"></button>
```

### スライダー

[標準要素の例](component.html#sliders)では、`step="any"` で連続値、`step="10"` で 10 刻みの値を選べます。離散スライダーには `min`、`max`、`step` に合わせて点を表示します。`list` と `datalist` は候補を示し、候補以外の値も選べます。目盛りのラベルは入力欄の直後の `datalist` に `<option value="25" label="25%">` のように指定します。ラベルの配置範囲は既定で 0〜100 です。他の範囲では `datalist` の `--ui-min` と `--ui-max` を入力欄に合わせます。

[UI コンポーネント集](ui.html#sliders)には、中央から塗る `ui-range--centered` と、2 つのノブの間を塗る `ui-range--interval` もあります。バーを細くするには `ui-range--thin`、太くするには `ui-range--thick` を追加します。

```html
<div class="ui-range ui-range--interval" role="group" aria-labelledby="extent">
    <span id="extent">区間</span>
    <input type="range" id="a" name="a" aria-label="位置 A" min="0" max="100" step="10" value="20">
    <input type="range" id="b" name="b" aria-label="位置 B" min="0" max="100" step="10" value="80">
    <output for="a b"></output>
</div>
```

ノブは独立して動き、交差できます。フォームでは A・B の値がそのまま送信されるため、上下限が必要な場合は受け取り側で並べます。空の `output` を置くと、CSS がノブの位置を百分率で小さい順に表示します。数値表示が不要なら `output` を省けます。CSS のスクロール駆動アニメーションに未対応のブラウザーでは、2 本の入力欄を個別に操作できます。

### バッジと件数

件数とバッジには `ui-state--accent` でアクセントカラーを指定できます。状態に合わせて `ui-state--success`、`ui-state--warning`、`ui-state--danger`、`ui-state--info`、`ui-state--purple` も使えます。

```html
<span class="ui-count ui-state--accent">12</span>
<span class="ui-badge ui-state--success">完了</span>
```

### パネル内の区切り線

[区切り線の見本](ui.html#divider)では、`hr` に `ui-divider` を付けて線の両端に余白を残しています。`ui-panel` の直下ではパネルの内側にそろい、左右に余白のないボックスでは `--frame-padding` だけ内側に入ります。左右の余白は `--ui-divider-inset` で調整できます。

```html
<div class="ui-panel">
    <strong>使用容量　3.2 GB / 10 GB</strong>
    <hr class="ui-divider" aria-hidden="true">
    <p>写真 2.4 GB、書類 0.8 GB</p>
</div>
```

### 通知とナビゲーション

[通知](ui.html#feedback)はカードと同じ背景色を使い、外枠は付けません。`ui-alert` は左側の縦バー、`ui-toast` はドットに状態色が付きます。どちらも装飾用の HTML は不要です。

[ナビゲーション](ui.html#navigation)の `ui-tabs` と `ui-nav-bar` は、現在のリンクに `aria-current="page"` を付けます。見本では項目を押すと選択状態とコピー用 HTML が変わります。コピーした HTML のリンクは通常どおり移動します。

## 斜線パッチ

`style.css`、`ui.css` の順に読み込み、背景を付けたい要素に `.ui-hatch` を指定します。背景を流すには `.ui-hatch--animated`、交差線には `.ui-hatch--cross` を追加します。

```html
<div class="ui-fill ui-hatch ui-hatch--animated"></div>
```

標準は 45°、線幅と間隔は各 10px、1 周期は 2 秒です。`--ui-hatch-duration: 4s` で周期を変更し、`--ui-hatch-direction: reverse` で逆方向に流せます。[斜線パッチ生成ツール](tool.html#patches)で調整した HTML をコピーできます。

## 背景エフェクト

`style.css` と `ui.css` を読み込み、背景を付けたい要素にクラスを指定します。[背景エフェクト](palette.html#effects)でドットの波、グラデーション、動く斜線パッチを確認できます。いずれも JavaScript なしで動き、端末で動きを減らす設定を有効にすると停止します。

```html
<div class="ui-dot-wave">…</div>
<div class="ui-gradient-sweep">…</div>
<div class="ui-hatch ui-hatch--animated">…</div>
```

## CSS の編集と最適化

- 編集用のCSSは `css/edit/` にあります。通常の変更はここで行います。
- `css/optimized/` には Lightning CSS で最小化したファイルを置きます。HTML はこちらを読み込みます。

初回のみ、Cargo から Lightning CSS CLI をインストールします。`cli` feature を有効にすると `lightningcss` コマンドが使えます。

```sh
cargo install lightningcss --version 1.0.0-alpha.72 --features cli --locked
```

編集後はプロジェクトのルートで次のコマンドを実行し、最適化済みファイルを更新します。

```sh
lightningcss --minify css/edit/style.css --output-file css/optimized/style.css
lightningcss --minify css/edit/layout.css --output-file css/optimized/layout.css
lightningcss --minify css/edit/ui.css --output-file css/optimized/ui.css
```

ルートの `style.css` は、同じ階層の `static/` を参照する単体配布用です。基本スタイルを更新したら、最適化後に次のコマンドで同期します。

```powershell
(Get-Content -Raw css/optimized/style.css).Replace('../../static/', 'static/') | Set-Content -Encoding utf8 -NoNewline style.css
```

### GitHub Pages

GitHub Pages のプロジェクトサイトはリポジトリ名のパス配下で配信されるため、アセット参照にはドメイン直下の `/static/...` を使わず、各ファイルからの相対パスを使います。CSS内の `../../static/...` とHTML内の相対パスを保つことで、プロジェクト名が変わってもアイコンやフォントを読み込めます。

### 最適化オプション

- `--minify` はCSSを圧縮し、値の短縮や隣接ルールの統合などを行います。
- `--targets "<Browserslist query>"` を付けると、指定した対応ブラウザーに合わせて構文変換やベンダープレフィックスを調整できます。
- `--bundle` は CSS の `@import` をまとめるオプションです。このプロジェクトでは必要な CSS を個別に読み込むため使いません。

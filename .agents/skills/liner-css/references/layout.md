# 配置と余白

組み合わせの効き方は同封の [layout.css](../assets/liner-css/css/optimized/layout.css) で確認する。以下は HTML の class 属性に指定する名前。

## どの形から始めるか

| 用途 | 親に指定するクラス | 選ぶ理由と注意 |
| --- | --- | --- |
| 文章を読む | 通常の `main` に `article` | 本文幅と行間は style に任せる。記事の段落間隔はクラスなしの `article` 直下の連続する `p` に効く |
| 節ごとに情報を並べる | `layout-section` | 直下の上下マージンを消し、節内の間隔と次の節までの余白を分ける。見出し自体の padding は残る |
| 上から順に積む | `layout-stack` | 1 列の Grid。補足やラベルまでの距離は `gap-half`、一覧の連続する行は `gap-0` |
| 操作を横に並べる | `layout-cluster` | 中央揃えで折り返す。右寄せは `x-end`、左右に分けるなら `x-between`。一緒に動かす操作は子のグループにする |
| 入力欄と固定幅のボタン | `flex-row flex-wrap` | 入力欄側に `flex-1`、ボタンに `flex-none`。狭いとき上下にするなら親に `mobile-flex-column`、各子の幅も確認 |
| 同じ種類の項目が増減する | `grid-auto` | 列の左端を各行で維持。最後の行だけを余白いっぱいに広げたい場合は `layout-switcher` |
| 主な内容と短い補足 | `layout-split` | 幅 2 対 1、モバイルは 1 列。補足を先に読ませたい場合は DOM の順から考え直す |
| 設定名と入力欄 | `layout-form-row` | 幅比 1 対 2、48em 以下で縦並び。上罫線と上下 padding を含むので、親で行間を足し過ぎない |
| 本文にサイドバーを添える | `layout-sidebar-left` / `layout-sidebar-right` | 直下に `area-sidebar` と `area-main`。モバイルでは左型は補足が先、右型は本文が先 |
| 両側に補足を置く | `layout-sidebar-both` | `area-left`、`area-main`、`area-right`。タブレットは本文下に補足 2 列、モバイルは本文・左・右。Tab 順は DOM に従う |

通常の `main` はすでに幅と左右余白を持つ。広い比較画面は `<main class="max-w-wide">` を使う。`layout-container` と `layout-container-wide` は上下にも余白を付ける。幅制限を入れ子にすると本文の左右余白が重なる。

## サイトの例

記事は style 一つで成立する。タイトル、日付、本文を直接置く。次の節への距離は標準の見出しに任せる。

```html
<main>
  <article>
    <hgroup>
      <h1>貸出期間の変更</h1>
      <p><time datetime="2026-04-01">2026年4月1日</time></p>
    </hgroup>
    <p>4月から、一般書を3週間借りられます。</p>
    <h2>すでに借りている本</h2>
    <p>貸出時にお渡しした用紙の返却日をご確認ください。</p>
  </article>
</main>
```

行き先が三つに決まっている例。見出しと説明を一つのリンクに含め、広い順に 3 → 2 → 1 列で並べる。

```html
<main class="max-w-wide">
  <h1>リファレンス</h1>
  <nav class="grid-3 py-2" aria-label="分野別">
    <a class="ui-link-card" href="component.html"><strong>HTML 要素</strong><span>本文、表、フォーム</span></a>
    <a class="ui-link-card" href="layout.html"><strong>配置</strong><span>列と余白の組み方</span></a>
    <a class="ui-link-card" href="ui.html"><strong>UI 部品</strong><span>入力と状態表示</span></a>
  </nav>
</main>
```

## 列を明示する場合

| 指定 | デスクトップ | タブレット 36.01〜48em | モバイル 36em 以下 |
| --- | --- | --- | --- |
| `grid-2` | 2 | 2 | 1 |
| `grid-3` / `grid-4` | 3 / 4 | 2 | 1 |
| `grid-12` | 12 | 8 | 4 |
| `--layout-space` | 基準の 100% | 75% | 50% |

- `tablet-*` と `mobile-*` はそれぞれの幅だけに効く。例として `grid-4 tablet-grid-1` は 4 → 1 → 1 列。`grid-2 mobile-grid-2` は全幅で 2 列。すべてのクラスに接頭辞があるわけではない。
- `grid-12` 直下の `col-span-*` を持つ要素は狭い二段階で既定が全幅になる。下の例は 8+4 → 5+3 → 縦積み。モバイルでも分けるなら `mobile-col-span-2` などを各子に付ける。`row-span-*` はモバイルで自動に戻る。
- 端末幅だけで決まるクラスは狭いサイドバー内でも同じ列数になる。親の幅で切り替えたいときは `grid-auto` か `layout-switcher` を選ぶ。基準幅 `--layout-min` は既定で 16em。変える場合はページ専用 CSS で親に指定する。左右余白が増える境目で親が一時的に狭くなるので、前後の列数を確認する。

```html
<div class="grid-12 y-start">
  <section class="col-span-8 tablet-col-span-5">
    <h2 class="ui-heading-title">使用容量</h2>
    <progress aria-label="使用容量" max="10" value="3.2">32%</progress>
  </section>
  <aside class="col-span-4 tablet-col-span-3">残り 6.8 GB</aside>
</div>
```

## 一つの間隔を一か所で決める

- 隣同士の距離は親の gap、面の内側は padding、独立したまとまりの外側は margin。内側を `layout-stack gap-half`、外側を `layout-stack gap-2` にすると説明と次の項目を区別できる。
- `gap-0`、`gap-half`、`gap-1`、`gap-2` は `--layout-gap` を変更する。これを参照する Grid / Flex と同じ要素に指定する。`ui-heading-row` など独自の gap を持つ部品には効かない。
- 通常の gap と `p-1`、`px-1`、`py-2`、`m-1` 等は画面幅に追従。明示した `gap-*` は `--frame-padding` 基準の倍率を保つ。例として `gap-2 mobile-gap-1` はモバイルだけ半分になる。
- 広過ぎる箇所は DevTools で親の gap、子の margin、見出しの padding、枠の padding を順に測る。Grid と Flex の基本クラスは自分の外に余白を足さない。個別に残る既定 margin を消す必要がある要素だけ `m-0` を使う。

## 作業画面とスクロール

- 通常の文書はページでスクロールする。長い一覧と参照欄を同時に見る場合は `layout-catalog` を使える。直下の一覧と表示中の `aside` で 2 列になり、右側は sticky と内部スクロールが効く。狭い幅での縦積みや sticky 解除はページ専用 CSS で指定する。自動では切り替わらない。
- 作業領域だけをスクロールするアプリでは、外側を `flex-column h-screen`、伸縮する作業領域を `flex-1 min-h-0 min-w-0` にし、スクロールさせるその領域に `overflow: auto` を指定する。モバイルの主要な移動先は下部に置き、セーフエリア分を確保。本文や最終操作が隠れないか実機相当の高さで確認する。
- 長い識別子で崩れたら、幅を押し広げている子を見つけて `min-w-0` と折り返しを確認する。幅が必要な表は直近のラッパーに `overflow-x: auto` を指定し、見出し・列名・単位を保つ。ページ全体の overflow を隠すと、画面外の操作に届かなくなる。

### 操作できる行とできない行が混在する例

貸出一覧なら返却期限の近い順に並べる。書名と期限は各行で同じ位置に置き、延長できる本だけに手続きへのリンクを付ける。できない場合は同じ位置に理由を出す。ページ遷移には `a`、その場で延長を実行するなら送信ボタンを使う。下の URL はアプリの経路に合わせる。

共通 CSS の後に `<link rel="stylesheet" href="css/loans.css">` を置く。作業領域のスクロールと下部の安全領域は、このページの `css/loans.css` で指定する。

```css
.loans-scroll { overflow: auto; }
.loans-nav { padding-bottom: max(.25rem, env(safe-area-inset-bottom)); }
```

```html
<div class="flex-column h-screen gap-0">
  <div class="loans-scroll flex-1 min-h-0">
    <main>
      <h1>貸出一覧</h1>
      <div class="layout-stack gap-2 py-2">
        <section class="layout-split y-center">
          <div>
            <h2 class="ui-heading-title">銀河鉄道の夜</h2>
            <p>返却期限　<strong><time datetime="2026-12-20">2026年12月20日</time></strong></p>
          </div>
          <a class="ui-button-secondary" href="renew/1" aria-label="銀河鉄道の夜の延長手続きへ">延長手続きへ</a>
        </section>
        <section class="layout-split y-center">
          <div>
            <h2 class="ui-heading-title">庭の四季</h2>
            <p>返却期限　<strong><time datetime="2026-12-25">2026年12月25日</time></strong></p>
          </div>
          <p>延長不可（予約あり）</p>
        </section>
      </div>
    </main>
  </div>
  <nav class="loans-nav ui-nav-bar flex-none" aria-label="図書館">
    <a href="loans" data-icon="layout-dashboard" aria-current="page"><span>貸出一覧</span></a>
    <a href="settings" data-icon="settings"><span>設定</span></a>
  </nav>
</div>
```

2 列に戻る直後は右列が最も狭い。標準の文字サイズなら 576/577px、768/769px の両側で、短い理由やボタンの末尾だけが次の行に残らないかを見る。理由が長くなる場合は `layout-split tablet-grid-1` としてタブレットまで縦積みにできる。

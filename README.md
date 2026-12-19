# Liner CSS

[デザイン規則](DESIGN_RULES.md) と [余白の実例](layout.html#spacing) に、情報のまとめ方とクラスの選び方を載せています。Codex ではこのリポジトリの [`$liner-css`](.agents/skills/liner-css/SKILL.md) を使えます。

## UI コンポーネント

[UIコンポーネント集](ui.html)では、見本を選び、「表示と内容」でラベルや表示項目、初期値などを編集できます。変更は見本とコピー用 HTML に反映され、ページを再読み込みすると初期値に戻ります。「角丸なし」をオンにすると、コピーする HTML にも `ui-square` が付きます。ボタンなど単体にも、フォームなどの親要素にも指定できます。

枠線付きと塗りつぶしの入力欄は、`span` で囲んだラベルがフォーカス時に上がります。入力例が不要なときは `placeholder=" "` と半角スペースを入れると、空欄に戻したときもラベルが欄内に戻ります。

```html
<label class="ui-field">
    <span>表示名</span>
    <input type="text" placeholder="山田 花子">
</label>
<label class="ui-field ui-field--filled">
    <span>メールアドレス</span>
    <input type="email" placeholder="name@example.com">
</label>
<button class="ui-button-primary ui-square" type="button">保存</button>
```

スライダーのバーは `ui-range` が標準の太さです。細くするには `ui-range--thin`、太くするには `ui-range--thick` を追加します。ノブの大きさと操作範囲は共通です。

件数とバッジには `ui-state--accent` でアクセントカラーを指定できます。状態に合わせて `ui-state--success`、`ui-state--warning`、`ui-state--danger`、`ui-state--info`、`ui-state--purple` も使えます。

```html
<span class="ui-count ui-state--accent">12</span>
<span class="ui-badge ui-state--success">完了</span>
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
- `css/edit/old.css` は旧スタイルの参照用です。最適化コマンドの対象には含めません。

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

## アイデア

- ロード時にボーダー色を `--color-accent-2` に一瞬だけする。

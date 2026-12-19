# 部品と操作

パスは [スキル本体](../SKILL.md) の配置例に合わせている。ページの配信先、初期値、フォームの name と送信方法は実際の仕様に合わせる。

## 入力と確定をまとめる

例は本棚の絞り込み。GET のクエリを受け取る画面で、送信後も条件を復元する。外の枠を一つにし、入力欄と実行ボタンを同じ面に置く。

```html
<form method="get" class="ui-panel layout-stack" aria-labelledby="filter">
  <h2 id="filter" class="ui-panel-title">本を絞り込む</h2>
  <div class="grid-2">
    <label class="ui-field">
      <span>書名</span>
      <input type="text" name="title" placeholder=" ">
    </label>
    <label class="ui-field">
      <span>読書状況</span>
      <select name="state">
        <option value="">すべて</option>
        <option value="reading">読んでいる</option>
        <option value="finished">読み終えた</option>
      </select>
    </label>
  </div>
  <label class="ui-switch">
    <input class="ui-switch-input" type="checkbox" role="switch" name="owned" value="yes">
    <span class="ui-switch-track" aria-hidden="true"></span>
    <span>所蔵している本に限る</span>
  </label>
  <hr class="ui-divider" aria-hidden="true">
  <div class="layout-cluster x-end">
    <button class="ui-button-primary" type="submit">絞り込む</button>
  </div>
</form>
```

- 枠付き入力は style の `label` 直下に `span` と入力要素を置く。テキスト欄は例を placeholder に、例が不要なら `placeholder=" "`。ラベルが移動し、値を入れた後も名前が残る。塗りつぶしはテキスト入力・textarea の label に `ui-field ui-field--filled`。下線を足さない。select では塗りと内側の余白が適用されずラベルが値に重なるため、枠付きのまま使う。
- 説明は入力の後の `small` に置き、ID を `aria-describedby` で結ぶ。エラーには修正方法を示す。独自検証では `aria-invalid` も更新する。値とフォーカスを保ち、メッセージを差し替える分の高さを初めから取る。
- 丸い検索バーは `<input type="search" name="q" aria-label="書名を検索" placeholder="書名を検索">` 単体で使う。虫眼鏡は自動。浮動ラベルの枠を重ねない。スイッチのトラックは checkbox の直後に置く。標準のチェックボックスとラジオも label で包む。無効は `disabled`、値を選択・送信できる読み取り専用欄は対応する型の `readonly` を使う。
- 主要操作は `ui-button-primary`、補助は `ui-button-secondary`、控えめな操作は `ui-button-quiet`、削除は `ui-button-danger`。送信しないものは `type="button"` を明示する。アイコンだけなら `<button type="button" class="ui-icon-button" data-icon="settings" aria-label="設定"></button>` とし、開く処理を結ぶ。
- `data-icon` は [ui.css](../assets/liner-css/css/optimized/ui.css) に定義されたキーを使う。追加するときは [Tabler Icons](https://github.com/tabler/tabler-icons/tree/main/icons/outline) の SVG をサイト側の `static/icons/` に保存し、専用 CSS で `.loans-download[data-icon="download"] { --ui-icon: url("../static/icons/download.svg"); }` のように割り当てる。独自パス、文字の矢印、外部 CDN は使わない。

## 値の選択と進捗

- 日付・日時・時刻・月・週・色は標準の `input` で始める。範囲指定は `min`、`max`、`step`。時刻の `step="900"` は 15 分。拡張が必要なページだけ `<script src="liner-css/date-picker.js" defer></script>` や `<script src="liner-css/color-picker.js" defer></script>` を一度読み込む。どちらも style で動く。
- カレンダー上のホイールは上で前月、下で翌月を表示する。月一覧では年単位で移動し、年一覧では通常の縦スクロールになる。表示の移動だけでは日付を変更しない。
- 時刻・日時の時計盤はドラッグ、矢印キー、ホイールで調整する。時・分・秒の各数字でも上下キーやホイールを使える。上で進み、下で戻る。選択できない値は飛ばす。
- 期間は同じ型の開始・終了の 2 欄を `<fieldset data-range>` に入れる。[date-picker.js](../assets/liner-css/date-picker.js) が初期化時に範囲を連動させる。後から生成する組は挿入時に一度 `bindDateRange(fieldset)` を呼ぶ。日付の範囲と数値スライダーは別の入力。
- 色は [カラーピッカー](../assets/liner-css/color-picker.js) で形式別のスライダーと数値を使える。`input[type=color]` から得る値は通常 sRGB。色域外の元の形式と値はブラウザの履歴に残る。送信する値と混同しない。
- 数値を調整するなら `input[type=range]`。連続は `step="any"`、離散は刻みを数値指定。入力の直後の `datalist` を `list` で関連付けると候補を出せる。細い・太いバーは親の `ui-range` に `ui-range--thin` / `ui-range--thick`。中央起点は `ui-range--centered`。区間の 2 ノブは 同じ最小値・最大値・刻みの入力を `ui-range ui-range--interval` の直下に置き、それぞれに名前を付ける。ノブは交差できるため、必要な上下限の順は受信側で扱う。
- 処理の進み具合は `progress`、既知の範囲の測定値は `meter`。進捗不明なら progress の value を省く。アニメーションだけで処理の成否を伝えない。

## ナビゲーションと開閉

- 移動先が一つのカードは `a.ui-link-card`、一覧は `a.ui-index-link`。中身は `strong` と説明用の `span`。右上の矢印は CSS が出す。カード内に別のリンクやボタンを入れない。
- 同列のページは `nav.ui-tabs` の直下に `a.ui-tab`。主要な移動先は `nav.ui-nav-bar` に `<a href="ui.html" data-icon="layout-dashboard" aria-current="page"><span>部品</span></a>` の形で並べる。現在地は一つ。実際に遷移するリンクを使い、表示だけ切り替えるタブの挙動と混同しない。
- 単独の補足は `details > summary`。複数なら `div.ui-accordion` で囲む。一度に一つだけ開く必要があるグループ内だけ `details` に共通の `name` を付ける。比較したい内容なら同時に開けるようにする。外枠を重ねない。

## 状態とフィードバック

| 状況 | 例と実装上の注意 |
| --- | --- |
| 件数・状態 | `<span class="ui-count ui-state--accent">3</span>`、`<span class="ui-badge ui-state--success">完了</span>`。件数は対象名のそばに置く。色と文字で伝える |
| その場で対処が必要 | `<div class="ui-alert ui-state--warning" role="alert"><div><strong>保存できません</strong><p>空き容量を確認してください。</p></div></div>`。左の縦バーは自動。緊急の通知に alert を使う |
| 操作の完了 | `<div class="ui-toast ui-state--success" role="status"><span>保存しました</span></div>`。ドットは自動。成功時に表示し、フォーカスを奪わない。表示や消去のタイミングはアプリが決める |
| 同じデータの内訳 | `ui-panel layout-stack` の直下で `<hr class="ui-divider" aria-hidden="true">`。内側の余白と gap を使い、線に同じ余白を重ねない |

## 動きと背景

両端が丸いボタンは押している間だけ角の半径が `.875rem` になる。押下は共通時間の30%、復帰は通常の時間。標準のボタンやボタン風リンクには CSS が適用されるので、JS で押下状態を足さない。

`style.css` の `html` に指定した `-webkit-tap-highlight-color: transparent` で、ページ全体のブラウザー標準のタップ色だけを消す。既存の `:hover`、`:active`、`:focus-visible` は維持する。

長押しで URL をコピーできるように、ページ移動には `href` のある `a` を使う。ボタン風リンクやトースト内のリンクでも、標準の長押しメニューを残す。

- ページやポップアップの出現・消滅は基本 CSS の `--transition-duration` と `--transition-function` を共有。出現は scale 0.95 → 1 と opacity 0 → 1、消滅は逆。背面は透明度だけを変える。基本 CSS が処理する動きに二重のアニメーションを足さない。ドラッグ中のつまみと針は直接追従させる。
- 準備中の背景 は `ui-dot-wave`、`ui-gradient-sweep`、`ui-hatch ui-hatch--animated` のいずれか。水平なドット波、左から右へのグラデーション、移動する斜線。斜線は標準で 45°、線と間隔が各 10px。調整する場合はページ専用 CSS で `--ui-hatch-angle`、`--ui-hatch-width`、`--ui-hatch-gap` を対象に指定する。
- 背景は CSS だけで動かし、`prefers-reduced-motion: reduce` では停止。スクロールバーは透過トラック、上下矢印なしの共通設定を保つ。カーソルは操作可・無効・読み取り専用・ドラッグ中を実際の機能に合わせる。

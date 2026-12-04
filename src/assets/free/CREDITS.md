# フリー素材の写真（出典とライセンス）

このフォルダの写真は、ページの雰囲気づくりのために使っているフリー素材です。

- **事業所の実際の写真ではありません。** 人は写っていません（人物の素材写真やAIで作った画像は使わない、というサイトの決まりのためです）。
- 事業所の写真（`src/data/site.ts` の `mainPhoto`）を入れると、そちらが優先して表示されます。
- どの写真をどこに使うかは `src/lib/decor.ts` で決めています。

## 入手先とライセンス

- 入手先：Lorem Picsum（https://picsum.photos/ ）。元の写真は、写真共有サイト Unsplash に掲載されているものです。
- ライセンス：Unsplash License（https://unsplash.com/license ）
  - 商用・非商用を問わず、無料で使えます。クレジット（撮影者名）の表記は不要です。
  - 写真をそのまま販売すること、写真を集めて同じようなサービスを作ることはできません。
  - 念のため、撮影者と元の写真を下の表に記録しています。
- 取得日：2026年12月4日

| ファイル | 使っている場所 | 撮影者 | 元の写真 | Lorem Picsum の番号 |
| --- | --- | --- | --- | --- |
| top-sea.jpg | トップページの一番上（海と小さな島） | Ivan Slade | https://unsplash.com/photos/RdyMe8KQAV0 | 941 |
| seikotsuin-leaf.jpg | そめかわ整骨院（葉としずく） | Shyamanta Baruah | https://unsplash.com/photos/kxqvE41_07k | 159 |
| shukugawa-tea.jpg | デイサービス ハピネス夙川（ティーカップ） | Carli Jean | https://unsplash.com/photos/15YDf39RIVc | 365 |
| honobono-field.jpg | デイサービスほのぼの（たんぽぽの野原） | Jason Long | https://unsplash.com/photos/FOeDIUwYiSw | 492 |
| counseling-lily.jpg | そめかわメンタルカウンセリング（睡蓮） | Schicka | https://unsplash.com/photos/6T7kfc3VitU | 306 |
| page-clouds.jpg | 会社概要・お問い合わせなどのページの上部（雲海） | Dominik Schröder | https://unsplash.com/photos/FIKD9t5_5zQ | 733 |
| contact-mountains.jpg | 「お問い合わせ」の帯（青い山なみ） | Luca Zanon | https://unsplash.com/photos/X0OoHrPvgXE | 830 |
| recruit-path.jpg | 採用情報のページの上部（緑の小道） | Paul Jarvis | https://unsplash.com/photos/Ven2CV8IJ5A | 17 |

## 写真を差し替える・やめるとき

- 差し替える：同じファイル名で上書きするか、新しい写真をこのフォルダに入れて `src/lib/decor.ts` のファイル名を書きかえます。
- やめる：`src/lib/decor.ts` で、その写真の行を `null` にします（事業所の写真がない場所には、グレーの枠が表示されます）。
- フリー素材を新しく足すときは、ライセンス（商用利用できるか、クレジット表記が必要か）を確かめ、この表に記録してください。

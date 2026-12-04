このフォルダに、サイトに載せる写真を入れます。

1. 撮影した写真を、このフォルダに入れます。
   ファイル名は、半角の英数字とハイフンにすると安心です（例：seikotsuin-exterior.jpg）。

2. src/data/site.ts の、その写真の src にファイル名を、alt に写真の内容の説明を書きます。
   例：
   mainPhoto: { label: '外観写真', note: NOTE_EXTERIOR, src: 'seikotsuin-exterior.jpg', alt: 'そめかわ整骨院の外観。入口の上に看板があります。' },

3. 使えるファイルの種類：JPEG（.jpg .jpeg）、PNG（.png）、WebP（.webp）、AVIF（.avif）
   iPhone の HEIC 形式（.heic）は使えません。JPEG に変換してから入れてください。

撮影が必要な写真の一覧は TODO.md にあります。くわしくは README.md の「写真を入れるには」をご覧ください。
人物の素材写真、AIで作った顔写真、「スタッフ」に見せかけた画像は使わないでください。

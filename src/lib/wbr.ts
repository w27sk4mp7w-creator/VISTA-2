/**
 * 文字を自然な位置で改行させるための道具です（ふだん触る必要はありません）。
 *   ・名前（事業所名など）は、ひらがな・カタカナ・漢字などの文字の種類が変わるところで改行させます（phraseSegments）。
 *       例：そめかわメンタルカウンセリング → そめかわ / メンタルカウンセリング
 *   ・短い説明文は、言葉の切れ目で改行させます（sentenceSegments）。
 *   ・段落の最後のひとことは、ひとまとまりにして、最後の行に「さい。」のような短い字だけが残らないようにします（splitTail）。
 *   ・段落の中の電話番号・時刻の範囲は、途中で改行させません（段落全体の分け方は paragraphParts）。
 *   ・見出しなどでは、「お問い合わせ」などの言葉も、途中で改行させません（keepWords）。
 *   ・事業所名を、はじめの言葉と残りに分けたり（splitLeadingWord）、文を「、」までのまとまりに分けたりします（commaChunks）。
 * 思ったとおりに分けられるかは、同じフォルダの wbr.test.ts で確かめられます（確かめ方は、そのファイルの先頭に書いています）。
 */
import { hasTbd } from './tbd.ts';

function kind(ch: string): string {
  if (/\s/.test(ch)) return 'space';
  if (/[ぁ-ゟ]/.test(ch)) return 'hiragana';
  if (/[゠-ヿｦ-ﾟ]/.test(ch)) return 'katakana';
  if (/[々一-鿿]/.test(ch)) return 'kanji';
  if (/[A-Za-z0-9]/.test(ch)) return 'latin';
  return 'other';
}

const isHiragana = (ch: string) => /[ぁ-ゟ]/.test(ch);
/** カタカナ（のばす音の「ー」はふくみ、「・」はふくみません） */
const isKatakana = (ch: string) => /[ァ-ヺーｦ-ﾝ]/.test(ch);
const isKanji = (ch: string) => /[々〆一-鿿]/.test(ch);
const isDigitOrLatin = (ch: string) => /[0-9０-９A-Za-zＡ-Ｚａ-ｚ]/.test(ch);
/** 時刻・電話番号・数などの一部になる字（このあいだでは改行しません） */
const isAscii = (ch: string) => /[A-Za-z0-9０-９\-:：〜～~./]/.test(ch);

export function phraseSegments(text: string): string[] {
  const segments: string[] = [];
  let current = '';
  let prev = '';
  for (const ch of text) {
    const k = kind(ch);
    // 漢字のあとに続くひらがな（送りがな）は区切らない
    if (current && k !== prev && !(prev === 'kanji' && k === 'hiragana')) {
      segments.push(current);
      current = '';
    }
    current += ch;
    prev = k;
  }
  if (current) segments.push(current);
  return segments;
}

/**
 * 事業所名のはじめに付く言葉。
 * ヘッダーのメニュー（パソコン表示）では、この言葉を1行目、残りを2行目に出します。
 * お問い合わせのページの一覧では、名前が1行に入りきらないとき、この言葉のあとでだけ改行します。
 */
const LEADING_WORDS = ['そめかわ', 'デイサービス'];

/**
 * 事業所名を「はじめの言葉」と「残り」に分けます（あいだの空白は gap に残します）。
 *   例：そめかわメンタルカウンセリング → はじめの言葉「そめかわ」、残り「メンタルカウンセリング」
 *       デイサービス ハピネス夙川 → はじめの言葉「デイサービス」、空白「 」、残り「ハピネス夙川」
 * はじめの言葉が付かない名前は null を返します（そのときは Phrase 部品で、文字の種類が変わる位置で改行させます）。
 */
export function splitLeadingWord(name: string): { lead: string; gap: string; rest: string } | null {
  const lead = LEADING_WORDS.find((word) => name.startsWith(word) && name.slice(word.length).trim() !== '');
  if (!lead) return null;
  const tail = name.slice(lead.length);
  const rest = tail.trimStart();
  return { lead, gap: tail.slice(0, tail.length - rest.length), rest };
}

/**
 * 「、」で区切った文を、「、」までのまとまりに分けます（「、」は前のまとまりに付けます）。
 *   例：9:00〜12:00、15:00〜19:30 → 「9:00〜12:00、」「15:00〜19:30」
 *       整骨院、デイサービス2か所、… → 「整骨院、」「デイサービス2か所、」…
 * まとまりを1つずつ <span class="chunk"> で囲んで出すと、画面がせまいときも、
 * 「15:00〜 / 19:30」「メンタルカウ / ンセリング」のような、時刻や言葉の途中での改行をしなくなります。
 * 「要確認」の目印が入っている文は、分けずにそのまま返します。
 */
export function commaChunks(value: string): string[] {
  return hasTbd(value) ? [value] : value.split(/(?<=、)/);
}

/** 行の頭に来てはいけない記号（前の言葉につなげます） */
const CLOSING = /^[、。，．,.）)」』】〕！!？?：:；;・…]/;
/** 行の終わりに来てはいけない記号（後ろの言葉につなげます） */
const OPENING = /[（(「『【〔]$/;

/** 「ご」で終わる言葉（このあとの漢字の前の「ご」は、「ご覧」「ご相談」のような、ていねいな言い方の「ご」ではありません） */
const ENDS_WITH_O_GO = /(たまご|いちご|りんご)$/;

/** chars[i] が、「ご覧」「お電話」「ご相談」のような、ていねいな言い方の「お」「ご」か（すぐあとに漢字が続くもの） */
function isHonorific(chars: string[], i: number): boolean {
  return /[おご]/.test(chars[i] ?? '') && isKanji(chars[i + 1] ?? '') && !ENDS_WITH_O_GO.test(chars.slice(0, i + 1).join(''));
}

/**
 * カタカナが続く言葉の中で、改行してよい言葉のはじめ（「リハビリデイサービス」→「リハビリ / デイサービス」）。
 * カタカナだけの長い言葉は、そのままだとせまい画面で入りきらず、「デイサービスです / 。」のように、
 * 「。」だけが次の行に送られてしまうことがあるためです。
 */
const KATAKANA_WORDS = ['デイサービス', 'カウンセリング', 'マッサージ', 'プログラム', 'センター'];

/** chars[i] から KATAKANA_WORDS の言葉が始まるか（前もカタカナのときだけ使います） */
function katakanaWordStart(chars: string[], i: number): boolean {
  const rest = chars.slice(i, i + 8).join('');
  return KATAKANA_WORDS.some((word) => rest.startsWith(word));
}

/** 助詞（このあとに続くひらがなは、前の言葉につけたままにします。例：「施設への」の「の」） */
const PARTICLE = /^[のはもとがをにでや]/;

/** 前の言葉につける、短いかっこ書きの長さの上限（「入浴（個浴）」のように、かっこもふくめた文字数） */
const ATTACH_PAREN = 6;

/**
 * 文章（事業所の説明文など）を、改行してよい区切りに分けます。
 * 名前用の phraseSegments とちがい、「デイサービスです。」「10名の」のように、
 * カタカナや数字のあとに続くひらがな・漢字はつなげたままにし、「、」「。」「）」は前の言葉に、「（」は後ろの言葉につなげます。
 *   例：定員10名の地域密着型デイサービスです。 → 定員 / 10名の / 地域密着型 / デイサービスです。
 * そのうえで、次のようにします。
 *   ・「ご覧」「お電話」のような、ていねいな言い方の「お」「ご」は、うしろの言葉のはじめにつけます
 *       例：ページをご覧ください。 → ページを / ご覧ください。（「ページをご / 覧ください。」にしない）
 *   ・漢字やカタカナの言葉のあとの「へ」に、ひらがなの言葉が続くときは、「へ」のあとでも改行できるようにします
 *       例：施設へうかがって、 → 施設へ / うかがって、（「施設への」のように助詞が続くときは分けません）
 *   ・短いかっこ書き（かっこもふくめて6文字まで）は前の言葉に、かっこ書きのすぐあとのひらがなは、かっこ書きにつなげます
 *       例：入浴（個浴）があります。 → 入浴（個浴）があります。（「入浴 / （個浴） / があります。」にしない）
 *   ・「月曜日〜金曜日」「9:00〜12:00」のような「〜」の前後では、改行しません
 *   ・カタカナが続く長い言葉は、KATAKANA_WORDS の言葉の前で改行できるようにします（リハビリ / デイサービスです。）
 */
export function sentenceSegments(text: string): string[] {
  const chars = [...text];
  // 数字と数字のあいだの「・」（「要支援1・2」）は、数字のまとまりの一部にします
  const numberDot = (j: number) => chars[j] === '・' && /[0-9０-９]/.test(chars[j - 1] ?? '') && /[0-9０-９]/.test(chars[j + 1] ?? '');
  const pieces: string[] = [];
  let current = '';
  let prev = '';
  chars.forEach((ch, i) => {
    // 「・」は、カタカナの言葉にもつなげず、前の言葉のおしまいにつけます（「ご家族・ / ケアマネジャー」）。
    // 「（」「「」は、前の「、」などとは別にして、後ろの言葉につなげます（「〜のは、 / 「体と」）
    const k = ch === '・' ? 'other' : OPENING.test(ch) ? 'open' : kind(ch);
    const before = chars[i - 1] ?? '';
    const joins =
      // 「〜」は、前と後ろの言葉の両方につなげる。「9:00」のような数字と記号のまとまりも、つなげたままにする
      /[〜～]/.test(ch) ||
      /[〜～]/.test(before) ||
      ((isAscii(ch) || numberDot(i)) && (isAscii(before) || numberDot(i - 1))) ||
      (!isHonorific(chars, i) &&
        !(before === 'へ' && /[々一-鿿゠-ヿ]/.test(chars[i - 2] ?? '') && k === 'hiragana' && !PARTICLE.test(ch)) &&
        !(k === 'katakana' && prev === 'katakana' && katakanaWordStart(chars, i)) &&
        (k === prev ||
          (k === 'hiragana' && (prev === 'kanji' || prev === 'katakana' || prev === 'latin')) ||
          (k === 'kanji' && prev === 'latin')));
    if (current && !joins) {
      pieces.push(current);
      current = '';
    }
    current += ch;
    prev = k;
  });
  if (current) pieces.push(current);

  const out: string[] = [];
  let carry = '';
  for (const piece of pieces) {
    const text = carry + piece;
    carry = '';
    if (out.length > 0 && CLOSING.test(text)) {
      out[out.length - 1] += text;
    } else {
      out.push(text);
    }
    const last = out[out.length - 1];
    // 「（」で終わる言葉と、「ご自宅」「お名前」の「ご」「お」は、後ろの言葉につなげる
    if (OPENING.test(last) || /^[ごお]$/.test(last)) {
      carry = out.pop() ?? '';
    }
  }
  if (carry) out.push(carry);
  return keepWholeWords(attachParens(keepShortParens(out)));
}

/** 区切りが「お問い合わせ」「申し上げ」などの言葉（WHOLE_WORDS）の途中に来るときは、となりの区切りとつなげます */
function keepWholeWords(segments: string[]): string[] {
  const text = segments.join('');
  const result: string[] = [];
  let offset = 0;
  for (const seg of segments) {
    if (result.length > 0 && insideWholeWord(text, offset)) result[result.length - 1] += seg;
    else result.push(seg);
    offset += seg.length;
  }
  return result;
}

/** かっこ書きを1つにまとめる長さの上限（文字数） */
const MAX_PAREN = 12;

/**
 * 短いかっこ書き（例：（遠隔地を除く）、（個浴））は、途中で改行しないように1つにまとめます。
 *   例：西宮市 / （遠隔地を / 除く） → 西宮市 / （遠隔地を除く）
 * 長いかっこ書きは、そのまま（途中でも改行できるように）しておきます。
 */
function keepShortParens(segments: string[]): string[] {
  const result: string[] = [];
  let group: string[] | null = null;
  for (const seg of segments) {
    if (group) {
      group.push(seg);
      if (/[）)]/.test(seg)) {
        const joined = group.join('');
        if ([...joined].length <= MAX_PAREN) result.push(joined);
        else result.push(...group);
        group = null;
      }
      continue;
    }
    if (/^[（(]/.test(seg) && !/[）)]/.test(seg)) {
      group = [seg];
      continue;
    }
    result.push(seg);
  }
  if (group) result.push(...group);
  return result;
}

/**
 * とても短いかっこ書き（例：（個浴））は前の言葉に、かっこ書きのすぐあとのひらがな（例：「があります。」）は、かっこ書きにつなげます。
 *   例：入浴 / （個浴） / があります。 → 入浴（個浴）があります。
 * つなげると12文字より長くなるときは、はじめの助詞（「を」「が」など）だけを、かっこ書きにつなげます。
 *   例：（介護保険の対象外） / をいただきます。 → （介護保険の対象外）を / いただきます。
 * 閉じかぎかっこ（」』）で終わる言葉のすぐあとのひらがなも、同じようにつなげます（整骨院」 / を → 整骨院」を）。
 * 長めのかっこ書き（例：（遠隔地を除く））の前では、これまでどおり改行できます（西宮市 / （遠隔地を除く））。
 */
function attachParens(segments: string[]): string[] {
  const result: string[] = [];
  for (const seg of segments) {
    const last = result[result.length - 1];
    const paren = seg.match(/^([（(][^（()）]*[）)])[、。，．,.！!？?」』]*$/)?.[1];
    if (last !== undefined && paren !== undefined && [...paren].length <= ATTACH_PAREN) {
      result[result.length - 1] = last + seg;
      continue;
    }
    if (last !== undefined && /[）)」』]$/.test(last) && /^[ぁ-ゟ]/.test(seg)) {
      if ([...(last + seg)].length <= MAX_PAREN) {
        result[result.length - 1] = last + seg;
        continue;
      }
      const particle = seg.match(/^([のはもとがをにでや])(?![のはもとがをにでや])(.+)$/s);
      if (particle) {
        result[result.length - 1] = last + particle[1];
        result.push(particle[2] ?? '');
        continue;
      }
    }
    result.push(seg);
  }
  return result;
}

/**
 * 住所のまとまりを、都道府県・市区町村のあとで区切ります（せまい画面で、住所の途中で改行するときの位置です）。
 *   例：兵庫県西宮市中屋町6番18号 → 兵庫県 / 西宮市 / 中屋町6番18号
 * 番地や建物名の途中では区切りません。
 */
export function addressSegments(text: string): string[] {
  const match = text.match(/^(東京都|北海道|京都府|大阪府|.{2,3}?県)?(.+?[市区町村](?=.))?(.*)$/s);
  if (!match) return [text];
  return [match[1], match[2], match[3]].filter((part): part is string => part !== undefined && part !== '');
}

/** 見出しなどで、途中で改行させたくない言葉（ブラウザが「お問い / 合わせ」のように切ってしまう言葉） */
const KEEP_WORDS = ['お問い合わせ', 'お申し込み', '個浴'];

/**
 * 電話番号と時刻の範囲をさがす決まり（の文字）。
 *   ・電話番号（例：0798-20-5687。「0798-20- / 5687」にしない）
 *   ・時刻の範囲（例：9:00〜12:00、17:00〜翌朝9:00。「9:00〜 / 12:00」にしない）
 */
const NUMBER_SOURCE = '(?<![\\d-])0\\d{1,4}-\\d{1,4}-\\d{3,4}(?![\\d-])|\\d{1,2}:\\d{2}[〜～~-](?:翌朝)?\\d{1,2}:\\d{2}';

/** 見出しなどで、途中で改行させない言葉（KEEP_WORDS）と、電話番号・時刻の範囲をさがす決まり（毎回、新しく作って使います） */
function keepPattern(): RegExp {
  return new RegExp(`${KEEP_WORDS.join('|')}|${NUMBER_SOURCE}`, 'g');
}

/** 文章の中で、途中で改行させない電話番号・時刻の範囲だけをさがす決まり（毎回、新しく作って使います） */
function numberPattern(): RegExp {
  return new RegExp(NUMBER_SOURCE, 'g');
}

/**
 * 文字のかたまり。keep が true のものは、途中で改行させません（<span class="nb"> で囲んで出します）。
 * end が true のものは、段落の最後のひとことと、そのすぐ前の言葉です（paragraphParts が付けます）。
 * どちらも、ふだんは途中で改行させませんが、文字をとても大きくしている画面などで、それだけで1行に入りきらないときは、
 * 途中でも改行させます（画面の外にはみ出さないようにするためです。KeepTail 部品と、Markdown のページの決まりで、
 * そのように表示します）。
 */
export type Part = { text: string; keep: boolean; end?: boolean };

/** 文字を、決まり（pattern）に合う部分（keep: true）と、それ以外に分けます */
function splitBy(text: string, pattern: RegExp): Part[] {
  const parts: Part[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    const index = m.index ?? 0;
    if (index > last) parts.push({ text: text.slice(last, index), keep: false });
    parts.push({ text: m[0], keep: true });
    last = index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), keep: false });
  return parts;
}

/**
 * 見出しなどの文字を、「途中で改行させない言葉・数字」と、それ以外に分けます（NoBreak 部品で使います）。
 *   例：お問い合わせフォームについて → 【お問い合わせ】フォームについて
 *       13:10〜16:10（要支援の方） → 【13:10〜16:10】（要支援の方）
 */
export function keepWords(text: string): Part[] {
  return splitBy(text, keepPattern());
}

/**
 * 文章の中の、電話番号と時刻の範囲だけを、途中で改行させない部分として分けます。
 * 言葉の途中での改行は、ふつうの日本語の文章と同じく、そのままにします
 * （文の途中の「お問い合わせ」まで改行させないと、その前の行が短くなり、行の右側ががたがたになるためです）。
 */
export function keepNumbers(text: string): Part[] {
  return splitBy(text, numberPattern());
}

/**
 * 段落を、表示するときのまとまりに分けます（Paragraphs・KeepTail 部品と、Markdown のページで使います）。
 *   ・段落の最後のひとこと（splitTail）は、途中で改行させません
 *   ・最後のひとことのすぐ前の言葉（6文字まで。「お問い合わせ」「応援して」など）も、途中で改行させません
 *     （最後の行が「合わせください。」「してまいります。」のような、言葉の途中から始まらないようにするためです。
 *       その言葉と最後のひとことのあいだでは、改行できます）
 *   ・電話番号と時刻の範囲は、段落のどこにあっても途中で改行させません
 *   ・最後のひとことと、そのすぐ前の言葉には、end の印を付けます（上の Part の説明）。
 *     電話番号・時刻の範囲には付けません（付けると、すぐあとの「、」が行のはじめに来ることがあるためです）
 *   例：詳しくは、お問い合わせください。 → 詳しくは、【お問い合わせ】【ください。】
 */
export function paragraphParts(text: string): Part[] {
  const [head, tail] = splitTail(text);
  const word = tail ? wordBeforeTail(head, tail) : '';
  const parts = keepNumbers(head.slice(0, head.length - word.length));
  if (word) parts.push({ text: word, keep: true, end: true });
  if (tail) parts.push({ text: tail, keep: true, end: true });
  return parts;
}

/* 段落の最後のひとこと（splitTail）-------------------------------------------------- */

/** 段落の最後で、ひとまとまりにする文字数 */
const TAIL_MIN = 5; // いちばん短いとき
const TAIL_EASY = 8; // ここまでの長さなら、長さを気にしません
const TAIL_MAX = 12; // いちばん長いとき（これより長いと、スマホでその前の行が短くなりすぎるため）

/** 切れ目のよさ（数が小さいほど、よい切れ目です。長さが TAIL_EASY をこえると、1文字ごとに1ずつ足します） */
const GOOD = 0; // 文節の切れ目（「窓口に / ご相談ください。」「足元から / 伝える機器です。」）
const POLITE = 2; // ていねいな言い方の途中（「ご相談 / ください。」「お願い / いたします。」）
const WORD = 4; // 言葉と言葉の切れ目だが、ひと続きの言葉の途中（「リハビリ / 機器」）

/**
 * 途中で切ってはいけない言葉（段落の最後のひとことと、短い説明文の区切りの両方で使います）。
 * 「ひととき」の「と」のように、助詞と同じ字が入っていて言葉の切れ目とまちがえやすい言葉や、
 * 「お問い合わせ」「申し上げ」「はり師」のように、ひらがなと漢字がまざっている言葉です。
 */
const WHOLE_WORDS = [
  ...KEEP_WORDS,
  '問い合わせ',
  '申し込み',
  'お申込み',
  'お願い',
  '申し上げ',
  'いただき',
  'いただけ',
  'いたします',
  'ございます',
  'ください',
  'ありがとう',
  'ひととき',
  'ひとこと',
  'おしゃべり',
  'おひとり',
  'くだもの',
  'とおり',
  'か所',
  'はり師',
  'きゅう師',
  '飲み物',
  '過ごし方',
  '住み慣れ',
  '入れ替え',
  '受け付け',
  '取り扱い',
  '書き込',
  '寄り添',
];

/** ひらがなで始まる、よく使う言葉（この前は、言葉の切れ目です） */
const HIRAGANA_WORDS = [
  'ひととき',
  'おしゃべり',
  'おひとり',
  'ひとり',
  'おやつ',
  'うかが',
  'あいだ',
  'あります',
  'ありません',
  'ありがとう',
  'おります',
  'おりません',
  'まいり',
  'できます',
  'できません',
  'できる',
  'もの',
  'こと',
  'ため',
  'ところ',
  'とき',
  'ほか',
  'すべて',
  'どうぞ',
  'よろしく',
  'ぜひ',
  'まず',
  'もちろん',
];

/** 前の言葉にそえて使う、ていねいな言い方（「ご相談ください」の「ください」、「お願い申し上げます」の「申し上げます」など） */
const POLITE_WORDS = ['ください', 'くださ', 'いただ', 'いたし', 'いたす', 'ござい', '申し上げ'];

/** 言葉の終わりになる字（助詞の「は・が・を・に・で・と・も・へ・の・や」と、「〜して」「〜よく」「〜した」「〜な」「〜する」「どうぞ」の終わりの字） */
const PHRASE_END = /[はがをにでともへのやてくただなるぞ]$/;
/** 2文字以上で、言葉の終わりになるもの（「心より」「〜から」「〜など」「おひとりずつ」「楽しい」「ぜひ」「まずは」） */
const PHRASE_END_WORDS = /(より|から|など|ずつ|だけ|ほど|しか|しい|ぜひ|まず)$/;

/** 行のはじめに来てはいけない字（句読点・閉じかっこ・小さい「っ」「ゃ」・「ー」など） */
const NOT_AT_START = /[、。，．,.）)」』】〕！!？?：:；;・…ー々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ]/;

/** chars[i] から、どんな言葉が始まるか（'polite'：ていねいな言い方、'word'：ふつうの言葉、null：言葉の途中） */
function wordStart(chars: string[], i: number): 'polite' | 'word' | null {
  const rest = chars.slice(i, i + 6).join('');
  if (POLITE_WORDS.some((word) => rest.startsWith(word))) return 'polite';
  const ch = chars[i] ?? '';
  if (isKanji(ch) || isKatakana(ch) || isDigitOrLatin(ch) || isHonorific(chars, i)) return 'word';
  if (HIRAGANA_WORDS.some((word) => rest.startsWith(word))) return 'word';
  return null;
}

/** 文の中の位置 offset（先頭からの文字の数）が、WHOLE_WORDS の言葉の途中か */
function insideWholeWord(text: string, offset: number): boolean {
  return WHOLE_WORDS.some((word) => {
    for (let at = text.indexOf(word); at !== -1; at = text.indexOf(word, at + 1)) {
      if (at < offset && offset < at + word.length) return true;
    }
    return false;
  });
}

/** chars[i] の前が、短いかっこ書き（かっこもふくめて12文字まで）の中か */
function insideShortParen(chars: string[], i: number): boolean {
  let open = -1;
  for (let j = i - 1; j >= 0; j -= 1) {
    if (/[）)]/.test(chars[j] ?? '')) return false;
    if (/[（(]/.test(chars[j] ?? '')) {
      open = j;
      break;
    }
  }
  if (open === -1) return false;
  for (let j = i; j < chars.length; j += 1) {
    if (/[（(]/.test(chars[j] ?? '')) return false;
    if (/[）)]/.test(chars[j] ?? '')) return j - open + 1 <= MAX_PAREN;
  }
  return false;
}

/** chars[i] の前で分けたときの、切れ目のよさ（GOOD・POLITE・WORD。分けてはいけないときは null） */
function cutQuality(chars: string[], i: number): number | null {
  const prev = chars[i - 1] ?? '';
  const next = chars[i] ?? '';
  if (!prev || !next || /\s/.test(next)) return null;
  if (NOT_AT_START.test(next) || OPENING.test(prev)) return null;
  if (isAscii(prev) && isAscii(next)) return null;
  if (insideWholeWord(chars.join(''), chars.slice(0, i).join('').length) || insideShortParen(chars, i)) return null;
  // 句読点・「・」・「：」・空白のあと、開きかっこの前
  if (/[、。，．！？・：\s]/.test(prev) || OPENING.test(next)) return GOOD;
  const start = wordStart(chars, i);
  if (!start) return null;
  const before = chars.slice(0, i).join('');
  const afterEnd = PHRASE_END.test(before) || PHRASE_END_WORDS.test(before) || /[）)」』]$/.test(before);
  // 「〜して / ください」「〜を / いただきます」はよい切れ目、「ご相談 / ください」「お願い / いたします」は少し弱い切れ目
  if (start === 'polite') return afterEnd ? GOOD : POLITE;
  if (afterEnd) return GOOD;
  // 漢字・カタカナ・数字の言葉のあとの、ひらがなの言葉と「お」「ご」（「2か所 / あります」「事業所 / ご案内」）
  if (isHiragana(next)) return isKanji(prev) || isKatakana(prev) || isDigitOrLatin(prev) ? GOOD : null;
  // ひらがなのあとの、カタカナ・数字・英字の言葉（「楽しい / レクリエーション」「につき / 20分」）
  if (isHiragana(prev) && !isKanji(next)) return GOOD;
  // カタカナと漢字の境目（「リハビリ / 機器」「健康 / チェック」）
  if ((isKatakana(prev) && isKanji(next)) || (isKanji(prev) && isKatakana(next))) return WORD;
  return null;
}

/**
 * 段落を「前の部分」と「最後のひとこと」に分けます（Paragraphs・KeepTail 部品と、Markdown のページで使います）。
 * 最後のひとことは途中で改行しないので、最後の行に「さい。」のような短い字だけが残りません。
 * 分ける位置は、最後から5〜12文字のあいだの、言葉の切れ目の中から選びます。
 *   ・文節の切れ目（「〜窓口に / ご相談ください。」「〜おしゃべりの / ひとときです。」「〜を / いただきます。」）を選びます。
 *   ・文節の切れ目がないときは、「ご相談 / ください。」のような、ていねいな言い方の途中の切れ目を選びます。
 *   ・同じくらいよい切れ目なら、8文字までは長いほうを選びます（「〜負担する / 割合のことです。」）。
 *     8文字より長くなるときは、短い切れ目を優先します（最後のひとことが長いと、スマホでその前の行が短くなってしまうためです）。
 *   ・「お問い合わせ」「いただきます」「ひととき」などの言葉の途中や、時刻・電話番号の途中、短いかっこ書きの途中では分けません。
 *   ・ちょうどよい切れ目がないときは、分けません（言葉の途中で分けるよりも、そのほうがよいためです）。
 * 短い文（15文字より短い文）は分けません。
 */
export function splitTail(text: string): [string, string] {
  const chars = [...text];
  if (chars.length < TAIL_MIN * 3) return [text, ''];
  let best: { cut: number; score: number } | null = null;
  for (let tail = TAIL_MIN; tail <= TAIL_MAX; tail += 1) {
    const cut = chars.length - tail;
    if (cut <= 0) break;
    const quality = cutQuality(chars, cut);
    if (quality === null) continue;
    const score = quality + Math.max(0, tail - TAIL_EASY);
    if (!best || score < best.score || (score === best.score && tail <= TAIL_EASY)) best = { cut, score };
  }
  if (!best) return [text, ''];
  return [chars.slice(0, best.cut).join(''), chars.slice(best.cut).join('')];
}

/** 最後のひとことのすぐ前の言葉を、途中で改行させない長さの上限（文字数） */
const BEFORE_TAIL_MAX = 6;

/**
 * 段落の「前の部分」（head）のおしまいの言葉（最後のひとことのすぐ前の言葉）を返します。
 *   例：…皆様の豊かな暮らしを応援して ＋ まいります。 → 応援して
 *       …詳しくは、お問い合わせ ＋ ください。 → お問い合わせ
 * 言葉のはじめは、splitTail と同じ「言葉の切れ目」の決まりでさがします。
 * 6文字より長い言葉や、切れ目が見つからないときは '' を返します（長い言葉まで改行させないと、その前の行が短くなるためです）。
 */
function wordBeforeTail(head: string, tail: string): string {
  const chars = [...(head + tail)];
  const cut = [...head].length;
  for (let j = cut - 1; j >= Math.max(1, cut - BEFORE_TAIL_MAX); j -= 1) {
    if (cutQuality(chars, j) !== null) return chars.slice(j, cut).join('');
  }
  return '';
}

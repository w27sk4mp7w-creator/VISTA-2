/**
 * 名前を自然な位置で改行させるための道具です（ふだん触る必要はありません）。
 * ひらがな・カタカナ・漢字などの文字の種類が変わるところを「改行してよい位置」にします。
 *   例：そめかわメンタルカウンセリング → そめかわ / メンタルカウンセリング
 */
function kind(ch: string): string {
  if (/\s/.test(ch)) return 'space';
  if (/[ぁ-ゟ]/.test(ch)) return 'hiragana';
  if (/[゠-ヿｦ-ﾟ]/.test(ch)) return 'katakana';
  if (/[々一-鿿]/.test(ch)) return 'kanji';
  if (/[A-Za-z0-9]/.test(ch)) return 'latin';
  return 'other';
}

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

/** 行の頭に来てはいけない記号（前の言葉につなげます） */
const CLOSING = /^[、。，．,.）)」』】〕！!？?：:；;・…]/;
/** 行の終わりに来てはいけない記号（後ろの言葉につなげます） */
const OPENING = /[（(「『【〔]$/;

/**
 * 文章（事業所の説明文など）を、改行してよい区切りに分けます。
 * 名前用の phraseSegments とちがい、「デイサービスです。」「10名の」のように、
 * カタカナや数字のあとに続くひらがな・漢字はつなげたままにし、「、」「。」「）」は前の言葉に、「（」は後ろの言葉につなげます。
 *   例：定員10名の地域密着型デイサービスです。 → 定員 / 10名の / 地域密着型 / デイサービスです。
 */
export function sentenceSegments(text: string): string[] {
  const pieces: string[] = [];
  let current = '';
  let prev = '';
  for (const ch of text) {
    const k = kind(ch);
    const joins =
      k === prev ||
      (k === 'hiragana' && (prev === 'kanji' || prev === 'katakana' || prev === 'latin')) ||
      (k === 'kanji' && prev === 'latin');
    if (current && !joins) {
      pieces.push(current);
      current = '';
    }
    current += ch;
    prev = k;
  }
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
  return keepShortParens(out);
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
 * 住所のまとまりを、都道府県・市区町村のあとで区切ります（せまい画面で、住所の途中で改行するときの位置です）。
 *   例：兵庫県西宮市中屋町6番18号 → 兵庫県 / 西宮市 / 中屋町6番18号
 * 番地や建物名の途中では区切りません。
 */
export function addressSegments(text: string): string[] {
  const match = text.match(/^(東京都|北海道|京都府|大阪府|.{2,3}?県)?(.+?[市区町村](?=.))?(.*)$/s);
  if (!match) return [text];
  return [match[1], match[2], match[3]].filter((part): part is string => part !== undefined && part !== '');
}

/** 見出しの中で、途中で改行させたくない言葉（ブラウザが「お問い / 合わせ」のように切ってしまう言葉） */
const KEEP_WORDS = ['お問い合わせ', 'お申し込み', '個浴'];

/**
 * 文字を、「途中で改行させない言葉」と、それ以外に分けます（NoBreak 部品で使います）。
 *   例：お問い合わせフォームについて → 【お問い合わせ】フォームについて
 */
export function keepWords(text: string): { text: string; keep: boolean }[] {
  const pattern = new RegExp(`(${KEEP_WORDS.join('|')})`);
  return text
    .split(pattern)
    .filter((part) => part !== '')
    .map((part) => ({ text: part, keep: KEEP_WORDS.includes(part) }));
}

/** 段落の最後で、ひとまとまりにする文字数（いちばん短いとき・いちばん長いとき） */
const TAIL_MIN = 5;
const TAIL_MAX = 10;

/** 文の終わりによく出てくる、ひらがなで始まる言葉（この前は、言葉の切れ目です） */
const TAIL_WORDS = /^(ありがとう|ございます|ください|いたします|おります|あります|どうぞ|よろしく)/;
/** 言葉の終わりになる字（助詞の「は・が・を・に・で・と・も…」や、動詞・形容詞の終わりの字、句読点、閉じかっこ） */
const PHRASE_END = /[はがをにでともへのやるくてただな、。，．,.）)」』]/;
/** 行のはじめに来てはいけない字（句読点・閉じかっこ・小さい「っ」「ゃ」・「ー」など） */
const NOT_AT_START = /[、。，．,.）)」』】〕！!？?：:；;・…ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
const isKanjiKana = (ch: string) => /[々一-鿿゠-ヿ]/.test(ch);
const isAscii = (ch: string) => /[A-Za-z0-9０-９\-:：〜~./]/.test(ch);

/**
 * 段落を「前の部分」と「最後のひとこと」に分けます（Paragraphs 部品で使います）。
 * 最後のひとことは途中で改行しないので、最後の行に「さい。」のような2〜3文字だけが残りません。
 * 分ける位置は、なるべく言葉の切れ目（「〜を / 応援してまいります。」「〜まで / ご相談ください。」）にします。
 * ちょうどよい切れ目がないときは、最後の5文字をひとまとまりにします。
 * 短い文（15文字より短い文）は分けません。時刻・電話番号などの英数字の途中では分けません。
 */
export function splitTail(text: string): [string, string] {
  const chars = [...text];
  if (chars.length < TAIL_MIN * 3) return [text, ''];
  const split = (cut: number): [string, string] => [chars.slice(0, cut).join(''), chars.slice(cut).join('')];

  // 1. 言葉の切れ目をさがす（最後から5〜10文字のあいだで、いちばん短くなる位置）
  for (let tail = TAIL_MIN; tail <= TAIL_MAX; tail += 1) {
    const cut = chars.length - tail;
    if (cut <= 0) break;
    const prev = chars[cut - 1];
    const next = chars[cut];
    const after = chars[cut + 1] ?? '';
    // 「ご」「お」のあとでは分けない（「ご / 相談」「お / 願い」にしない）
    if (/[ごお]/.test(prev) && !/[ぁ-ゟ]/.test(chars[cut - 2] ?? '')) continue;
    const rest = chars.slice(cut).join('');
    const wordStart =
      (PHRASE_END.test(prev) && (isKanjiKana(next) || /[0-9０-９]/.test(next))) ||
      // 「ご相談」「お願い」のような、ていねいな言葉の前
      (/[ぁ-ゟ、。）)」』]/.test(prev) && /[ごお]/.test(next) && isKanjiKana(after)) ||
      (!isAscii(prev) && TAIL_WORDS.test(rest));
    if (wordStart) return split(cut);
  }

  // 2. 切れ目がないときは、最後の5文字（英数字の途中や、行のはじめに来てはいけない字の前は避けます）
  for (let tail = TAIL_MIN; tail <= TAIL_MAX; tail += 1) {
    const cut = chars.length - tail;
    if (cut <= 0) break;
    const prev = chars[cut - 1];
    const next = chars[cut];
    if (isAscii(prev) && isAscii(next)) continue;
    if (NOT_AT_START.test(next) || /[（(「『【〔]/.test(prev)) continue;
    return split(cut);
  }
  return [text, ''];
}

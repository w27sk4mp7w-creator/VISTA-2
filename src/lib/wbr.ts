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

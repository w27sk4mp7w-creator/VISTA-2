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

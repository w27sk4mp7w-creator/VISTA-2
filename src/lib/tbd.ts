/**
 * 「要確認」の目印を扱うための道具です（ふだん触る必要はありません）。
 *
 * 目印は、全角のすみかっこで囲んだ「要確認」または「要確認：項目名」という文字です。
 * このファイル自身が TODO.md に拾われないよう、記号は 【 のような書き方をしています。
 */
import type { Text } from '../data/types.ts';

/** 目印に一致する正規表現（【 = 【、】 = 】、： = ：） */
const MARKER_SOURCE = '【要確認(?:：[^】]*)?】';

/** 文字列に目印が含まれているか */
export function hasTbd(value: string): boolean {
  return new RegExp(MARKER_SOURCE).test(value);
}

/** 値が「未確定」か（目印を含む文字列、または目印を含む要素がある配列） */
export function isTbd(value: Text | undefined | null): boolean {
  if (value == null) return false;
  if (typeof value === 'string') return hasTbd(value);
  return value.some((v) => hasTbd(v));
}

/** 値が空か（''・空白だけ・空の配列） */
export function isEmpty(value: Text | undefined | null): boolean {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  return value.every((v) => v.trim() === '');
}

/** 値が確定していて、中身もあるか */
export function isSet(value: Text | undefined | null): boolean {
  return !isEmpty(value) && !isTbd(value);
}

/** 文章を段落の配列にそろえる（空の段落は除く） */
export function toParagraphs(value: Text | undefined | null): string[] {
  if (value == null) return [];
  const list = typeof value === 'string' ? [value] : [...value];
  return list.filter((v) => v.trim() !== '');
}

export interface TextPart {
  text: string;
  tbd: boolean;
}

/** 文字列を「ふつうの文字」と「目印」に分ける（目印を目立たせて表示するため） */
export function splitTbd(value: string): TextPart[] {
  const parts: TextPart[] = [];
  const re = new RegExp(MARKER_SOURCE, 'g');
  let last = 0;
  for (const m of value.matchAll(re)) {
    const index = m.index ?? 0;
    if (index > last) parts.push({ text: value.slice(last, index), tbd: false });
    parts.push({ text: m[0], tbd: true });
    last = index + m[0].length;
  }
  if (last < value.length) parts.push({ text: value.slice(last), tbd: false });
  return parts;
}

/** 目印を取り除いた文字列（タイトルなど、目印を出したくない場所で使う） */
export function stripTbd(value: string): string {
  return value.replace(new RegExp(MARKER_SOURCE, 'g'), '').trim();
}

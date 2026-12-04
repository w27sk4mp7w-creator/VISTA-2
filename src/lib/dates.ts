/**
 * お知らせの日付を扱う道具です（ふだん触る必要はありません）。
 *
 * '2027-01-05' のほか、'2027/1/5'、'2027.1.5'、'2027年1月5日'（全角の数字も可）でも読み取ります。
 * 読み取れない日付は、まちがった順番で表示しないように、サイトを作るとき（npm run build）に
 * エラーで止まります。
 */

/** 日付を '2027-01-05' の形にそろえます */
export function normalizeDate(input: string): string {
  const s = input.normalize('NFKC').trim();
  const m = s.match(/^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?$/);
  if (!m) {
    throw new Error(`お知らせの日付「${input}」を読み取れません。'2027-01-05' のように「年-月-日」で書いてください。`);
  }
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`お知らせの日付「${input}」は、ない日付です。月と日を確かめてください。`);
  }
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** '2027-01-05' を「2027年1月5日」の形にします */
export function formatJapaneseDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${year}年${month}月${day}日`;
}

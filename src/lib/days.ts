/**
 * 営業時間の表の「曜日」（site.ts の hours の days）を読み取る道具です（ふだん触る必要はありません）。
 *
 * 次のような書き方が使えます。
 *   '月火水木金土'      … 曜日の文字を並べる
 *   '月〜金'            … 範囲（月から金まで）
 *   '月〜金・土'        … 組み合わせ
 *   '月曜〜土曜・祝日'  … 「曜」「曜日」「祝日」の文字が入っていてもかまいません
 *
 * 曜日以外の文字（「第2土曜は休み」など）が入っていると、まちがった表を出さないように、
 * サイトを作るとき（npm run build）にエラーで止まります。例外は「休み」や「補足」（closedDays・hoursNote）に書いてください。
 */

/** 表の列の並び */
export const WEEK_DAYS = ['月', '火', '水', '木', '金', '土', '日', '祝'] as const;
export type WeekDay = (typeof WEEK_DAYS)[number];

/** 範囲（月〜金 など）に使える曜日の順番 */
const RANGE_ORDER: readonly WeekDay[] = ['月', '火', '水', '木', '金', '土', '日'];
/** 範囲を表す記号 */
const RANGE_MARKS = new Set(['〜', '～', '~', '-', '－', 'ー', '–', '—', '―']);
/** 区切りの記号（読み飛ばします） */
const SEPARATORS = /[・,、，/／\s]/g;

function isWeekDay(c: string | undefined): c is WeekDay {
  return c !== undefined && (WEEK_DAYS as readonly string[]).includes(c);
}

function fail(days: string, reason: string): never {
  throw new Error(
    `営業時間の表の曜日「${days}」を読み取れません（${reason}）。` +
      `'月火水木金土' のように曜日の文字を並べるか、'月〜金' のように範囲で書いてください。` +
      `使える文字は「月火水木金土日祝」です。例外（第2土曜は休み など）は、休み（closedDays）や補足（hoursNote）に書いてください。`,
  );
}

/** 曜日の書き方を読み取り、営業する曜日の集まりを返します */
export function parseDays(days: string): Set<WeekDay> {
  const text = days.replace(/祝日/g, '祝').replace(/曜日?/g, '').replace(SEPARATORS, '');
  const chars = [...text];
  const result = new Set<WeekDay>();
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (RANGE_MARKS.has(c)) {
      const from = chars[i - 1];
      const to = chars[i + 1];
      const a = RANGE_ORDER.indexOf(from as WeekDay);
      const b = RANGE_ORDER.indexOf(to as WeekDay);
      if (a < 0 || b < 0) fail(days, '範囲の前後には、月〜日の曜日を書いてください');
      if (a > b) fail(days, '範囲は「月〜土」のように、月曜日に近いほうから書いてください');
      for (let k = a; k <= b; k++) result.add(RANGE_ORDER[k]);
      i++; // 範囲の終わりの曜日は追加ずみ
      continue;
    }
    if (!isWeekDay(c)) fail(days, `「${c}」は曜日の文字ではありません`);
    result.add(c);
  }
  return result;
}

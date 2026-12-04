/**
 * ページのタイトル・説明文を作る道具です（ふだん触る必要はありません）。
 * 「要確認」が残っている情報は、タイトルや説明文には入れません。
 */
import { company, offices, site } from '../data/site.ts';
import type { Office } from '../data/types.ts';
import { splitJapaneseAddress } from './jsonld.ts';
import { markdownPagePaths } from './pages.ts';
import { isSet, stripTbd } from './tbd.ts';

/** 会社の所在地の「都道府県＋市区町村」（例：兵庫県西宮市） */
export function companyArea(): string {
  const parts = splitJapaneseAddress(stripTbd(company.address));
  return `${parts.addressRegion ?? ''}${parts.addressLocality ?? ''}`;
}

/** 事業所のページのタイトル（例：そめかわ整骨院（○○市○○町）） */
export function officeTitle(office: Office): string {
  return isSet(office.area) ? `${office.name}（${office.area.trim()}）` : office.name;
}

/** 事業所のページの説明文 */
export function officeDescription(office: Office, topics: string): string {
  const area = isSet(office.area) ? `${office.area.trim()}の` : '';
  return `${area}${office.name}（${site.name}）の${topics}をご案内します。`;
}

/** サイトのすべてのページ（サイトマップで使います。Markdown で足したページも入ります） */
export function allPagePaths(): string[] {
  return ['/', ...offices.map((o) => o.path), '/company/', '/recruit/', '/contact/', ...markdownPagePaths()];
}

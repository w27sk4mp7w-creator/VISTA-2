/**
 * URL と電話番号のリンクを作る道具です（ふだん触る必要はありません）。
 */
import { site } from '../data/site.ts';
import { isSet } from './tbd.ts';

/** サイトの置き場所（GitHub Pages などで /リポジトリ名/ の下に置く場合に対応） */
function basePath(): string {
  const base: string = import.meta.env?.BASE_URL ?? '/';
  return base.endsWith('/') ? base : `${base}/`;
}

/** サイト内のページへのリンク（例：url('/company/')） */
export function url(path: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  return basePath() + path.replace(/^\//, '');
}

/** 公開するURLが確定しているか */
export function hasSiteUrl(): boolean {
  return isSet(site.url) && /^https?:\/\//.test(site.url.trim());
}

/**
 * 公開URLを使った絶対URL（サイトマップ・OGP 用）。
 * 公開するURLがまだ決まっていない場合は undefined を返します。
 * path は「サイトの最上位から見た場所」（例：'/company/'）です。
 */
export function absoluteUrl(path: string): string | undefined {
  if (!hasSiteUrl()) return undefined;
  const root = site.url.trim().replace(/\/+$/, '') + '/';
  return new URL(path.replace(/^\//, ''), root).href;
}

/** 電話番号から tel: リンクを作る（数字と + 以外を取り除く） */
export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

/** 電話番号が確定していて、リンクにできるか */
export function isCallable(phone: string): boolean {
  return isSet(phone) && phone.replace(/[^\d]/g, '').length >= 10;
}

/**
 * 地図の埋め込み用のURL（site.ts の mapEmbedUrl）から、埋め込みに使うURLを取り出します。
 * Google マップの「地図を埋め込む」でコピーした HTML（<iframe src="…">）をそのまま貼った場合にも対応します。
 * 未確定・空のときは undefined を返します。
 * 埋め込みに使えないURL（Google マップの「リンクを送信」のURLなど）のときは、
 * 地図が表示されないページを公開しないように、サイトを作るとき（npm run build）にエラーで止まります。
 */
export function mapEmbedSrc(value: string): string | undefined {
  const raw = value.trim();
  if (!isSet(raw)) return undefined;
  const src = (raw.match(/src=["']([^"']+)["']/)?.[1] ?? raw).replace(/&amp;/g, '&').trim();
  const help =
    'Google マップで場所を開き、「共有」→「地図を埋め込む」→「HTMLをコピー」でコピーしたものを、そのまま貼り付けてください。' +
    '地図を埋め込まない場合は \'\' にしてください。';
  if (!/^https:\/\//.test(src)) {
    throw new Error(`地図の埋め込み用のURL（mapEmbedUrl）を読み取れません。${help}`);
  }
  const { hostname, pathname } = new URL(src);
  const isGoogle = /(^|\.)google\.[a-z.]+$/.test(hostname) || /(^|\.)goo\.gl$/.test(hostname);
  if (isGoogle && !pathname.startsWith('/maps/embed')) {
    throw new Error(`地図の埋め込み用のURL（mapEmbedUrl）が、埋め込み用のURLではありません（${src}）。${help}`);
  }
  return src;
}

/** 住所から Google マップの検索リンクを作る（地図を開くだけで、このサイトには何も埋め込みません） */
export function mapSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

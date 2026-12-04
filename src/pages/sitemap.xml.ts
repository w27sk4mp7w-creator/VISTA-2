/**
 * サイトマップ（検索エンジン向けのページの一覧）を作ります。
 * 公開するURLが決まり、検索エンジンに載せてよい設定（site.allowIndexing）になったときだけ、
 * ページの一覧を出力します。
 */
import type { APIRoute } from 'astro';
import { site } from '../data/site.ts';
import { absoluteUrl } from '../lib/links.ts';
import { allPagePaths } from '../lib/seo.ts';

export const GET: APIRoute = () => {
  const urls = site.allowIndexing
    ? allPagePaths()
        .map((path) => absoluteUrl(path))
        .filter((u): u is string => Boolean(u))
    : [];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    ...(urls.length === 0
      ? ['<!-- 公開するURLが未設定、または検索エンジンに載せない設定のため、ページの一覧は空です。 -->']
      : []),
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

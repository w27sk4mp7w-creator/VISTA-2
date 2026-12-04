/**
 * robots.txt（検索エンジンのロボットへの案内）を作ります。
 * ページを検索結果に出すかどうかは、各ページの「noindex」の目印（site.allowIndexing）で決めています。
 */
import type { APIRoute } from 'astro';
import { site } from '../data/site.ts';
import { absoluteUrl } from '../lib/links.ts';

export const GET: APIRoute = () => {
  const sitemap = site.allowIndexing ? absoluteUrl('/sitemap.xml') : undefined;
  const lines = [
    ...(site.allowIndexing
      ? []
      : ['# 公開準備中のため、各ページに検索結果に出さないための目印（noindex）を付けています。', '']),
    'User-agent: *',
    'Allow: /',
    ...(sitemap ? ['', `Sitemap: ${sitemap}`] : []),
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

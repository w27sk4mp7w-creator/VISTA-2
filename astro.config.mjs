// Astro の設定ファイルです。ふだん触る必要はありません。
// 公開するURL（src/data/site.ts の site.url）が決まると、
// サイトの置き場所（GitHub Pages の /リポジトリ名/ など）も自動でそれに合わせます。
import { defineConfig } from 'astro/config';
import { site } from './src/data/site.ts';
import { isSet } from './src/lib/tbd.ts';

const siteUrl = isSet(site.url) && /^https?:\/\//.test(site.url.trim()) ? site.url.trim() : undefined;
const base = siteUrl ? new URL(siteUrl).pathname : '/';

export default defineConfig({
  site: siteUrl,
  base,
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
  devToolbar: {
    enabled: false,
  },
});

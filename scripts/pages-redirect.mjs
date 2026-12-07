/**
 * 前の住所（GitHub Pages：https://ユーザー名.github.io/リポジトリ名/）に置く、
 * 「新しい住所へ移動するだけのページ」を作ります。
 * GitHub Actions（.github/workflows/deploy.yml）が、さくらへのアップロードがうまくいったあとで使います。
 * 手で動かす必要はありません（README の「8-4. さくらのレンタルサーバで公開する」を参照）。
 *
 * - 新しい住所は、できあがったサイト（dist/index.html）の正式なURL（canonical）から読み取ります。
 *   src/data/site.ts の site.url を書きかえると、移動先も自動で変わります。
 * - 前の住所の「/リポジトリ名」の部分は、GitHub Actions が用意する GITHUB_REPOSITORY から読み取ります。
 * - 前の住所のページを開いた人は、新しい住所の同じページに移動します
 *   （例：…github.io/VISTA-2/company/ → https://（新しい住所）/company/）。
 *
 * 使い方：node scripts/pages-redirect.mjs [dist のフォルダ] [作るフォルダ]
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [distDir = 'dist', outDir = 'pages-redirect'] = process.argv.slice(2);

const fail = (message) => {
  console.error(`::error title=移動のページを作れません::${message}`);
  process.exit(1);
};

const html = await readFile(path.join(distDir, 'index.html'), 'utf8').catch(() =>
  fail(`${distDir}/index.html がありません。先に npm run build を実行してください。`),
);
const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
if (!canonical || !canonical.startsWith('https://')) {
  fail('サイトの正式なURL（canonical）が見つかりません。src/data/site.ts の site.url を確かめてください。');
}
const newRoot = new URL(canonical);
if (newRoot.hostname.endsWith('.github.io')) {
  // 移動先が GitHub Pages のままだと、自分自身へ移動し続けてしまうので止めます
  fail(`新しい住所（${newRoot.href}）が GitHub Pages のままです。src/data/site.ts の site.url を確かめてください。`);
}
const siteName = html.match(/<meta property="og:site_name" content="([^"]+)"/)?.[1] ?? '';

const repo = (process.env.GITHUB_REPOSITORY ?? '').split('/')[1] ?? '';
const oldBase = repo ? `/${repo}` : '';
const newBase = newRoot.origin + newRoot.pathname.replace(/\/+$/, '');
const target = newRoot.href;

const page = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>ホームページの住所が変わりました${siteName ? `｜${siteName}` : ''}</title>
<link rel="canonical" href="${target}">
<script>
  // 前の住所の同じページへ移動します（例：/リポジトリ名/company/ → 新しい住所の /company/）
  (function () {
    var oldBase = ${JSON.stringify(oldBase)};
    var p = location.pathname;
    if (oldBase && (p === oldBase || p.indexOf(oldBase + '/') === 0)) p = p.slice(oldBase.length);
    if (p.charAt(0) !== '/') p = '/' + p;
    location.replace(${JSON.stringify(newBase)} + p + location.search + location.hash);
  })();
</script>
<meta http-equiv="refresh" content="0; url=${target}">
<style>
  body { margin: 2em; font-family: "Yu Mincho", "YuMincho", serif; line-height: 1.9; color: #1d2a44; }
  a { color: #1d3a6e; }
</style>
</head>
<body>
<p>${siteName ? `${siteName}の` : ''}ホームページは、新しい住所に移りました。</p>
<p><a href="${target}">${target}</a></p>
</body>
</html>
`;

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });
// index.html は前の住所のトップページ、404.html はそれ以外のページを開いたときに使われます
await writeFile(path.join(outDir, 'index.html'), page);
await writeFile(path.join(outDir, '404.html'), page);
console.log(`移動のページを作りました：${oldBase || '/'} → ${target}（${outDir}/）`);

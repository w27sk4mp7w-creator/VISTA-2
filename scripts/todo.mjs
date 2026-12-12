#!/usr/bin/env node
/**
 * npm run todo
 * ----------------------------------------------------------------------------
 * プロジェクトのファイルから「要確認」の目印を拾い出し、撮影が必要な写真の一覧と
 * あわせて TODO.md に書き出します。
 *
 *   npm run todo              … TODO.md を作り直します
 *   npm run todo -- --check   … 目印が1つでも残っていれば、エラー（終了コード 1）で終わります
 *                               （公開前の最終確認に使えます）
 *
 * 目印は、全角のすみかっこで囲んだ「要確認」または「要確認：項目名」です。
 * このファイル自身が拾われないよう、記号は 【 のような書き方をしています。
 */
import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const selfPath = path.relative(root, fileURLToPath(import.meta.url));
const checkOnly = process.argv.includes('--check');

/** 目印（【 = 【、要確認 = 要確認、： = ：、】 = 】） */
const MARKER = /【要確認(?:：([^】\n]*))?】/g;
/** site.ts の区切りの見出し（// ■ 見出し） */
const SECTION = /^\s*\/\/\s*■\s*(.+?)\s*$/;

/** 調べないフォルダ */
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.astro', '.vscode', '.idea', '.netlify', '.wrangler']);
/** 調べないファイル（説明のために目印の形を書いているもの・自動で作られるもの） */
const SKIP_FILES = new Set(['TODO.md', 'README.md', 'package-lock.json', selfPath]);
/** 調べるファイルの種類 */
const TEXT_EXT = new Set([
  '.ts', '.tsx', '.js', '.mjs', '.cjs', '.astro', '.md', '.mdx', '.css',
  '.json', '.txt', '.html', '.yml', '.yaml', '.svg', '.xml', '.toml',
]);

async function listFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) files.push(...(await listFiles(full)));
    } else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase()) && !SKIP_FILES.has(rel)) {
      files.push(rel);
    }
  }
  return files;
}

/** ファイルごとに目印を集める */
async function collectMarkers(files) {
  const results = [];
  for (const file of files) {
    const text = await readFile(path.join(root, file), 'utf8');
    const lines = text.split(/\r?\n/);
    let section = '';
    lines.forEach((line, i) => {
      const s = line.match(SECTION);
      if (s) section = s[1];
      for (const m of line.matchAll(MARKER)) {
        const label = (m[1] ?? '').trim() || `（項目名なし）${line.trim().slice(0, 60)}`;
        results.push({ file, line: i + 1, section, label });
      }
    });
  }
  return results;
}

/** site.ts から写真を集める（src が空、またはファイルが見つからないもの） */
async function collectPhotos() {
  const data = await import(pathToFileURL(path.join(root, 'src/data/site.ts')).href);
  const photos = [];
  const seen = new Set();
  const isPhoto = (v) => v && typeof v === 'object' && 'label' in v && 'note' in v && 'src' in v && 'alt' in v;
  const exportLabels = { recruit: '採用情報', company: '会社概要', greeting: '会社概要（代表あいさつ）', philosophy: 'トップページ', synergy: 'トップページ' };

  /** トップページのいちばん上に写真（mainPhoto）を出す事業所の id（site.ts の topPhotos） */
  const topPhotoIds = new Set(Array.isArray(data.topPhotos) ? data.topPhotos : []);
  /** 事業所の写真（mainPhoto）を出す場所。topPhotos に並べた事業所だけ、トップページのいちばん上にも出ます */
  const mainPhotoPage = (page, officeId) =>
    topPhotoIds.has(officeId) ? `${page}（ページの上部と、トップページのいちばん上の写真に表示）` : `${page}（ページの上部に表示）`;

  const walk = (value, page, key, officeId) => {
    if (!value || typeof value !== 'object' || seen.has(value)) return;
    seen.add(value);
    if (isPhoto(value)) {
      photos.push({ ...value, page: key === 'mainPhoto' ? mainPhotoPage(page, officeId) : page });
      return;
    }
    const isOffice = typeof value.name === 'string' && typeof value.path === 'string';
    const here = isOffice ? value.name : page;
    const id = isOffice ? value.id : officeId;
    for (const [k, v] of Object.entries(value)) walk(v, here, k, id);
  };

  // 事業所の並び順を先に、そのあとほかの情報
  walk(data.offices ?? [], 'トップページ', 'offices');
  for (const [key, value] of Object.entries(data)) walk(value, exportLabels[key] ?? key, key);

  const result = [];
  for (const p of photos) {
    const src = String(p.src ?? '').trim();
    if (src === '' || MARKER.test(src)) {
      result.push({ ...p, status: '未撮影' });
    } else {
      try {
        await access(path.join(root, 'src/assets/photos', src));
      } catch {
        result.push({ ...p, status: `ファイルが見つかりません（${src}）` });
      }
    }
    MARKER.lastIndex = 0;
  }
  return { needed: result, total: photos.length };
}

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

function render(markers, photos) {
  const out = [];
  out.push('# TODO：確認が必要な項目と、撮影が必要な写真');
  out.push('');
  out.push('> このファイルは `npm run todo` で自動で作られます（直接書き換えても、次に実行すると上書きされます）。  ');
  out.push('> 項目を確認したら `src/data/site.ts` の該当する行を書き換え、もう一度 `npm run todo` を実行してください。  ');
  out.push('> 書き換え方は README.md の「事実情報の差し替え方」をご覧ください。');
  out.push('');
  out.push('## まとめ');
  out.push('');
  out.push('| 内容 | 件数 |');
  out.push('|---|---:|');
  out.push(`| 確認が必要な項目（「要確認」の目印） | ${markers.length} 件 |`);
  out.push(`| 撮影が必要な写真 | ${photos.needed.length} 枚（全 ${photos.total} 枚中） |`);
  out.push('');

  out.push('## 1. 確認が必要な項目');
  out.push('');
  if (markers.length === 0) {
    out.push('残っている項目はありません。');
    out.push('');
  }
  const byFile = Map.groupBy(markers, (m) => m.file);
  for (const [file, items] of byFile) {
    out.push(`### \`${file}\`（${items.length} 件）`);
    out.push('');
    const bySection = Map.groupBy(items, (m) => m.section || '（区切りなし）');
    for (const [section, list] of bySection) {
      if (bySection.size > 1 || section !== '（区切りなし）') {
        out.push(`#### ${section}（${list.length} 件）`);
        out.push('');
      }
      out.push('| 行 | 確認すること |');
      out.push('|---:|---|');
      for (const m of list) out.push(`| ${m.line} | ${cell(m.label)} |`);
      out.push('');
    }
  }

  out.push('## 2. 撮影が必要な写真');
  out.push('');
  out.push('人物の素材写真、AIで作った顔写真、「スタッフ」に見せかけた画像は使いません。実際の事業所で撮影した写真だけを使います。  ');
  out.push('撮影した写真は `src/assets/photos/` に入れ、`src/data/site.ts` のその写真の `src`（ファイル名）と `alt`（写真の内容の説明）を書き換えてください。  ');
  out.push('まだ撮影していない写真は、ページには出していません（「準備中」の枠も出しません）。ファイル名を書くと、その写真が出るようになります。');
  out.push('');
  if (photos.needed.length === 0) {
    out.push('撮影が必要な写真はありません。');
    out.push('');
  } else {
    out.push('| No. | 表示するページ | 写真 | 撮影のポイント | 状態 |');
    out.push('|---:|---|---|---|---|');
    photos.needed.forEach((p, i) => {
      out.push(`| ${i + 1} | ${cell(p.page)} | ${cell(p.label)} | ${cell(p.note)} | ${cell(p.status)} |`);
    });
    out.push('');
  }
  out.push('### 撮影の共通の注意');
  out.push('');
  out.push('- 利用者さま・職員が写る写真は、掲載する前に本人（必要に応じてご家族）の同意を得てください。書面で残しておくと安心です。');
  out.push('- 名前の札・予定表・書類など、個人が分かるものや、車のナンバーが写らないようにしてください。');
  out.push('- 横長（4:3 くらい）で撮ると、サイトの枠に合わせやすくなります。');
  out.push('- スマートフォンで撮った写真をそのまま使えます（サイトを作るときに、自動で軽い画像に変換されます）。');
  out.push('');
  return out.join('\n');
}

const files = await listFiles(root);
const markers = await collectMarkers(files);
const photos = await collectPhotos();

if (checkOnly) {
  console.log(`確認が必要な項目：${markers.length} 件 / 撮影が必要な写真：${photos.needed.length} 枚`);
  process.exit(markers.length > 0 || photos.needed.length > 0 ? 1 : 0);
}

await writeFile(path.join(root, 'TODO.md'), render(markers, photos), 'utf8');
console.log(`TODO.md を書き出しました。確認が必要な項目：${markers.length} 件 / 撮影が必要な写真：${photos.needed.length} 枚`);

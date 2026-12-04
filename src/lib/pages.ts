/**
 * あとから足すページ（Markdown で書いたページ）を見つける道具です（ふだん触る必要はありません）。
 *
 * src/pages/ に「privacy.md」のような Markdown のファイルを置くと、そのファイルは
 * /privacy/ のページとして公開され、サイトマップにも自動で入ります。
 * privacy.md（プライバシーポリシー）を置いたときは、フッターとお問い合わせのページにも
 * リンクが自動で出ます。書き方は README の「7. プライバシーポリシーを入れるには」をご覧ください。
 */
const markdownPages = import.meta.glob('../pages/*.md');

/** Markdown で書いたページの場所の一覧（例：['/privacy/']） */
export function markdownPagePaths(): string[] {
  return Object.keys(markdownPages)
    .map((file) => file.split('/').pop()!.replace(/\.md$/, ''))
    .filter((name) => name !== 'index' && name !== '404')
    .map((name) => `/${name}/`);
}

/** プライバシーポリシーのページ（src/pages/privacy.md）があるか */
export function hasPrivacyPage(): boolean {
  return markdownPagePaths().includes('/privacy/');
}

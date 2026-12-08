/**
 * 写真を扱うための道具です（ふだん触る必要はありません）。
 *
 * site.ts で src が '' の写真（まだ撮っていない写真）は、ページには出しません
 * （「写真を準備中です」のような枠も出しません）。
 * 撮影した写真のファイル名を src に書くと、その写真が出るようになります。
 */
import type { Photo } from '../data/types.ts';

/** 写真のファイルが入っているか */
export function hasPhoto(photo: Photo | undefined | null): photo is Photo {
  return photo != null && photo.src.trim() !== '';
}

/** 写真のファイルが入っているものだけを取り出す */
export function readyPhotos(photos: readonly Photo[]): Photo[] {
  return photos.filter(hasPhoto);
}

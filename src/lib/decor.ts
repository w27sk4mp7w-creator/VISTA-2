/**
 * ページの飾り（雰囲気づくりのフリー素材の写真と、見出しに添える英語の小さな文字）の設定です。
 *
 * ・ここで使う写真は、事業所の実際の写真ではありません（人は写っていません）。
 *   事業所の写真（src/data/site.ts の mainPhoto）を入れると、そちらが優先して表示されます。
 * ・写真の出典とライセンスは src/assets/free/CREDITS.md にあります。
 * ・写真を使わない場合は、その写真のところを null にしてください。
 * ・英語の文字は飾りです（画面の読み上げでは読まれません）。
 * ・事業所を足したときは、下の officeDecor に1行足してください（足さなくても表示はできます）。
 */
import type { ImageMetadata } from 'astro';
import contactMountains from '../assets/free/contact-mountains.jpg';
import counselingLily from '../assets/free/counseling-lily.jpg';
import honobonoField from '../assets/free/honobono-field.jpg';
import pageClouds from '../assets/free/page-clouds.jpg';
import recruitPath from '../assets/free/recruit-path.jpg';
import seikotsuinLeaf from '../assets/free/seikotsuin-leaf.jpg';
import shukugawaTea from '../assets/free/shukugawa-tea.jpg';
import topSea from '../assets/free/top-sea.jpg';

/** 会社全体のページで使う写真 */
export const decor: {
  /** トップページの一番上 */
  top: ImageMetadata | null;
  /** 会社概要・お問い合わせなどのページの上部 */
  pageHeader: ImageMetadata | null;
  /** 採用情報のページの上部 */
  recruit: ImageMetadata | null;
  /** 「お問い合わせ」の帯 */
  contactBand: ImageMetadata | null;
} = {
  top: topSea,
  pageHeader: pageClouds,
  recruit: recruitPath,
  contactBand: contactMountains,
};

/** 事業所ごとの飾り（キーは site.ts の各事業所の id） */
export const officeDecor: Record<string, { image: ImageMetadata | null; en: string }> = {
  seikotsuin: { image: seikotsuinLeaf, en: 'Somekawa Seikotsuin' },
  'dayservice-shukugawa': { image: shukugawaTea, en: 'Day Service Happiness Shukugawa' },
  'dayservice-honobono': { image: honobonoField, en: 'Day Service Honobono' },
  counseling: { image: counselingLily, en: 'Somekawa Mental Counseling' },
};

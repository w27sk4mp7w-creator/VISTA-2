/**
 * 構造化データ（検索エンジン向けの事業所情報 / schema.org の LocalBusiness）を作ります。
 *
 * ・住所と電話番号の両方が確定した事業所だけ出力します。
 * ・それ以外の項目も、確定しているものだけを入れます（「要確認」が残っている項目は出しません）。
 */
import { company } from '../data/site.ts';
import type { Office } from '../data/types.ts';
import { absoluteUrl } from './links.ts';
import { isSet } from './tbd.ts';

/** 住所の文字列を「都道府県・市区町村・それ以降」に分ける（分けられない場合は全体を1つに） */
export function splitJapaneseAddress(address: string): {
  addressRegion?: string;
  addressLocality?: string;
  streetAddress: string;
} {
  const m = address.trim().match(/^(東京都|北海道|(?:京都|大阪)府|.{2,3}県)(.+?郡.+?[町村]|.+?市.+?区|.+?[市区町村])(.*)$/);
  if (!m) return { streetAddress: address.trim() };
  return { addressRegion: m[1], addressLocality: m[2], streetAddress: m[3].trim() || m[2] };
}

export function localBusinessJsonLd(office: Office): Record<string, unknown> | null {
  if (!isSet(office.address) || !isSet(office.phone)) return null;

  const address: Record<string, unknown> = {
    '@type': 'PostalAddress',
    addressCountry: 'JP',
    ...splitJapaneseAddress(office.address),
  };
  if (isSet(office.postalCode)) address.postalCode = office.postalCode.trim();

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: office.name,
    telephone: office.phone.trim(),
    address,
  };
  if (isSet(office.fax)) data.faxNumber = office.fax.trim();
  if (isSet(company.name)) {
    data.parentOrganization = { '@type': 'Organization', name: company.name };
  }
  const pageUrl = absoluteUrl(office.path);
  if (pageUrl) data.url = pageUrl;
  return data;
}

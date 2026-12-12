/* ============================================================================
 *  データの「形」の定義（型定義）
 * ----------------------------------------------------------------------------
 *  site.ts に書く情報の形を決めているファイルです。
 *  ふだん内容を差し替えるときは、このファイルを触る必要はありません。
 *  （新しい項目を増やすときだけ、ここにも項目を足します）
 * ========================================================================== */

/**
 * 文章。
 * 1つの段落なら '…' のように、複数の段落なら ['1つ目の段落', '2つ目の段落'] のように書きます。
 */
export type Text = string | readonly string[];

/**
 * 写真。src が '' の写真（まだ撮っていない写真）は、ページには出ません。
 * （撮影が必要な写真として、TODO.md に一覧が出ます）
 */
export interface Photo {
  /** 写真の名前（例：外観写真）。「様子」の欄では、写真の下に出ます */
  label: string;
  /** 撮影のポイント（TODO.md の「撮影が必要な写真」に出ます） */
  note: string;
  /**
   * 写真のファイル名。src/assets/photos/ に置いたファイルの名前を書きます。
   * 例：'seikotsuin-exterior.jpg'　まだ写真がないときは ''
   */
  src: string;
  /** 写真の内容を言葉で説明したもの（画面の読み上げ機能で使われます） */
  alt: string;
  /**
   * 枠に合わせて写真の端が切れるとき、どこを中心に残すか（なくてもかまいません）。
   * 例：'50% 0%'（上を残す）、'50% 100%'（下を残す）、'0% 50%'（左を残す）。省略すると真ん中です。
   */
  position?: string;
}

/** すべての事業所に共通する項目 */
export interface OfficeBase {
  /** 事業所を見分けるための名前（半角英数字。変更しないでください） */
  id: string;
  /** 事業所名 */
  name: string;
  /** 配色の名前（src/styles/global.css の data-theme と対応） */
  theme: string;
  /** ページの場所（URL）。例：'/seikotsuin/' */
  path: string;
  /** ひとことの説明 */
  tagline: string;
  /** 地域名（ページのタイトルに使います。例：○○市○○町） */
  area: string;
  /** 電話番号 */
  phone: string;
  /** 電話の受付時間 */
  phoneHours: string;
  /** FAX の番号。ない場合は ''（表示されません） */
  fax: string;
  /** 郵便番号（〒は付けずに数字とハイフンで） */
  postalCode: string;
  /** 住所（都道府県から） */
  address: string;
  /** 交通（最寄り駅・バス停からの道のりなど）。載せない場合は '' */
  access: string;
  /** 駐車場。載せない場合は '' */
  parking: string;
  /** 地図の埋め込み用URL（README の「地図の埋め込み」を参照）。地図を埋め込まない場合は '' */
  mapEmbedUrl: string;
  /** 営業時間の表（整骨院では「施術時間」として表示します） */
  hours: HoursRow[];
  /** 休み（休診日・休業日） */
  closedDays: string;
  /** 営業時間の補足。ない場合は '' */
  hoursNote: string;
  /** ページ上部に出る写真（site.ts の topPhotos に並べた事業所では、トップページのいちばん上の写真にも使います） */
  mainPhoto: Photo;
  /** ページの「様子」の欄に出る写真 */
  photos: Photo[];
}

/** 営業時間の表の1行 */
export interface HoursRow {
  /** 時間帯の名前（例：午前） */
  label: string;
  /** 時間（例：9:00〜12:00） */
  time: string;
  /** 営業する曜日を「月火水木金土日祝」の文字で書いたもの（例：'月火水木金土'、'月〜金'。読み取り方は src/lib/days.ts） */
  days: string;
}

export interface Seikotsuin extends OfficeBase {
  type: 'seikotsuin';
  /** 予約の有無 */
  reservation: string;
  /** 健康保険の取り扱いの説明 */
  insuranceNote: Text;
}

export interface DayService extends OfficeBase {
  type: 'dayservice';
  /** 事業所の特徴（いくつでも） */
  features: { title: string; text: Text }[];
  /** 主な設備（名前と説明。いくつでも）。ない場合は []（欄ごと表示されません） */
  equipment: { name: string; text: Text }[];
  /** 1日の流れ（時刻と内容。いくつでも） */
  schedule: { time: string; program: string }[];
  /** 1日の流れの補足。ない場合は '' */
  scheduleNote: string;
  /** サービス提供時間（介護保険のサービスを提供する時間） */
  serviceHours: string;
  /** 定員 */
  capacity: string;
  /** ふだんサービスを提供している地域。ない場合は '' */
  serviceArea: string;
  /** 送迎の範囲 */
  transportArea: string;
  /** ご利用いただける方 */
  eligibility: string;
  /** 介護保険の事業所番号 */
  officeNumber: string;
  /** 料金表 */
  feeTable: Text;
  /** 見学・体験についての補足。ない場合は '' */
  visitNote: string;
}

export interface Counseling extends OfficeBase {
  type: 'counseling';
  /** カウンセリングについての前置き（医療行為ではないことなど） */
  premise: Text;
  /** カウンセリングの内容 */
  content: Text;
  /** 相談員の資格 */
  qualifications: Text;
  /** 料金 */
  fee: string;
  /** 予約方法 */
  reservationMethod: Text;
  /** 予約用の連絡先（電話以外にある場合）。ない場合は '' */
  reservationContact: string;
  /** 緊急時の案内（最初に出す文と、公的な相談先） */
  emergency: {
    lead: Text;
    contacts: EmergencyContact[];
  };
}

/** 緊急時の相談先（カウンセリングのページの「緊急のときは」の欄） */
export interface EmergencyContact {
  /** どんなときの窓口か（例：夜間・休日） */
  when: string;
  /** 窓口の名前 */
  name: string;
  /** 電話番号 */
  phone: string;
  /** 受付時間（曜日と時間を1行ずつ） */
  hours: { days: string; time: string }[];
}

/**
 * 訪問（出張）による施術の事業所（そめかわ訪問鍼灸マッサージ）。
 * 訪問の事業所なので、住所（postalCode・address）は '' にして、ページには出しません。
 */
export interface Houmon extends OfficeBase {
  type: 'houmon';
  /** 業務の種類（はり・きゅう・マッサージ など） */
  services: string;
  /** 施術者（資格と氏名。例：はり師・きゅう師・あん摩マッサージ指圧師　氏名） */
  practitioners: Text;
  /** 施術日・施術時間の表（hours）のかわりに出す文。hours が [] のときだけ出ます */
  hoursText: Text;
  /** hoursText の下に出すリンク。出さないときは null */
  hoursLink: { label: string; href: string } | null;
  /** 訪問する地域 */
  visitArea: string;
  /** 予約について */
  reservation: string;
  /** 医療保険（療養費）の取り扱いの説明。'' にすると表示されません */
  insuranceNote: Text;
  /** 料金。'' にすると表示されません */
  fee: Text;
}

export type Office = Seikotsuin | Houmon | DayService | Counseling;

/** お知らせ */
export interface NewsItem {
  /** 日付（'2027-01-05' のように 年-月-日 で。読み取り方は src/lib/dates.ts） */
  date: string;
  /** 見出し */
  title: string;
  /** 本文（なくてもかまいません） */
  body?: Text;
  /** 関連するページ（サイト内なら '/recruit/' のように、外のサイトなら 'https://…'。なくてもかまいません） */
  link?: string;
}

/** 採用情報の職種（1つの職種ごとに、職種名の見出しと、勤務地・給与などの表を出します） */
export interface Job {
  /** 職種 */
  title: string;
  /** 勤務地 */
  location: string;
  /** 雇用形態 */
  employmentType: string;
  /** 給与 */
  salary: string;
  /** 勤務時間 */
  hours: string;
  /** 応募方法 */
  howToApply: string;
  /** 仕事の内容・必要な資格など（なくてもかまいません） */
  details?: Text;
}

/** 外部の求人票へのリンク */
export interface ExternalLink {
  /** リンクの名前（例：ハローワークの求人票） */
  label: string;
  /** リンク先のURL */
  url: string;
}

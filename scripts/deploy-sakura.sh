#!/usr/bin/env bash
# =============================================================================
#  さくらのレンタルサーバに、できあがったサイト（dist フォルダの中身）をアップロードします。
#  GitHub Actions（.github/workflows/deploy.yml）が自動で使います。手で動かす必要はありません。
#  （README の「8-4. さくらのレンタルサーバで公開する」を参照）
#
#  使う値（環境変数）
#    FTP_HOST       接続先（契約時のメールの「FTPサーバー名」）
#    FTP_USER       FTP アカウント（契約時のメールの「FTPアカウント」）
#    FTP_DIR        アップロード先のフォルダ（契約時のメールの「初期フォルダ」。ふつうは www）
#    LFTP_PASSWORD  サーバーパスワード（GitHub の環境「sakura」に登録した SAKURA_FTP_PASSWORD）
#
#  ・通信は FTPS（暗号化した FTP）だけを使い、サーバーの証明書も確かめます。
#  ・パスワードは命令の文には書かず、環境変数から読ませます（記録に残りません）。
#  ・アップロード先のフォルダにあって dist にないファイルは消します（古いページが残らないように）。
#    ただし、.well-known フォルダ（SSL の証明書の手続きなどで使われるもの）は消しません。
#  ・アップロード先のフォルダが見つからないときは、何も消さずに止まります。
# =============================================================================
set -euo pipefail

for name in FTP_HOST FTP_USER FTP_DIR; do
  if [ -z "${!name:-}" ]; then
    echo "::error title=設定が足りません::${name} が空です（.github/workflows/deploy.yml を確かめてください）。"
    exit 1
  fi
done

if [ -z "${LFTP_PASSWORD:-}" ]; then
  echo "::error title=サーバーパスワードが登録されていません::GitHub の「Settings」→「Environments」→「sakura」に、SAKURA_FTP_PASSWORD を登録してください（README の 8-4.）。"
  exit 1
fi

if [ ! -f dist/index.html ]; then
  echo "::error title=サイトができていません::dist/index.html がありません。先に npm run build を実行してください。"
  exit 1
fi

# lftp（FTP の道具）への命令です。
#   cmd:fail-exit … どれか1つでも失敗したら、そこで止まります（フォルダに入れなかったときに、別の場所を消さないため）
#   ssl-force など … 暗号化しない接続はしません
if ! lftp <<EOF
set cmd:fail-exit yes
set ftp:ssl-force yes
set ftp:ssl-protect-data yes
set ftp:ssl-protect-list yes
set ssl:verify-certificate yes
set net:timeout 30
set net:max-retries 3
set net:reconnect-interval-base 5
open --env-password -u "${FTP_USER}" "${FTP_HOST}"
cd "${FTP_DIR}"
mirror --reverse --delete --no-perms --parallel=3 --verbose --exclude-glob .well-known/ dist/ ./
bye
EOF
then
  echo "::error title=さくらへのアップロードに失敗しました::よくある原因は次の2つです。(1) さくらのサーバーコントロールパネルの「国外IPアドレスフィルター」が有効になっている（GitHub は海外から接続するので、無効にする必要があります）。(2) SAKURA_FTP_PASSWORD が、いまのサーバーパスワードと違う。README の 8-4. を見てください。公開中のサイトは、前のままか、途中まで新しくなった状態です。"
  exit 1
fi

echo "さくらのレンタルサーバへのアップロードが終わりました。"

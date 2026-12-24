/**
 * 完了画面（#/step/10）の「おすすめサービス」で案内するアフィリエイト提携先のURL。
 * requirements.md §4-2・problem.txt 問題#34（2026-12-24 ユーザー決定）。
 *
 * 提携先URLが未設定（空文字）の間は、CompletePage は「おすすめサービス」の
 * 見出しごとボタンを描画しない（制作中に見える要素はAdSenseの審査上不利なため）。
 * URLが決まったら、このファイルの値のみを変更すればよい（他のファイルに複製しない）。
 */
export const FREELANCE_AFFILIATE_URL = '';
export const CAREER_AFFILIATE_URL = '';

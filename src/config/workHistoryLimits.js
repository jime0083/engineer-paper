/**
 * 職務経歴の自由記述項目（概要・担当範囲・業務内容）の文字数・行数の上限
 * （requirements.md §4b-1。2026-12-25 変更・problem.txt 変更#36）。
 *
 * 入力画面（WorkHistoryCard）の maxLength・文字数表示と、入力チェック（validation.js）で
 * この値を共通で使う。ここを変更するだけで両方に反映される。
 */
export const WORK_HISTORY_TEXT_LIMITS = {
  summary: { label: '概要', maxLength: 60, maxLines: 3 },
  scope: { label: '担当範囲', maxLength: 60, maxLines: 3 },
  duties: { label: '業務内容', maxLength: 200, maxLines: 7 },
};

export default WORK_HISTORY_TEXT_LIMITS;

/**
 * 職務経歴の「担当工程」の選択肢（requirements.md §4b-1）。
 * この順でチェックボックスを並べ、書類（PDF・Word・Excel）の列もこの順で並べる。
 * 保存データには、この文字列（表示名）をそのまま入れる。
 */
export const WORK_PHASES = [
  '要件定義',
  '基本設計',
  '詳細設計',
  '実装・単体',
  '結合テスト',
  '総合テスト',
  '保守・運用',
];

export default WORK_PHASES;

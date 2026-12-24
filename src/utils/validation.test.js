import { validateWorkHistories, isWithinLength, isWithinLines } from './validation';

/**
 * 職務経歴のバリデーション（requirements.md §4b-1: 概要・担当範囲・業務内容は
 * 任意入力・150文字・5行まで）
 */

const baseHistory = {
  startPeriod: { year: '2020', month: '4' },
  endPeriod: { year: '2021', month: '3' },
  isCurrentJob: false,
  projectName: 'テストプロジェクト',
};

describe('isWithinLength', () => {
  it('空文字・未入力は true', () => {
    expect(isWithinLength('', 150)).toBe(true);
    expect(isWithinLength(undefined, 150)).toBe(true);
  });

  it('上限以内は true、超えたら false', () => {
    expect(isWithinLength('a'.repeat(150), 150)).toBe(true);
    expect(isWithinLength('a'.repeat(151), 150)).toBe(false);
  });
});

describe('isWithinLines', () => {
  it('空文字・未入力は true', () => {
    expect(isWithinLines('', 5)).toBe(true);
    expect(isWithinLines(undefined, 5)).toBe(true);
  });

  it('上限以内は true、超えたら false', () => {
    const fiveLines = ['1', '2', '3', '4', '5'].join('\n');
    const sixLines = ['1', '2', '3', '4', '5', '6'].join('\n');
    expect(isWithinLines(fiveLines, 5)).toBe(true);
    expect(isWithinLines(sixLines, 5)).toBe(false);
  });
});

describe('validateWorkHistories', () => {
  it('概要・担当範囲・業務内容が空でもエラーにならない（任意入力）', () => {
    const result = validateWorkHistories([{ ...baseHistory, summary: '', scope: '', duties: '' }]);
    expect(result.isValid).toBe(true);
    expect(result.errors[0].summary).toBeUndefined();
    expect(result.errors[0].scope).toBeUndefined();
    expect(result.errors[0].duties).toBeUndefined();
  });

  it('150文字を超えるとエラーになる', () => {
    const result = validateWorkHistories([
      { ...baseHistory, summary: 'a'.repeat(151), scope: '', duties: '' },
    ]);
    expect(result.isValid).toBe(false);
    expect(result.errors[0].summary).toBe('概要は150文字以内で入力してください');
  });

  it('150文字以内でも6行を超えるとエラーになる', () => {
    const sixLines = ['1', '2', '3', '4', '5', '6'].join('\n');
    const result = validateWorkHistories([
      { ...baseHistory, summary: '', scope: sixLines, duties: '' },
    ]);
    expect(result.isValid).toBe(false);
    expect(result.errors[0].scope).toBe('担当範囲は5行以内で入力してください');
  });

  it('業務内容が150文字・5行以内ならエラーにならない', () => {
    const result = validateWorkHistories([
      { ...baseHistory, summary: '', scope: '', duties: 'a'.repeat(150) },
    ]);
    expect(result.isValid).toBe(true);
    expect(result.errors[0].duties).toBeUndefined();
  });

  it('プロジェクト名の必須チェックは変わらず有効', () => {
    const result = validateWorkHistories([
      { ...baseHistory, projectName: '', summary: '', scope: '', duties: '' },
    ]);
    expect(result.isValid).toBe(false);
    expect(result.errors[0].projectName).toBe('プロジェクト名を入力してください');
  });
});

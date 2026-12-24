import { validateWorkHistories, isWithinLength, isWithinLines } from './validation';

/**
 * 職務経歴のバリデーション（requirements.md §4b-1。2026-12-25 変更・problem.txt 変更#36:
 * 概要・担当範囲は任意入力・60文字・3行まで、業務内容は任意入力・200文字・7行まで）
 */

const baseHistory = {
  startPeriod: { year: '2020', month: '4' },
  endPeriod: { year: '2021', month: '3' },
  isCurrentJob: false,
  projectName: 'テストプロジェクト',
};

describe('isWithinLength', () => {
  it('空文字・未入力は true', () => {
    expect(isWithinLength('', 60)).toBe(true);
    expect(isWithinLength(undefined, 60)).toBe(true);
  });

  it('上限以内は true、超えたら false', () => {
    expect(isWithinLength('a'.repeat(60), 60)).toBe(true);
    expect(isWithinLength('a'.repeat(61), 60)).toBe(false);
  });
});

describe('isWithinLines', () => {
  it('空文字・未入力は true', () => {
    expect(isWithinLines('', 3)).toBe(true);
    expect(isWithinLines(undefined, 3)).toBe(true);
  });

  it('上限以内は true、超えたら false', () => {
    const threeLines = ['1', '2', '3'].join('\n');
    const fourLines = ['1', '2', '3', '4'].join('\n');
    expect(isWithinLines(threeLines, 3)).toBe(true);
    expect(isWithinLines(fourLines, 3)).toBe(false);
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

  it('概要・担当範囲は60文字以内ならエラーにならず、61文字を超えるとエラーになる', () => {
    const okResult = validateWorkHistories([
      { ...baseHistory, summary: 'a'.repeat(60), scope: 'a'.repeat(60), duties: '' },
    ]);
    expect(okResult.isValid).toBe(true);
    expect(okResult.errors[0].summary).toBeUndefined();
    expect(okResult.errors[0].scope).toBeUndefined();

    const ngResult = validateWorkHistories([
      { ...baseHistory, summary: 'a'.repeat(61), scope: '', duties: '' },
    ]);
    expect(ngResult.isValid).toBe(false);
    expect(ngResult.errors[0].summary).toBe('概要は60文字以内で入力してください');
  });

  it('概要・担当範囲は60文字以内でも3行を超えるとエラーになり、3行まではエラーにならない', () => {
    const threeLines = ['1', '2', '3'].join('\n');
    const fourLines = ['1', '2', '3', '4'].join('\n');

    const okResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: threeLines, duties: '' },
    ]);
    expect(okResult.isValid).toBe(true);
    expect(okResult.errors[0].scope).toBeUndefined();

    const ngResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: fourLines, duties: '' },
    ]);
    expect(ngResult.isValid).toBe(false);
    expect(ngResult.errors[0].scope).toBe('担当範囲は3行以内で入力してください');
  });

  it('業務内容は200文字・7行以内ならエラーにならず、201文字・8行を超えるとエラーになる', () => {
    const okResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: '', duties: 'a'.repeat(200) },
    ]);
    expect(okResult.isValid).toBe(true);
    expect(okResult.errors[0].duties).toBeUndefined();

    const ngLengthResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: '', duties: 'a'.repeat(201) },
    ]);
    expect(ngLengthResult.isValid).toBe(false);
    expect(ngLengthResult.errors[0].duties).toBe('業務内容は200文字以内で入力してください');

    const sevenLines = ['1', '2', '3', '4', '5', '6', '7'].join('\n');
    const eightLines = ['1', '2', '3', '4', '5', '6', '7', '8'].join('\n');

    const okLinesResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: '', duties: sevenLines },
    ]);
    expect(okLinesResult.isValid).toBe(true);
    expect(okLinesResult.errors[0].duties).toBeUndefined();

    const ngLinesResult = validateWorkHistories([
      { ...baseHistory, summary: '', scope: '', duties: eightLines },
    ]);
    expect(ngLinesResult.isValid).toBe(false);
    expect(ngLinesResult.errors[0].duties).toBe('業務内容は7行以内で入力してください');
  });

  it('プロジェクト名の必須チェックは変わらず有効', () => {
    const result = validateWorkHistories([
      { ...baseHistory, projectName: '', summary: '', scope: '', duties: '' },
    ]);
    expect(result.isValid).toBe(false);
    expect(result.errors[0].projectName).toBe('プロジェクト名を入力してください');
  });
});

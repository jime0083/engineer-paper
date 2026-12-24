import { migrateData } from './fileHandler';

/**
 * 保存済みJSONの移行（requirements.md §4b-1）:
 * 旧形式（業務概要＝description）を読み込んだとき、文章を業務内容（duties）に移し、
 * 概要・担当範囲は空、担当工程は空配列にする。ほかの項目は失われない。
 */

describe('migrateData - 職務経歴（旧 description → duties）', () => {
  it('旧形式の description を1文字も変えずに duties に移す', () => {
    const oldDescription = '要件定義から保守まで一通り担当した。\n特に基本設計を重点的に実施。';
    const data = {
      workHistories: [
        {
          id: 1,
          startPeriod: { year: '2020', month: '4' },
          endPeriod: { year: '2021', month: '3' },
          isCurrentJob: false,
          projectName: '基幹システムリニューアル',
          description: oldDescription,
          role: 'SE',
          scale: '10名',
          languages: 'Java, SQL',
          tools: 'Spring Boot, AWS',
          isConfirmed: true,
        },
      ],
    };

    const migrated = migrateData(data);
    const history = migrated.workHistories[0];

    // description の文章が1文字も変わらず duties に移る
    expect(history.duties).toBe(oldDescription);
    // 新項目: summary・scope は空、phases は空配列
    expect(history.summary).toBe('');
    expect(history.scope).toBe('');
    expect(history.phases).toEqual([]);
    // description は残らない
    expect(history.description).toBeUndefined();
    // ほかの項目は失われない
    expect(history.id).toBe(1);
    expect(history.startPeriod).toEqual({ year: '2020', month: '4' });
    expect(history.endPeriod).toEqual({ year: '2021', month: '3' });
    expect(history.isCurrentJob).toBe(false);
    expect(history.projectName).toBe('基幹システムリニューアル');
    expect(history.role).toBe('SE');
    expect(history.scale).toBe('10名');
    expect(history.languages).toBe('Java, SQL');
    expect(history.tools).toBe('Spring Boot, AWS');
    expect(history.isConfirmed).toBe(true);
  });

  it('新形式（description が無い）はそのまま保持される', () => {
    const data = {
      workHistories: [
        {
          id: 1,
          projectName: '新システム開発',
          summary: '概要テキスト',
          scope: '担当範囲テキスト',
          duties: '業務内容テキスト',
          phases: ['要件定義', '基本設計'],
        },
      ],
    };

    const migrated = migrateData(data);
    const history = migrated.workHistories[0];

    expect(history.summary).toBe('概要テキスト');
    expect(history.scope).toBe('担当範囲テキスト');
    expect(history.duties).toBe('業務内容テキスト');
    expect(history.phases).toEqual(['要件定義', '基本設計']);
    expect(history.description).toBeUndefined();
  });

  it('phases が配列でない場合は空配列に補正する', () => {
    const data = {
      workHistories: [
        { id: 1, projectName: 'A', phases: '要件定義' },
      ],
    };

    const migrated = migrateData(data);
    expect(migrated.workHistories[0].phases).toEqual([]);
  });

  it('phases に選択肢にない値が含まれる場合は安全に取り除く', () => {
    const data = {
      workHistories: [
        { id: 1, projectName: 'A', phases: ['要件定義', '存在しない工程', '基本設計'] },
      ],
    };

    const migrated = migrateData(data);
    expect(migrated.workHistories[0].phases).toEqual(['要件定義', '基本設計']);
  });

  it('idが無い職務経歴にはindexベースのidを付与する', () => {
    const data = {
      workHistories: [
        { projectName: 'A' },
        { projectName: 'B' },
      ],
    };

    const migrated = migrateData(data);
    expect(migrated.workHistories[0].id).toBe(1);
    expect(migrated.workHistories[1].id).toBe(2);
  });
});

import ExcelJS from 'exceljs';
import { generateExcelWorkbook } from './excelGenerator';
import { WORK_PHASES } from '../config/workPhases';

/**
 * Excel職務経歴の表示（requirements.md §4b-2・progress.txt 30.6）
 *
 * 生成した .xlsx を exceljs で読み戻し（writeBuffer → load）、
 * ①プロジェクト名の行（結合・色・太字） ②業務内容の【概要】【担当範囲】【業務内容】見出し
 * ③担当工程7列（縦書き見出し・●） が仕様どおりであることを確認する。
 */

const WORK_PHASE_START_COLUMN = 6; // F列（1始まり）
const WORK_TABLE_LAST_COLUMN = WORK_PHASE_START_COLUMN + WORK_PHASES.length - 1; // L列
const TITLE_ROW = 1;
const HEADER_ROW = 3;
const FIRST_PROJECT_ROW = 4;
const FIRST_DATA_ROW = 5;

/** 職務経歴テーブルの i 番目（0始まり）のプロジェクト名の行番号 */
function projectRowOf(index) {
  return FIRST_PROJECT_ROW + index * 2;
}

/** 職務経歴テーブルの i 番目（0始まり）のデータ行番号 */
function dataRowOf(index) {
  return FIRST_DATA_ROW + index * 2;
}

function buildFormData(overrides = {}) {
  return {
    profile: {
      lastName: '山田',
      firstName: '太郎',
      lastNameKana: 'ヤマダ',
      firstNameKana: 'タロウ',
      birthDate: { year: 1990, month: 1, day: 1 },
      gender: 'male',
      qualifications: '基本情報技術者',
    },
    address: { prefecture: '東京都', city: '渋谷区', address: '1-1-1', nearestStation: '渋谷駅' },
    contact: { phone: '090-1234-5678', email: 'test@example.com' },
    skills: [],
    workHistories: [],
    careers: [],
    selfPR: { selfPR: '' },
    creationDate: { creationDate: { year: 2026, month: 12, day: 24 } },
    ...overrides,
  };
}

function buildHistory(overrides = {}) {
  return {
    id: 1,
    startPeriod: { year: 2022, month: 4 },
    endPeriod: { year: 2023, month: 3 },
    isCurrentJob: false,
    projectName: 'ECサイトリニューアル',
    summary: '',
    scope: '',
    duties: '',
    phases: [],
    role: 'PM',
    scale: '10名',
    languages: 'Java',
    tools: 'AWS',
    isConfirmed: true,
    ...overrides,
  };
}

/** 生成→書き出し→読み戻しを行い、職務経歴シートを返す */
async function buildReloadedWorkSheet(formData) {
  const workbook = await generateExcelWorkbook(formData);
  const buffer = await workbook.xlsx.writeBuffer();
  const reloaded = new ExcelJS.Workbook();
  await reloaded.xlsx.load(buffer);
  return reloaded.getWorksheet('職務経歴');
}

describe('excelGenerator - 職務経歴（requirements.md §4b-2）', () => {
  it('プロジェクト名の行が表の横幅いっぱいに結合され、色・太字が仕様どおり', async () => {
    const history = buildHistory({ projectName: 'ECサイトリニューアル' });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    const row = projectRowOf(0);
    const projectCell = sheet.getCell(row, 1);

    expect(projectCell.value).toBe('ECサイトリニューアル');
    // 「【プロジェクト】」は付けない
    expect(projectCell.value).not.toContain('【プロジェクト】');
    expect(projectCell.font.bold).toBe(true);
    expect(projectCell.font.color.argb).toBe('FF263FA8');
    expect(projectCell.fill.fgColor.argb).toBe('FFE3F1FD');

    // 表の横幅いっぱい（1列目〜担当工程の最終列）に結合されている
    expect(projectCell.isMerged).toBe(true);
    const lastCell = sheet.getCell(row, WORK_TABLE_LAST_COLUMN);
    expect(lastCell.master.address).toBe(projectCell.address);
  });

  it('業務内容セルが【概要】【担当範囲】【業務内容】の見出しで区切られる', async () => {
    const history = buildHistory({
      summary: 'ECサイトの刷新プロジェクト全体の企画・推進',
      scope: '要件定義から結合テストまでの一連の工程',
      duties: 'チームリーダーとして5名のメンバーをマネジメント',
    });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    const cell = sheet.getCell(dataRowOf(0), 3);
    expect(cell.value).toBe(
      '【概要】\nECサイトの刷新プロジェクト全体の企画・推進\n\n' +
        '【担当範囲】\n要件定義から結合テストまでの一連の工程\n\n' +
        '【業務内容】\nチームリーダーとして5名のメンバーをマネジメント'
    );
    expect(cell.alignment.wrapText).toBe(true);
  });

  it('空欄の項目は見出しごと表示しない（概要のみ入力）', async () => {
    const history = buildHistory({ summary: '企画・推進を担当', scope: '', duties: '' });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    const cell = sheet.getCell(dataRowOf(0), 3);
    expect(cell.value).toBe('【概要】\n企画・推進を担当');
    expect(cell.value).not.toContain('【担当範囲】');
    expect(cell.value).not.toContain('【業務内容】');
  });

  it('概要・担当範囲・業務内容がすべて空欄なら "-" を表示する', async () => {
    const history = buildHistory({ summary: '', scope: '', duties: '' });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    const cell = sheet.getCell(dataRowOf(0), 3);
    expect(cell.value).toBe('-');
  });

  it('旧「業務概要」(description) の表示は削除されている（残っていても無視される）', async () => {
    const history = buildHistory({
      summary: '',
      scope: '',
      duties: '',
      description: '旧形式の業務概要テキスト',
    });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    const cell = sheet.getCell(dataRowOf(0), 3);
    expect(cell.value).toBe('-');
    expect(cell.value).not.toContain('旧形式の業務概要テキスト');
  });

  it('担当工程の7列が仕様の順で縦書き見出しになり、選択した工程に●が入る', async () => {
    const selected = [WORK_PHASES[0], WORK_PHASES[3], WORK_PHASES[6]];
    const history = buildHistory({ phases: selected });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    WORK_PHASES.forEach((phase, index) => {
      const col = WORK_PHASE_START_COLUMN + index;
      const headerCell = sheet.getCell(HEADER_ROW, col);
      expect(headerCell.value).toBe(phase);
      expect(headerCell.alignment.textRotation).toBe('vertical');
      expect(headerCell.alignment.horizontal).toBe('center');

      const dataCell = sheet.getCell(dataRowOf(0), col);
      expect(dataCell.alignment.horizontal).toBe('center');
      if (selected.includes(phase)) {
        expect(dataCell.value).toBe('●');
      } else {
        expect(dataCell.value).toBe('');
      }
    });
  });

  it('担当工程を選択していない場合、7列とも●が入らない', async () => {
    const history = buildHistory({ phases: [] });
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [history] }));

    WORK_PHASES.forEach((phase, index) => {
      const col = WORK_PHASE_START_COLUMN + index;
      const dataCell = sheet.getCell(dataRowOf(0), col);
      expect(dataCell.value).toBe('');
    });
  });

  it('タイトル行・その他の列は担当工程7列を含めた表の最終列まで結合される', async () => {
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [buildHistory()] }));

    const titleCell = sheet.getCell(TITLE_ROW, 1);
    expect(titleCell.value).toBe('職務経歴');
    expect(titleCell.isMerged).toBe(true);
    expect(sheet.getCell(TITLE_ROW, WORK_TABLE_LAST_COLUMN).master.address).toBe(titleCell.address);
  });

  it('5件・各項目とも長めのデータでも、行が崩れず全件分の業務内容・担当工程が出力される', async () => {
    const longText150 = `${'あ'.repeat(29)}\n`.repeat(5).slice(0, 150); // 150文字・5行以内
    const histories = Array.from({ length: 5 }, (_, i) =>
      buildHistory({
        projectName: `長期プロジェクト${i + 1}`,
        summary: longText150,
        scope: longText150,
        duties: longText150,
        phases: [WORK_PHASES[i % WORK_PHASES.length], WORK_PHASES[(i + 2) % WORK_PHASES.length]],
      })
    );
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: histories }));

    histories.forEach((history, index) => {
      const projectCell = sheet.getCell(projectRowOf(index), 1);
      expect(projectCell.value).toBe(history.projectName);

      const contentCell = sheet.getCell(dataRowOf(index), 3);
      expect(contentCell.value).toContain('【概要】');
      expect(contentCell.value).toContain('【担当範囲】');
      expect(contentCell.value).toContain('【業務内容】');

      // 業務内容の分量に応じて行の高さが最小値より大きく確保されている
      const rowHeight = sheet.getRow(dataRowOf(index)).height;
      expect(rowHeight).toBeGreaterThan(60);

      WORK_PHASES.forEach((phase, phaseIndex) => {
        const col = WORK_PHASE_START_COLUMN + phaseIndex;
        const dataCell = sheet.getCell(dataRowOf(index), col);
        const expected = history.phases.includes(phase) ? '●' : '';
        expect(dataCell.value).toBe(expected);
      });
    });
  });

  it('担当工程7列ぶん、他の列の幅が少し狭くなっている', async () => {
    const sheet = await buildReloadedWorkSheet(buildFormData({ workHistories: [buildHistory()] }));

    // 担当工程列は細い列
    for (let i = 0; i < WORK_PHASES.length; i += 1) {
      expect(sheet.getColumn(WORK_PHASE_START_COLUMN + i).width).toBeLessThanOrEqual(6);
    }
    // 業務内容列（C列）は担当工程追加前（60）より狭い
    expect(sheet.getColumn(3).width).toBeLessThan(60);
  });

  it('他のセクション（プロフィール）の内容は変更されていない', async () => {
    const workbook = await generateExcelWorkbook(
      buildFormData({ workHistories: [buildHistory()] })
    );
    const profileSheet = workbook.getWorksheet('プロフィール');

    expect(profileSheet.getCell('A1').value).toBe('スキルシート');
    expect(profileSheet.getCell('A1').font.bold).toBe(true);
    expect(profileSheet.getCell('A1').font.size).toBe(18);
    expect(profileSheet.getCell('A4').value).toBe('氏名');
    expect(profileSheet.getCell('B4').value).toBe('山田 太郎');
  });
});

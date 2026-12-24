// @ts-check
const fs = require('fs');
const os = require('os');
const path = require('path');
const ExcelJS = require('exceljs');
const { test, expect } = require('./fixtures');

/**
 * Excel職務経歴の出力（requirements.md §4b-2・progress.txt 30.6）の統合確認。
 *
 * 入力画面（30.2）は並行作業中のため、保存済みJSON（新形式）をトップの
 * 「ファイル読み込み」の仕組み（input[type=file]）から読み込み、各ステップを
 * 「次へ」で進んで完了画面からExcelをダウンロードする。ダウンロードした.xlsxを
 * exceljsで読み戻し、プロジェクト名の行・業務内容の見出し・担当工程の●が
 * 仕様どおりであることを確認する（確認ダイアログ自体は progress.txt 25b.1 で検証済みのため、
 * ここでは input への直接設定で読み込みを行う）。
 */

// 選択肢は src/config/workPhases.js（WORK_PHASES）と同じ並び（requirements.md §4b-1）
const WORK_PHASES = [
  '要件定義',
  '基本設計',
  '詳細設計',
  '実装・単体',
  '結合テスト',
  '総合テスト',
  '保守・運用',
];

const WORK_PHASE_START_COLUMN = 6; // F列（1始まり）
const WORK_TABLE_LAST_COLUMN = WORK_PHASE_START_COLUMN + WORK_PHASES.length - 1; // L列
const HEADER_ROW = 3;

function projectRowOf(index) {
  return 4 + index * 2;
}

function dataRowOf(index) {
  return 5 + index * 2;
}

// requirements.md §4b-1（2026-12-25 変更・problem.txt 変更#36）の上限（概要・担当範囲は60文字、
// 業務内容は200文字）を超えないように、指定した文字数ぴったりの長文を作る
function buildLongText(prefix, maxLength) {
  const unit = `${prefix}に関する詳細な内容を記載します。`;
  const repeated = unit.repeat(Math.ceil(maxLength / unit.length) + 1);
  return repeated.slice(0, maxLength);
}

function buildFixtureWorkHistories() {
  return Array.from({ length: 5 }, (_, i) => {
    const n = i + 1;
    return {
      id: n,
      startPeriod: { year: String(2017 + i), month: '4' },
      endPeriod: { year: String(2018 + i), month: '3' },
      isCurrentJob: false,
      projectName: `基幹システム刷新プロジェクト${n}`,
      summary: buildLongText('概要', 60),
      scope: buildLongText('担当範囲', 60),
      duties: buildLongText('業務内容', 200),
      phases: [WORK_PHASES[i % WORK_PHASES.length], WORK_PHASES[(i + 3) % WORK_PHASES.length]],
      role: 'PM',
      scale: '10名規模',
      languages: 'Java, SQL',
      tools: 'Spring Boot, AWS',
      isConfirmed: true,
    };
  });
}

function buildFixture() {
  return {
    version: '1.0',
    profile: {
      lastName: '山田',
      firstName: '花子',
      lastNameKana: 'ヤマダ',
      firstNameKana: 'ハナコ',
      birthDate: { year: '1992', month: '5', day: '10' },
      gender: 'female',
      qualifications: '基本情報技術者',
      specialties: '',
    },
    address: {
      postalCode: '',
      prefecture: '東京都',
      city: '渋谷区',
      address: '1-1-1',
      nearestStation: '渋谷駅',
    },
    contact: { phone: '090-1234-5678', email: 'e2e-test@example.com' },
    skills: [
      { id: 1, name: 'JavaScript', experience: '3年〜5年', description: '', isConfirmed: true },
    ],
    workHistories: buildFixtureWorkHistories(),
    careers: [],
    selfPR: { selfPR: 'チームをリードしながら品質と納期の両立を意識して開発に取り組んでいます。' },
    creationDate: { creationDate: { year: '2026', month: '12', day: '24' } },
  };
}

/** トップの「ファイル読み込み」の仕組みでフィクスチャを読み込み、完了画面まで進める */
async function goToCompletePage(page, fixture) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'excel-work-history-e2e-'));
  const filePath = path.join(tmpDir, 'skillsheet.json');
  fs.writeFileSync(filePath, JSON.stringify(fixture, null, 2));

  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(filePath);
  fs.rmSync(tmpDir, { recursive: true, force: true });

  await expect(page).toHaveURL(/#\/step\/1$/);

  // プロフィール(1)〜確認(9)まで「次へ」で進み、完了画面(10)へ
  for (let step = 1; step <= 9; step += 1) {
    await page.locator('.step-nav-button--next').click();
  }
  await expect(page).toHaveURL(/#\/step\/10$/);
}

test.describe('Excel職務経歴の出力', () => {
  test('ダウンロードしたxlsxに新しい職務経歴の表示（プロジェクト名の行・見出し・担当工程）が反映される', async ({
    page,
  }) => {
    const fixture = buildFixture();
    await goToCompletePage(page, fixture);

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Excelファイルで保存' }).click();
    const download = await downloadPromise;
    const downloadedPath = await download.path();
    expect(downloadedPath).toBeTruthy();

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(downloadedPath);
    const sheet = workbook.getWorksheet('職務経歴');
    expect(sheet).toBeTruthy();

    // excelGenerator は開始年月の降順（新しい順）で表示する。期待値もそれに合わせる
    const sortedHistories = [...fixture.workHistories].sort(
      (a, b) => Number(b.startPeriod.year) - Number(a.startPeriod.year)
    );
    const firstHistory = sortedHistories[0];

    // プロジェクト名の行（表の横幅いっぱいに結合・色・太字）
    const projectCell = sheet.getCell(projectRowOf(0), 1);
    expect(projectCell.value).toBe(firstHistory.projectName);
    expect(projectCell.value).not.toContain('【プロジェクト】');
    expect(projectCell.font.bold).toBe(true);
    expect(projectCell.font.color.argb).toBe('FF263FA8');
    expect(projectCell.fill.fgColor.argb).toBe('FFE3F1FD');
    expect(projectCell.isMerged).toBe(true);
    expect(sheet.getCell(projectRowOf(0), WORK_TABLE_LAST_COLUMN).master.address).toBe(
      projectCell.address
    );

    // 業務内容セルの見出し
    const contentCell = sheet.getCell(dataRowOf(0), 3);
    expect(contentCell.value).toContain('【概要】');
    expect(contentCell.value).toContain('【担当範囲】');
    expect(contentCell.value).toContain('【業務内容】');

    // 担当工程7列（縦書き見出し・●）
    WORK_PHASES.forEach((phase, index) => {
      const col = WORK_PHASE_START_COLUMN + index;
      const headerCell = sheet.getCell(HEADER_ROW, col);
      expect(headerCell.value).toBe(phase);
      expect(headerCell.alignment.textRotation).toBe('vertical');

      const dataCell = sheet.getCell(dataRowOf(0), col);
      const expected = firstHistory.phases.includes(phase) ? '●' : '';
      expect(dataCell.value).toBe(expected);
    });

    // 5件すべてのプロジェクト名・担当工程が崩れずに出力されている（開始年月の降順）
    sortedHistories.forEach((history, index) => {
      expect(sheet.getCell(projectRowOf(index), 1).value).toBe(history.projectName);
      WORK_PHASES.forEach((phase, phaseIndex) => {
        const col = WORK_PHASE_START_COLUMN + phaseIndex;
        const expected = history.phases.includes(phase) ? '●' : '';
        expect(sheet.getCell(dataRowOf(index), col).value).toBe(expected);
      });
    });
  });
});

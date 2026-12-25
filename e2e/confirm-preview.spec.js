// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 確認画面（#/step/9）の並びと職務経歴の一覧廃止の E2E。
 * progress.txt 32.1 / requirements.md §4b-1（2026-12-25 更新）対応。
 * problem.txt 変更#37: 職務経歴の一覧は廃止し、並びを
 * 「説明文 → PDFプレビューの枠 → 氏名・件数のまとめ → ボタン」にする。
 *
 * 入力画面には頼らず、トップページの「ファイル読み込み」機能で
 * 保存済みJSON（新形式・職務経歴3件）を読み込んでから確認画面へ遷移して表示内容を確認する。
 */

const FIXTURE_DATA = {
  version: '1.0',
  profile: {
    lastName: '山田',
    firstName: '太郎',
    lastNameKana: '',
    firstNameKana: '',
    birthDate: { year: '', month: '', day: '' },
    gender: '',
    qualifications: '',
    specialties: '',
  },
  address: { postalCode: '', prefecture: '', city: '', address: '', nearestStation: '' },
  contact: { phone: '', email: '' },
  skills: [],
  workHistories: [
    {
      id: 1,
      startPeriod: { year: '2022', month: '4' },
      endPeriod: { year: '2023', month: '3' },
      isCurrentJob: false,
      projectName: 'ECサイトリニューアル',
      summary: 'ECサイトの刷新プロジェクト',
      scope: '要件定義から結合テストまで',
      duties: 'API設計・実装を担当',
      phases: ['要件定義', '実装・単体'],
      role: 'SE',
      scale: '5名',
      languages: 'Java',
      tools: 'Spring Boot',
    },
    {
      id: 2,
      startPeriod: { year: '2021', month: '4' },
      endPeriod: { year: '2022', month: '3' },
      isCurrentJob: false,
      projectName: '社内ツール開発',
      summary: '',
      scope: '',
      duties: '',
      phases: [],
      role: '',
      scale: '',
      languages: '',
      tools: '',
    },
    {
      id: 3,
      startPeriod: { year: '2020', month: '4' },
      endPeriod: { year: '2021', month: '3' },
      isCurrentJob: false,
      projectName: '基幹システム保守',
      summary: '基幹システムの保守運用',
      scope: '保守・運用全般',
      duties: '障害対応・改修対応',
      phases: ['保守・運用'],
      role: 'PG',
      scale: '3名',
      languages: 'COBOL',
      tools: '',
    },
  ],
  careers: [],
  selfPR: { selfPR: '' },
  creationDate: { creationDate: { year: '', month: '', day: '' } },
};

/**
 * トップページから固定データのJSONを読み込み、確認画面（#/step/9）へ遷移する。
 * ハッシュの書き換え（window.location.hash）で遷移することで、フルリロードによる
 * FormContext（メモリ上の状態）の消失を避ける。
 */
async function loadFixtureAndGoToConfirm(page) {
  await page.goto('/');

  await page.getByRole('button', { name: 'ファイル読み込み' }).first().click();
  await page.getByRole('button', { name: '同意してファイルを選ぶ' }).click();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'skillsheet_fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(FIXTURE_DATA), 'utf-8'),
  });

  // ファイル読み込み後は #/step/1 へ遷移する仕様のため、その遷移を待ってから確認画面へ移動する
  await page.waitForURL(/#\/step\/1$/);

  await page.evaluate(() => {
    window.location.hash = '#/step/9';
  });
  await expect(page.getByRole('heading', { name: '確認' })).toBeVisible();
}

test.describe('確認画面の並びと職務経歴の一覧廃止', () => {
  test('説明文 → PDFプレビューの枠 → 氏名・件数のまとめ → ボタンの順で表示される', async ({ page }) => {
    await loadFixtureAndGoToConfirm(page);

    const section = page.locator('.confirm-section');
    const classNames = await section.evaluate((el) =>
      Array.from(el.children).map((child) => child.className)
    );

    expect(classNames).toEqual([
      'guide-text',
      'confirm-preview-area',
      'confirm-summary',
      'confirm-actions',
    ]);

    // 説明文が先頭であること
    await expect(section.locator(':scope > :nth-child(1)')).toHaveText(
      /入力内容を確認してください/
    );
  });

  test('職務経歴の一覧（見出し・項目）が表示されない', async ({ page }) => {
    await loadFixtureAndGoToConfirm(page);

    await expect(page.getByRole('heading', { name: '職務経歴' })).toHaveCount(0);
    await expect(page.locator('.confirm-workhistory-list')).toHaveCount(0);
    await expect(page.getByText('ECサイトの刷新プロジェクト')).toHaveCount(0);
    await expect(page.getByText('要件定義から結合テストまで')).toHaveCount(0);
    await expect(page.getByText('API設計・実装を担当')).toHaveCount(0);
  });

  test('氏名・件数のまとめとボタンが引き続き動く（プレビュー表示・入力画面に戻る）', async ({ page }) => {
    await loadFixtureAndGoToConfirm(page);

    await expect(page.getByText('氏名', { exact: true })).toBeVisible();
    await expect(page.getByText('山田 太郎')).toBeVisible();
    await expect(page.getByText('職務経歴数', { exact: true })).toBeVisible();
    await expect(page.getByText('3件')).toBeVisible();

    await page.getByRole('button', { name: 'プレビューを表示' }).click();
    await page.waitForURL(/#\/preview$/);

    await page.goBack();
    await expect(page.getByRole('heading', { name: '確認' })).toBeVisible();

    await page.getByRole('button', { name: '入力画面に戻る' }).click();
    await page.waitForURL(/#\/step\/1$/);

    await page.evaluate(() => {
      window.location.hash = '#/step/9';
    });
    await expect(page.getByRole('heading', { name: '確認' })).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'データを保存' }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.json$/);
  });

  test('375px で横スクロールが発生しない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await loadFixtureAndGoToConfirm(page);

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

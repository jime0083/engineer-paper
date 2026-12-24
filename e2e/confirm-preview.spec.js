// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 確認画面（#/step/9）の職務経歴表示の E2E。
 * progress.txt 30.3 / requirements.md §4b-1 対応。
 *
 * 入力画面（30.2）は並行作業中のため、画面からの入力には頼らず、
 * トップページの「ファイル読み込み」機能で保存済みJSON（新形式）を読み込んでから
 * 確認画面へ遷移して表示内容を確認する。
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

test.describe('確認画面の職務経歴表示（新項目）', () => {
  test('概要・担当範囲・業務内容・担当工程が表示され、旧「業務概要」の表示が残っていない', async ({ page }) => {
    await loadFixtureAndGoToConfirm(page);

    const items = page.locator('.confirm-workhistory-item');
    const firstItem = items.filter({ hasText: 'ECサイトリニューアル' });
    const secondItem = items.filter({ hasText: '社内ツール開発' });

    await expect(firstItem.getByText('概要', { exact: true })).toBeVisible();
    await expect(firstItem.getByText('ECサイトの刷新プロジェクト')).toBeVisible();
    await expect(firstItem.getByText('担当範囲', { exact: true })).toBeVisible();
    await expect(firstItem.getByText('要件定義から結合テストまで')).toBeVisible();
    await expect(firstItem.getByText('業務内容', { exact: true })).toBeVisible();
    await expect(firstItem.getByText('API設計・実装を担当')).toBeVisible();
    await expect(firstItem.getByText('担当工程', { exact: true })).toBeVisible();
    await expect(firstItem.getByText('要件定義／実装・単体')).toBeVisible();

    // 空欄の項目は「-」で自然に表示される（2件目: 社内ツール開発）
    await expect(secondItem).toBeVisible();
    const emptyValues = secondItem.locator('.confirm-workhistory-field-value');
    await expect(emptyValues).toHaveCount(4);
    for (let i = 0; i < 4; i += 1) {
      await expect(emptyValues.nth(i)).toHaveText('-');
    }

    // 旧「業務概要」というラベルの表示は残っていない
    await expect(page.getByText('業務概要', { exact: true })).toHaveCount(0);
  });

  test('375px で横スクロールが発生しない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await loadFixtureAndGoToConfirm(page);

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

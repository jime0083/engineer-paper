// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 書き方ページ（/guide/）の「職務経歴の書き方」（requirements.md §4-2・
 * problem.txt 問題#32・progress.txt 29.1b）の表示確認。
 * - /guide/ では「書き方のコツ」と「よくある質問」の間に表示される
 * - 入力ステップ下（#/step/1 の MainLayout 経由の表示）には出さない
 * - PC 1440px・375px で崩れない（横スクロールが発生しない）
 */

test.describe('書き方ページ（/guide/）の「職務経歴の書き方」', () => {
  test('「書き方のコツ」と「よくある質問」の間に、見出し・記入例・工程リストが表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/guide/');

    const headings = page.getByRole('heading');
    const headingTexts = await headings.allTextContents();
    const tipsIndex = headingTexts.indexOf('書き方のコツ');
    const workHistoryIndex = headingTexts.indexOf('職務経歴の書き方');
    const faqIndex = headingTexts.indexOf('よくある質問');

    expect(tipsIndex).toBeGreaterThanOrEqual(0);
    expect(workHistoryIndex).toBeGreaterThan(tipsIndex);
    expect(faqIndex).toBeGreaterThan(workHistoryIndex);

    await expect(page.getByRole('heading', { name: '概要の書き方' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '担当工程の選び方' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '書くときの注意' })).toBeVisible();
    await expect(
      page.getByText('記入例：物流会社向け在庫管理システムのリニューアル')
    ).toBeVisible();

    const processHeading = page.getByRole('heading', { name: '担当工程の選び方' });
    const processList = processHeading.locator('xpath=following-sibling::ul[1]');
    await expect(processList.locator('li')).toHaveCount(7);
    await expect(processList).toContainText('要件定義：お客様の要望を聞き取り、システムに必要な機能を決める工程');
    await expect(processList).toContainText('保守・運用：リリース後に、不具合の修正や改善を行う工程');

    expect(errors).toEqual([]);
  });

  test('入力ステップ（#/step/1）下のガイドには表示されない', async ({ page }) => {
    await page.goto('/#/step/1');

    await expect(page.getByRole('heading', { name: 'よくある質問' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '職務経歴の書き方' })).toHaveCount(0);
  });

  test('/guide/ は375pxで横スクロールが発生しない（職務経歴の書き方を含む）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/guide/');

    await expect(page.getByRole('heading', { name: '職務経歴の書き方' })).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 完了画面（#/step/10）の「おすすめサービス」非表示化のE2E。
 * requirements.md §4-2・problem.txt 問題#34・progress.txt 29.1e 対応。
 *
 * src/config/affiliateConfig.js の提携先URLは本番ビルドでも未設定（空文字）のため、
 * 「おすすめサービス」の見出し・ボタンがDOMに出ないこと、
 * 他の主要なボタン（ダウンロード・保存・トップへ戻る）のレイアウトが崩れないことを確認する。
 */

test.describe('完了画面のおすすめサービス非表示', () => {
  test('「おすすめサービス」の見出し・ボタンが表示されない', async ({ page }) => {
    await page.goto('/#/step/10');

    await expect(page.locator('h2.step-page-title')).toHaveText('完了');

    await expect(page.getByRole('heading', { name: 'おすすめサービス' })).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: '案件を探しているフリーランスの方はこちら' })
    ).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: '転職を考えている方はこちら' })
    ).toHaveCount(0);
    await expect(page.locator('.affiliate-section')).toHaveCount(0);
  });

  test('ダウンロード・保存ボタンとトップに戻るボタンは表示され、レイアウトが崩れない', async ({
    page,
  }, testInfo) => {
    await page.goto('/#/step/10');

    const actions = page.locator('.complete-actions');
    const backButton = page.locator('.complete-back');

    await expect(page.getByRole('button', { name: 'PDFでダウンロード' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Wordファイルで保存' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Excelファイルで保存' })).toBeVisible();
    await expect(page.getByRole('button', { name: '入力情報をファイルで保存' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'トップページに戻る' })).toBeVisible();

    // おすすめサービスの枠が無いぶん余白が異常に広がっていないこと
    // （背景色付きの枠自体が存在しないため、2要素の間隔はCSSの spacing-xl 1個分程度のはず）
    const actionsBox = await actions.boundingBox();
    const backBox = await backButton.boundingBox();
    expect(actionsBox).not.toBeNull();
    expect(backBox).not.toBeNull();
    const gap = backBox.y - (actionsBox.y + actionsBox.height);
    expect(gap).toBeGreaterThanOrEqual(0);
    expect(gap).toBeLessThan(80);

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

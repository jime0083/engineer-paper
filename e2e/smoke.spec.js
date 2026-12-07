// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * トップページのスモークテスト。
 * - h1「スキルシートの面倒くさいから解放」が表示されること（h1 内の <br> による改行・空白は無視して比較）
 * - 375px 幅では横スクロールが発生しないこと
 */

const EXPECTED_H1_TEXT = 'スキルシートの面倒くさいから解放';

function normalizeWhitespace(text) {
  return text.replace(/\s+/g, '');
}

test.describe('トップページ スモークテスト', () => {
  test('h1 が表示される', async ({ page }) => {
    await page.goto('/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    const headingText = await heading.innerText();
    expect(normalizeWhitespace(headingText)).toBe(EXPECTED_H1_TEXT);
  });

  test('375px で横スクロールが発生しない', async ({ page }, testInfo) => {
    // スマホ幅（Mobile-375）での検査が完了条件のため、このプロジェクトのみ実行する
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});
